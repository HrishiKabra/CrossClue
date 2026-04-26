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
import { ManualInputView } from "./ManualInputView";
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
  const [showManualInput, setShowManualInput] = useState(false);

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
    setShowManualInput(false);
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
  const showError = state.solverState === "error" && !isReset && !showManualInput;
  const showPanel = !showEmpty && !showError && !showManualInput;
  const isSolving = state.solverState === "solving";
  const isSolved = state.solverState === "complete";

  return (
    <div className="cc-panel">
      <div className="cc-paper-tex" />

      <Header
        puzzle={state.puzzle}
        solverState={isReset ? "idle" : state.solverState}
        darkMode={darkMode}
        onScan={onScanPuzzle}
        onSolve={onSolve}
        onReset={onReset}
        onToggleDark={onToggleDark}
        isSolving={isSolving}
      />

      <div className="cc-panel-body">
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
    </div>
  );
}
