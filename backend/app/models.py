from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

Direction = Literal["across", "down"]
ClueStatus = Literal["unsolved", "partial", "solved"]


class Cell(BaseModel):
    row: int
    col: int
    isBlack: bool
    letter: str | None = None
    number: int | None = None


class CellRef(BaseModel):
    row: int
    col: int


class Clue(BaseModel):
    id: str
    number: int
    text: str
    length: int
    pattern: str
    direction: Direction
    cells: list[CellRef] = Field(default_factory=list)


class Puzzle(BaseModel):
    puzzleId: str | None = None
    title: str | None = None
    dimensions: dict[str, int]
    cells: list[Cell]
    clues: list[Clue]


class SolveRequest(BaseModel):
    puzzle: Puzzle
    selectedClueId: str | None = None


class Candidate(BaseModel):
    answer: str
    confidence: float
    explanation: str | None = None
    rejected: bool = False


class CandidateFoundEvent(BaseModel):
    type: Literal["candidate_found"] = "candidate_found"
    sequence: int
    clue_id: str
    answer: str
    confidence: float
    explanation: str | None = None


class AnswerCommittedEvent(BaseModel):
    type: Literal["answer_committed"] = "answer_committed"
    sequence: int
    clue_id: str
    answer: str
    confidence: float
    explanation: str | None = None


class GridUpdateCell(BaseModel):
    row: int
    col: int
    letter: str


class GridUpdatedEvent(BaseModel):
    type: Literal["grid_updated"] = "grid_updated"
    sequence: int
    clue_id: str | None = None
    cells: list[GridUpdateCell]


class SolveCompleteEvent(BaseModel):
    type: Literal["solve_complete"] = "solve_complete"
    sequence: int


class SolveErrorEvent(BaseModel):
    type: Literal["solve_error"] = "solve_error"
    sequence: int
    message: str


SolverEvent = CandidateFoundEvent | AnswerCommittedEvent | GridUpdatedEvent | SolveCompleteEvent | SolveErrorEvent
