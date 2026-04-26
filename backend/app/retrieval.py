from __future__ import annotations

import sqlite3
from dataclasses import dataclass
from pathlib import Path

try:
    import faiss  # type: ignore
except Exception:  # pragma: no cover
    faiss = None


@dataclass(frozen=True)
class RetrievedCandidate:
    answer: str
    clue: str
    score: float


class CandidateStore:
    def __init__(self, db_path: Path) -> None:
        self.db_path = db_path
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._ensure_schema()
        self._faiss_index = None
        self._faiss_answers: list[str] = []

    def _connect(self) -> sqlite3.Connection:
        return sqlite3.connect(self.db_path)

    def _ensure_schema(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS clues (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    clue_text TEXT NOT NULL,
                    answer TEXT NOT NULL
                )
                """
            )
            conn.commit()

    def seed(self, rows: list[tuple[str, str]]) -> None:
        with self._connect() as conn:
            conn.executemany("INSERT INTO clues (clue_text, answer) VALUES (?, ?)", rows)
            conn.commit()
        self._rebuild_faiss_index()

    def _text_embedding(self, text: str) -> list[float]:
        normalized = text.lower()
        return [
            float(len(normalized)),
            float(sum(ord(char) for char in normalized) % 997),
            float(sum(1 for char in normalized if char in "aeiou")),
            float(sum(1 for char in normalized if char.isalpha())),
        ]

    def _rebuild_faiss_index(self) -> None:
        if faiss is None:
            self._faiss_index = None
            self._faiss_answers = []
            return
        with self._connect() as conn:
            rows = conn.execute("SELECT clue_text, answer FROM clues").fetchall()
        if not rows:
            self._faiss_index = None
            self._faiss_answers = []
            return
        vectors = [self._text_embedding(clue) for clue, _answer in rows]
        self._faiss_answers = [answer for _clue, answer in rows]
        index = faiss.IndexFlatL2(len(vectors[0]))
        import numpy as np  # local import to keep optional dependency constrained

        index.add(np.array(vectors, dtype="float32"))
        self._faiss_index = index

    def sqlite_lookup(self, clue_text: str, limit: int = 10) -> list[RetrievedCandidate]:
        query = f"%{clue_text.lower()}%"
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT clue_text, answer
                FROM clues
                WHERE LOWER(clue_text) LIKE ?
                LIMIT ?
                """,
                (query, limit),
            ).fetchall()
        if rows:
            return [RetrievedCandidate(answer=answer.upper(), clue=clue, score=0.9) for clue, answer in rows]
        with self._connect() as conn:
            fallback_rows = conn.execute(
                "SELECT clue_text, answer FROM clues ORDER BY id DESC LIMIT ?",
                (limit,),
            ).fetchall()
        return [RetrievedCandidate(answer=answer.upper(), clue=clue, score=0.4) for clue, answer in fallback_rows]

    def faiss_lookup(self, clue_text: str, limit: int = 5) -> list[RetrievedCandidate]:
        if self._faiss_index is None or faiss is None:
            return []
        import numpy as np  # local import to keep optional dependency constrained

        query_vector = np.array([self._text_embedding(clue_text)], dtype="float32")
        distances, indices = self._faiss_index.search(query_vector, limit)
        output: list[RetrievedCandidate] = []
        for rank, index in enumerate(indices[0].tolist()):
            if index < 0 or index >= len(self._faiss_answers):
                continue
            confidence = max(0.0, 1.0 - (distances[0][rank] / 2000.0))
            output.append(
                RetrievedCandidate(
                    answer=self._faiss_answers[index].upper(),
                    clue=clue_text,
                    score=confidence,
                )
            )
        return output
