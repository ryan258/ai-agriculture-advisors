"""Deliberate dispatch bounds and private execution receipts for a local run."""

from __future__ import annotations

import asyncio
import copy
import time
from contextlib import contextmanager
from contextvars import ContextVar
from dataclasses import dataclass, field
from typing import Any, Awaitable, Callable, Iterator, TypeVar


_PENDING_RECEIPT_STATUSES = (
    "in_flight",
    "transport_uncertain",
    "returned_uncheckpointed",
)
_WriteResult = TypeVar("_WriteResult")


def dispatched_receipt_count(receipts: list[dict[str, Any]]) -> int:
    """Reserve budget for uncertain and ongoing calls, excluding confirmed non-sends."""
    return sum(item.get("status") != "not_dispatched" for item in receipts)


async def await_durable_write(write: asyncio.Future[_WriteResult]) -> _WriteResult:
    """Defer cancellation until a started write can no longer overtake its successor."""
    cancelled = False
    try:
        while True:
            try:
                return await asyncio.shield(write)
            except asyncio.CancelledError:
                if write.cancelled():
                    raise
                cancelled = True
    finally:
        if cancelled:
            raise asyncio.CancelledError


def pending_receipts(
    state: dict[str, Any], *, interrupted: bool = False
) -> list[dict[str, Any]]:
    """Find work whose provider attempt may be repeated before output was saved."""
    receipts = state.get("execution_receipts", [])
    if not isinstance(receipts, list):
        return []
    pending = [
        item
        for item in receipts
        if isinstance(item, dict) and item.get("status") in _PENDING_RECEIPT_STATUSES
    ]
    if not interrupted and state.get("run_status") not in ("interrupted", "paused"):
        return pending
    # Old receipts did not identify their slot. Only flag an interruption when
    # there are more viable legacy returns than captured outputs to match them.
    if state.get("result_type") == "roundtable":
        turns = sum(
            entry.get("status", "success") == "success"
            and bool(entry.get("text"))
            and not entry["text"].startswith("Error:")
            for entry in state.get("transcript", [])
        )
        has_synthesis = bool(state.get("final_answer"))
        expected = len(state.get("roles", state.get("experts", []))) * state.get(
            "rounds", 1
        )
        if turns == expected and has_synthesis and not state.get("synthesis_stale"):
            return pending
        completed = turns + int(has_synthesis)
    else:
        completed = sum(
            bool(entry.get("response")) and not entry.get("error")
            for entry in state.get("responses", [])
        )
        if completed == len(state.get("roles", state.get("experts", []))):
            return pending
    legacy = [
        item
        for item in receipts
        if isinstance(item, dict)
        and item.get("status") == "returned"
        and not item.get("step")
        and type(item.get("http_status")) is int
        and 200 <= item["http_status"] < 300
        and item.get("finish_reason")
        not in ("length", "max_tokens", "content_filter", "error")
    ]
    if len(legacy) > completed:
        pending.extend(legacy)
    return pending


class RunStopped(ValueError):
    """No more calls may be scheduled in this attempt."""


@dataclass
class Execution:
    state: dict[str, Any]
    persist: Callable[[dict[str, Any]], Awaitable[None]]
    max_calls: int = 32
    timeout: int = 600
    advisor_model: str = ""
    synthesis_model: str = ""
    paused: bool = False
    receipts: list[dict[str, Any]] = field(default_factory=list)
    started: float = field(default_factory=time.monotonic)
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    attempt: int = 1

    def before_call(self) -> None:
        self.check_dispatch()
        if dispatched_receipt_count(self.receipts) >= self.max_calls:
            raise RunStopped(
                "This run reached its call limit. Start a smaller follow-up if needed."
            )

    def check_dispatch(self) -> None:
        if self.paused:
            raise RunStopped(
                "Paused. Completed work is checkpointed; choose Resume when ready."
            )
        if time.monotonic() - self.started >= self.timeout:
            raise RunStopped("Run deadline reached. Completed work is checkpointed.")

    async def checkpoint(
        self,
        state: dict[str, Any] | None = None,
        *,
        provider_result: bool | None = None,
    ) -> None:
        async with self.lock:
            updated = copy.deepcopy(self.state)
            if state is not None:
                updated.update(copy.deepcopy(state))
            receipts = copy.deepcopy(self.receipts)
            settled = []
            step = current_step.get()
            if provider_result is not None and step:
                settled = [
                    index
                    for index, item in enumerate(receipts)
                    if item.get("status") == "returned_uncheckpointed"
                    and item.get("step") == step
                    and item.get("attempt") == self.attempt
                ]
                for index in settled:
                    receipts[index]["status"] = "returned"
                if provider_result and settled:
                    receipts[settled[-1]]["status"] = "accepted"
            updated["execution_receipts"] = receipts
            write = asyncio.ensure_future(self.persist(updated))
            try:
                await await_durable_write(write)
            finally:
                if write.done() and not write.cancelled() and write.exception() is None:
                    self.state = updated
                    for index in settled:
                        self.receipts[index]["status"] = receipts[index]["status"]


current_execution: ContextVar[Execution | None] = ContextVar(
    "advisor_execution", default=None
)
current_step: ContextVar[str] = ContextVar("advisor_provider_step", default="")


@contextmanager
def provider_step(name: str) -> Iterator[None]:
    token = current_step.set(name)
    try:
        yield
    finally:
        current_step.reset(token)


async def checkpoint(
    state: dict[str, Any], *, provider_result: bool | None = None
) -> None:
    execution = current_execution.get()
    if execution is not None:
        await execution.checkpoint(state, provider_result=provider_result)


def dispatched_question(question: str) -> str:
    execution = current_execution.get()
    return (
        str(execution.state.get("provider_question", question))
        if execution
        else question
    )
