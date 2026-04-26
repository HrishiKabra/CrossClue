# CrossClue UI Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Tailwind-based `SidePanelApp.tsx` with the editorial newsprint design from `frontend-claude/`, split into focused TypeScript component files using the `cc-` CSS design system.

**Architecture:** Tailwind is removed from the build; `styles.css` is replaced with the `cc-` design system from the prototype. Nine new component files are created under `frontend/src/panel/` (matching the prototype's component model 1:1). `SidePanelApp.tsx` becomes a thin orchestrator owning only local UI state; all data contracts and the reducer remain untouched.

**Tech Stack:** React 18, TypeScript 5, Vite 5, Vitest + @testing-library/react, Google Fonts (Lora / Inter / JetBrains Mono)

---

## File Map

| Action | Path | Notes |
|---|---|---|
| Delete | `frontend/tailwind.config.js` | Tailwind removed |
| Modify | `frontend/postcss.config.js` | Remove tailwindcss plugin |
| Modify | `frontend/index.html` | Add Google Fonts, remove `bg-crossclue-bg` body class |
| Replace | `frontend/src/panel/styles.css` | Full `cc-` design system |
| Create | `frontend/src/panel/icons.tsx` | SVG icon components |
| Create | `frontend/src/panel/EmptyState.tsx` | |
| Create | `frontend/src/panel/EmptyState.test.tsx` | |
| Create | `frontend/src/panel/ErrorState.tsx` | |
| Create | `frontend/src/panel/ErrorState.test.tsx` | |
| Create | `frontend/src/panel/ActivityRail.tsx` | |
| Create | `frontend/src/panel/ActivityRail.test.tsx` | |
| Create | `frontend/src/panel/Header.tsx` | |
| Create | `frontend/src/panel/Header.test.tsx` | |
| Create | `frontend/src/panel/Controls.tsx` | |
| Create | `frontend/src/panel/Controls.test.tsx` | |
| Create | `frontend/src/panel/ClueList.tsx` | |
| Create | `frontend/src/panel/ClueList.test.tsx` | |
| Create | `frontend/src/panel/Grid.tsx` | |
| Create | `frontend/src/panel/Grid.test.tsx` | |
| Create | `frontend/src/panel/ClueDetail.tsx` | |
| Create | `frontend/src/panel/ClueDetail.test.tsx` | |
| Rewrite | `frontend/src/panel/SidePanelApp.tsx` | Thin orchestrator |
| Update | `frontend/src/panel/SidePanelApp.test.tsx` | Update selectors |
| Untouched | `frontend/src/panel/state.ts` | |
| Untouched | `frontend/src/panel/extensionApi.ts` | |
| Untouched | `frontend/src/panel/mockData.ts` | |
| Untouched | `frontend/src/extension/**` | |
| Untouched | `shared/contracts.ts` | |

---

## Task 1: Remove Tailwind from the build

**Files:**
- Delete: `frontend/tailwind.config.js`
- Modify: `frontend/postcss.config.js`
- Modify: `frontend/index.html`

- [ ] **Step 1: Delete tailwind.config.js**

```bash
rm frontend/tailwind.config.js
```

- [ ] **Step 2: Empty the PostCSS config**

Replace the entire contents of `frontend/postcss.config.js`:

```js
export default {};
```

- [ ] **Step 3: Clean up index.html**

Replace `frontend/index.html` with:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CrossClue</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/panel/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 4: Verify the build still compiles**

```bash
cd frontend && npm run build
```

Expected: build succeeds (exit 0). CSS output will be empty until Task 2.

- [ ] **Step 5: Commit**

```bash
git add frontend/postcss.config.js frontend/index.html
git commit -m "build: remove Tailwind from PostCSS pipeline"
```

---

## Task 2: Add Google Fonts + replace styles.css

**Files:**
- Modify: `frontend/index.html`
- Replace: `frontend/src/panel/styles.css`

- [ ] **Step 1: Add Google Fonts to index.html**

Replace `frontend/index.html` with:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CrossClue</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,500;0,600;1,400&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/panel/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 2: Replace styles.css with the cc- design system**

Copy `frontend-claude/styles.css` to `frontend/src/panel/styles.css`, then open it and make one change — the `--serif` variable on line ~21:

```css
/* CHANGE THIS: */
--serif: 'Source Serif 4', 'Source Serif Pro', 'Georgia', serif;

/* TO THIS: */
--serif: 'Lora', Georgia, serif;
```

Leave everything else in the file exactly as-is. The dark mode block, all `cc-` classes, animations, and component styles are unchanged.

- [ ] **Step 3: Verify build**

```bash
cd frontend && npm run build
```

Expected: build succeeds. The CSS output will now contain the `cc-` system but the panel will be unstyled until components use `cc-` classes.

- [ ] **Step 4: Commit**

```bash
git add frontend/index.html frontend/src/panel/styles.css
git commit -m "style: add cc- design system, Google Fonts, drop Tailwind"
```

---

## Task 3: Create icons.tsx

**Files:**
- Create: `frontend/src/panel/icons.tsx`

No test needed — pure inline SVG components with no logic.

- [ ] **Step 1: Create `frontend/src/panel/icons.tsx`**

```tsx
export const IcoScan = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 4V2.5A.5.5 0 0 1 2.5 2H4M12 2h1.5a.5.5 0 0 1 .5.5V4M14 12v1.5a.5.5 0 0 1-.5.5H12M4 14H2.5a.5.5 0 0 1-.5-.5V12" />
    <line x1="2.5" y1="8" x2="13.5" y2="8" />
  </svg>
);

export const IcoPlay = ({ size = 12 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
    <path d="M3 2v8l7-4z" />
  </svg>
);

export const IcoPause = ({ size = 12 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
    <rect x="3" y="2" width="2.5" height="8" /><rect x="6.5" y="2" width="2.5" height="8" />
  </svg>
);

export const IcoCopy = ({ size = 12 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="4" width="8" height="8" rx="1.2" /><path d="M2 9V3a1 1 0 0 1 1-1h6" />
  </svg>
);

export const IcoBulb = ({ size = 12 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 2a4 4 0 0 0-2.5 7.2V11h5V9.2A4 4 0 0 0 7 2z" /><line x1="5.5" y1="12.5" x2="8.5" y2="12.5" />
  </svg>
);

export const IcoArrow = ({ size = 10 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 5h6M5 2l3 3-3 3" />
  </svg>
);

export const IcoReload = ({ size = 12 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 7a5 5 0 0 1 8.5-3.5L12 5M12 2v3h-3M12 7a5 5 0 0 1-8.5 3.5L2 9M2 12V9h3" />
  </svg>
);

export const IcoWarn = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 2 1.5 13.5h13L8 2zM8 6.5v3.5M8 12h.01" />
  </svg>
);

export const IcoCheck = ({ size = 10 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 5l2 2 4-4" />
  </svg>
);

export const IcoSpark = ({ size = 12 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
    <path d="M6 0l1.2 4 .8.8 4 1.2-4 1.2-.8.8L6 12l-1.2-4-.8-.8L0 6l4-1.2.8-.8z" />
  </svg>
);

export const IcoX = ({ size = 10 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
    <path d="M2 2l6 6M8 2l-6 6" />
  </svg>
);
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/panel/icons.tsx
git commit -m "feat: add Ico* SVG icon components"
```

---

## Task 4: EmptyState + ErrorState

**Files:**
- Create: `frontend/src/panel/EmptyState.tsx`
- Create: `frontend/src/panel/EmptyState.test.tsx`
- Create: `frontend/src/panel/ErrorState.tsx`
- Create: `frontend/src/panel/ErrorState.test.tsx`

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/panel/EmptyState.test.tsx`:

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  test("renders heading and scan button", () => {
    const onScan = vi.fn();
    render(<EmptyState onScan={onScan} />);
    expect(screen.getByRole("heading", { name: "No puzzle detected" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /scan this tab/i })).toBeInTheDocument();
  });

  test("calls onScan when button clicked", () => {
    const onScan = vi.fn();
    render(<EmptyState onScan={onScan} />);
    fireEvent.click(screen.getByRole("button", { name: /scan this tab/i }));
    expect(onScan).toHaveBeenCalledOnce();
  });
});
```

Create `frontend/src/panel/ErrorState.test.tsx`:

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { ErrorState } from "./ErrorState";

describe("ErrorState", () => {
  test("renders default message when none provided", () => {
    render(<ErrorState message={null} onRetry={vi.fn()} />);
    expect(screen.getByRole("heading", { name: /couldn't read this page/i })).toBeInTheDocument();
    expect(screen.getByText(/no crossword grid was found/i)).toBeInTheDocument();
  });

  test("renders custom error message", () => {
    render(<ErrorState message="Crossword grid not found in visible DOM" onRetry={vi.fn()} />);
    expect(screen.getByText("Crossword grid not found in visible DOM")).toBeInTheDocument();
  });

  test("calls onRetry when button clicked", () => {
    const onRetry = vi.fn();
    render(<ErrorState message={null} onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
cd frontend && npx vitest run src/panel/EmptyState.test.tsx src/panel/ErrorState.test.tsx
```

Expected: FAIL — `Cannot find module './EmptyState'` and `Cannot find module './ErrorState'`

- [ ] **Step 3: Create EmptyState.tsx**

```tsx
import { IcoScan } from "./icons";

interface EmptyStateProps {
  onScan: () => void;
}

const BLACK_CELLS = new Set([4, 9, 15, 20, 24]);

export function EmptyState({ onScan }: EmptyStateProps): JSX.Element {
  return (
    <div className="cc-empty">
      <div className="cc-empty-art">
        <div className="cc-empty-grid">
          {Array.from({ length: 25 }).map((_, i) => (
            <div key={i} className={`cc-empty-cell${BLACK_CELLS.has(i) ? " b" : ""}`} />
          ))}
        </div>
      </div>
      <h2 className="cc-empty-h">No puzzle detected</h2>
      <p className="cc-empty-p">
        Open a crossword in your active tab, then scan to import the grid.
      </p>
      <button className="cc-btn cc-btn-primary cc-btn-lg" onClick={onScan}>
        <IcoScan size={13} />
        <span>Scan this tab</span>
      </button>
    </div>
  );
}
```

- [ ] **Step 4: Create ErrorState.tsx**

```tsx
import { IcoReload, IcoWarn } from "./icons";

interface ErrorStateProps {
  message: string | null;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps): JSX.Element {
  return (
    <div className="cc-error">
      <div className="cc-error-mark">
        <IcoWarn size={20} />
      </div>
      <h2 className="cc-error-h">Couldn't read this page</h2>
      <p className="cc-error-p">
        {message ?? "No crossword grid was found on the active tab."}
      </p>
      <div className="cc-error-actions">
        <button className="cc-btn cc-btn-primary" onClick={onRetry}>
          <IcoReload size={11} />
          <span>Try again</span>
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Run tests to confirm they pass**

```bash
cd frontend && npx vitest run src/panel/EmptyState.test.tsx src/panel/ErrorState.test.tsx
```

Expected: PASS — 5 tests pass

- [ ] **Step 6: Commit**

```bash
git add frontend/src/panel/EmptyState.tsx frontend/src/panel/EmptyState.test.tsx \
        frontend/src/panel/ErrorState.tsx frontend/src/panel/ErrorState.test.tsx
git commit -m "feat: add EmptyState and ErrorState components"
```

---

## Task 5: ActivityRail

**Files:**
- Create: `frontend/src/panel/ActivityRail.tsx`
- Create: `frontend/src/panel/ActivityRail.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `frontend/src/panel/ActivityRail.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { ActivityRail } from "./ActivityRail";
import type { ActivityEvent } from "./ActivityRail";

const events: ActivityEvent[] = [
  { kind: "info",      msg: "pattern_match :: building constraints", t: "00.00" },
  { kind: "candidate", msg: "1A ← ADIEU  94%",                       t: "00.22" },
  { kind: "commit",    msg: "1A = ADIEU  ✓",                          t: "00.44" },
];

describe("ActivityRail", () => {
  test("renders null when no events", () => {
    const { container } = render(<ActivityRail events={[]} />);
    expect(container.firstChild).toBeNull();
  });

  test("renders up to last 4 events", () => {
    render(<ActivityRail events={events} />);
    expect(screen.getByText("1A ← ADIEU  94%")).toBeInTheDocument();
    expect(screen.getByText("1A = ADIEU  ✓")).toBeInTheDocument();
  });

  test("shows event count", () => {
    render(<ActivityRail events={events} />);
    expect(screen.getByText("3")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run to confirm failure**

```bash
cd frontend && npx vitest run src/panel/ActivityRail.test.tsx
```

Expected: FAIL — `Cannot find module './ActivityRail'`

- [ ] **Step 3: Create ActivityRail.tsx**

```tsx
export interface ActivityEvent {
  kind: "info" | "candidate" | "commit";
  msg: string;
  t: string;
}

interface ActivityRailProps {
  events: ActivityEvent[];
}

export function ActivityRail({ events }: ActivityRailProps): JSX.Element | null {
  if (!events.length) return null;
  return (
    <div className="cc-rail">
      <div className="cc-rail-h">
        <span className="cc-rail-pulse" />
        <span>Solver thinking</span>
        <span className="cc-mono cc-rail-c">{events.length}</span>
      </div>
      <ul className="cc-rail-ul">
        {events.slice(-4).map((e, i) => (
          <li key={i} className={`cc-rail-li cc-rail-${e.kind}`}>
            <span className="cc-mono cc-rail-t">{e.t}</span>
            <span className="cc-rail-msg">{e.msg}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 4: Run tests to confirm pass**

```bash
cd frontend && npx vitest run src/panel/ActivityRail.test.tsx
```

Expected: PASS — 3 tests pass

- [ ] **Step 5: Commit**

```bash
git add frontend/src/panel/ActivityRail.tsx frontend/src/panel/ActivityRail.test.tsx
git commit -m "feat: add ActivityRail solve event log component"
```

---

## Task 6: Header

**Files:**
- Create: `frontend/src/panel/Header.tsx`
- Create: `frontend/src/panel/Header.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `frontend/src/panel/Header.test.tsx`:

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { Header } from "./Header";
import type { Puzzle } from "../../../shared/contracts";

const puzzle: Puzzle = {
  title: "Mini",
  dimensions: { rows: 5, cols: 5 },
  cells: [],
  clues: [],
};

describe("Header", () => {
  test("renders brand name", () => {
    render(
      <Header puzzle={null} solverState="idle" darkMode={false}
        onScan={vi.fn()} onSolve={vi.fn()} onReset={vi.fn()} onToggleDark={vi.fn()} isSolving={false} />
    );
    expect(screen.getByRole("heading", { level: 1, name: "CrossClue" })).toBeInTheDocument();
  });

  test("shows puzzle title when puzzle is present", () => {
    render(
      <Header puzzle={puzzle} solverState="ready" darkMode={false}
        onScan={vi.fn()} onSolve={vi.fn()} onReset={vi.fn()} onToggleDark={vi.fn()} isSolving={false} />
    );
    expect(screen.getByText("MINI")).toBeInTheDocument();
  });

  test("scan button is disabled when not idle or error", () => {
    render(
      <Header puzzle={puzzle} solverState="ready" darkMode={false}
        onScan={vi.fn()} onSolve={vi.fn()} onReset={vi.fn()} onToggleDark={vi.fn()} isSolving={false} />
    );
    expect(screen.getByRole("button", { name: /scan puzzle/i })).toBeDisabled();
  });

  test("calls onToggleDark when dark mode button clicked", () => {
    const onToggleDark = vi.fn();
    render(
      <Header puzzle={null} solverState="idle" darkMode={false}
        onScan={vi.fn()} onSolve={vi.fn()} onReset={vi.fn()} onToggleDark={onToggleDark} isSolving={false} />
    );
    fireEvent.click(screen.getByRole("button", { name: /toggle dark mode/i }));
    expect(onToggleDark).toHaveBeenCalledOnce();
  });

  test("solve button shows Pause when solving", () => {
    render(
      <Header puzzle={puzzle} solverState="solving" darkMode={false}
        onScan={vi.fn()} onSolve={vi.fn()} onReset={vi.fn()} onToggleDark={vi.fn()} isSolving={true} />
    );
    expect(screen.getByRole("button", { name: /pause/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run to confirm failure**

```bash
cd frontend && npx vitest run src/panel/Header.test.tsx
```

Expected: FAIL — `Cannot find module './Header'`

- [ ] **Step 3: Create Header.tsx**

```tsx
import type { Puzzle } from "../../../shared/contracts";
import type { SolverState } from "./state";
import { IcoPause, IcoPlay, IcoReload, IcoScan } from "./icons";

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

export function Header({
  puzzle, solverState, darkMode,
  onScan, onSolve, onReset, onToggleDark, isSolving,
}: HeaderProps): JSX.Element {
  const canScan = solverState === "idle" || solverState === "error";
  const canSolve = solverState === "ready" || solverState === "solving" || solverState === "complete";
  const solveLabel = isSolving ? "Pause" : solverState === "complete" ? "Solved" : "Solve";

  return (
    <header className="cc-hd">
      <div className="cc-hd-row">
        <div className="cc-brand">
          <div className="cc-brand-mark">
            <span className="cc-brand-letter">C</span>
            <span className="cc-brand-letter">C</span>
          </div>
          <div className="cc-brand-text">
            <h1 className="cc-brand-name">CrossClue</h1>
            <div className="cc-brand-sub">
              {puzzle?.title ? (
                <>
                  <span className="cc-mono">{puzzle.title.toUpperCase()}</span>
                  <span className="cc-dot-sep">·</span>
                </>
              ) : null}
              <span>v0.1</span>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <button
            className={`cc-toggle${darkMode ? " on" : ""}`}
            onClick={onToggleDark}
            aria-pressed={darkMode}
            aria-label="Toggle dark mode"
            title="Toggle dark mode"
          >
            <i />
          </button>
          <button className="cc-icon-btn" onClick={onReset} title="Reset puzzle" aria-label="Reset">
            <IcoReload size={13} />
          </button>
        </div>
      </div>
      <div className="cc-hd-actions">
        <button className="cc-btn cc-btn-ghost" onClick={onScan} disabled={!canScan}>
          <IcoScan size={13} />
          <span>Scan puzzle</span>
        </button>
        <button className="cc-btn cc-btn-primary" onClick={onSolve} disabled={!canSolve}>
          {isSolving ? <IcoPause size={11} /> : <IcoPlay size={11} />}
          <span>{solveLabel}</span>
        </button>
      </div>
    </header>
  );
}
```

- [ ] **Step 4: Run tests to confirm pass**

```bash
cd frontend && npx vitest run src/panel/Header.test.tsx
```

Expected: PASS — 5 tests pass

- [ ] **Step 5: Commit**

```bash
git add frontend/src/panel/Header.tsx frontend/src/panel/Header.test.tsx
git commit -m "feat: add Header component with dark mode toggle"
```

---

## Task 7: Controls

**Files:**
- Create: `frontend/src/panel/Controls.tsx`
- Create: `frontend/src/panel/Controls.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `frontend/src/panel/Controls.test.tsx`:

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { Controls } from "./Controls";

describe("Controls", () => {
  test("renders hint toggle and speed controls", () => {
    render(<Controls hintMode={false} onToggleHint={vi.fn()} speed="med" onSetSpeed={vi.fn()} />);
    expect(screen.getByRole("button", { name: /toggle hint mode/i })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: /solve speed/i })).toBeInTheDocument();
  });

  test("hint toggle reflects hintMode prop", () => {
    render(<Controls hintMode={true} onToggleHint={vi.fn()} speed="med" onSetSpeed={vi.fn()} />);
    expect(screen.getByRole("button", { name: /toggle hint mode/i })).toHaveAttribute("aria-pressed", "true");
  });

  test("calls onToggleHint when hints button clicked", () => {
    const onToggleHint = vi.fn();
    render(<Controls hintMode={false} onToggleHint={onToggleHint} speed="med" onSetSpeed={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /toggle hint mode/i }));
    expect(onToggleHint).toHaveBeenCalledOnce();
  });

  test("calls onSetSpeed with correct value", () => {
    const onSetSpeed = vi.fn();
    render(<Controls hintMode={false} onToggleHint={vi.fn()} speed="med" onSetSpeed={onSetSpeed} />);
    fireEvent.click(screen.getByRole("button", { name: "Fast" }));
    expect(onSetSpeed).toHaveBeenCalledWith("fast");
  });
});
```

- [ ] **Step 2: Run to confirm failure**

```bash
cd frontend && npx vitest run src/panel/Controls.test.tsx
```

Expected: FAIL — `Cannot find module './Controls'`

- [ ] **Step 3: Create Controls.tsx**

```tsx
interface ControlsProps {
  hintMode: boolean;
  onToggleHint: () => void;
  speed: "slow" | "med" | "fast";
  onSetSpeed: (v: "slow" | "med" | "fast") => void;
}

const SPEEDS: Array<{ value: "slow" | "med" | "fast"; label: string }> = [
  { value: "slow", label: "Slow" },
  { value: "med",  label: "Med"  },
  { value: "fast", label: "Fast" },
];

export function Controls({ hintMode, onToggleHint, speed, onSetSpeed }: ControlsProps): JSX.Element {
  return (
    <div className="cc-controls">
      <div className="cc-ctl-group">
        <span className="cc-ctl-label">Hints</span>
        <button
          className={`cc-toggle${hintMode ? " on" : ""}`}
          onClick={onToggleHint}
          aria-pressed={hintMode}
          aria-label="Toggle hint mode"
        >
          <i />
        </button>
      </div>
      <div className="cc-ctl-group">
        <span className="cc-ctl-label">Speed</span>
        <div className="cc-seg" role="group" aria-label="Solve speed">
          {SPEEDS.map((s) => (
            <button
              key={s.value}
              className={speed === s.value ? "on" : ""}
              onClick={() => onSetSpeed(s.value)}
              aria-pressed={speed === s.value}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run tests to confirm pass**

```bash
cd frontend && npx vitest run src/panel/Controls.test.tsx
```

Expected: PASS — 4 tests pass

- [ ] **Step 5: Commit**

```bash
git add frontend/src/panel/Controls.tsx frontend/src/panel/Controls.test.tsx
git commit -m "feat: add Controls component (hints toggle + speed selector)"
```

---

## Task 8: ClueList

**Files:**
- Create: `frontend/src/panel/ClueList.tsx`
- Create: `frontend/src/panel/ClueList.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `frontend/src/panel/ClueList.test.tsx`:

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { ClueList } from "./ClueList";
import type { Clue } from "../../../shared/contracts";

const clues: Clue[] = [
  { id: "1A", number: 1, text: "French farewell", length: 5, pattern: "A_I_U",
    direction: "across", cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }, { row: 0, col: 3 }, { row: 0, col: 4 }] },
  { id: "2D", number: 2, text: "Opposite of in", length: 3, pattern: "O_T",
    direction: "down", cells: [{ row: 1, col: 0 }, { row: 2, col: 0 }, { row: 3, col: 0 }] },
];

describe("ClueList", () => {
  test("renders across and down section headings", () => {
    render(<ClueList clues={clues} selectedClueId={null} clueStatus={{}} currentSolveId={null} onSelect={vi.fn()} />);
    expect(screen.getByText("Across")).toBeInTheDocument();
    expect(screen.getByText("Down")).toBeInTheDocument();
  });

  test("renders clue text for each clue", () => {
    render(<ClueList clues={clues} selectedClueId={null} clueStatus={{}} currentSolveId={null} onSelect={vi.fn()} />);
    expect(screen.getByText("French farewell")).toBeInTheDocument();
    expect(screen.getByText("Opposite of in")).toBeInTheDocument();
  });

  test("applies 'on' class to selected clue", () => {
    render(<ClueList clues={clues} selectedClueId="1A" clueStatus={{}} currentSolveId={null} onSelect={vi.fn()} />);
    const item = screen.getByText("French farewell").closest("li")!;
    expect(item).toHaveClass("on");
  });

  test("calls onSelect with correct id when clue clicked", () => {
    const onSelect = vi.fn();
    render(<ClueList clues={clues} selectedClueId={null} clueStatus={{}} currentSolveId={null} onSelect={onSelect} />);
    fireEvent.click(screen.getByText("French farewell").closest("li")!);
    expect(onSelect).toHaveBeenCalledWith("1A");
  });

  test("applies 'solving' class to currentSolveId clue", () => {
    render(<ClueList clues={clues} selectedClueId={null} clueStatus={{}} currentSolveId="2D" onSelect={vi.fn()} />);
    const item = screen.getByText("Opposite of in").closest("li")!;
    expect(item).toHaveClass("solving");
  });
});
```

- [ ] **Step 2: Run to confirm failure**

```bash
cd frontend && npx vitest run src/panel/ClueList.test.tsx
```

Expected: FAIL — `Cannot find module './ClueList'`

- [ ] **Step 3: Create ClueList.tsx**

```tsx
import type { Clue, ClueStatus } from "../../../shared/contracts";

interface ClueListProps {
  clues: Clue[];
  selectedClueId: string | null;
  clueStatus: Record<string, ClueStatus>;
  currentSolveId: string | null;
  onSelect: (id: string) => void;
}

function Section({
  title, items, selectedClueId, clueStatus, currentSolveId, onSelect,
}: {
  title: string;
  items: Clue[];
  selectedClueId: string | null;
  clueStatus: Record<string, ClueStatus>;
  currentSolveId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="cc-clue-section">
      <h3 className="cc-clue-h">{title}</h3>
      <ul className="cc-clue-ul">
        {items.map((cl) => {
          const status = clueStatus[cl.id] ?? "unsolved";
          const isActive = selectedClueId === cl.id;
          const isSolving = currentSolveId === cl.id;
          const cls = ["cc-clue-li", isActive ? "on" : "", isSolving ? "solving" : ""]
            .filter(Boolean).join(" ");
          return (
            <li
              key={cl.id}
              className={cls}
              onClick={() => onSelect(cl.id)}
              onKeyDown={(e) => e.key === "Enter" && onSelect(cl.id)}
              role="button"
              tabIndex={0}
            >
              <span className={`cc-clue-status cc-clue-status-${status}`} aria-label={status} />
              <span className="cc-clue-num">{cl.number}</span>
              <span className="cc-clue-text">{cl.text}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function ClueList({ clues, selectedClueId, clueStatus, currentSolveId, onSelect }: ClueListProps): JSX.Element {
  const acrosses = clues.filter((c) => c.direction === "across").sort((a, b) => a.number - b.number);
  const downs = clues.filter((c) => c.direction === "down").sort((a, b) => a.number - b.number);
  return (
    <div className="cc-cluelist">
      <Section title="Across" items={acrosses} selectedClueId={selectedClueId} clueStatus={clueStatus} currentSolveId={currentSolveId} onSelect={onSelect} />
      <Section title="Down"   items={downs}    selectedClueId={selectedClueId} clueStatus={clueStatus} currentSolveId={currentSolveId} onSelect={onSelect} />
    </div>
  );
}
```

- [ ] **Step 4: Run tests to confirm pass**

```bash
cd frontend && npx vitest run src/panel/ClueList.test.tsx
```

Expected: PASS — 5 tests pass

- [ ] **Step 5: Commit**

```bash
git add frontend/src/panel/ClueList.tsx frontend/src/panel/ClueList.test.tsx
git commit -m "feat: add ClueList component"
```

---

## Task 9: Grid

**Files:**
- Create: `frontend/src/panel/Grid.tsx`
- Create: `frontend/src/panel/Grid.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `frontend/src/panel/Grid.test.tsx`:

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { Grid } from "./Grid";
import type { Puzzle } from "../../../shared/contracts";

const puzzle: Puzzle = {
  dimensions: { rows: 2, cols: 3 },
  cells: [
    { row: 0, col: 0, isBlack: false, letter: "A", number: 1 },
    { row: 0, col: 1, isBlack: false, letter: null },
    { row: 0, col: 2, isBlack: true,  letter: null },
    { row: 1, col: 0, isBlack: false, letter: "B", number: 2 },
    { row: 1, col: 1, isBlack: false, letter: null },
    { row: 1, col: 2, isBlack: false, letter: null },
  ],
  clues: [
    { id: "1A", number: 1, text: "A clue", length: 2, pattern: "A_",
      direction: "across", cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }] },
  ],
};

describe("Grid", () => {
  test("renders grid with correct aria-label", () => {
    render(<Grid puzzle={puzzle} clueStatus={{}} selectedClueId={null}
      recentCells={new Set()} revealedCells={{}} scanProgress={null} onCellClick={vi.fn()} />);
    expect(screen.getByRole("grid", { name: "Crossword grid" })).toBeInTheDocument();
  });

  test("renders black cell with cc-cell-black class", () => {
    render(<Grid puzzle={puzzle} clueStatus={{}} selectedClueId={null}
      recentCells={new Set()} revealedCells={{}} scanProgress={null} onCellClick={vi.fn()} />);
    const blackCells = document.querySelectorAll(".cc-cell-black");
    expect(blackCells.length).toBe(1);
  });

  test("applies cc-cell-active to cells in selected clue", () => {
    render(<Grid puzzle={puzzle} clueStatus={{}} selectedClueId="1A"
      recentCells={new Set()} revealedCells={{}} scanProgress={null} onCellClick={vi.fn()} />);
    const activeCells = document.querySelectorAll(".cc-cell-active");
    expect(activeCells.length).toBe(2);
  });

  test("displays cell letter from puzzle", () => {
    render(<Grid puzzle={puzzle} clueStatus={{}} selectedClueId={null}
      recentCells={new Set()} revealedCells={{}} scanProgress={null} onCellClick={vi.fn()} />);
    expect(screen.getByText("A")).toBeInTheDocument();
    expect(screen.getByText("B")).toBeInTheDocument();
  });

  test("displays revealedCells letter over puzzle letter", () => {
    render(<Grid puzzle={puzzle} clueStatus={{}} selectedClueId={null}
      recentCells={new Set()} revealedCells={{ "0:1": "Z" }} scanProgress={null} onCellClick={vi.fn()} />);
    expect(screen.getByText("Z")).toBeInTheDocument();
  });

  test("applies cc-cell-pop to recent cells", () => {
    render(<Grid puzzle={puzzle} clueStatus={{}} selectedClueId={null}
      recentCells={new Set(["0:0"])} revealedCells={{}} scanProgress={null} onCellClick={vi.fn()} />);
    const popCells = document.querySelectorAll(".cc-cell-pop");
    expect(popCells.length).toBe(1);
  });

  test("calls onCellClick with row and col when cell clicked", () => {
    const onCellClick = vi.fn();
    render(<Grid puzzle={puzzle} clueStatus={{}} selectedClueId={null}
      recentCells={new Set()} revealedCells={{}} scanProgress={null} onCellClick={onCellClick} />);
    fireEvent.click(screen.getByRole("gridcell", { name: "row 1 col 1" }));
    expect(onCellClick).toHaveBeenCalledWith(0, 0);
  });
});
```

- [ ] **Step 2: Run to confirm failure**

```bash
cd frontend && npx vitest run src/panel/Grid.test.tsx
```

Expected: FAIL — `Cannot find module './Grid'`

- [ ] **Step 3: Create Grid.tsx**

```tsx
import type React from "react";
import type { ClueStatus, Puzzle } from "../../../shared/contracts";

interface GridProps {
  puzzle: Puzzle;
  clueStatus: Record<string, ClueStatus>;
  selectedClueId: string | null;
  recentCells: Set<string>;
  revealedCells: Record<string, string>;
  scanProgress: number | null;
  onCellClick: (row: number, col: number) => void;
}

export function Grid({
  puzzle, selectedClueId, recentCells, revealedCells, scanProgress, onCellClick,
}: GridProps): JSX.Element {
  const { rows, cols } = puzzle.dimensions;
  const cellLookup = new Map(puzzle.cells.map((c) => [`${c.row}:${c.col}`, c]));

  const selectedClue = puzzle.clues.find((c) => c.id === selectedClueId) ?? null;
  const selectedKeys = new Set((selectedClue?.cells ?? []).map(({ row, col }) => `${row}:${col}`));

  const crossKeys = new Set<string>();
  if (selectedClue) {
    for (const { row, col } of selectedClue.cells) {
      for (const clue of puzzle.clues) {
        if (clue.id === selectedClue.id) continue;
        if (clue.cells.some((c) => c.row === row && c.col === col)) {
          for (const c of clue.cells) crossKeys.add(`${c.row}:${c.col}`);
        }
      }
    }
  }

  const isSmall = cols <= 5;
  const cellPx = isSmall ? 60 : 23;

  return (
    <div
      className={`cc-grid-wrap${scanProgress != null ? " scanning" : ""}`}
      style={{ "--cell": `${cellPx}px` } as React.CSSProperties}
    >
      <div
        className={`cc-grid ${isSmall ? "cc-grid-mini" : "cc-grid-daily"}`}
        style={{
          gridTemplateColumns: `repeat(${cols}, var(--cell))`,
          gridTemplateRows: `repeat(${rows}, var(--cell))`,
        }}
        role="grid"
        aria-label="Crossword grid"
      >
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => {
            const cell = cellLookup.get(`${r}:${c}`);
            if (!cell) return null;
            const key = `${r}:${c}`;
            if (cell.isBlack) {
              return (
                <div key={key} className="cc-cell cc-cell-black" role="gridcell" aria-label="black cell" />
              );
            }
            const letter = revealedCells[key] ?? cell.letter ?? "";
            const isSelected = selectedKeys.has(key);
            const isCross = crossKeys.has(key) && !isSelected;
            const isScanning = scanProgress != null && r <= Math.floor(scanProgress * rows);
            const isRecent = recentCells.has(key);
            const cls = [
              "cc-cell",
              isSelected ? "cc-cell-active" : "",
              isCross    ? "cc-cell-cross"  : "",
              isScanning ? "cc-cell-scan"   : "",
              letter     ? "cc-cell-filled" : "",
              isRecent   ? "cc-cell-pop"    : "",
            ].filter(Boolean).join(" ");
            return (
              <div
                key={key}
                className={cls}
                onClick={() => onCellClick(r, c)}
                role="gridcell"
                aria-label={`row ${r + 1} col ${c + 1}`}
              >
                {cell.number != null && <span className="cc-cell-num">{cell.number}</span>}
                <span className="cc-cell-letter">{letter}</span>
              </div>
            );
          })
        )}
      </div>
      {scanProgress != null && (
        <div className="cc-scan-sweep" style={{ top: `calc(${scanProgress * 100}%)` }} />
      )}
    </div>
  );
}
```

- [ ] **Step 4: Run tests to confirm pass**

```bash
cd frontend && npx vitest run src/panel/Grid.test.tsx
```

Expected: PASS — 7 tests pass

- [ ] **Step 5: Commit**

```bash
git add frontend/src/panel/Grid.tsx frontend/src/panel/Grid.test.tsx
git commit -m "feat: add Grid component with cell highlights and scan sweep"
```

---

## Task 10: ClueDetail

**Files:**
- Create: `frontend/src/panel/ClueDetail.tsx`
- Create: `frontend/src/panel/ClueDetail.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `frontend/src/panel/ClueDetail.test.tsx`:

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { ClueDetail } from "./ClueDetail";
import type { Candidate, Clue, Puzzle } from "../../../shared/contracts";

const clue: Clue = {
  id: "1A", number: 1, text: "French farewell", length: 5, pattern: "A_I_U",
  direction: "across",
  cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }, { row: 0, col: 3 }, { row: 0, col: 4 }],
};

const puzzle: Puzzle = {
  dimensions: { rows: 1, cols: 5 },
  cells: [
    { row: 0, col: 0, isBlack: false, letter: "A", number: 1 },
    { row: 0, col: 1, isBlack: false, letter: null },
    { row: 0, col: 2, isBlack: false, letter: "I" },
    { row: 0, col: 3, isBlack: false, letter: null },
    { row: 0, col: 4, isBlack: false, letter: "U" },
  ],
  clues: [clue],
};

const candidates: Candidate[] = [
  { answer: "ADIEU", confidence: 0.94 },
  { answer: "ADIOS", confidence: 0.62, rejected: true },
];

describe("ClueDetail", () => {
  test("renders empty state when no clue", () => {
    render(<ClueDetail clue={null} puzzle={null} candidates={[]} explanation={null}
      hintMode={false} copied={false} showAnswer={false} revealedCells={{}}
      onShowAnswer={vi.fn()} onCopy={vi.fn()} />);
    expect(screen.getByText(/select a clue/i)).toBeInTheDocument();
  });

  test("renders clue text and direction badge", () => {
    render(<ClueDetail clue={clue} puzzle={puzzle} candidates={[]} explanation={null}
      hintMode={false} copied={false} showAnswer={false} revealedCells={{}}
      onShowAnswer={vi.fn()} onCopy={vi.fn()} />);
    expect(screen.getByText("French farewell")).toBeInTheDocument();
    expect(screen.getByText("1A")).toBeInTheDocument();
  });

  test("shows hint block when hintMode is true and explanation present", () => {
    render(<ClueDetail clue={clue} puzzle={puzzle} candidates={[]} explanation="It's French for goodbye."
      hintMode={true} copied={false} showAnswer={false} revealedCells={{}}
      onShowAnswer={vi.fn()} onCopy={vi.fn()} />);
    expect(screen.getByText("It's French for goodbye.")).toBeInTheDocument();
  });

  test("does not show hint block when hintMode is false", () => {
    render(<ClueDetail clue={clue} puzzle={puzzle} candidates={[]} explanation="It's French for goodbye."
      hintMode={false} copied={false} showAnswer={false} revealedCells={{}}
      onShowAnswer={vi.fn()} onCopy={vi.fn()} />);
    expect(screen.queryByText("It's French for goodbye.")).not.toBeInTheDocument();
  });

  test("renders candidates list", () => {
    render(<ClueDetail clue={clue} puzzle={puzzle} candidates={candidates} explanation={null}
      hintMode={false} copied={false} showAnswer={false} revealedCells={{}}
      onShowAnswer={vi.fn()} onCopy={vi.fn()} />);
    expect(screen.getByText("ADIEU")).toBeInTheDocument();
    expect(screen.getByText("ADIOS")).toBeInTheDocument();
  });

  test("calls onCopy when copy button clicked", () => {
    const onCopy = vi.fn();
    render(<ClueDetail clue={clue} puzzle={puzzle} candidates={[]} explanation={null}
      hintMode={false} copied={false} showAnswer={false} revealedCells={{}}
      onShowAnswer={vi.fn()} onCopy={onCopy} />);
    fireEvent.click(screen.getByRole("button", { name: /copy answer/i }));
    expect(onCopy).toHaveBeenCalledOnce();
  });

  test("show answer button is disabled after answer revealed", () => {
    render(<ClueDetail clue={clue} puzzle={puzzle} candidates={[]} explanation={null}
      hintMode={false} copied={false} showAnswer={true} revealedCells={{}}
      onShowAnswer={vi.fn()} onCopy={vi.fn()} />);
    expect(screen.getByRole("button", { name: /filled/i })).toBeDisabled();
  });

  test("shows filled letter from revealedCells in pattern", () => {
    render(<ClueDetail clue={clue} puzzle={puzzle} candidates={[]} explanation={null}
      hintMode={false} copied={false} showAnswer={false} revealedCells={{ "0:1": "D" }}
      onShowAnswer={vi.fn()} onCopy={vi.fn()} />);
    expect(screen.getByText("D")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run to confirm failure**

```bash
cd frontend && npx vitest run src/panel/ClueDetail.test.tsx
```

Expected: FAIL — `Cannot find module './ClueDetail'`

- [ ] **Step 3: Create ClueDetail.tsx**

```tsx
import type { Candidate, Clue, Puzzle } from "../../../shared/contracts";
import { IcoBulb, IcoCheck, IcoCopy, IcoSpark, IcoX } from "./icons";

interface ClueDetailProps {
  clue: Clue | null;
  puzzle: Puzzle | null;
  candidates: Candidate[];
  explanation: string | null;
  hintMode: boolean;
  copied: boolean;
  showAnswer: boolean;
  revealedCells: Record<string, string>;
  onShowAnswer: () => void;
  onCopy: () => void;
}

export function ClueDetail({
  clue, puzzle, candidates, explanation,
  hintMode, copied, showAnswer, revealedCells,
  onShowAnswer, onCopy,
}: ClueDetailProps): JSX.Element {
  if (!clue) {
    return (
      <div className="cc-detail cc-detail-empty">
        <div className="cc-detail-empty-mark"><IcoSpark size={14} /></div>
        <p>Select a clue to inspect candidates &amp; reasoning.</p>
      </div>
    );
  }

  const dirLabel = clue.direction === "across" ? "A" : "D";

  return (
    <div className="cc-detail">
      <div className="cc-detail-row1">
        <span className="cc-detail-meta">
          <span className="cc-detail-num">{clue.number}{dirLabel}</span>
          <span className="cc-detail-len cc-mono">{clue.length}</span>
        </span>
        <button className="cc-icon-btn cc-icon-btn-sm" onClick={onCopy} title="Copy answer" aria-label="Copy answer">
          {copied ? <IcoCheck size={11} /> : <IcoCopy size={11} />}
        </button>
      </div>

      <p className="cc-detail-clue">{clue.text}</p>

      <div className="cc-pattern">
        {clue.cells.map(({ row, col }, i) => {
          const puzzleCell = puzzle?.cells.find((c) => c.row === row && c.col === col);
          const letter = revealedCells[`${row}:${col}`] ?? puzzleCell?.letter ?? null;
          return (
            <span key={i} className={`cc-pat-cell${letter ? " on" : ""}`}>
              {letter ?? "·"}
            </span>
          );
        })}
      </div>

      {hintMode && explanation && (
        <div className="cc-hint">
          <div className="cc-hint-h">
            <IcoBulb size={11} />
            <span>Hint</span>
          </div>
          <p className="cc-hint-text">{explanation}</p>
        </div>
      )}

      {candidates.length > 0 && (
        <div className="cc-candidates">
          <div className="cc-cand-h">
            <span>Candidates</span>
            <span className="cc-cand-h-sub">solver reasoning</span>
          </div>
          <ul className="cc-cand-ul">
            {candidates.map((c, i) => {
              const pct = Math.round(c.confidence * 100);
              const isCommitted = i === 0 && !c.rejected;
              return (
                <li key={i} className={`cc-cand${isCommitted ? " cc-cand-committed" : c.rejected ? " cc-cand-rejected" : ""}`}>
                  <span className="cc-cand-num">{i + 1}</span>
                  <span className={`cc-cand-word${c.rejected ? " rej" : ""}`}>{c.answer}</span>
                  <span className="cc-cand-conf cc-mono">{pct}%</span>
                  <span className="cc-cand-bar"><span style={{ width: `${pct}%` }} /></span>
                  {isCommitted && <span className="cc-cand-tag cc-cand-tag-ok"><IcoCheck size={9} /> committed</span>}
                  {c.rejected  && <span className="cc-cand-tag cc-cand-tag-rej"><IcoX size={9} /> rejected</span>}
                  {c.explanation && <span className="cc-cand-why">{c.explanation}</span>}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="cc-detail-actions">
        <button className="cc-btn cc-btn-ghost" onClick={onShowAnswer} disabled={showAnswer}>
          {showAnswer ? "✓ Filled" : "Show answer"}
        </button>
        <button className="cc-btn cc-btn-ghost" onClick={onCopy}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run tests to confirm pass**

```bash
cd frontend && npx vitest run src/panel/ClueDetail.test.tsx
```

Expected: PASS — 8 tests pass

- [ ] **Step 5: Commit**

```bash
git add frontend/src/panel/ClueDetail.tsx frontend/src/panel/ClueDetail.test.tsx
git commit -m "feat: add ClueDetail component with pattern, hints, and candidates"
```

---

## Task 11: Rewrite SidePanelApp

**Files:**
- Modify: `frontend/src/panel/SidePanelApp.tsx`

- [ ] **Step 1: Replace SidePanelApp.tsx**

Replace the entire contents of `frontend/src/panel/SidePanelApp.tsx`:

```tsx
import { useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import type { Clue, SolverEvent } from "../../../shared/contracts";
import { scanPuzzle, streamSolve } from "./extensionApi";
import { mockEventStream, mockPuzzle } from "./mockData";
import { initialPanelState, panelReducer } from "./state";
import type { ActivityEvent } from "./ActivityRail";
import { ActivityRail } from "./ActivityRail";
import { ClueDetail } from "./ClueDetail";
import { ClueList } from "./ClueList";
import { Controls } from "./Controls";
import { EmptyState } from "./EmptyState";
import { ErrorState } from "./ErrorState";
import { Grid } from "./Grid";
import { Header } from "./Header";

function fmtTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const cs = Math.floor((ms % 1000) / 10);
  return `${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

const DELAY_MS: Record<"slow" | "med" | "fast", number> = { slow: 220, med: 120, fast: 60 };

export function SidePanelApp(): JSX.Element {
  const [state, dispatch] = useReducer(panelReducer, initialPanelState);

  // Local UI state — none of this touches the reducer
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("cc-dark") === "1");
  const [hintMode, setHintMode] = useState(false);
  const [speed, setSpeed] = useState<"slow" | "med" | "fast">("med");
  const [scanProgress, setScanProgress] = useState<number | null>(null);
  const [activityEvents, setActivityEvents] = useState<ActivityEvent[]>([]);
  const [currentSolveId, setCurrentSolveId] = useState<string | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [copied, setCopied] = useState(false);
  const [revealedCells, setRevealedCells] = useState<Record<string, string>>({});
  const [isReset, setIsReset] = useState(false);

  const solveStartRef = useRef(0);
  const cancelScanRef = useRef(false);

  // Sync dark mode to <html data-dark="1">
  useLayoutEffect(() => {
    document.documentElement.dataset.dark = darkMode ? "1" : "0";
  }, [darkMode]);

  function onToggleDark(): void {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem("cc-dark", next ? "1" : "0");
  }

  const selectedClue = useMemo(
    () => state.puzzle?.clues.find((c) => c.id === state.selectedClueId) ?? null,
    [state.puzzle, state.selectedClueId],
  );

  // ── Scan ──────────────────────────────────────────────────────────────────
  async function onScanPuzzle(): Promise<void> {
    setIsReset(false);
    dispatch({ type: "scan_started" });
    cancelScanRef.current = false;
    setScanProgress(0);

    const animateScan = async (): Promise<void> => {
      const dur = 1400;
      const start = performance.now();
      while (true) {
        if (cancelScanRef.current) return;
        const p = Math.min(1, (performance.now() - start) / dur);
        setScanProgress(p);
        if (p >= 1) break;
        await new Promise<void>((r) => setTimeout(r, 40));
      }
    };

    const hasChromeApi = typeof chrome !== "undefined" && Boolean(chrome.runtime?.sendMessage);
    const scanCall = hasChromeApi ? scanPuzzle() : Promise.resolve(mockPuzzle);

    try {
      const [puzzle] = await Promise.all([scanCall, animateScan()]);
      setScanProgress(null);
      dispatch({ type: "scan_completed", puzzle });
    } catch (error) {
      cancelScanRef.current = true;
      setScanProgress(null);
      dispatch({ type: "scan_failed", message: String(error) });
    }
  }

  // ── Solve ─────────────────────────────────────────────────────────────────
  async function onSolve(): Promise<void> {
    if (!state.puzzle) return;
    dispatch({ type: "solve_started" });
    setActivityEvents([]);
    setCurrentSolveId(null);
    solveStartRef.current = performance.now();

    const handleEvent = (event: SolverEvent): void => {
      dispatch({ type: "solver_event", event });
      const elapsed = performance.now() - solveStartRef.current;
      if (event.type === "candidate_found") {
        setActivityEvents((prev) => [
          ...prev,
          { kind: "candidate", msg: `${event.clue_id} ← ${event.answer}  ${Math.round(event.confidence * 100)}%`, t: fmtTime(elapsed) },
        ]);
        setCurrentSolveId(event.clue_id);
      }
      if (event.type === "answer_committed") {
        setActivityEvents((prev) => [
          ...prev,
          { kind: "commit", msg: `${event.clue_id} = ${event.answer}  ✓`, t: fmtTime(elapsed) },
        ]);
      }
      if (event.type === "solve_complete") {
        setCurrentSolveId(null);
      }
    };

    const hasChromeApi = typeof chrome !== "undefined" && Boolean(chrome.runtime?.sendMessage);
    if (hasChromeApi) {
      await streamSolve(
        { puzzle: state.puzzle, selectedClueId: state.selectedClueId ?? undefined },
        handleEvent,
      );
      return;
    }
    for (const event of mockEventStream) {
      await new Promise<void>((r) => setTimeout(r, DELAY_MS[speed]));
      handleEvent(event);
    }
  }

  // ── Reset ─────────────────────────────────────────────────────────────────
  function onReset(): void {
    cancelScanRef.current = true;
    setScanProgress(null);
    setActivityEvents([]);
    setCurrentSolveId(null);
    setRevealedCells({});
    setShowAnswer(false);
    setHintMode(false);
    setIsReset(true);
  }

  // ── Cell click ────────────────────────────────────────────────────────────
  function onCellClick(row: number, col: number): void {
    if (!state.puzzle) return;
    const at = state.puzzle.clues.filter((cl: Clue) =>
      cl.cells.some((c) => c.row === row && c.col === col),
    );
    if (!at.length) return;
    const current = state.puzzle.clues.find((cl: Clue) => cl.id === state.selectedClueId);
    let next: Clue;
    if (current && at.length > 1 && at.includes(current)) {
      next = at.find((cl) => cl.direction !== current.direction) ?? current;
    } else {
      next = at.find((cl) => cl.direction !== current?.direction) ?? at[0];
    }
    dispatch({ type: "select_clue", clueId: next.id });
  }

  // ── Show answer ───────────────────────────────────────────────────────────
  function onShowAnswer(): void {
    if (!selectedClue) return;
    const top = state.candidates[selectedClue.id]?.[0];
    if (!top) return;
    const next: Record<string, string> = { ...revealedCells };
    selectedClue.cells.forEach(({ row, col }, i) => {
      next[`${row}:${col}`] = top.answer[i];
    });
    setRevealedCells(next);
    setShowAnswer(true);
  }

  // ── Copy answer ───────────────────────────────────────────────────────────
  async function onCopyAnswer(): Promise<void> {
    if (!selectedClue) return;
    const top = state.candidates[selectedClue.id]?.[0]?.answer;
    if (!top) return;
    await navigator.clipboard.writeText(top);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }

  // ── Derived render flags ──────────────────────────────────────────────────
  const showEmpty = state.solverState === "idle" || isReset;
  const showError = state.solverState === "error" && !isReset;
  const showPanel = !showEmpty && !showError;
  const isSolving = state.solverState === "solving";
  const isSolved = state.solverState === "complete";

  return (
    <div className="cc-panel">
      <div className="cc-paper-tex" />

      <Header
        puzzle={state.puzzle}
        solverState={state.solverState}
        darkMode={darkMode}
        onScan={onScanPuzzle}
        onSolve={onSolve}
        onReset={onReset}
        onToggleDark={onToggleDark}
        isSolving={isSolving}
      />

      {isSolved && (
        <div className="cc-solved-banner">
          <span>Puzzle complete</span>
        </div>
      )}

      {showPanel && !isSolved && (
        <Controls
          hintMode={hintMode}
          onToggleHint={() => setHintMode((m) => !m)}
          speed={speed}
          onSetSpeed={setSpeed}
        />
      )}

      {isSolving && <ActivityRail events={activityEvents} />}

      {showEmpty && <EmptyState onScan={onScanPuzzle} />}
      {showError && <ErrorState message={state.errorMessage} onRetry={onScanPuzzle} />}

      {showPanel && state.puzzle && (
        <>
          <Grid
            puzzle={state.puzzle}
            clueStatus={state.clueStatus}
            selectedClueId={state.selectedClueId}
            recentCells={state.recentCells}
            revealedCells={revealedCells}
            scanProgress={scanProgress}
            onCellClick={onCellClick}
          />
          <ClueList
            clues={state.puzzle.clues}
            selectedClueId={state.selectedClueId}
            clueStatus={state.clueStatus}
            currentSolveId={currentSolveId}
            onSelect={(id) => dispatch({ type: "select_clue", clueId: id })}
          />
          <ClueDetail
            clue={selectedClue}
            puzzle={state.puzzle}
            candidates={state.candidates[state.selectedClueId ?? ""] ?? []}
            explanation={state.explanations[state.selectedClueId ?? ""] ?? null}
            hintMode={hintMode}
            copied={copied}
            showAnswer={showAnswer}
            revealedCells={revealedCells}
            onShowAnswer={onShowAnswer}
            onCopy={onCopyAnswer}
          />
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/panel/SidePanelApp.tsx
git commit -m "feat: rewrite SidePanelApp as cc- orchestrator"
```

---

## Task 12: Update SidePanelApp.test.tsx

**Files:**
- Modify: `frontend/src/panel/SidePanelApp.test.tsx`

The existing test queries for headings named "Clue List" and "Clue Detail" — these no longer exist in the new design. The test is updated to query for actual puzzle content rendered after scan.

- [ ] **Step 1: Run the existing test to see what currently fails**

```bash
cd frontend && npx vitest run src/panel/SidePanelApp.test.tsx
```

Expected: FAIL — either button name mismatch or heading not found.

- [ ] **Step 2: Replace SidePanelApp.test.tsx**

```tsx
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SidePanelApp } from "./SidePanelApp";

describe("SidePanelApp", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  test("renders puzzle clues after scan click", async () => {
    render(<SidePanelApp />);
    fireEvent.click(screen.getByRole("button", { name: /scan puzzle/i }));
    // Fast-forward the scan animation (1400ms loop) and mock puzzle resolution
    await vi.runAllTimersAsync();
    expect(screen.getByText("French farewell")).toBeInTheDocument();
    expect(screen.getByText("Opposite of in")).toBeInTheDocument();
  });

  test("renders grid after scan", async () => {
    render(<SidePanelApp />);
    fireEvent.click(screen.getByRole("button", { name: /scan puzzle/i }));
    await vi.runAllTimersAsync();
    expect(screen.getByRole("grid", { name: "Crossword grid" })).toBeInTheDocument();
  });
});
```

- [ ] **Step 3: Run the updated test**

```bash
cd frontend && npx vitest run src/panel/SidePanelApp.test.tsx
```

Expected: PASS — 2 tests pass

- [ ] **Step 4: Run the full test suite to confirm nothing regressed**

```bash
cd frontend && npm test
```

Expected: all tests pass (state.test.ts, parser tests, SidePanelApp.test.tsx, and all new component tests)

- [ ] **Step 5: Commit**

```bash
git add frontend/src/panel/SidePanelApp.test.tsx
git commit -m "test: update SidePanelApp test for cc- component structure"
```

---

## Task 13: Build verification

- [ ] **Step 1: Full build**

```bash
cd frontend && npm run build
```

Expected: succeeds, outputs to `dist/panel/` and `dist/extension/`

- [ ] **Step 2: Verify extension assets are present**

```bash
ls frontend/dist/extension/
```

Expected output includes: `manifest.json`, `background.js`, `content.js`, `panel/` directory

- [ ] **Step 3: Load in Chrome**

1. Open `chrome://extensions`
2. Enable Developer Mode
3. Click **Load unpacked**
4. Select `frontend/dist/extension`

Expected: extension loads without errors in the Extensions panel.

- [ ] **Step 4: Smoke test the panel**

1. Open the CrossClue side panel from the Chrome toolbar
2. Confirm the editorial newsprint design renders (cream paper background, Lora serif fonts)
3. Dark mode toggle in the header switches theme
4. "Scan puzzle" button is visible and active
5. Start backend: `cd backend && uvicorn app.main:app --reload`
6. Open any web page, scan, solve — confirm grid and clue list render correctly

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "feat: complete cc- UI integration"
```
