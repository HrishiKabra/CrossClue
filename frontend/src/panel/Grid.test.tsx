import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { Grid } from "./Grid";
import type { Puzzle } from "../../../shared/contracts";

const puzzle: Puzzle = {
  dimensions: { rows: 2, cols: 3 },
  cells: [
    { row: 0, col: 0, isBlack: false, letter: "A", number: 1 },
    { row: 0, col: 1, isBlack: false, letter: null },
    { row: 0, col: 2, isBlack: true,  letter: null },
    { row: 1, col: 0, isBlack: false, letter: "B", number: 2 },
    { row: 1, col: 1, isBlack: false, letter: null },
    { row: 1, col: 2, isBlack: false, letter: null },
  ],
  clues: [
    { id: "1A", number: 1, text: "A clue", length: 2, pattern: "A_",
      direction: "across", cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }] },
  ],
};

describe("Grid", () => {
  test("renders grid with correct aria-label", () => {
    render(<Grid puzzle={puzzle} clueStatus={{}} selectedClueId={null}
      recentCells={new Set()} revealedCells={{}} scanProgress={null} onCellClick={vi.fn()} />);
    expect(screen.getByRole("grid", { name: "Crossword grid" })).toBeInTheDocument();
  });

  test("renders black cell with cc-cell-black class", () => {
    render(<Grid puzzle={puzzle} clueStatus={{}} selectedClueId={null}
      recentCells={new Set()} revealedCells={{}} scanProgress={null} onCellClick={vi.fn()} />);
    const blackCells = document.querySelectorAll(".cc-cell-black");
    expect(blackCells.length).toBe(1);
  });

  test("applies cc-cell-active to cells in selected clue", () => {
    render(<Grid puzzle={puzzle} clueStatus={{}} selectedClueId="1A"
      recentCells={new Set()} revealedCells={{}} scanProgress={null} onCellClick={vi.fn()} />);
    const activeCells = document.querySelectorAll(".cc-cell-active");
    expect(activeCells.length).toBe(2);
  });

  test("displays cell letter from puzzle", () => {
    render(<Grid puzzle={puzzle} clueStatus={{}} selectedClueId={null}
      recentCells={new Set()} revealedCells={{}} scanProgress={null} onCellClick={vi.fn()} />);
    expect(screen.getByText("A")).toBeInTheDocument();
    expect(screen.getByText("B")).toBeInTheDocument();
  });

  test("displays revealedCells letter over puzzle letter", () => {
    render(<Grid puzzle={puzzle} clueStatus={{}} selectedClueId={null}
      recentCells={new Set()} revealedCells={{ "0:1": "Z" }} scanProgress={null} onCellClick={vi.fn()} />);
    expect(screen.getByText("Z")).toBeInTheDocument();
  });

  test("applies cc-cell-pop to recent cells", () => {
    render(<Grid puzzle={puzzle} clueStatus={{}} selectedClueId={null}
      recentCells={new Set(["0:0"])} revealedCells={{}} scanProgress={null} onCellClick={vi.fn()} />);
    const popCells = document.querySelectorAll(".cc-cell-pop");
    expect(popCells.length).toBe(1);
  });

  test("calls onCellClick with row and col when cell clicked", () => {
    const onCellClick = vi.fn();
    render(<Grid puzzle={puzzle} clueStatus={{}} selectedClueId={null}
      recentCells={new Set()} revealedCells={{}} scanProgress={null} onCellClick={onCellClick} />);
    fireEvent.click(screen.getByRole("gridcell", { name: "row 1 col 1" }));
    expect(onCellClick).toHaveBeenCalledWith(0, 0);
  });
});
