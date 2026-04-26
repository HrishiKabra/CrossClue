# CrossClue Current State

Last updated: 2026-04-25

## Project Status

CrossClue is in an MVP-but-debugging phase:

- Core architecture is in place (Chrome extension + side panel UI + FastAPI backend).
- Frontend and backend unit tests are passing locally.
- Extension packaging is working (`frontend/dist/extension` is loadable in Chrome).
- Main blocker is real NYT scan reliability on live pages.

## What Is Implemented

### Frontend / Extension

- Side panel UI with:
  - Header and actions (`Scan Puzzle`, `Solve`)
  - Controls (`Hint Mode`, `Solve Speed`)
  - Grid rendering
  - Across/Down clue list
  - Clue detail panel (pattern, hints, candidates, copy answer)
- State reducer with ordered stream event handling (`sequence`).
- Extension messaging flow:
  - Panel -> Background -> Content Script for scan
  - Panel -> Background -> Backend SSE for solve stream
- Build pipeline that outputs a loadable unpacked extension at:
  - `frontend/dist/extension`

### Parser

- Supports internal mock DOM format (`data-crossclue-*`).
- Added NYT-oriented fallback parsing from SVG/text structures.
- Added iframe-aware scanning attempts and frame-level response aggregation.

### Backend

- FastAPI endpoints:
  - `GET /health`
  - `POST /solve/stream` (SSE)
- Deterministic solver pipeline:
  - candidate retrieval
  - pattern/length/crossing filtering
  - ranked candidate commit
  - progressive events (`candidate_found`, `grid_updated`, `answer_committed`, `solve_complete`)
- SQLite clue seed + FAISS hook path.

## Known Bugs / Active Issues

## 1) NYT scan still failing on some live pages

Observed error:

- `State: error · Error: Crossword grid not found in visible DOM`

Status:

- Multiple parser hardening changes were added, but scan is still failing in at least one live NYT page configuration.
- This indicates NYT DOM shape/frame context differs from currently handled selectors/heuristics.

Likely root causes:

- Grid rendered in a frame/document context not being parsed as expected.
- Current fallback SVG parsing heuristics not matching NYT production markup variant.
- Clue/list selectors too generic or missing NYT-specific anchors.

## 2) Real-world parser diagnostics are still insufficient

- We now include more scan diagnostics, but we still need explicit per-frame parse traces in one place (not just final error text).
- We need deterministic logging of which frame/document was parsed and why each parse path failed.

## 3) End-to-end solve reliability depends on scan success

- Backend solve path and stream are test-verified, but practical UX remains blocked until scan reconstruction is stable on real NYT pages.

## What Is Working Reliably Right Now

- Extension loads from `frontend/dist/extension`.
- Side panel renders.
- Backend boots and responds.
- Local mocked scan/solve behavior works.
- Automated test suites pass for current parser/solver test fixtures.

## Immediate Next Steps (Priority Order)

## P0 - Unblock real NYT scan

1. Add explicit parser instrumentation in content script:
   - frame URL
   - top-vs-frame indicator
   - counts for `svg`, `rect`, `text`, known clue containers
   - selected parse branch and failure reason
2. Add a temporary in-panel debug section for latest scan diagnostics.
3. Inspect live NYT DOM with DevTools and lock stable selectors for:
   - grid container
   - cell nodes / black cell detection
   - clue numbering and clue text blocks
4. Update parser with NYT-specific adapters (avoid over-generic parsing first).
5. Add regression fixture(s) mirroring captured NYT DOM snippets.

## P1 - Validate full user flow after scan fix

1. Verify:
   - scan -> reconstructed grid/clues
   - clue click -> highlight
   - solve stream -> progressive UI updates
2. Confirm manual answer copy UX.
3. Add at least one integration test for panel-background-content scan message flow.

## P2 - Quality / hardening

1. Parser resilience across:
   - daily vs mini
   - partially filled puzzles
   - active clue state changes
2. Accessibility pass:
   - keyboard navigation
   - focus states
   - reduced-motion behavior
3. Performance pass against PRD targets.

## Suggested Working Command Set

From `frontend/`:

```bash
npm test
npm run build
```

From `backend/`:

```bash
pytest -q
uvicorn app.main:app --reload
```

Load extension from:

- `frontend/dist/extension`

## Notes for Next Contributor

- Do not rely on tests alone for parser confidence; test directly against live NYT page DOM.
- Keep deterministic solver as source of truth (`LLM != solver`).
- Prefer small parser adapters with explicit selectors over broad heuristics whenever possible.
