# NYT Crossword Parsing — Reliable Extraction Design

## Goal

Make puzzle scanning reliable on live NYT crossword pages through a three-layer extraction strategy: MAIN-world JS extraction as the primary path, improved DOM parsing as fallback, and an interactive manual input UI as last resort.

## Architecture

Three layers run in sequence on every "Scan Puzzle" press. Each layer hands off to the next only on failure. The result of any successful layer flows into the existing `scan_completed` reducer action — no new state machine states are needed.

```
Scan request
  → Layer 1: MAIN world extractor  (extractor.ts)
      ↓ failure / timeout
  → Layer 2: Enhanced DOM parser   (parser.ts)
      ↓ failure
  → Layer 3: Manual input UI       (ManualInputView.tsx)
```

**Tech stack:** TypeScript, Chrome MV3, React, Vitest. No new backend dependencies. No vision API calls. Zero incremental cost for normal operation.

---

## File Map

| Action | Path |
|--------|------|
| Create | `frontend/src/extension/extractor.ts` |
| Modify | `frontend/src/extension/content.ts` |
| Modify | `frontend/src/extension/parser.ts` |
| Modify | `frontend/extension/manifest.json` |
| Create | `frontend/src/panel/ManualInputView.tsx` |
| Create | `frontend/src/panel/GridBuilder.tsx` |
| Create | `frontend/src/panel/CluesPaste.tsx` |
| Modify | `frontend/src/panel/SidePanelApp.tsx` |
| Create | `frontend/src/extension/extractor.test.ts` |
| Create | `frontend/src/panel/ManualInputView.test.tsx` |
| Create | `frontend/src/panel/GridBuilder.test.tsx` |
| Create | `frontend/src/panel/CluesPaste.test.tsx` |

---

## Layer 1: MAIN World Extractor

### Why MAIN world

The isolated content script cannot read `window` variables or React fiber state — it only sees the DOM. A `"world": "MAIN"` content script runs in the page's JavaScript context and can read all window globals and internal React state. For a trusted site like NYT, the isolation trade-off is negligible.

### extractor.ts

A new content script registered in the manifest with `"world": "MAIN"`. It listens for a `crossclue-scan` CustomEvent from the isolated world, runs extraction, and dispatches the result back as `crossclue-extracted`.

**Extraction order (tries each in sequence, stops on first success):**

1. **Embedded JSON tags** — `document.querySelectorAll('script[type="application/json"]')`. Parse each. Accept if parsed object contains a `body.board` key (NYT SSR hydration format).

2. **Window globals** — check `window.gamePageData`, `window.__PRELOADED_STATE__`, `window.pzPageData` in that order. Accept the first that contains a `body.board` or `body.clues` key.

3. **React fiber walk** — find `document.querySelector('svg')` (the grid SVG). Read the `__reactFiber$...` property (key prefix is stable, suffix is a random hash discovered at runtime via `Object.keys(el)`). Walk `fiber.return` (parent pointers) up to 30 levels until finding a fiber whose `memoizedState` or `memoizedProps` contains both `clues` and `board`. Return `null` if no such fiber is found within the limit.

**Normalisation** — whichever source is found, the raw NYT data is normalised into the `Puzzle` contract (`shared/contracts.ts`). NYT's board format uses a flat array of cell objects; the normaliser maps these to `Cell[]` and derives `Clue[]` via `deriveGridClues` + `ensureGridNumbers` from `parser.ts`. These two functions must be exported as part of this feature (currently internal).

**Communication with isolated world:**
```ts
// extractor.ts (MAIN world) — listen for trigger
window.addEventListener("crossclue-scan", () => {
  const puzzle = tryExtract(); // returns Puzzle | null
  window.dispatchEvent(new CustomEvent("crossclue-extracted", { detail: puzzle }));
});

// content.ts (isolated world) — trigger and listen
window.dispatchEvent(new CustomEvent("crossclue-scan"));
window.addEventListener("crossclue-extracted", (e) => { /* handle */ }, { once: true });
```

**Timeout:** `content.ts` waits 500 ms for the `crossclue-extracted` event. If it doesn't arrive or `detail` is `null`, it falls through to Layer 2.

### Manifest change

Add a second entry in `content_scripts`:
```json
{
  "matches": ["https://www.nytimes.com/crosswords/*"],
  "js": ["extractor.js"],
  "world": "MAIN",
  "all_frames": true
}
```

`extractor.js` is emitted by Vite as a separate entry point.

---

## Layer 2: Enhanced DOM Parser

### data-testid anchors

Before the SVG scan, attempt a `data-testid`-based clue extraction:
```ts
root.querySelectorAll('[data-testid^="clue-"]')
```
Each matching element has `data-testid="clue-{num}-{direction}"` (e.g. `clue-15-across`). Extract number and direction directly from the attribute; use `textContent` for clue text. This is independent of CSS class hashes and survives UI redesigns.

### Structured parse diagnostics

`content.ts` attaches a structured diagnostic to every `scan_error`:
```ts
{
  url: string;          // frame URL
  svgCount: number;     // SVGs found
  rectCount: number;    // rects in largest SVG
  testidCount: number;  // data-testid="clue-*" elements found
  iframeCount: number;
  parsePath: string;    // "extractor" | "testid" | "svg" | "none"
  failReason: string;
}
```
This replaces the current opaque error string and makes future debugging possible without DevTools open on the NYT page.

### Existing improvements retained

The `parseNytClueText` leaf-text and regex improvements from the previous session are kept as-is.

---

## Layer 3: Manual Input UI

### Trigger

The `ErrorState` component gains an "Enter manually" button. Clicking it sets a new local boolean `showManualInput` in `SidePanelApp` and renders `ManualInputView` in place of `ErrorState`. No reducer changes required.

### ManualInputView

A two-step form rendered in `cc-panel-body`:

**Step 1 — Grid Builder (`GridBuilder.tsx`)**

- Dimension picker: two number inputs for rows × cols (defaults: 15×15 for daily, 5×5 for mini). Clamped to 3–21.
- A rendered grid of clickable cells. Clicking a white cell makes it black; clicking a black cell makes it white.
- "Mirror" button: applies 180° rotational symmetry (`grid[rows-1-r][cols-1-c]` mirrors `grid[r][c]`). Standard NYT crossword constraint.
- Numbers derive automatically on every change via the existing `ensureGridNumbers` logic (exported from `parser.ts`).

**Step 2 — Clues Paste (`CluesPaste.tsx`)**

- A `<textarea>` labelled "Paste clues here".
- Accepts all observed NYT copy-paste formats:
  - `"1 French farewell"` (space-separated)
  - `"1. French farewell"` (dot-separated)
  - `"1French farewell"` (no separator — NYT DOM concatenation)
  - With `ACROSS` / `Across` / `DOWN` / `Down` section headings or without
- Parsed by a new exported `parseClueTextFromString(text: string): Map<string, string>` function in `parser.ts`. Internally, `parseNytClueText` is refactored to call this function (passing `document.body.innerText`) so both paths share the same parsing logic with no duplication.
- Shows a live preview: a count of how many Across / Down clues were recognised. Helps the user see if the paste worked before submitting.

**"Use this puzzle" button**

Constructs a `Puzzle` from the grid state + parsed clue map using `deriveGridClues` (already in `parser.ts`). Calls the existing `onScanPuzzle`-equivalent callback (passed as prop) which dispatches `scan_completed` into the reducer. The panel transitions to the normal ready state as if a successful scan had occurred.

---

## Data Flow Summary

```
Panel: "Scan Puzzle" clicked
  → background.ts: sends scan_puzzle to tab (existing)
    → content.ts (isolated): dispatches crossclue-scan CustomEvent
      → extractor.ts (MAIN): tries window globals → React fiber
        → dispatches crossclue-extracted with Puzzle | null
    → content.ts: receives result within 500ms
        success → send scan_result to background
        null/timeout → run DOM parser (Layer 2)
          success → send scan_result
          failure → send scan_error with diagnostics
  → background.ts: forwards to panel (existing)
    → SidePanelApp: scan_completed → ready state
                    scan_error → error state → "Enter manually" → ManualInputView
```

---

## Error Handling

- **Layer 1 timeout (500ms):** content.ts falls through to Layer 2 without showing an error.
- **Layer 1 throws:** caught inside extractor.ts, dispatches `crossclue-extracted` with `detail: null`.
- **Layer 2 failure:** existing `scan_failed` reducer action, error state renders with new "Enter manually" button.
- **Manual input — no ACROSS/DOWN headings in paste:** `parseClueTextFromString` returns all clues without direction, labelled unknown. The UI shows a warning: "Could not detect Across/Down sections — add 'ACROSS' and 'DOWN' headings to your pasted text."
- **Manual input — grid dimensions conflict with clue count:** shows a non-blocking warning but allows submission.

---

## Testing

### extractor.ts
- Unit tests with jsdom: mock `window.gamePageData` with a valid NYT-shaped object, assert `Puzzle` output matches expected.
- Test React fiber walk path with a minimal fiber stub.
- Test that `crossclue-extracted` is dispatched with `null` when no data is found.

### parseClueTextFromString
- Parameterised test covering all four input formats (space, dot, no-separator, no-headings).
- Test mixed ACROSS/DOWN capitalisation variants.

### GridBuilder
- Renders correct grid dimensions.
- Clicking a cell toggles its black state.
- Mirror button applies 180° symmetry correctly.
- Numbers auto-update after black cell changes.

### CluesPaste
- Preview count updates as text changes.
- Shows warning when no ACROSS/DOWN headings found.

### ManualInputView integration
- "Use this puzzle" assembles a valid `Puzzle` and calls the `onScanCompleted` prop.

---

## Out of Scope

- Auto-filling answers back into the NYT grid.
- Parsing NYT Mini Crossword (same code works, just different default dimensions).
- Authenticated NYT API access.
- Offline clue database updates.
