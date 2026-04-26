import { useMemo, useReducer, useState } from "react";
import type { Clue } from "../../../shared/contracts";
import { scanPuzzle, streamSolve } from "./extensionApi";
import { mockEventStream, mockPuzzle } from "./mockData";
import { initialPanelState, isRecentCell, panelReducer } from "./state";

const statusClass: Record<string, string> = {
  solved: "bg-crossclue-solved",
  partial: "bg-crossclue-partial",
  unsolved: "bg-crossclue-unsolved",
};

function groupClues(clues: Clue[]): { across: Clue[]; down: Clue[] } {
  return {
    across: clues.filter((clue) => clue.direction === "across"),
    down: clues.filter((clue) => clue.direction === "down"),
  };
}

function getCellClass(args: {
  isBlack: boolean;
  isActive: boolean;
  isIntersection: boolean;
  isRecent: boolean;
}): string {
  if (args.isBlack) {
    return "bg-black";
  }
  let className = "bg-white";
  if (args.isIntersection) {
    className = "bg-sky-100";
  }
  if (args.isActive) {
    className = "bg-crossclue-active";
  }
  if (args.isRecent) {
    className += " cell-fill";
  }
  return className;
}

export function SidePanelApp(): JSX.Element {
  const [state, dispatch] = useReducer(panelReducer, initialPanelState);
  const [hintLevel, setHintLevel] = useState(1);
  const [solveSpeed, setSolveSpeed] = useState<"slow" | "medium" | "fast">("medium");
  const [copied, setCopied] = useState(false);

  const selectedClue = useMemo(
    () => state.puzzle?.clues.find((item) => item.id === state.selectedClueId) ?? null,
    [state.puzzle, state.selectedClueId],
  );

  const grouped = useMemo(
    () => groupClues(state.puzzle?.clues ?? []),
    [state.puzzle?.clues],
  );

  const selectedCellSet = useMemo(() => {
    const set = new Set<string>();
    for (const cell of selectedClue?.cells ?? []) {
      set.add(`${cell.row}:${cell.col}`);
    }
    return set;
  }, [selectedClue]);

  const intersectionSet = useMemo(() => {
    const set = new Set<string>();
    if (!selectedClue || !state.puzzle) {
      return set;
    }
    for (const clue of state.puzzle.clues) {
      if (clue.id === selectedClue.id) {
        continue;
      }
      for (const cell of clue.cells) {
        const key = `${cell.row}:${cell.col}`;
        if (selectedCellSet.has(key)) {
          set.add(key);
        }
      }
    }
    return set;
  }, [selectedClue, selectedCellSet, state.puzzle]);

  async function onScanPuzzle(): Promise<void> {
    dispatch({ type: "scan_started" });
    try {
      const hasChromeApi = typeof chrome !== "undefined" && Boolean(chrome.runtime?.sendMessage);
      if (hasChromeApi) {
        const puzzle = await scanPuzzle();
        dispatch({ type: "scan_completed", puzzle });
      } else {
        dispatch({ type: "scan_completed", puzzle: mockPuzzle });
      }
    } catch (error) {
      dispatch({ type: "scan_failed", message: String(error) });
    }
  }

  async function onSolve(): Promise<void> {
    dispatch({ type: "solve_started" });
    if (!state.puzzle) {
      dispatch({ type: "scan_failed", message: "Scan a puzzle first" });
      return;
    }
    const delayBySpeed = { slow: 220, medium: 120, fast: 60 };
    const hasChromeApi = typeof chrome !== "undefined" && Boolean(chrome.runtime?.sendMessage);
    if (hasChromeApi) {
      await streamSolve({ puzzle: state.puzzle, selectedClueId: state.selectedClueId ?? undefined }, (event) => {
        dispatch({ type: "solver_event", event });
      });
      return;
    }
    for (const event of mockEventStream) {
      // keep animation speed user-controlled while backend remains independent
      await new Promise((resolve) => setTimeout(resolve, delayBySpeed[solveSpeed]));
      dispatch({ type: "solver_event", event });
    }
  }

  async function onCopyAnswer(): Promise<void> {
    if (!selectedClue) {
      return;
    }
    const topCandidate = state.candidates[selectedClue.id]?.[0]?.answer;
    if (!topCandidate) {
      return;
    }
    await navigator.clipboard.writeText(topCandidate);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col gap-3 bg-crossclue-bg p-3 text-slate-900">
      <header className="rounded-xl bg-crossclue-panel p-3 shadow-sm">
        <h1 className="text-xl font-bold tracking-tight">CrossClue</h1>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            className="min-h-11 rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
            onClick={onScanPuzzle}
          >
            Scan Puzzle
          </button>
          <button
            type="button"
            className="min-h-11 rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:cursor-not-allowed disabled:bg-slate-300"
            onClick={onSolve}
            disabled={!state.puzzle}
          >
            Solve
          </button>
        </div>
      </header>

      <section className="rounded-xl bg-crossclue-panel p-3 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <label className="text-sm font-medium" htmlFor="hintMode">
            Hint Mode
          </label>
          <select
            id="hintMode"
            className="rounded border border-slate-300 bg-white p-2 text-sm"
            value={hintLevel}
            onChange={(event) => setHintLevel(Number(event.target.value))}
          >
            <option value={1}>Level 1</option>
            <option value={2}>Level 2</option>
            <option value={3}>Level 3</option>
          </select>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="text-sm font-medium">Solve Speed</span>
          <div className="flex gap-2">
            {(["slow", "medium", "fast"] as const).map((speed) => (
              <button
                key={speed}
                type="button"
                onClick={() => setSolveSpeed(speed)}
                className={`min-h-11 rounded border px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
                  solveSpeed === speed ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white"
                }`}
              >
                {speed}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-xl bg-crossclue-panel p-3 shadow-sm">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-600">Crossword Grid</h2>
        {!state.puzzle ? (
          <p className="text-sm text-slate-500">Scan a puzzle to render the reconstructed board.</p>
        ) : (
          <div
            className="grid gap-px rounded-lg border border-slate-300 bg-slate-300"
            style={{
              gridTemplateColumns: `repeat(${state.puzzle.dimensions.cols}, minmax(0, 1fr))`,
            }}
            aria-label="Crossword grid"
            role="grid"
          >
            {state.puzzle.cells.map((cell) => {
              const key = `${cell.row}:${cell.col}`;
              const isActive = selectedCellSet.has(key);
              const isIntersection = intersectionSet.has(key);
              const isRecent = isRecentCell(state, cell.row, cell.col);
              return (
                <button
                  key={key}
                  type="button"
                  aria-label={`Cell row ${cell.row + 1} col ${cell.col + 1}`}
                  className={`relative aspect-square min-h-11 p-0 text-xs font-semibold ${
                    cell.isBlack ? "cursor-default" : "cursor-pointer"
                  } ${getCellClass({ isBlack: cell.isBlack, isActive, isIntersection, isRecent })}`}
                  onClick={() => {
                    if (!selectedClue || cell.isBlack) {
                      return;
                    }
                    dispatch({ type: "select_clue", clueId: selectedClue.id });
                  }}
                  disabled={cell.isBlack}
                >
                  {cell.number ? <span className="absolute left-1 top-1 text-[10px]">{cell.number}</span> : null}
                  <span className="text-lg">{cell.letter ?? ""}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl bg-crossclue-panel p-3 shadow-sm">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-600">Clue List</h2>
        <div className="grid grid-cols-2 gap-3">
          {(["across", "down"] as const).map((direction) => (
            <div key={direction}>
              <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">{direction}</h3>
              <ul className="space-y-1">
                {grouped[direction].map((clue) => {
                  const status = state.clueStatus[clue.id] ?? "unsolved";
                  const active = state.selectedClueId === clue.id;
                  return (
                    <li key={clue.id}>
                      <button
                        type="button"
                        onClick={() => dispatch({ type: "select_clue", clueId: clue.id })}
                        className={`w-full cursor-pointer rounded p-1 text-left text-xs transition focus:outline-none focus:ring-2 focus:ring-sky-500 ${
                          active ? "bg-crossclue-active" : "hover:bg-slate-100"
                        }`}
                      >
                        <span className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${statusClass[status]}`} />
                        <span className="font-semibold">{clue.number}.</span> {clue.text}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-4 rounded-xl bg-crossclue-panel p-3 shadow-sm">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-600">Clue Detail</h2>
        {!selectedClue ? (
          <p className="text-sm text-slate-500">Select a clue for details.</p>
        ) : (
          <div className="space-y-2 text-sm">
            <p>
              <strong>Clue:</strong> {selectedClue.text}
            </p>
            <p>
              <strong>Pattern:</strong> {selectedClue.pattern.split("").join(" ")}
            </p>
            <p>
              <strong>Hint:</strong>{" "}
              {hintLevel === 1
                ? "Think of a common phrase or straightforward synonym."
                : hintLevel === 2
                  ? state.explanations[selectedClue.id] ?? "This clue likely points to a language-specific farewell."
                  : state.candidates[selectedClue.id]?.[0]?.answer ?? "No answer available yet."}
            </p>
            <div>
              <strong>Candidates:</strong>
              <ol className="mt-1 list-decimal pl-5">
                {(state.candidates[selectedClue.id] ?? []).map((candidate) => (
                  <li key={candidate.answer}>
                    {candidate.answer} ({Math.round(candidate.confidence * 100)}%)
                  </li>
                ))}
              </ol>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setHintLevel(2)}
                className="min-h-11 rounded border border-slate-300 bg-white px-3 py-1 text-xs font-semibold"
              >
                Show Strong Hint
              </button>
              <button
                type="button"
                onClick={() => setHintLevel(3)}
                className="min-h-11 rounded border border-slate-300 bg-white px-3 py-1 text-xs font-semibold"
              >
                Show Answer
              </button>
              <button
                type="button"
                onClick={onCopyAnswer}
                className="min-h-11 rounded bg-slate-900 px-3 py-1 text-xs font-semibold text-white"
              >
                Copy Answer
              </button>
              {copied ? <span className="self-center text-xs text-green-700">Copied</span> : null}
            </div>
          </div>
        )}
      </section>

      <footer className="pb-2 text-xs text-slate-500" aria-live="polite">
        State: {state.solverState}
        {state.errorMessage ? ` · ${state.errorMessage}` : ""}
      </footer>
    </main>
  );
}
