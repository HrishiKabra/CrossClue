import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { ClueList } from "./ClueList";
import type { Clue } from "../../../shared/contracts";

const clues: Clue[] = [
  { id: "1A", number: 1, text: "French farewell", length: 5, pattern: "A_I_U",
    direction: "across", cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }, { row: 0, col: 3 }, { row: 0, col: 4 }] },
  { id: "2D", number: 2, text: "Opposite of in", length: 3, pattern: "O_T",
    direction: "down", cells: [{ row: 1, col: 0 }, { row: 2, col: 0 }, { row: 3, col: 0 }] },
];

describe("ClueList", () => {
  test("renders across and down section headings", () => {
    render(<ClueList clues={clues} selectedClueId={null} clueStatus={{}} currentSolveId={null} onSelect={vi.fn()} />);
    expect(screen.getByText("Across")).toBeInTheDocument();
    expect(screen.getByText("Down")).toBeInTheDocument();
  });

  test("renders clue text for each clue", () => {
    render(<ClueList clues={clues} selectedClueId={null} clueStatus={{}} currentSolveId={null} onSelect={vi.fn()} />);
    expect(screen.getByText("French farewell")).toBeInTheDocument();
    expect(screen.getByText("Opposite of in")).toBeInTheDocument();
  });

  test("applies 'on' class to selected clue", () => {
    render(<ClueList clues={clues} selectedClueId="1A" clueStatus={{}} currentSolveId={null} onSelect={vi.fn()} />);
    const item = screen.getByText("French farewell").closest("li")!;
    expect(item).toHaveClass("on");
  });

  test("calls onSelect with correct id when clue clicked", () => {
    const onSelect = vi.fn();
    render(<ClueList clues={clues} selectedClueId={null} clueStatus={{}} currentSolveId={null} onSelect={onSelect} />);
    fireEvent.click(screen.getByText("French farewell").closest("li")!);
    expect(onSelect).toHaveBeenCalledWith("1A");
  });

  test("applies 'solving' class to currentSolveId clue", () => {
    render(<ClueList clues={clues} selectedClueId={null} clueStatus={{}} currentSolveId="2D" onSelect={vi.fn()} />);
    const item = screen.getByText("Opposite of in").closest("li")!;
    expect(item).toHaveClass("solving");
  });
});
