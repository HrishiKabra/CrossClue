from pathlib import Path

from app.models import Cell, CellRef, Clue, Puzzle
from app.retrieval import CandidateStore
from app.solver import SolverContext, pattern_matches, solve_puzzle


def test_pattern_matches_handles_known_letters() -> None:
    assert pattern_matches("ADIEU", "A_I_U")
    assert not pattern_matches("ADIOS", "A_I_U")


def test_solver_emits_committed_answer_for_known_clue(tmp_path: Path) -> None:
    store = CandidateStore(tmp_path / "test.sqlite")
    store.seed([("French farewell", "adieu"), ("French farewell", "adios")])
    puzzle = Puzzle(
        dimensions={"rows": 1, "cols": 5},
        cells=[
            Cell(row=0, col=0, isBlack=False, letter="A", number=1),
            Cell(row=0, col=1, isBlack=False, letter=None),
            Cell(row=0, col=2, isBlack=False, letter="I"),
            Cell(row=0, col=3, isBlack=False, letter=None),
            Cell(row=0, col=4, isBlack=False, letter="U"),
        ],
        clues=[
            Clue(
                id="1A",
                number=1,
                text="French farewell",
                length=5,
                pattern="A_I_U",
                direction="across",
                cells=[
                    CellRef(row=0, col=0),
                    CellRef(row=0, col=1),
                    CellRef(row=0, col=2),
                    CellRef(row=0, col=3),
                    CellRef(row=0, col=4),
                ],
            )
        ],
    )
    events = list(solve_puzzle(SolverContext(puzzle=puzzle, store=store), selected_clue_id=None))
    assert any(event.type == "answer_committed" and event.answer == "ADIEU" for event in events)
    assert events[-1].type == "solve_complete"
