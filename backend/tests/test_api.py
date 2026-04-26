import json

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_stream_endpoint() -> None:
    payload = {
        "puzzle": {
            "dimensions": {"rows": 1, "cols": 5},
            "cells": [
                {"row": 0, "col": 0, "isBlack": False, "letter": "A", "number": 1},
                {"row": 0, "col": 1, "isBlack": False, "letter": None},
                {"row": 0, "col": 2, "isBlack": False, "letter": "I"},
                {"row": 0, "col": 3, "isBlack": False, "letter": None},
                {"row": 0, "col": 4, "isBlack": False, "letter": "U"},
            ],
            "clues": [
                {
                    "id": "1A",
                    "number": 1,
                    "text": "French farewell",
                    "length": 5,
                    "pattern": "A_I_U",
                    "direction": "across",
                    "cells": [
                        {"row": 0, "col": 0},
                        {"row": 0, "col": 1},
                        {"row": 0, "col": 2},
                        {"row": 0, "col": 3},
                        {"row": 0, "col": 4},
                    ],
                }
            ],
        }
    }
    with client.stream("POST", "/solve/stream", json=payload) as response:
        assert response.status_code == 200
        lines = [line for line in response.iter_lines() if line.startswith("data: ")]
    assert lines
    decoded = [json.loads(line.replace("data: ", "")) for line in lines]
    assert any(item["type"] == "answer_committed" for item in decoded)
