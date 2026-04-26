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
