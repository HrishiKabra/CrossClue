from pathlib import Path

from app.retrieval import CandidateStore


def test_sqlite_lookup_prefers_matching_clues(tmp_path: Path) -> None:
    store = CandidateStore(tmp_path / "retrieval.sqlite")
    store.seed([("French farewell", "adieu"), ("Pasta shape", "orzo")])
    results = store.sqlite_lookup("French farewell")
    assert results
    assert results[0].answer == "ADIEU"


def test_fallback_lookup_returns_recent_rows_when_no_match(tmp_path: Path) -> None:
    store = CandidateStore(tmp_path / "retrieval.sqlite")
    store.seed([("French farewell", "adieu"), ("Pasta shape", "orzo")])
    results = store.sqlite_lookup("No matching clue")
    assert results
    assert {item.answer for item in results} == {"ADIEU", "ORZO"}
