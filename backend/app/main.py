from __future__ import annotations

import json
from pathlib import Path

from fastapi import FastAPI
from sse_starlette.sse import EventSourceResponse

from .models import SolveRequest
from .retrieval import CandidateStore
from .solver import SolverContext, solve_puzzle

app = FastAPI(title="CrossClue Backend")

store = CandidateStore(Path(__file__).resolve().parent.parent / "data" / "clues.sqlite")
store.seed(
    [
        ("French farewell", "adieu"),
        ("Goodbye in French", "adieu"),
        ("Opposite of in", "out"),
        ("Brief agreement", "yep"),
        ("Pasta shape", "orzo"),
    ]
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/solve/stream")
async def solve_stream(payload: SolveRequest) -> EventSourceResponse:
    context = SolverContext(puzzle=payload.puzzle, store=store)

    async def event_generator():
        for event in solve_puzzle(context, payload.selectedClueId):
            yield {"event": event.type, "data": json.dumps(event.model_dump())}

    return EventSourceResponse(event_generator())
