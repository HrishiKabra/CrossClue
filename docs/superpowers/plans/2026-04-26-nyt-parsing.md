# NYT Crossword Parsing — Reliable Extraction Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make puzzle scanning reliable on live NYT pages through a three-layer strategy: MAIN-world JS extraction primary, enhanced DOM parsing fallback, interactive manual input last resort.

**Architecture:** A new `extractor.ts` content script runs in the page's JavaScript context (MAIN world) and reads window globals or React fiber state to get structured puzzle data. The isolated `content.ts` orchestrates all three layers in sequence. A new `ManualInputView` React component lets users build the grid by clicking cells and paste clue text when automatic scanning fails.

**Tech Stack:** TypeScript, Chrome MV3, React 18, Vitest, esbuild (extension scripts), Vite (panel bundle).

---

## Codebase Context

All frontend code is in `frontend/`. The extension scripts (`content.ts`, `background.ts`) are built by `scripts/build-extension.mjs` using esbuild → `dist/extension/`. The side panel is a Vite+React app → `dist/panel/`. Both bundles share types from `shared/contracts.ts` (path: `../../../shared/contracts` from `src/extension/` or `src/panel/`).

Key existing files:
- `frontend/src/extension/parser.ts` — all parsing logic; `ensureGridNumbers` and `deriveGridClues` are currently unexported internal functions
- `frontend/src/extension/content.ts` — isolated-world content script; currently does synchronous DOM parse on `scan_puzzle` message
- `frontend/src/panel/ErrorState.tsx` — renders when `solverState === "error"`; has one "Try again" button
- `frontend/src/panel/SidePanelApp.tsx` — local state: `darkMode`, `hintMode`, `speed`, `scanProgress`, `activityEvents`, `currentSolveId`, `showAnswer`, `copied`, `revealedCells`, `isReset`
- `frontend/src/panel/styles.css` — CSS custom properties: `--paper`, `--ink`, `--accent`, `--rule`, `--serif`, `--sans`, `--mono`, `--radius`; button classes: `cc-btn cc-btn-primary`, `cc-btn cc-btn-ghost`, `cc-btn cc-btn-sm`

Run tests from `frontend/`:
```bash
npx vitest run                          # all tests
npx vitest run src/extension/parser.ts  # single file
```

Build extension:
```bash
npm run build
```

---

## File Map

| Action | Path |
|--------|------|
| Modify | `frontend/src/extension/parser.ts` |
| Create | `frontend/src/extension/extractor.ts` |
| Modify | `frontend/src/extension/content.ts` |
| Modify | `frontend/scripts/build-extension.mjs` |
| Modify | `frontend/extension/manifest.json` |
| Modify | `frontend/src/panel/styles.css` |
| Create | `frontend/src/panel/GridBuilder.tsx` |
| Create | `frontend/src/panel/CluesPaste.tsx` |
| Create | `frontend/src/panel/ManualInputView.tsx` |
| Modify | `frontend/src/panel/ErrorState.tsx` |
| Modify | `frontend/src/panel/SidePanelApp.tsx` |
| Create | `frontend/src/extension/extractor.test.ts` |
| Create | `frontend/src/panel/GridBuilder.test.tsx` |
| Create | `frontend/src/panel/CluesPaste.test.tsx` |
| Create | `frontend/src/panel/ManualInputView.test.tsx` |

---

## Task 1: Export parser functions + add `parseClueTextFromString` + `parseNytTestidClues`

**Files:**
- Modify: `frontend/src/extension/parser.ts`
- Test: `frontend/src/extension/parser.nyt.test.ts` (existing — must still pass)

- [ ] **Step 1: Write failing test for `parseClueTextFromString`**

Create `frontend/src/extension/parser.string.test.ts`:

```typescript
import { describe, expect, test } from "vitest";
import { parseClueTextFromString } from "./parser";

describe("parseClueTextFromString", () => {
  test("space-separated with headings", () => {
    const text = "ACROSS\n1 French farewell\n5 Touch of class\n\nDOWN\n2 Opposite of in";
    const result = parseClueTextFromString(text);
    expect(result.get("1A")).toBe("French farewell");
    expect(result.get("5A")).toBe("Touch of class");
    expect(result.get("2D")).toBe("Opposite of in");
  });

  test("dot-separated format", () => {
    const text = "Across\n1. French farewell\n\nDown\n2. Opposite of in";
    const result = parseClueTextFromString(text);
    expect(result.get("1A")).toBe("French farewell");
    expect(result.get("2D")).toBe("Opposite of in");
  });

  test("no-space concatenated format", () => {
    const text = "ACROSS\n1French farewell\n\nDOWN\n2Opposite of in";
    const result = parseClueTextFromString(text);
    expect(result.get("1A")).toBe("French farewell");
    expect(result.get("2D")).toBe("Opposite of in");
  });

  test("case-insensitive headings", () => {
    const text = "across\n1 Clue A\ndown\n2 Clue B";
    const result = parseClueTextFromString(text);
    expect(result.get("1A")).toBe("Clue A");
    expect(result.get("2D")).toBe("Clue B");
  });

  test("returns empty map for text with no recognisable headings", () => {
    const result = parseClueTextFromString("some random text");
    expect(result.size).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd frontend && npx vitest run src/extension/parser.string.test.ts
```

Expected: FAIL with "parseClueTextFromString is not a function" or similar import error.

- [ ] **Step 3: Add `parseClueTextFromString`, `parseNytTestidClues`, and export `ensureGridNumbers` + `deriveGridClues` to `parser.ts`**

At the top of `frontend/src/extension/parser.ts`, the existing imports are:
```typescript
import type { Cell, Clue, Direction, Puzzle } from "../../../shared/contracts";
```
Leave that unchanged.

Add `export` keyword to the existing `ensureGridNumbers` function declaration (line 54):
```typescript
export function ensureGridNumbers(cells: Cell[], dimensions: { rows: number; cols: number }): void {
```

Add `export` keyword to the existing `deriveGridClues` function declaration (line 88):
```typescript
export function deriveGridClues(cells: Cell[], dimensions: { rows: number; cols: number }, clueTextById: Map<string, string>): Clue[] {
```

Add these two new exported functions immediately before the `parseNumericAttribute` function (which begins around line 163 after the current edits):

```typescript
export function parseClueTextFromString(text: string): Map<string, string> {
  const output = new Map<string, string>();
  const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  let direction: "A" | "D" | null = null;
  for (const line of lines) {
    if (/^across$/i.test(line)) { direction = "A"; continue; }
    if (/^down$/i.test(line)) { direction = "D"; continue; }
    if (!direction) continue;
    const m =
      /^(\d{1,3})\.\s+(.+)$/.exec(line) ??
      /^(\d{1,3})\s+(.+)$/.exec(line) ??
      /^(\d{1,3})([A-Z].{3,})$/.exec(line);
    if (m) {
      const clueId = `${Number(m[1])}${direction}`;
      if (!output.has(clueId)) output.set(clueId, m[2].trim());
    }
  }
  return output;
}

export function parseNytTestidClues(root: Document): Map<string, string> {
  const output = new Map<string, string>();
  const elements = [...root.querySelectorAll<HTMLElement>('[data-testid^="clue-"]')];
  for (const el of elements) {
    const testid = el.getAttribute("data-testid") ?? "";
    const m = /^clue-(\d+)-(across|down)$/.exec(testid);
    if (!m) continue;
    const clueId = `${Number(m[1])}${m[2] === "across" ? "A" : "D"}`;
    if (!output.has(clueId)) {
      output.set(clueId, el.textContent?.trim() ?? "");
    }
  }
  return output;
}
```

- [ ] **Step 4: Run tests to confirm all pass**

```bash
cd frontend && npx vitest run src/extension/parser.string.test.ts src/extension/parser.nyt.test.ts src/extension/parser.test.ts
```

Expected: all PASS.

- [ ] **Step 5: Run full test suite to confirm no regressions**

```bash
cd frontend && npm test
```

Expected: all 47+ tests PASS.

- [ ] **Step 6: Commit**

```bash
cd frontend && git add src/extension/parser.ts src/extension/parser.string.test.ts
git commit -m "feat: export parser functions, add parseClueTextFromString and parseNytTestidClues"
```

---

## Task 2: Build `extractor.ts` (MAIN world script)

**Files:**
- Create: `frontend/src/extension/extractor.ts`
- Create: `frontend/src/extension/extractor.test.ts`

- [ ] **Step 1: Write failing tests for the extractor**

Create `frontend/src/extension/extractor.test.ts`:

```typescript
import { describe, expect, test, beforeEach, afterEach } from "vitest";

// extractor.ts registers a window event listener on import.
// We test the tryExtract logic by directly importing the internal helpers.
// Since tryExtract is not exported, we test observable behaviour via the
// CustomEvent protocol in a jsdom environment.

describe("extractor CustomEvent protocol", () => {
  beforeEach(() => {
    // Provide minimal jsdom SVG element so querySelector("svg") works
    document.body.innerHTML = '<svg id="grid"></svg>';
  });
  afterEach(() => {
    document.body.innerHTML = "";
    // Clean up window globals set by tests
    delete (window as Record<string, unknown>)["gamePageData"];
  });

  test("dispatches crossclue-extracted with puzzle when gamePageData present", async () => {
    (window as Record<string, unknown>)["gamePageData"] = {
      body: [{
        board: {
          cells: [
            { cell: 1, answer: "A", type: 0 },
            { cell: 2, answer: ".", type: 1 },
            { cell: 3, answer: "B", type: 0 },
            { cell: 4, answer: "C", type: 0 },
          ],
        },
        clues: [
          [{ cells: [1], direction: 1, label: "1", text: [{ plain: "French farewell" }] }],
          [{ cells: [1, 3], direction: 2, label: "1", text: [{ plain: "Opposite of in" }] }],
        ],
        dimensions: { width: 2, height: 2 },
      }],
    };

    await import("./extractor");

    const result = await new Promise<CustomEvent>((resolve) => {
      window.addEventListener("crossclue-extracted", (e) => resolve(e as CustomEvent), { once: true });
      window.dispatchEvent(new CustomEvent("crossclue-scan"));
    });

    expect(result.detail).not.toBeNull();
    expect(result.detail.dimensions).toEqual({ rows: 2, cols: 2 });
    expect(result.detail.cells).toHaveLength(4);
  });

  test("dispatches crossclue-extracted with null when no data found", async () => {
    await import("./extractor");

    const result = await new Promise<CustomEvent>((resolve) => {
      window.addEventListener("crossclue-extracted", (e) => resolve(e as CustomEvent), { once: true });
      window.dispatchEvent(new CustomEvent("crossclue-scan"));
    });

    expect(result.detail).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd frontend && npx vitest run src/extension/extractor.test.ts
```

Expected: FAIL — `extractor.ts` does not exist yet.

- [ ] **Step 3: Create `extractor.ts`**

Create `frontend/src/extension/extractor.ts`:

```typescript
import type { Cell, Puzzle } from "../../../shared/contracts";
import { ensureGridNumbers, deriveGridClues } from "./parser";

interface NytRawCell {
  cell: number;
  answer?: string;
  type?: number;
}

interface NytRawClue {
  cells: number[];
  direction: number;
  label: string;
  text: Array<{ plain: string }>;
}

interface NytRawBody {
  board: { cells: NytRawCell[] };
  clues: NytRawClue[][] | NytRawClue[];
  dimensions: { width: number; height: number };
}

interface NytRawData {
  body: NytRawBody[];
}

function isNytData(obj: unknown): obj is NytRawData {
  if (!obj || typeof obj !== "object") return false;
  const d = obj as Record<string, unknown>;
  const body = d["body"];
  if (!Array.isArray(body) || body.length === 0) return false;
  const first = body[0] as Record<string, unknown>;
  return Boolean(first["board"]) || Boolean(first["clues"]);
}

function normalizeNytData(raw: NytRawData): Puzzle | null {
  const body = raw.body[0];
  if (!body?.board?.cells || !body.dimensions) return null;

  const cols = body.dimensions.width;
  const rows = body.dimensions.height;

  const cells: Cell[] = body.board.cells.map((c, idx) => ({
    row: Math.floor(idx / cols),
    col: idx % cols,
    isBlack: c.type === 1 || c.answer === ".",
    letter: c.answer && c.answer !== "." ? c.answer : null,
  }));

  const clueTextById = new Map<string, string>();
  const rawClues = body.clues;
  const flat: NytRawClue[] = Array.isArray(rawClues[0])
    ? [...(rawClues[0] as NytRawClue[]), ...((rawClues[1] as NytRawClue[]) ?? [])]
    : (rawClues as NytRawClue[]);

  for (const clue of flat) {
    const dir = clue.direction === 2 ? "D" : "A";
    const id = `${Number(clue.label)}${dir}`;
    clueTextById.set(id, clue.text[0]?.plain ?? `Clue ${id}`);
  }

  ensureGridNumbers(cells, { rows, cols });
  const clues = deriveGridClues(cells, { rows, cols }, clueTextById);
  return { dimensions: { rows, cols }, cells, clues };
}

function tryWindowGlobals(): NytRawData | null {
  const w = window as Record<string, unknown>;
  for (const key of ["gamePageData", "__PRELOADED_STATE__", "pzPageData", "__gamePageData"]) {
    const val = w[key];
    if (isNytData(val)) return val as NytRawData;
  }
  return null;
}

function tryEmbeddedJson(): NytRawData | null {
  const scripts = document.querySelectorAll<HTMLScriptElement>('script[type="application/json"]');
  for (const script of scripts) {
    try {
      const parsed = JSON.parse(script.textContent ?? "") as unknown;
      if (isNytData(parsed)) return parsed;
    } catch {
      // not valid JSON or not NYT data shape
    }
  }
  return null;
}

function tryReactFiber(): NytRawData | null {
  const svg = document.querySelector("svg") as (Element & Record<string, unknown>) | null;
  if (!svg) return null;

  const fiberKey = Object.keys(svg).find((k) => k.startsWith("__reactFiber$"));
  if (!fiberKey) return null;

  let fiber = svg[fiberKey] as Record<string, unknown> | null;
  let depth = 0;

  while (fiber && depth < 30) {
    for (const key of ["memoizedProps", "memoizedState"]) {
      const candidate = fiber[key] as Record<string, unknown> | null;
      if (!candidate) continue;
      if (isNytData(candidate)) return candidate as NytRawData;
      for (const val of Object.values(candidate)) {
        if (isNytData(val)) return val as NytRawData;
      }
    }
    fiber = fiber["return"] as Record<string, unknown> | null;
    depth += 1;
  }
  return null;
}

function tryExtract(): Puzzle | null {
  try {
    const raw = tryEmbeddedJson() ?? tryWindowGlobals() ?? tryReactFiber();
    if (!raw) return null;
    return normalizeNytData(raw);
  } catch {
    return null;
  }
}

window.addEventListener("crossclue-scan", () => {
  const puzzle = tryExtract();
  window.dispatchEvent(new CustomEvent("crossclue-extracted", { detail: puzzle }));
});
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
cd frontend && npx vitest run src/extension/extractor.test.ts
```

Expected: all PASS.

- [ ] **Step 5: Run full test suite to confirm no regressions**

```bash
cd frontend && npm test
```

Expected: all tests PASS.

- [ ] **Step 6: Commit**

```bash
cd frontend && git add src/extension/extractor.ts src/extension/extractor.test.ts
git commit -m "feat: add MAIN world extractor for NYT window globals and React fiber"
```

---

## Task 3: Wire extractor into build pipeline and manifest

**Files:**
- Modify: `frontend/scripts/build-extension.mjs`
- Modify: `frontend/extension/manifest.json`

- [ ] **Step 1: Add extractor.ts esbuild entry to `build-extension.mjs`**

In `frontend/scripts/build-extension.mjs`, after the existing `build()` call for `content.ts` (which ends around line 53), add:

```javascript
  await build({
    entryPoints: [path.join(frontendRoot, "src", "extension", "extractor.ts")],
    bundle: true,
    format: "iife",
    platform: "browser",
    target: ["chrome120"],
    outfile: path.join(extensionDistDir, "extractor.js"),
  });
```

The full updated `main()` function in `build-extension.mjs` should look like:

```javascript
async function main() {
  await fs.rm(extensionDistDir, { recursive: true, force: true });
  await fs.mkdir(extensionDistDir, { recursive: true });

  const manifestSource = path.join(extensionSourceDir, "manifest.json");
  const manifestTarget = path.join(extensionDistDir, "manifest.json");
  await fs.copyFile(manifestSource, manifestTarget);

  await copyDirectory(panelDistDir, path.join(extensionDistDir, "panel"));

  await build({
    entryPoints: [path.join(frontendRoot, "src", "extension", "background.ts")],
    bundle: true,
    format: "esm",
    platform: "browser",
    target: ["chrome120"],
    outfile: path.join(extensionDistDir, "background.js"),
  });

  await build({
    entryPoints: [path.join(frontendRoot, "src", "extension", "content.ts")],
    bundle: true,
    format: "iife",
    platform: "browser",
    target: ["chrome120"],
    outfile: path.join(extensionDistDir, "content.js"),
  });

  await build({
    entryPoints: [path.join(frontendRoot, "src", "extension", "extractor.ts")],
    bundle: true,
    format: "iife",
    platform: "browser",
    target: ["chrome120"],
    outfile: path.join(extensionDistDir, "extractor.js"),
  });
}
```

- [ ] **Step 2: Add MAIN world content script entry to `manifest.json`**

In `frontend/extension/manifest.json`, the `content_scripts` array currently has one entry. Replace the entire `content_scripts` array with:

```json
"content_scripts": [
  {
    "matches": ["https://www.nytimes.com/crosswords/*"],
    "js": ["content.js"],
    "all_frames": true
  },
  {
    "matches": ["https://www.nytimes.com/crosswords/*"],
    "js": ["extractor.js"],
    "world": "MAIN",
    "all_frames": true
  }
]
```

- [ ] **Step 3: Build the extension and verify `extractor.js` is emitted**

```bash
cd frontend && npm run build
ls dist/extension/
```

Expected output includes `extractor.js` alongside `content.js` and `background.js`.

- [ ] **Step 4: Commit**

```bash
cd frontend && git add scripts/build-extension.mjs extension/manifest.json
git commit -m "feat: add extractor.js to extension build and manifest"
```

---

## Task 4: Rewrite `content.ts` for three-layer orchestration

**Files:**
- Modify: `frontend/src/extension/content.ts`

This task replaces the synchronous parse with an async three-layer flow:
1. Trigger the MAIN world extractor via `crossclue-scan` CustomEvent, wait 500 ms.
2. If extractor returns a non-null puzzle, send it.
3. Otherwise run the existing DOM parser (Layer 2) with `data-testid` enhancement first.
4. On failure, send a structured diagnostic error.

- [ ] **Step 1: Replace the contents of `content.ts` entirely**

```typescript
import { parseVisiblePuzzleFromDocument, parseNytTestidClues, deriveGridClues, ensureGridNumbers } from "./parser";
import type { Cell, Puzzle } from "../../../shared/contracts";
import type { ExtensionRequest, ExtensionResponse } from "./messages";

function sendResponse(response: ExtensionResponse): void {
  chrome.runtime.sendMessage(response);
}

interface ScanDiagnostics {
  url: string;
  svgCount: number;
  rectCount: number;
  testidCount: number;
  iframeCount: number;
  parsePath: string;
  failReason: string;
}

function buildDiagnostics(root: Document, parsePath: string, failReason: string): ScanDiagnostics {
  const svgs = [...root.querySelectorAll("svg")];
  const rectCount = svgs
    .map((s) => s.querySelectorAll("rect").length)
    .reduce((max, n) => Math.max(max, n), 0);
  return {
    url: root.URL,
    svgCount: svgs.length,
    rectCount,
    testidCount: root.querySelectorAll('[data-testid^="clue-"]').length,
    iframeCount: root.querySelectorAll("iframe").length,
    parsePath,
    failReason,
  };
}

function runLayer2(requestId: string): void {
  // Attempt data-testid clue extraction first, then full SVG parse
  try {
    const testidClues = parseNytTestidClues(document);
    if (testidClues.size > 0) {
      // Build puzzle using testid clues merged with SVG grid
      const puzzle = parseVisiblePuzzleFromDocument(document);
      // Overwrite clue text with testid values where available
      for (const clue of puzzle.clues) {
        const text = testidClues.get(clue.id);
        if (text) clue.text = text;
      }
      sendResponse({
        ok: true,
        type: "scan_result",
        requestId,
        puzzle,
        source: window.location.href,
      });
      return;
    }
    const puzzle = parseVisiblePuzzleFromDocument(document);
    sendResponse({
      ok: true,
      type: "scan_result",
      requestId,
      puzzle,
      source: window.location.href,
    });
  } catch (error) {
    const diag = buildDiagnostics(document, "svg", String(error));
    sendResponse({
      ok: false,
      type: "scan_error",
      requestId,
      message: JSON.stringify(diag),
      source: window.location.href,
    });
  }
}

chrome.runtime.onMessage.addListener((message: ExtensionRequest) => {
  if (message.type !== "scan_puzzle") {
    return;
  }

  const requestId = message.requestId ?? "";
  let handled = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const handleExtracted = (e: Event): void => {
    if (handled) return;
    handled = true;
    if (timer) clearTimeout(timer);

    const puzzle = (e as CustomEvent<Puzzle | null>).detail;
    if (puzzle) {
      sendResponse({
        ok: true,
        type: "scan_result",
        requestId,
        puzzle,
        source: window.location.href,
      });
    } else {
      runLayer2(requestId);
    }
  };

  window.addEventListener("crossclue-extracted", handleExtracted, { once: true });
  window.dispatchEvent(new CustomEvent("crossclue-scan"));

  timer = setTimeout(() => {
    if (handled) return;
    handled = true;
    window.removeEventListener("crossclue-extracted", handleExtracted);
    runLayer2(requestId);
  }, 500);
});
```

- [ ] **Step 2: Build the extension**

```bash
cd frontend && npm run build
```

Expected: builds without TypeScript errors.

- [ ] **Step 3: Run full test suite to confirm no regressions**

```bash
cd frontend && npm test
```

Expected: all tests PASS.

- [ ] **Step 4: Commit**

```bash
cd frontend && git add src/extension/content.ts
git commit -m "feat: three-layer scan orchestration in content.ts"
```

---

## Task 5: Add CSS for manual input components

**Files:**
- Modify: `frontend/src/panel/styles.css`

- [ ] **Step 1: Append manual input CSS to end of `styles.css`**

Add the following at the very end of `frontend/src/panel/styles.css`:

```css
/* ── Manual input (Layer 3) ─────────────────────────────────────────────── */
.cc-manual {
  padding: 16px 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 0;
  position: relative;
  z-index: 2;
}
.cc-manual-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.cc-manual-title {
  font: 600 18px/1.2 var(--serif);
  margin: 0;
  color: var(--ink);
  letter-spacing: -0.01em;
}
.cc-manual-section { margin-bottom: 20px; }
.cc-manual-sh {
  font: 600 9.5px/1 var(--mono);
  color: var(--muted);
  letter-spacing: .14em;
  text-transform: uppercase;
  margin: 0 0 4px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--rule);
}
.cc-manual-hint {
  font: 12px/1.4 var(--serif);
  color: var(--muted);
  margin: 4px 0 10px;
}
.cc-manual-footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 12px;
  border-top: 1px solid var(--rule);
}

/* Grid builder */
.cc-builder-dims {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}
.cc-builder-dims label {
  display: flex;
  align-items: center;
  gap: 4px;
  font: 11px/1 var(--mono);
  color: var(--muted);
}
.cc-builder-dims label span { min-width: 28px; }
.cc-builder-dims input[type="number"] {
  width: 48px;
  padding: 3px 6px;
  border: 1px solid var(--rule);
  background: var(--paper);
  color: var(--ink);
  font: 11px var(--mono);
  border-radius: var(--radius);
  text-align: center;
}
.cc-builder-dims input[type="number"]:focus {
  outline: none;
  border-color: var(--accent);
}
.cc-builder-grid {
  display: grid;
  gap: 1px;
  background: var(--ink);
  border: 1.5px solid var(--ink);
  width: 100%;
  aspect-ratio: 1;
  cursor: pointer;
  user-select: none;
}
.cc-builder-cell {
  background: var(--paper);
  position: relative;
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  padding: 1px 2px;
  min-width: 0;
  min-height: 0;
  transition: background .08s;
}
.cc-builder-cell:hover { background: var(--paper-2); }
.cc-builder-cell-black { background: var(--ink) !important; }
.cc-builder-num {
  font: 7px/1 var(--mono);
  color: var(--muted);
  pointer-events: none;
}

/* Clues paste */
.cc-paste-label {
  display: block;
  font: 600 9.5px/1 var(--mono);
  color: var(--muted);
  letter-spacing: .14em;
  text-transform: uppercase;
  margin-bottom: 6px;
}
.cc-paste-area {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid var(--rule);
  background: var(--paper-2);
  color: var(--ink);
  font: 12px/1.55 var(--mono);
  border-radius: var(--radius);
  resize: vertical;
}
.cc-paste-area:focus {
  outline: none;
  border-color: var(--accent);
}
.cc-paste-preview {
  margin-top: 6px;
  font: 11px var(--mono);
  color: var(--muted);
}
.cc-paste-none { color: var(--muted-2); }
.cc-paste-warn {
  margin: 6px 0 0;
  font: italic 11.5px/1.4 var(--serif);
  color: var(--partial);
}
```

- [ ] **Step 2: Build panel to confirm CSS compiles without errors**

```bash
cd frontend && npm run build:panel
```

Expected: builds without errors.

- [ ] **Step 3: Commit**

```bash
cd frontend && git add src/panel/styles.css
git commit -m "feat: add CSS for manual input, grid builder, and clue paste components"
```

---

## Task 6: Build `GridBuilder.tsx`

**Files:**
- Create: `frontend/src/panel/GridBuilder.tsx`
- Create: `frontend/src/panel/GridBuilder.test.tsx`

- [ ] **Step 1: Write failing tests**

Create `frontend/src/panel/GridBuilder.test.tsx`:

```tsx
import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { GridBuilder } from "./GridBuilder";

describe("GridBuilder", () => {
  test("renders correct number of cells for default 15×15 grid", () => {
    render(<GridBuilder onGridChange={vi.fn()} />);
    // 15 * 15 = 225 cells rendered as checkboxes
    expect(screen.getAllByRole("checkbox")).toHaveLength(225);
  });

  test("clicking a white cell marks it black", () => {
    const onChange = vi.fn();
    render(<GridBuilder onGridChange={onChange} />);
    const cells = screen.getAllByRole("checkbox");
    fireEvent.click(cells[0]);
    // Most recent call should have cell[0] isBlack=true
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    const [updatedCells] = lastCall as [import("../../../shared/contracts").Cell[], unknown];
    expect(updatedCells[0].isBlack).toBe(true);
  });

  test("clicking a black cell makes it white again", () => {
    const onChange = vi.fn();
    render(<GridBuilder onGridChange={onChange} />);
    const cells = screen.getAllByRole("checkbox");
    fireEvent.click(cells[0]); // make black
    fireEvent.click(cells[0]); // make white again
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    const [updatedCells] = lastCall as [import("../../../shared/contracts").Cell[], unknown];
    expect(updatedCells[0].isBlack).toBe(false);
  });

  test("mirror button applies 180-degree rotational symmetry", () => {
    const onChange = vi.fn();
    render(<GridBuilder onGridChange={onChange} />);
    const cells = screen.getAllByRole("checkbox");
    fireEvent.click(cells[0]); // mark top-left black
    fireEvent.click(screen.getByRole("button", { name: /mirror/i }));
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    const [updatedCells] = lastCall as [import("../../../shared/contracts").Cell[], unknown];
    // top-left (0,0) and bottom-right (14,14) should both be black in a 15×15
    expect(updatedCells[0].isBlack).toBe(true);
    expect(updatedCells[224].isBlack).toBe(true);
  });

  test("changing rows dimension updates cell count", () => {
    render(<GridBuilder onGridChange={vi.fn()} />);
    const rowInput = screen.getByLabelText(/rows/i);
    fireEvent.change(rowInput, { target: { value: "5" } });
    expect(screen.getAllByRole("checkbox")).toHaveLength(75); // 5 × 15
  });
});
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd frontend && npx vitest run src/panel/GridBuilder.test.tsx
```

Expected: FAIL — `GridBuilder.tsx` does not exist.

- [ ] **Step 3: Create `GridBuilder.tsx`**

Create `frontend/src/panel/GridBuilder.tsx`:

```tsx
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Cell } from "../../../shared/contracts";
import { ensureGridNumbers } from "../extension/parser";

interface GridBuilderProps {
  onGridChange: (cells: Cell[], dimensions: { rows: number; cols: number }) => void;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function GridBuilder({ onGridChange }: GridBuilderProps): JSX.Element {
  const [rows, setRows] = useState(15);
  const [cols, setCols] = useState(15);
  const [blackSet, setBlackSet] = useState<Set<string>>(new Set());

  const cells = useMemo((): Cell[] => {
    const result: Cell[] = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        result.push({ row: r, col: c, isBlack: blackSet.has(`${r}:${c}`), letter: null });
      }
    }
    ensureGridNumbers(result, { rows, cols });
    return result;
  }, [rows, cols, blackSet]);

  useEffect(() => {
    onGridChange(cells, { rows, cols });
  }, [cells, rows, cols, onGridChange]);

  const toggleCell = useCallback((row: number, col: number) => {
    setBlackSet((prev) => {
      const next = new Set(prev);
      const key = `${row}:${col}`;
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const applyMirror = useCallback(() => {
    setBlackSet((prev) => {
      const next = new Set(prev);
      for (const key of prev) {
        const [r, c] = key.split(":").map(Number);
        next.add(`${rows - 1 - r}:${cols - 1 - c}`);
      }
      return next;
    });
  }, [rows, cols]);

  return (
    <div className="cc-builder">
      <div className="cc-builder-dims">
        <label>
          <span>Rows</span>
          <input
            type="number"
            min={3}
            max={21}
            value={rows}
            aria-label="Rows"
            onChange={(e) => setRows(clamp(Number(e.target.value), 3, 21))}
          />
        </label>
        <span>×</span>
        <label>
          <span>Cols</span>
          <input
            type="number"
            min={3}
            max={21}
            value={cols}
            aria-label="Cols"
            onChange={(e) => setCols(clamp(Number(e.target.value), 3, 21))}
          />
        </label>
        <button className="cc-btn cc-btn-ghost cc-btn-sm" type="button" onClick={applyMirror}>
          Mirror
        </button>
      </div>
      <div
        className="cc-builder-grid"
        style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
      >
        {cells.map((cell) => (
          <div
            key={`${cell.row}:${cell.col}`}
            className={`cc-builder-cell${cell.isBlack ? " cc-builder-cell-black" : ""}`}
            onClick={() => toggleCell(cell.row, cell.col)}
            role="checkbox"
            aria-checked={cell.isBlack}
            aria-label={`Row ${cell.row + 1}, column ${cell.col + 1}`}
          >
            {!cell.isBlack && cell.number !== undefined && (
              <span className="cc-builder-num">{cell.number}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
cd frontend && npx vitest run src/panel/GridBuilder.test.tsx
```

Expected: all PASS.

- [ ] **Step 5: Run full test suite**

```bash
cd frontend && npm test
```

Expected: all tests PASS.

- [ ] **Step 6: Commit**

```bash
cd frontend && git add src/panel/GridBuilder.tsx src/panel/GridBuilder.test.tsx
git commit -m "feat: add GridBuilder component with click-to-toggle and mirror symmetry"
```

---

## Task 7: Build `CluesPaste.tsx`

**Files:**
- Create: `frontend/src/panel/CluesPaste.tsx`
- Create: `frontend/src/panel/CluesPaste.test.tsx`

- [ ] **Step 1: Write failing tests**

Create `frontend/src/panel/CluesPaste.test.tsx`:

```tsx
import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { CluesPaste } from "./CluesPaste";

describe("CluesPaste", () => {
  test("renders textarea with placeholder", () => {
    render(<CluesPaste value="" onChange={vi.fn()} />);
    expect(screen.getByRole("textbox")).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/ACROSS/)).toBeInTheDocument();
  });

  test("calls onChange when user types", () => {
    const onChange = vi.fn();
    render(<CluesPaste value="" onChange={onChange} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "ACROSS\n1 Hello" } });
    expect(onChange).toHaveBeenCalledWith("ACROSS\n1 Hello");
  });

  test("shows clue count preview when clues are recognised", () => {
    render(<CluesPaste value={"ACROSS\n1 French farewell\n\nDOWN\n2 Opposite of in"} onChange={vi.fn()} />);
    expect(screen.getByText(/1 across/i)).toBeInTheDocument();
    expect(screen.getByText(/1 down/i)).toBeInTheDocument();
  });

  test("shows warning when text is present but no headings found", () => {
    render(<CluesPaste value="1 Some random text without heading" onChange={vi.fn()} />);
    expect(screen.getByText(/add.*ACROSS.*and.*DOWN/i)).toBeInTheDocument();
  });

  test("does not show warning when value is empty", () => {
    render(<CluesPaste value="" onChange={vi.fn()} />);
    expect(screen.queryByText(/add.*ACROSS/i)).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd frontend && npx vitest run src/panel/CluesPaste.test.tsx
```

Expected: FAIL — `CluesPaste.tsx` does not exist.

- [ ] **Step 3: Create `CluesPaste.tsx`**

Create `frontend/src/panel/CluesPaste.tsx`:

```tsx
import { useMemo } from "react";
import { parseClueTextFromString } from "../extension/parser";

interface CluesPasteProps {
  value: string;
  onChange: (v: string) => void;
}

export function CluesPaste({ value, onChange }: CluesPasteProps): JSX.Element {
  const parsed = useMemo(() => parseClueTextFromString(value), [value]);

  const acrossCount = useMemo(
    () => [...parsed.keys()].filter((k) => k.endsWith("A")).length,
    [parsed],
  );
  const downCount = useMemo(
    () => [...parsed.keys()].filter((k) => k.endsWith("D")).length,
    [parsed],
  );

  const hasHeadings = /across|down/i.test(value);
  const showWarning = value.trim().length > 0 && !hasHeadings && parsed.size === 0;

  return (
    <div className="cc-paste">
      <label className="cc-paste-label" htmlFor="cc-paste-textarea">
        Paste clues here
      </label>
      <textarea
        id="cc-paste-textarea"
        className="cc-paste-area"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={"ACROSS\n1 French farewell\n5 Touch of class\n\nDOWN\n2 Opposite of in"}
        rows={8}
      />
      {value.trim().length > 0 && (
        <div className="cc-paste-preview">
          {parsed.size > 0 ? (
            <span>
              {acrossCount} across · {downCount} down recognised
            </span>
          ) : (
            <span className="cc-paste-none">No clues recognised yet</span>
          )}
        </div>
      )}
      {showWarning && (
        <p className="cc-paste-warn">
          Could not detect Across/Down sections — add &ldquo;ACROSS&rdquo; and &ldquo;DOWN&rdquo; headings to your pasted text.
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
cd frontend && npx vitest run src/panel/CluesPaste.test.tsx
```

Expected: all PASS.

- [ ] **Step 5: Run full test suite**

```bash
cd frontend && npm test
```

Expected: all tests PASS.

- [ ] **Step 6: Commit**

```bash
cd frontend && git add src/panel/CluesPaste.tsx src/panel/CluesPaste.test.tsx
git commit -m "feat: add CluesPaste component with multi-format parsing and live preview"
```

---

## Task 8: Build `ManualInputView.tsx`

**Files:**
- Create: `frontend/src/panel/ManualInputView.tsx`
- Create: `frontend/src/panel/ManualInputView.test.tsx`

- [ ] **Step 1: Write failing tests**

Create `frontend/src/panel/ManualInputView.test.tsx`:

```tsx
import { describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ManualInputView } from "./ManualInputView";

describe("ManualInputView", () => {
  test("renders grid builder and clue paste sections", () => {
    render(<ManualInputView onPuzzleReady={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText(/grid layout/i)).toBeInTheDocument();
    expect(screen.getByText(/clues/i)).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  test("Use this puzzle button is disabled when no clues pasted", () => {
    render(<ManualInputView onPuzzleReady={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByRole("button", { name: /use this puzzle/i })).toBeDisabled();
  });

  test("Use this puzzle button enables after clues are pasted", async () => {
    render(<ManualInputView onPuzzleReady={vi.fn()} onCancel={vi.fn()} />);
    await act(async () => {
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "ACROSS\n1 French farewell\n\nDOWN\n2 Opposite of in" },
      });
    });
    expect(screen.getByRole("button", { name: /use this puzzle/i })).not.toBeDisabled();
  });

  test("calls onPuzzleReady with a valid Puzzle when submitted", async () => {
    const onReady = vi.fn();
    render(<ManualInputView onPuzzleReady={onReady} onCancel={vi.fn()} />);
    await act(async () => {
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "ACROSS\n1 French farewell\n\nDOWN\n2 Opposite of in" },
      });
    });
    fireEvent.click(screen.getByRole("button", { name: /use this puzzle/i }));
    expect(onReady).toHaveBeenCalledOnce();
    const puzzle = onReady.mock.calls[0][0] as import("../../../shared/contracts").Puzzle;
    expect(puzzle.dimensions).toEqual({ rows: 15, cols: 15 });
    expect(puzzle.clues).toBeInstanceOf(Array);
    expect(puzzle.clues.length).toBeGreaterThan(0);
  });

  test("calls onCancel when Cancel is clicked", () => {
    const onCancel = vi.fn();
    render(<ManualInputView onPuzzleReady={vi.fn()} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd frontend && npx vitest run src/panel/ManualInputView.test.tsx
```

Expected: FAIL — `ManualInputView.tsx` does not exist.

- [ ] **Step 3: Create `ManualInputView.tsx`**

Create `frontend/src/panel/ManualInputView.tsx`:

```tsx
import { useCallback, useMemo, useState } from "react";
import type { Cell, Puzzle } from "../../../shared/contracts";
import { deriveGridClues, parseClueTextFromString } from "../extension/parser";
import { CluesPaste } from "./CluesPaste";
import { GridBuilder } from "./GridBuilder";

interface ManualInputViewProps {
  onPuzzleReady: (puzzle: Puzzle) => void;
  onCancel: () => void;
}

export function ManualInputView({ onPuzzleReady, onCancel }: ManualInputViewProps): JSX.Element {
  const [cells, setCells] = useState<Cell[]>([]);
  const [dimensions, setDimensions] = useState({ rows: 15, cols: 15 });
  const [clueText, setClueText] = useState("");

  const handleGridChange = useCallback(
    (nextCells: Cell[], nextDims: { rows: number; cols: number }) => {
      setCells(nextCells);
      setDimensions(nextDims);
    },
    [],
  );

  const clueMap = useMemo(() => parseClueTextFromString(clueText), [clueText]);
  const canSubmit = cells.length > 0 && clueMap.size > 0;

  const handleSubmit = useCallback(() => {
    const clues = deriveGridClues(cells, dimensions, clueMap);
    onPuzzleReady({ dimensions, cells, clues });
  }, [cells, dimensions, clueMap, onPuzzleReady]);

  return (
    <div className="cc-manual">
      <div className="cc-manual-hd">
        <h2 className="cc-manual-title">Enter puzzle manually</h2>
        <button className="cc-btn cc-btn-ghost cc-btn-sm" type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <section className="cc-manual-section">
        <h3 className="cc-manual-sh">1. Grid layout</h3>
        <p className="cc-manual-hint">
          Click cells to mark them black. Use your screenshot as reference.
        </p>
        <GridBuilder onGridChange={handleGridChange} />
      </section>

      <section className="cc-manual-section">
        <h3 className="cc-manual-sh">2. Clues</h3>
        <p className="cc-manual-hint">
          Copy all text from the NYT clue panel and paste below.
        </p>
        <CluesPaste value={clueText} onChange={setClueText} />
      </section>

      <div className="cc-manual-footer">
        <button
          className="cc-btn cc-btn-primary"
          type="button"
          onClick={handleSubmit}
          disabled={!canSubmit}
        >
          Use this puzzle
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
cd frontend && npx vitest run src/panel/ManualInputView.test.tsx
```

Expected: all PASS.

- [ ] **Step 5: Run full test suite**

```bash
cd frontend && npm test
```

Expected: all tests PASS.

- [ ] **Step 6: Commit**

```bash
cd frontend && git add src/panel/ManualInputView.tsx src/panel/ManualInputView.test.tsx
git commit -m "feat: add ManualInputView with GridBuilder and CluesPaste integration"
```

---

## Task 9: Wire `ManualInputView` into `ErrorState` and `SidePanelApp`

**Files:**
- Modify: `frontend/src/panel/ErrorState.tsx`
- Modify: `frontend/src/panel/SidePanelApp.tsx`

- [ ] **Step 1: Update `ErrorState` to accept optional `onManualInput` prop**

Replace the entire contents of `frontend/src/panel/ErrorState.tsx` with:

```tsx
import { IcoReload, IcoWarn } from "./icons";

interface ErrorStateProps {
  message: string | null;
  onRetry: () => void;
  onManualInput?: () => void;
}

export function ErrorState({ message, onRetry, onManualInput }: ErrorStateProps): JSX.Element {
  return (
    <div className="cc-error">
      <div className="cc-error-mark">
        <IcoWarn size={20} />
      </div>
      <h2 className="cc-error-h">Couldn&apos;t read this page</h2>
      <p className="cc-error-p">
        {message
          ? "Automatic scan failed. Try again or enter the puzzle manually."
          : "No crossword grid was found on the active tab."}
      </p>
      <div className="cc-error-actions">
        <button className="cc-btn cc-btn-primary" onClick={onRetry}>
          <IcoReload size={11} />
          <span>Try again</span>
        </button>
        {onManualInput && (
          <button className="cc-btn cc-btn-ghost" onClick={onManualInput}>
            <span>Enter manually</span>
          </button>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Add `showManualInput` local state and `ManualInputView` rendering to `SidePanelApp.tsx`**

In `frontend/src/panel/SidePanelApp.tsx`:

**2a.** Add the import for `ManualInputView` at the top alongside the other panel imports:
```tsx
import { ManualInputView } from "./ManualInputView";
```

**2b.** Add a `showManualInput` state variable alongside the other local state declarations (after the `isReset` line):
```tsx
const [showManualInput, setShowManualInput] = useState(false);
```

**2c.** Update the `onReset` function to also clear `showManualInput`. After the existing `setIsReset(true);` line, add:
```tsx
setShowManualInput(false);
```

**2d.** Update the derived render flags block. The current block reads:
```tsx
const showEmpty = state.solverState === "idle" || isReset;
const showError = state.solverState === "error" && !isReset;
const showPanel = !showEmpty && !showError;
```

Replace it with:
```tsx
const showEmpty = state.solverState === "idle" || isReset;
const showError = state.solverState === "error" && !isReset && !showManualInput;
const showPanel = !showEmpty && !showError && !showManualInput;
```

**2e.** Replace the `{showError && <ErrorState ... />}` line with:
```tsx
{showError && (
  <ErrorState
    message={state.errorMessage}
    onRetry={onScanPuzzle}
    onManualInput={() => setShowManualInput(true)}
  />
)}
{showManualInput && (
  <ManualInputView
    onPuzzleReady={(puzzle) => {
      setShowManualInput(false);
      dispatch({ type: "scan_completed", puzzle });
    }}
    onCancel={() => setShowManualInput(false)}
  />
)}
```

- [ ] **Step 3: Build panel to confirm TypeScript compiles**

```bash
cd frontend && npm run build:panel
```

Expected: builds without errors.

- [ ] **Step 4: Run full test suite**

```bash
cd frontend && npm test
```

Expected: all tests PASS.

- [ ] **Step 5: Build full extension**

```bash
cd frontend && npm run build
ls dist/extension/
```

Expected: `extractor.js` appears in the output alongside `content.js` and `background.js`.

- [ ] **Step 6: Commit**

```bash
cd frontend && git add src/panel/ErrorState.tsx src/panel/SidePanelApp.tsx
git commit -m "feat: wire ManualInputView into error state for manual puzzle entry"
```

---

## Self-Review

**1. Spec coverage check:**

| Spec requirement | Covered by task |
|-----------------|-----------------|
| MAIN world extractor reads embedded JSON + window globals | Task 2 |
| React fiber walk up to 30 levels | Task 2 |
| CustomEvent protocol (crossclue-scan / crossclue-extracted) | Tasks 2 + 4 |
| 500ms timeout fallthrough | Task 4 |
| `data-testid` clue extraction | Tasks 1 + 4 |
| Structured parse diagnostics | Task 4 |
| `parseClueTextFromString` exported | Task 1 |
| `ensureGridNumbers` + `deriveGridClues` exported | Task 1 |
| `parseNytClueText` reuses string logic (via fallback) | Task 1 |
| Grid builder with dimensions, click-toggle, mirror | Task 6 |
| CluesPaste with 4 formats + preview + warning | Task 7 |
| ManualInputView with "Use this puzzle" | Task 8 |
| ErrorState "Enter manually" button | Task 9 |
| No new state machine states | Tasks 8 + 9 ✓ (uses existing `scan_completed`) |
| extractor.js in manifest as MAIN world | Task 3 |
| extractor.js in build pipeline | Task 3 |

All spec requirements covered. ✓

**2. Placeholder scan:** No TBDs or incomplete steps. ✓

**3. Type consistency:**
- `parseClueTextFromString` defined in Task 1, used in Tasks 7 + 8. ✓
- `parseNytTestidClues` defined in Task 1, used in Task 4. ✓
- `ensureGridNumbers(cells, { rows, cols })` — same signature throughout. ✓
- `deriveGridClues(cells, dimensions, clueTextById)` — same signature throughout. ✓
- `onGridChange: (cells: Cell[], dimensions: { rows: number; cols: number }) => void` — consistent Tasks 6 + 8. ✓
