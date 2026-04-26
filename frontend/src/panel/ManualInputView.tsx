import { useCallback, useMemo, useState } from "react";
import type { Cell, Puzzle } from "../../../shared/contracts";
import { deriveGridClues, parseClueTextFromString } from "../extension/parser";
import { CluesPaste } from "./CluesPaste";
import { GridBuilder } from "./GridBuilder";

interface ManualInputViewProps {
  onPuzzleReady: (puzzle: Puzzle) => void;
  onCancel: () => void;
}

export function ManualInputView({ onPuzzleReady, onCancel }: ManualInputViewProps): JSX.Element {
  const [cells, setCells] = useState<Cell[]>([]);
  const [dimensions, setDimensions] = useState({ rows: 15, cols: 15 });
  const [clueText, setClueText] = useState("");

  const handleGridChange = useCallback(
    (nextCells: Cell[], nextDims: { rows: number; cols: number }) => {
      setCells(nextCells);
      setDimensions(nextDims);
    },
    [],
  );

  const clueMap = useMemo(() => parseClueTextFromString(clueText), [clueText]);
  const canSubmit = cells.length > 0 && clueMap.size > 0;

  const handleSubmit = useCallback(() => {
    const clues = deriveGridClues(cells, dimensions, clueMap);
    onPuzzleReady({ dimensions, cells, clues });
  }, [cells, dimensions, clueMap, onPuzzleReady]);

  return (
    <div className="cc-manual">
      <div className="cc-manual-hd">
        <h2 className="cc-manual-title">Enter puzzle manually</h2>
        <button className="cc-btn cc-btn-ghost cc-btn-sm" type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <section className="cc-manual-section">
        <h3 className="cc-manual-sh">1. Grid layout</h3>
        <p className="cc-manual-hint">
          Click cells to mark them black. Use your screenshot as reference.
        </p>
        <GridBuilder onGridChange={handleGridChange} />
      </section>

      <section className="cc-manual-section">
        <h3 className="cc-manual-sh">2. Clues</h3>
        <p className="cc-manual-hint">
          Copy all text from the NYT clue panel and paste below.
        </p>
        <CluesPaste value={clueText} onChange={setClueText} />
      </section>

      <div className="cc-manual-footer">
        <button
          className="cc-btn cc-btn-primary"
          type="button"
          onClick={handleSubmit}
          disabled={!canSubmit}
        >
          Use this puzzle
        </button>
      </div>
    </div>
  );
}
