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
