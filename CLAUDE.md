# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

CrossClue is a Chrome Manifest V3 extension + FastAPI backend for solving NYT-style crosswords. The extension opens a side panel, scans the active NYT crossword tab via a content script, and streams solver results from the backend.

**Core constraint:** The deterministic constraint solver is the source of truth. LLMs are not the solver.

## Commands

### Frontend

```bash
cd frontend
npm install
npm test           # run all vitest tests once
npm run test:watch # vitest in watch mode
npm run build      # full extension build → frontend/dist/extension
npm run build:panel   # vite panel bundle only (dist/panel/)
npm run build:extension  # panel + copy extension files
```

Run a single test file:
```bash
cd frontend
npx vitest run src/extension/parser.test.ts
```

### Backend

```bash
cd backend
python3 -m pip install -e '.[dev]'          # core + dev deps
python3 -m pip install -e '.[dev,retrieval]' # include faiss-cpu
pytest -q                                    # run all tests
pytest tests/test_solver.py                  # single test file
uvicorn app.main:app --reload               # dev server on :8000
```

### Load Extension in Chrome

1. `cd frontend && npm run build`
2. `chrome://extensions` → Developer Mode → Load unpacked → select `frontend/dist/extension`

## Architecture

### Repository Layout

```
frontend/          React + TypeScript side panel + Chrome extension scripts
  extension/         manifest.json (Manifest V3)
  src/
    extension/       content.ts, background.ts, parser.ts, messages.ts
    panel/           SidePanelApp.tsx, state.ts (reducer), extensionApi.ts
    test/            vitest setup
  scripts/           build-extension.mjs (copies assets post-vite)
backend/           FastAPI SSE server
  app/
    main.py          FastAPI app, /health + /solve/stream endpoints
    solver.py        Deterministic solver (pattern matching + crossing constraints)
    retrieval.py     CandidateStore — SQLite LIKE lookup + optional FAISS vector search
    models.py        Pydantic models for SolveRequest and all SolverEvent types
  data/              clues.sqlite (auto-created; seeded on startup)
  tests/             pytest tests for solver, retrieval, API
shared/
  contracts.ts       TypeScript types shared by panel and extension
    (Cell, Clue, Puzzle, SolverEvent, SolveRequest, ClueStatus, Candidate)
docs/
  PRD.md, FRONTEND_SPECS.md, CURRENT_STATE.md
frontend-claude/   Alternative UI prototype (JSX/HTML, not the active extension)
```

### Message Flow

```
Side panel (SidePanelApp.tsx)
  → chrome.runtime.sendMessage("scan_puzzle")
  → background.ts receives, forwards to content.ts via tabs.sendMessage
  → content.ts runs parser.ts against the NYT DOM
  → result bubbles back to panel as "scan_result" / "scan_error"

Side panel (solve button)
  → chrome.runtime.sendMessage("solve_stream", { puzzle, selectedClueId })
  → background.ts opens SSE connection to POST /solve/stream
  → FastAPI streams SolverEvent JSON objects
  → background relays each as "solve_event" messages to the panel
  → panelReducer in state.ts processes events in sequence order
```

### Solver Pipeline (backend)

`solve_puzzle()` in `solver.py` iterates clues in order:
1. Derives current letter pattern from mutable grid state
2. Merges SQLite LIKE hits + FAISS vector hits into a candidate pool
3. Filters candidates to those matching the pattern
4. Ranks by base score + pattern bonus + length bonus (capped at 0.99)
5. Commits best candidate, updates mutable grid, yields 3 events per clue: `candidate_found` → `grid_updated` → `answer_committed`
6. Yields `solve_complete` at the end

FAISS is an optional dependency (`retrieval` extra). When not installed, `faiss_lookup()` returns an empty list and the solver falls back to SQLite only.

### Frontend State (panel/state.ts)

`panelReducer` is a pure Redux-style reducer. State machine transitions:
`idle → scanning → ready → solving → complete/error`

Events are deduplicated by `sequence` number. The `recentCells` set tracks which cells were updated by the last `grid_updated` event for highlight animations.

### Parser (extension/parser.ts)

Two parse paths:
- **Mock DOM format**: `data-crossclue-*` attributes on grid/clue elements (used in tests)
- **NYT fallback**: SVG/text heuristics for live NYT pages

Active known issue: the NYT fallback still fails on some live page configurations. See `docs/CURRENT_STATE.md` for current status and P0 next steps.

### Type Contract (shared/contracts.ts)

This file is the canonical definition of `Puzzle`, `Cell`, `Clue`, `SolverEvent`, and `SolveRequest`. Both the extension panel and the backend Pydantic models (`app/models.py`) must stay in sync with it.

## Key Files

- `shared/contracts.ts` — single source of truth for all data shapes
- `frontend/src/extension/parser.ts` — DOM extraction; most fragile piece
- `frontend/src/panel/state.ts` — reducer; all UI state logic
- `backend/app/solver.py` — deterministic solving loop
- `backend/app/retrieval.py` — SQLite + FAISS candidate lookup
- `frontend/extension/manifest.json` — extension entry points and permissions
