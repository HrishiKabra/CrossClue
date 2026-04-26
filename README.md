# CrossClue

CrossClue is a Chrome side panel + FastAPI backend that helps users solve NYT-style crosswords with a deterministic, constraint-aware solver and streaming UI updates.

## Repository Layout

- `frontend/`: React + TypeScript side panel app, content parser, extension messaging layer.
- `backend/`: FastAPI app with SSE solve stream, deterministic solver, SQLite/FAISS retrieval layer.
- `shared/`: Shared TypeScript contracts used by extension UI and message flow.
- `docs/`: PRD and frontend specs.

## MVP Capabilities Implemented

- Side panel UI with:
  - scan and solve controls
  - reconstructed crossword grid
  - across/down clue lists with solved/partial/unsolved indicators
  - clue detail panel with hint levels and copy-answer action
- Parser module that extracts visible puzzle data from DOM-marked grid and clues.
- Extension flow wiring:
  - side panel -> background -> content script for scan
  - side panel -> background -> backend SSE for solve stream
- Backend solving pipeline:
  - deterministic pattern + length + crossing-aware solving
  - SQLite candidate retrieval
  - FAISS lookup hook (optional dependency)
  - streaming events (`candidate_found`, `grid_updated`, `answer_committed`, `solve_complete`)
- Tests for parser, reducer/UI state, solver, and API.

## Local Setup

### Frontend + Extension Package

```bash
cd frontend
npm install
npm test
npm run build
```

### Backend

```bash
cd backend
python3 -m pip install -e '.[dev]'
pytest -q
uvicorn app.main:app --reload
```

Backend default address: `http://127.0.0.1:8000`.

## Load In Chrome

1. Run:

```bash
cd frontend
npm run build
```

2. Open `chrome://extensions`, enable Developer Mode, click **Load unpacked**.
3. Select:

`frontend/dist/extension`

Source manifest remains at `frontend/extension/manifest.json`.

## Core Constraint

```text
LLM ≠ solver
Constraint solver = source of truth
```

## Testing Summary

- Frontend: `vitest` reducer/parser/component tests
- Backend: `pytest` solver + SSE endpoint tests

All tests currently pass.