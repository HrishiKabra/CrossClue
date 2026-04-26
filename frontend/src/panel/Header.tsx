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
