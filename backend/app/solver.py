from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable

from .models import (
    AnswerCommittedEvent,
    CandidateFoundEvent,
    Cell,
    Clue,
    GridUpdateCell,
    GridUpdatedEvent,
    Puzzle,
    SolveCompleteEvent,
    SolveErrorEvent,
    SolverEvent,
)
from .retrieval import CandidateStore, RetrievedCandidate


@dataclass
class SolverContext:
    puzzle: Puzzle
    store: CandidateStore


def pattern_matches(answer: str, pattern: str) -> bool:
    if len(answer) != len(pattern):
        return False
    for guess_char, pattern_char in zip(answer.upper(), pattern.upper(), strict=True):
        if pattern_char == "_":
            continue
        if guess_char != pattern_char:
            return False
    return True


def clue_pattern_from_grid(clue: Clue, cells: list[Cell]) -> str:
    lookup = {(cell.row, cell.col): cell for cell in cells}
    output = []
    for ref in clue.cells:
        cell = lookup.get((ref.row, ref.col))
        output.append(cell.letter.upper() if cell and cell.letter else "_")
    return "".join(output)


def candidate_rank(clue: Clue, candidate: RetrievedCandidate, dynamic_pattern: str) -> float:
    base = candidate.score
    if pattern_matches(candidate.answer, dynamic_pattern):
        base += 0.4
    if len(candidate.answer) == clue.length:
        base += 0.2
    return min(base, 0.99)


def candidate_pool(clue: Clue, context: SolverContext, dynamic_pattern: str) -> list[RetrievedCandidate]:
    sql_hits = context.store.sqlite_lookup(clue.text, limit=8)
    faiss_hits = context.store.faiss_lookup(clue.text, limit=4)
    merged = {entry.answer: entry for entry in sql_hits}
    for entry in faiss_hits:
        previous = merged.get(entry.answer)
        if previous is None or entry.score > previous.score:
            merged[entry.answer] = entry
    return [item for item in merged.values() if pattern_matches(item.answer, dynamic_pattern)]


def _grid_updates_for_answer(clue: Clue, answer: str) -> list[GridUpdateCell]:
    updates: list[GridUpdateCell] = []
    for index, ref in enumerate(clue.cells):
        updates.append(GridUpdateCell(row=ref.row, col=ref.col, letter=answer[index]))
    return updates


def solve_puzzle(context: SolverContext, selected_clue_id: str | None = None) -> Iterable[SolverEvent]:
    sequence = 0
    clues: list[Clue] = context.puzzle.clues
    if selected_clue_id:
        filtered = [clue for clue in clues if clue.id == selected_clue_id]
        clues = filtered or clues

    mutable_cells = [cell.model_copy(deep=True) for cell in context.puzzle.cells]
    for clue in clues:
        dynamic_pattern = clue_pattern_from_grid(clue, mutable_cells)
        candidates = sorted(
            candidate_pool(clue, context, dynamic_pattern),
            key=lambda entry: candidate_rank(clue, entry, dynamic_pattern),
            reverse=True,
        )
        if not candidates:
            sequence += 1
            yield SolveErrorEvent(
                sequence=sequence,
                message=f"No candidate found for clue {clue.id}",
            )
            continue

        best = candidates[0]
        sequence += 1
        yield CandidateFoundEvent(
            sequence=sequence,
            clue_id=clue.id,
            answer=best.answer,
            confidence=candidate_rank(clue, best, dynamic_pattern),
            explanation=f"Pattern {dynamic_pattern} and clue context favor {best.answer}.",
        )

        for ref, letter in zip(clue.cells, best.answer, strict=True):
            for cell in mutable_cells:
                if cell.row == ref.row and cell.col == ref.col:
                    cell.letter = letter
                    break

        sequence += 1
        updates = _grid_updates_for_answer(clue, best.answer)
        yield GridUpdatedEvent(sequence=sequence, clue_id=clue.id, cells=updates)

        sequence += 1
        yield AnswerCommittedEvent(
            sequence=sequence,
            clue_id=clue.id,
            answer=best.answer,
            confidence=candidate_rank(clue, best, dynamic_pattern),
            explanation=f"Committed {best.answer} after deterministic pattern filtering.",
        )

    sequence += 1
    yield SolveCompleteEvent(sequence=sequence)
