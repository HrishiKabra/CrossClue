# CrossClue UI Integration Design

**Date:** 2026-04-25  
**Status:** Approved  
**Scope:** Replace the current Tailwind-based `SidePanelApp.tsx` with the editorial newsprint design from `frontend-claude/`, ported to TypeScript components.

---

## Decisions

| Decision | Choice |
|---|---|
| Styling approach | Custom `cc-` CSS, Tailwind removed |
| Typography | Lora (serif) + Inter (sans) + JetBrains Mono |
| Font loading | Google Fonts in `index.html` |
| Density | Regular (fixed, not user-configurable) |
| Dark mode | Toggle in Header, persisted to `localStorage` |
| File structure | Option C — component-per-file + `icons.tsx` |
| Data contracts | `shared/contracts.ts` unchanged |
| Tests | All existing tests untouched |

---

## File Structure

### New files — `frontend/src/panel/`

| File | Purpose |
|---|---|
| `icons.tsx` | All `Ico.*` SVG components as named exports (`IcoScan`, `IcoPlay`, `IcoPause`, `IcoCopy`, `IcoBulb`, `IcoArrow`, `IcoReload`, `IcoWarn`, `IcoCheck`, `IcoSpark`, `IcoX`) |
| `Header.tsx` | Brand mark, puzzle title/date, Scan + Solve buttons, reset icon, dark mode toggle |
| `Controls.tsx` | Hints toggle, solve speed segmented control (Slow / Med / Fast) |
| `Grid.tsx` | Cell grid, selected/cross-word highlights, scan sweep animation, letter pop animation |
| `ClueList.tsx` | Across/Down sections, status dots, active accent bar, solving pulse |
| `ClueDetail.tsx` | Clue text, pattern cells, hint block, candidate list with confidence bars, reasoning trace, Show answer / Copy actions |
| `ActivityRail.tsx` | Dark log strip shown only during `solving` state — last 4 solver events with timestamps |
| `EmptyState.tsx` | Ghost grid art, "No puzzle detected" copy, large Scan CTA |
| `ErrorState.tsx` | Warning icon, `state.errorMessage`, diagnostics log, retry button |

### Modified files

| File | Change |
|---|---|
| `frontend/src/panel/SidePanelApp.tsx` | Rewritten as thin orchestrator — imports components, owns `darkMode` state |
| `frontend/src/panel/styles.css` | Replaced with full `cc-` design system |
| `frontend/index.html` | Add Google Fonts `<link>` tags |
| `frontend/postcss.config.js` | Remove Tailwind plugin (file kept but emptied to `export default {}`) |
| `frontend/tailwind.config.js` | Deleted |

### Untouched files

`state.ts`, `extensionApi.ts`, `mockData.ts`, `messages.ts`, `parser.ts`, `background.ts`, `content.ts`, `shared/contracts.ts`, `state.test.ts`, parser test files.

`SidePanelApp.test.tsx` is structurally unchanged but may need minor selector updates — it currently queries by Tailwind class names (`bg-crossclue-active`, etc.) which will change to `cc-` class names. Behavioural assertions remain valid.

---

## Styling System

`styles.css` is replaced with the `cc-` CSS design system from `frontend-claude/styles.css`, trimmed to the configured choices:

```css
:root {
  --paper: #f7f4ed;
  --paper-2: #efeae0;
  --ink: #171612;
  --ink-2: #2c2922;
  --muted: #6b6555;
  --muted-2: #948c79;
  --rule: #d9d2c2;
  --accent: #1f3a73;
  --accent-soft: #dbe1ee;
  --solved: #4a6b3d;
  --solved-soft: #d9e3cf;
  --partial: #a87a1d;
  --partial-soft: #ecdcb6;
  --unsolved: #b6ad99;

  --serif: 'Lora', Georgia, serif;
  --sans: 'Inter', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;

  --radius: 4px;
  --speed-ms: 110ms;
}

[data-dark="1"] {
  --paper: #15140f;
  --paper-2: #1c1a14;
  --ink: #f1ece0;
  /* ... dark overrides ... */
}
```

The `--accent`, `--serif`, `--sans`, `--mono`, and typography-pair switching code from the prototype's tweaks panel is **removed** — values are hardcoded to the chosen defaults.

---

## Component Props

All components are typed against `shared/contracts.ts`. No new types are added to contracts.

### Header
```ts
interface HeaderProps {
  puzzle: Puzzle | null;
  solverState: SolverState;
  darkMode: boolean;
  onScan: () => void;
  onSolve: () => void;
  onReset: () => void;
  onToggleDark: () => void;
  isSolving: boolean;
}
```

### Controls
```ts
interface ControlsProps {
  hintMode: boolean;
  onToggleHint: () => void;
  speed: 'slow' | 'med' | 'fast';
  onSetSpeed: (v: 'slow' | 'med' | 'fast') => void;
}
```

### Grid
```ts
interface GridProps {
  puzzle: Puzzle;
  clueStatus: Record<string, ClueStatus>;
  selectedClueId: string | null;
  recentCells: Set<string>;          // from PanelState — drives pop animation
  revealedCells: Record<string, string>; // "row:col" → letter, from onShowAnswer
  scanProgress: number | null;       // 0–1 during scanning
  onCellClick: (row: number, col: number) => void;
}
```

`Grid` reconstructs the 2D structure from `puzzle.cells` (flat array) using `cell.row` / `cell.col`. It derives selected-word cell keys from the clue whose `id === selectedClueId`, and cross-word keys from intersecting clues.

### ClueList
```ts
interface ClueListProps {
  clues: Clue[];
  selectedClueId: string | null;
  clueStatus: Record<string, ClueStatus>;
  currentSolveId: string | null;     // clue being actively solved (for pulse)
  onSelect: (id: string) => void;
}
```

### ClueDetail
```ts
interface ClueDetailProps {
  clue: Clue | null;
  puzzle: Puzzle | null;
  candidates: Candidate[];           // state.candidates[clue.id] ?? []
  explanation: string | null;        // state.explanations[clue.id] — shown as hint text
  hintMode: boolean;
  copied: boolean;
  showAnswer: boolean;
  onShowAnswer: () => void;
  onCopy: () => void;
}
```

The `clue.pattern` field from contracts (the `_`-masked pattern string) drives the pattern cell display. Candidates come from `PanelState.candidates`, not from any clue field.

**`onShowAnswer` behaviour:** The prototype mutates a local grid state directly. In this architecture, the grid is derived from `state.puzzle.cells` (managed by the reducer). To avoid coupling the "Show answer" button to the reducer, `SidePanelApp` maintains a separate `revealedCells: Record<string, string>` local state (keyed `"row:col"`). `onShowAnswer` populates this map with the top candidate's letters for the selected clue's cell positions. `Grid` merges `revealedCells` over `puzzle.cells` when rendering letters. `showAnswer` is `true` once the clue has been revealed, disabling the button.

### ActivityRail
```ts
interface ActivityRailProps {
  events: Array<{ kind: 'info' | 'candidate' | 'commit'; msg: string; t: string }>;
}
```

Shown only when `solverState === 'solving'`. Events are built in `SidePanelApp` as solver events arrive, formatted as `"clueId ← ANSWER  confidence%"`. The `t` field is a `"SS.cs"` timestamp string (seconds.centiseconds elapsed since solve start), produced by a `fmtTime(ms)` helper in `SidePanelApp`.

### EmptyState / ErrorState
```ts
interface EmptyStateProps { onScan: () => void; }
interface ErrorStateProps { message: string | null; onRetry: () => void; }
```

---

## Data Model Adaptations

| Prototype field | contracts.ts field | Resolution |
|---|---|---|
| `clue.dir` | `clue.direction` | Mapped in `ClueList` / `Grid` props |
| `clue.cells: [r,c][]` | `clue.cells: {row,col}[]` | Destructured as `{row, col}` in all components |
| `cell.black` | `cell.isBlack` | Mapped in `Grid` render |
| `cell.num` | `cell.number` | Mapped in `Grid` render |
| `puzzle.width/height` | `puzzle.dimensions.cols/rows` | Mapped in `Grid` |
| `clue.candidates[]` | `state.candidates[id]` | Passed as prop from `SidePanelApp` |
| `clue.hint` | `state.explanations[id]` | Passed as `explanation` prop to `ClueDetail` |

The flat `Cell[]` → 2D grid reconstruction in `Grid.tsx`:
```ts
const grid = Array.from({ length: rows }, (_, r) =>
  Array.from({ length: cols }, (_, c) =>
    cells.find(cell => cell.row === r && cell.col === c)!
  )
);
```

---

## Dark Mode

`darkMode` state lives in `SidePanelApp`. On mount, it reads `localStorage.getItem('cc-dark') === '1'`. On toggle:

```ts
function onToggleDark() {
  const next = !darkMode;
  setDarkMode(next);
  document.documentElement.dataset.dark = next ? '1' : '0';
  localStorage.setItem('cc-dark', next ? '1' : '0');
}
```

Initial application (before first render) is handled by a `useEffect` in `SidePanelApp` that syncs `document.documentElement.dataset.dark` from state.

---

## Build Changes

### `frontend/index.html`
Add before `</head>`:
```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,500;0,600;1,400&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
```

### `frontend/postcss.config.js`
```js
export default {};
```

### `frontend/tailwind.config.js`
Deleted.

### `frontend/package.json`
`tailwindcss` and `autoprefixer` devDependencies can be removed (optional cleanup — they're no longer referenced by the build).

---

## SidePanelApp Orchestration

`SidePanelApp` after the rewrite:
- Owns: `darkMode`, `hintMode`, `speed`, `scanProgress`, `activityEvents`, `currentSolveId`, `showAnswer`, `copied`, `revealedCells` — all local UI state
- Delegates: all visual rendering to components
- Unchanged: `useReducer(panelReducer)`, `onScanPuzzle`, `onSolve`, `onCopyAnswer` logic

The `scanProgress` animation (0→1 over ~1400ms) runs in `SidePanelApp` during the `scanning` state, driving the sweep line in `Grid`.

The `activityEvents` array is built as solver events arrive — each `candidate_found` and `answer_committed` event appends a formatted line shown in `ActivityRail`. It is reset to `[]` when a new solve starts.

`currentSolveId` is a `useState<string | null>` in `SidePanelApp`. It is set to `event.clue_id` when a `candidate_found` event arrives and cleared to `null` when `solve_complete` arrives. This drives the pulse indicator on the active clue row in `ClueList`.

---

## Out of Scope

- Tweaks panel (dev-only, not in production)
- State switcher bar (demo-only)
- Typography pair switching (Lora is fixed)
- Density switching (regular is fixed)
- Accent colour picker
- `frontend-claude/` directory itself (left as-is for reference)
