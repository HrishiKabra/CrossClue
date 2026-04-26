import { describe, expect, test } from "vitest";
import { mockPuzzle } from "./mockData";
import { initialPanelState, panelReducer } from "./state";

describe("panelReducer", () => {
  test("loads puzzle and initializes clue statuses", () => {
    const next = panelReducer(initialPanelState, {
      type: "scan_completed",
      puzzle: mockPuzzle,
    });
    expect(next.solverState).toBe("ready");
    expect(next.clueStatus["1A"]).toBe("unsolved");
    expect(next.selectedClueId).toBe("1A");
  });

  test("ignores out-of-order stream events by sequence", () => {
    const scanned = panelReducer(initialPanelState, {
      type: "scan_completed",
      puzzle: mockPuzzle,
    });
    const first = panelReducer(scanned, {
      type: "solver_event",
      event: {
        type: "candidate_found",
        sequence: 5,
        clue_id: "1A",
        answer: "ADIEU",
        confidence: 0.9,
      },
    });
    const second = panelReducer(first, {
      type: "solver_event",
      event: {
        type: "candidate_found",
        sequence: 4,
        clue_id: "1A",
        answer: "ADIOS",
        confidence: 0.2,
      },
    });
    expect(second.candidates["1A"]).toHaveLength(1);
    expect(second.candidates["1A"][0].answer).toBe("ADIEU");
  });

  test("applies grid updates to matching cells", () => {
    const scanned = panelReducer(initialPanelState, {
      type: "scan_completed",
      puzzle: mockPuzzle,
    });
    const next = panelReducer(scanned, {
      type: "solver_event",
      event: {
        type: "grid_updated",
        sequence: 2,
        cells: [{ row: 0, col: 1, letter: "D" }],
      },
    });
    const updatedCell = next.puzzle?.cells.find((cell) => cell.row === 0 && cell.col === 1);
    expect(updatedCell?.letter).toBe("D");
  });
});
