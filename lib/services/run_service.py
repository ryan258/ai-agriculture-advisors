"""Durable, bounded work in one local process; polling never dispatches a model."""

from __future__ import annotations

import asyncio
import copy
import math
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Awaitable, Callable

from lib.contracts import (
    MAX_QUESTION,
    fingerprint,
    prepare_input,
    sources,
    task_brief,
    text,
)
from lib.engine.config import get_settings
from lib.engine.execution import (
    Execution,
    RunStopped,
    await_durable_write,
    current_execution,
    dispatched_receipt_count,
    pending_receipts,
)
from lib.storage.workspace_store import WorkspaceStore


class RunManager:
    def __init__(self, workspace: WorkspaceStore) -> None:
        self.workspace = workspace
        self.tasks: dict[str, asyncio.Task[Any]] = {}
        self.executions: dict[str, Execution] = {}
        self.pause_pending: set[str] = set()
        self._launch_lock = asyncio.Lock()
        self._launching: set[str] = set()
        self._resume_admissions: dict[str, asyncio.Future[None]] = {}

    async def _write_queued(self, record: dict[str, Any], *, create: bool = False) -> bool:
        write = asyncio.create_task(
            asyncio.to_thread(
                self.workspace.put, "run", record["id"], record, create=create
            )
        )
        return await await_durable_write(write)

    async def create(
        self,
        state: dict[str, Any],
        executor: Callable[[dict[str, Any]], Awaitable[dict[str, Any]]],
        *,
        key: str = "",
        background: bool = True,
        acknowledge: bool = False,
    ) -> dict[str, Any]:
        settings = get_settings()
        if state.get("retry_at", 0) > time.time():
            raise ValueError("The provider's minimum retry wait has not elapsed.")
        receipts = state.get("execution_receipts", [])
        if not isinstance(receipts, list) or any(
            not isinstance(receipt, dict) for receipt in receipts
        ):
            raise ValueError("Execution receipts must be a list of records.")
        uncertain = pending_receipts(state)
        if uncertain and not acknowledge:
            raise ValueError(
                "Acknowledge that an interrupted call may have completed remotely before retrying this saved state."
            )
        for receipt in uncertain:
            receipt["acknowledged_from"] = receipt["status"]
            receipt["status"] = "ambiguous_acknowledged"
        roles = state.get("roles", [])
        rounds = state.get("rounds", 1) if state["result_type"] == "roundtable" else 1
        reserved = 2 if state["result_type"] == "roundtable" else 0
        if state["result_type"] == "roundtable":
            completed = sum(
                item.get(
                    "status",
                    (
                        "failed"
                        if item.get("text", "").startswith("Error:")
                        else "success"
                    ),
                )
                == "success"
                for item in state.get("transcript", [])
            )
            planned = len(roles) * rounds - completed + 1
        else:
            completed = sum(
                bool(item.get("response")) and not item.get("error")
                for item in state.get("responses", [])
            )
            planned = len(roles) - completed
        if not roles or len(roles) > 10 or planned + reserved > settings.max_run_calls:
            raise ValueError(
                f"This plan needs {planned} calls before fallback. Choose fewer advisors/rounds (installation limit {settings.max_run_calls}, including fallback)."
            )
        text(state.get("query"), "Question", MAX_QUESTION, blank=False)
        state["sources"] = sources(state.get("sources", []))
        state["task_brief"] = task_brief(state.get("task_brief", {}))
        if state.get("advisor_context") is None:
            from lib.experts.registry import expert_registry

            if any(role not in expert_registry for role in roles):
                raise ValueError(
                    "A current advisor definition is unavailable for this legacy result. Its saved text remains readable."
                )
            state["advisor_context"] = {
                "panel": {
                    "id": "legacy-current",
                    "label": "Current definitions for a legacy result",
                },
                "advisors": [expert_registry[role].snapshot() for role in roles],
            }
        state["provider_question"] = prepare_input(
            state["query"], state["task_brief"], state["sources"]
        )
        state["advisor_model"] = state.get("advisor_model") or settings.openrouter_model
        state["synthesis_model"] = (
            state.get("synthesis_model")
            or settings.openrouter_synthesis_model
            or state["advisor_model"]
        )
        state["input_sha256"] = fingerprint(
            {
                "query": state["query"],
                "task_brief": state["task_brief"],
                "sources": state["sources"],
            }
        )
        if len(key) > 200:
            raise ValueError("Invalid submission key")
        run_id = (
            fingerprint({"submission": key, "input": state})
            if key
            else uuid.uuid4().hex
        )
        state.update(run_id=run_id, planned_calls=planned)
        record = {
            "id": run_id,
            "status": "queued",
            "attempts": 0,
            "state": state,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        async with self._launch_lock:
            self._launching.add(run_id)
            try:
                created = await self._write_queued(record, create=True)
                if created:
                    task = asyncio.create_task(self._execute(record, executor))
                    self.tasks[run_id] = task
            finally:
                self._launching.discard(run_id)
                if run_id not in self.tasks:
                    self.pause_pending.discard(run_id)
            if not created:
                return await self.get(run_id)
        if background:
            return record
        await task
        return await self.get(run_id)

    async def _execute(
        self,
        record: dict[str, Any],
        executor: Callable[[dict[str, Any]], Awaitable[dict[str, Any]]],
    ) -> None:
        settings = get_settings()
        run_id, state = record["id"], record["state"]
        record.update(status="running", attempts=record["attempts"] + 1, error="")

        async def persist(updated: dict[str, Any]) -> None:
            snapshot = {**record, "state": updated}
            await asyncio.to_thread(self.workspace.put, "run", run_id, snapshot)
            record["state"] = copy.deepcopy(updated)

        execution = Execution(
            state=copy.deepcopy(state),
            persist=persist,
            max_calls=settings.max_run_calls,
            timeout=settings.max_run_seconds,
            advisor_model=state.get("advisor_model") or settings.openrouter_model,
            synthesis_model=state.get("synthesis_model")
            or settings.openrouter_synthesis_model
            or settings.openrouter_model,
            receipts=copy.deepcopy(state.get("execution_receipts", [])),
            attempt=record["attempts"],
        )
        execution.paused = run_id in self.pause_pending
        self.executions[run_id] = execution
        token = current_execution.set(execution)
        try:
            await execution.checkpoint()
            async with asyncio.timeout(settings.max_run_seconds):
                result = await executor(copy.deepcopy(state))
            execution.state.update(result)
            failures = (
                result.get("synthesis_error")
                or result.get("synthesis_stale")
                or any(item.get("error") for item in result.get("responses", []))
                or any(
                    item.get("status", "success") != "success"
                    for item in result.get("transcript", [])
                )
            )
            record["status"] = (
                "paused"
                if execution.paused
                else ("partial" if failures else "complete")
            )
        except (RunStopped, TimeoutError):
            record.update(
                status="paused",
                error="The attempt paused or reached its deadline. Review the checkpoint before resuming.",
            )
        except asyncio.CancelledError:
            record.update(
                status="interrupted",
                error="The application stopped. Check any in-flight receipt before a deliberate retry.",
            )
            raise
        except Exception as error:
            record.update(
                status="partial",
                error=f"The attempt could not finish ({type(error).__name__}). Completed checkpoints are retained.",
            )
        finally:
            try:
                await execution.checkpoint()
            finally:
                current_execution.reset(token)
                self.executions.pop(run_id, None)
                self.tasks.pop(run_id, None)
                self.pause_pending.discard(run_id)

    async def get(self, run_id: str) -> dict[str, Any]:
        record = await asyncio.to_thread(self.workspace.get, "run", run_id)
        if record is None:
            raise ValueError("Working run not found.")
        if record["status"] in ("queued", "running") and not self._owns_attempt(run_id):
            # The final write and task cleanup may finish while the first read
            # is returning an older active snapshot.
            latest = await asyncio.to_thread(self.workspace.get, "run", run_id)
            if latest is None:
                raise ValueError("Working run not found.")
            record = latest
            if record["status"] in ("queued", "running") and not self._owns_attempt(run_id):
                record.update(
                    status="interrupted",
                    error="The previous process stopped. Resume is manual; an in-flight provider request may have completed remotely.",
                )
        record["ambiguous"] = bool(
            pending_receipts(
                record["state"],
                interrupted=record["status"] in ("interrupted", "paused"),
            )
        )
        record["pause_requested"] = (
            record["status"] in ("queued", "running") and run_id in self.pause_pending
        )
        record["retry_wait"] = max(
            0, math.ceil(record["state"].get("retry_at", 0) - time.time())
        )
        return record

    def _owns_attempt(self, run_id: str) -> bool:
        task = self.tasks.get(run_id)
        return (
            (task is not None and not task.done())
            or run_id in self.executions
            or run_id in self._launching
        )

    async def recent(self) -> list[dict[str, Any]]:
        rows = await asyncio.to_thread(self.workspace.list, "run", 20)
        return [await self.get(row["id"]) for row in rows]

    async def resume(
        self,
        run_id: str,
        executor: Callable[[dict[str, Any]], Awaitable[dict[str, Any]]],
        *,
        acknowledge: bool = False,
    ) -> dict[str, Any]:
        # Claim this request before the first await. A caller that overlaps an
        # admission observes the resulting state even if the attempt ends fast.
        admission = self._resume_admissions.get(run_id)
        if admission is not None:
            await asyncio.shield(admission)
            return await self.get(run_id)
        if self._owns_attempt(run_id):
            return await self.get(run_id)
        admission = asyncio.get_running_loop().create_future()
        self._resume_admissions[run_id] = admission
        try:
            return await self._admit_resume(run_id, executor, acknowledge=acknowledge)
        finally:
            self._resume_admissions.pop(run_id)
            admission.set_result(None)

    async def _admit_resume(
        self,
        run_id: str,
        executor: Callable[[dict[str, Any]], Awaitable[dict[str, Any]]],
        *,
        acknowledge: bool,
    ) -> dict[str, Any]:
        async with self._launch_lock:
            record = await self.get(run_id)
            if self._owns_attempt(run_id):
                return record
            if record["status"] == "complete":
                return record
            if record["attempts"] >= get_settings().max_run_attempts:
                raise ValueError(
                    "This run reached its attempt limit. Save it and make a smaller follow-up."
                )
            state = record["state"]
            if (
                dispatched_receipt_count(state.get("execution_receipts", []))
                >= get_settings().max_run_calls
            ):
                raise ValueError(
                    "This run reached its call limit. Save it and prepare a smaller linked follow-up."
                )
            if state.get("retry_at", 0) > time.time():
                raise ValueError("The provider's minimum retry wait has not elapsed.")
            uncertain = pending_receipts(
                state, interrupted=record["status"] in ("interrupted", "paused")
            )
            if uncertain and not acknowledge:
                raise ValueError(
                    "An earlier call may already have completed. Acknowledge possible duplicate provider work before retrying."
                )
            for receipt in uncertain:
                receipt["acknowledged_from"] = receipt["status"]
                receipt["status"] = "ambiguous_acknowledged"
            record.update(status="queued", error="", ambiguous=False)
            self._launching.add(run_id)
            try:
                await self._write_queued(record)
                self.tasks[run_id] = asyncio.create_task(self._execute(record, executor))
            finally:
                self._launching.discard(run_id)
                if run_id not in self.tasks:
                    self.pause_pending.discard(run_id)
            return record

    def pause(self, run_id: str) -> None:
        if not self._owns_attempt(run_id):
            return
        self.pause_pending.add(run_id)
        execution = self.executions.get(run_id)
        if execution:
            execution.paused = True

    async def close(self) -> None:
        tasks = list(self.tasks.values())
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
