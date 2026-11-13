"""Focused regressions for attempt ownership, receipt recovery, and synthesis freshness."""

import asyncio
from pathlib import Path
from threading import Event
from unittest.mock import AsyncMock

import httpx
import pytest

from lib.engine.config import Settings
from lib.engine.execution import (
    Execution,
    RunStopped,
    current_execution,
    dispatched_receipt_count,
    pending_receipts,
    provider_step,
)
from lib.engine.llm_client import LLMClient
from lib.services.query_service import query_experts
from lib.services.roundtable_service import retry_roundtable
from lib.services.run_service import RunManager
from lib.storage.workspace_store import WorkspaceStore


@pytest.fixture(autouse=True)
def local_test_settings(monkeypatch):
    settings = Settings(
        "fictional", "https://provider.test/completions", "fictional", 8123, False
    )
    for module in (
        "lib.engine.llm_client",
        "lib.services.roundtable_service",
        "lib.services.run_service",
    ):
        monkeypatch.setattr(f"{module}.get_settings", lambda: settings)


@pytest.mark.asyncio
async def test_concurrent_resumes_claim_one_attempt_even_if_it_fails_quickly(
    tmp_path: Path, monkeypatch
):
    workspace = WorkspaceStore(tmp_path)
    manager = RunManager(workspace)
    record = await manager.create(
        {"query": "Fictional", "roles": ["agriculture"], "result_type": "query"},
        AsyncMock(
            return_value={"responses": [{"role": "agriculture", "error": "failed"}]}
        ),
        background=False,
    )
    run_id = record["id"]
    queued_write = Event()
    release_write = Event()
    put = workspace.put

    def hold_queued_write(kind, key, value, **kwargs):
        if value.get("status") == "queued":
            queued_write.set()
            assert release_write.wait(5)
        return put(kind, key, value, **kwargs)

    get = manager.get
    observed = []
    second_reading = asyncio.Event()
    allow_second_read = asyncio.Event()

    async def observe_get(key):
        observed.append(key)
        if len(observed) == 2:
            second_reading.set()
            await allow_second_read.wait()
        return await get(key)

    monkeypatch.setattr(workspace, "put", hold_queued_write)
    monkeypatch.setattr(manager, "get", observe_get)
    second_started = asyncio.Event()
    executor = AsyncMock(
        return_value={"responses": [{"role": "agriculture", "error": "Still failed"}]}
    )

    async def second_resume():
        second_started.set()
        return await manager.resume(run_id, executor)

    resumes = [asyncio.create_task(manager.resume(run_id, executor))]
    try:
        assert await asyncio.to_thread(queued_write.wait, 5)
        resumes.append(asyncio.create_task(second_resume()))
        await asyncio.wait_for(second_started.wait(), 5)
        assert observed == [run_id]
        release_write.set()
        await resumes[0]
        await asyncio.wait_for(second_reading.wait(), 5)
        await asyncio.gather(*list(manager.tasks.values()))
        allow_second_read.set()
        duplicate = await resumes[1]
        await asyncio.gather(*list(manager.tasks.values()))
        executor.assert_awaited_once()
        assert duplicate["status"] == "partial" and duplicate["attempts"] == 2
    finally:
        release_write.set()
        allow_second_read.set()
        await asyncio.gather(*resumes, return_exceptions=True)
        await manager.close()


@pytest.mark.asyncio
async def test_completed_write_is_not_reported_as_interrupted(tmp_path: Path, monkeypatch):
    workspace = WorkspaceStore(tmp_path)
    manager = RunManager(workspace)
    snapshots = iter(
        [
            {"id": "one", "status": "running", "state": {}},
            {"id": "one", "status": "complete", "state": {}},
        ]
    )
    monkeypatch.setattr(workspace, "get", lambda *args: next(snapshots))
    assert (await manager.get("one"))["status"] == "complete"


@pytest.mark.asyncio
async def test_returned_answer_requires_ack_until_accepted_in_checkpoint(
    tmp_path: Path, monkeypatch
):
    client = LLMClient()
    client._client = httpx.AsyncClient(
        transport=httpx.MockTransport(
            lambda request: httpx.Response(
                200,
                json={"choices": [{"message": {"content": "Fictional answer"}}]},
            )
        )
    )
    monkeypatch.setattr("lib.experts.base.get_llm_client", lambda: client)
    workspace = WorkspaceStore(tmp_path)
    manager = RunManager(workspace)
    reopened = RunManager(workspace)
    returned = asyncio.Event()

    async def interrupt_before_slot_checkpoint(state):
        with provider_step("query/agriculture"):
            answer = await client.generate("Question", "Instructions")
            assert answer == "Fictional answer"
            returned.set()
            await asyncio.Event().wait()

    async def retry_query(state):
        return await query_experts(state["query"], state["roles"])

    try:
        record = await manager.create(
            {"query": "Fictional", "roles": ["agriculture"], "result_type": "query"},
            interrupt_before_slot_checkpoint,
        )
        await asyncio.wait_for(returned.wait(), 5)
        await manager.close()
        interrupted = await reopened.get(record["id"])
        assert interrupted["status"] == "interrupted" and interrupted["ambiguous"]
        (receipt,) = interrupted["state"]["execution_receipts"]
        assert receipt["status"] == "returned_uncheckpointed"
        assert receipt["step"] == "query/agriculture" and receipt["attempt"] == 1
        with pytest.raises(ValueError, match="Acknowledge"):
            await reopened.resume(record["id"], retry_query)
        await reopened.resume(record["id"], retry_query, acknowledge=True)
        await asyncio.gather(*list(reopened.tasks.values()))
        completed = await reopened.get(record["id"])
        earlier, accepted = completed["state"]["execution_receipts"]
        assert completed["status"] == "complete" and not completed["ambiguous"]
        assert earlier["acknowledged_from"] == "returned_uncheckpointed"
        assert earlier["status"] == "ambiguous_acknowledged"
        assert accepted["status"] == "accepted" and accepted["attempt"] == 2
        assert completed["state"]["responses"][0]["response"] == "Fictional answer"
    finally:
        await manager.close()
        await reopened.close()
        await client.close()


@pytest.mark.asyncio
async def test_interrupted_recovery_retains_stale_synthesis_until_refresh(
    tmp_path: Path, monkeypatch
):
    workspace = WorkspaceStore(tmp_path)
    manager = RunManager(workspace)
    reopened = RunManager(workspace)
    provider = AsyncMock()
    provider.generate.return_value = "Recovered climate contribution"
    monkeypatch.setattr("lib.experts.base.get_llm_client", lambda: provider)
    entered_synthesis = asyncio.Event()

    async def stop_during_synthesis(*args, **kwargs):
        entered_synthesis.set()
        await asyncio.Event().wait()

    monkeypatch.setattr(
        "lib.services.roundtable_service._generate_consensus", stop_during_synthesis
    )
    initial = {
        "query": "Fictional roundtable",
        "result_type": "roundtable",
        "rounds": 1,
        "roles": ["agriculture", "climate"],
        "transcript": [
            {"text": "Kept contribution", "status": "success"},
            {"text": "", "status": "pending"},
        ],
        "final_answer": "Old synthesis from one contribution",
    }
    try:
        record = await manager.create(initial, retry_roundtable)
        await asyncio.wait_for(entered_synthesis.wait(), 5)
        await manager.close()
        checkpoint = await reopened.get(record["id"])
        assert checkpoint["status"] == "interrupted"
        assert checkpoint["state"]["synthesis_stale"] is True
        assert checkpoint["state"]["final_answer"] == initial["final_answer"]
        assert [turn["status"] for turn in checkpoint["state"]["transcript"]] == [
            "success",
            "success",
        ]

        synthesize = AsyncMock(return_value=("Fresh synthesis", None))
        monkeypatch.setattr(
            "lib.services.roundtable_service._generate_consensus", synthesize
        )
        await reopened.resume(record["id"], retry_roundtable)
        await asyncio.gather(*list(reopened.tasks.values()))
        result = await reopened.get(record["id"])
        assert result["status"] == "complete"
        assert result["state"]["final_answer"] == "Fresh synthesis"
        assert result["state"]["synthesis_stale"] is False
        assert len(result["state"]["synthesis_input_sha256"]) == 64
        synthesize.assert_awaited_once()
        provider.generate.assert_awaited_once()
    finally:
        await manager.close()
        await reopened.close()


@pytest.mark.asyncio
async def test_cancelled_checkpoint_cannot_overtake_final_write():
    writing = asyncio.Event()
    release_write = asyncio.Event()
    commits = []

    async def persist(state):
        if state["status"] == "running":
            writing.set()
            await release_write.wait()
        commits.append(state["status"])

    execution = Execution({}, persist)
    previous = asyncio.create_task(execution.checkpoint({"status": "running"}))
    await asyncio.wait_for(writing.wait(), 5)
    previous.cancel()
    final = asyncio.create_task(execution.checkpoint({"status": "interrupted"}))
    release_write.set()
    cancelled, persisted = await asyncio.gather(previous, final, return_exceptions=True)
    assert isinstance(cancelled, asyncio.CancelledError)
    assert persisted is None
    assert commits == ["running", "interrupted"]
    assert execution.state["status"] == "interrupted"


def test_legacy_return_without_matching_output_is_uncertain_only_after_interruption():
    receipt = {"status": "returned", "http_status": 200, "finish_reason": "stop"}
    state = {
        "result_type": "query",
        "roles": ["agriculture", "climate"],
        "execution_receipts": [receipt, {"status": []}],
    }
    assert pending_receipts(state) == []
    assert pending_receipts(state, interrupted=True) == [receipt]
    state["responses"] = [{"role": "agriculture", "response": "Kept answer"}]
    assert pending_receipts(state, interrupted=True) == []


@pytest.mark.asyncio
async def test_pause_during_preflight_checkpoint_prevents_dispatch():
    snapshots = []

    async def persist(state):
        snapshots.append(state)
        if state["execution_receipts"][0]["status"] == "in_flight":
            execution.paused = True

    def reject_send(request):
        pytest.fail("Pause should prevent this provider request")

    execution = Execution({}, persist, max_calls=1)
    client = LLMClient()
    client._client = httpx.AsyncClient(transport=httpx.MockTransport(reject_send))
    token = current_execution.set(execution)
    try:
        with pytest.raises(RunStopped, match="Paused"):
            await client.generate("Fictional question", "Instructions")
    finally:
        current_execution.reset(token)
        await client.close()
    assert snapshots[0]["execution_receipts"][0]["status"] == "in_flight"
    assert snapshots[-1]["execution_receipts"][0]["status"] == "not_dispatched"
    assert pending_receipts(snapshots[-1], interrupted=True) == []
    assert dispatched_receipt_count(snapshots[-1]["execution_receipts"]) == 0
    execution.paused = False
    execution.before_call()  # The last allowed slot remains available on Resume.
