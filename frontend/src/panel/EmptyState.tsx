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
