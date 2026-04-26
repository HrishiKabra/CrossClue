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
