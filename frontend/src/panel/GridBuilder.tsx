import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

  const onGridChangeRef = useRef(onGridChange);
  onGridChangeRef.current = onGridChange;

  useEffect(() => {
    onGridChangeRef.current([...cells], { rows, cols });
  }, [cells, rows, cols]);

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
