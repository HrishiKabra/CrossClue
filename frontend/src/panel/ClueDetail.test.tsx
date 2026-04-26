import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { ClueDetail } from "./ClueDetail";
import type { Candidate, Clue, Puzzle } from "../../../shared/contracts";

const clue: Clue = {
  id: "1A", number: 1, text: "French farewell", length: 5, pattern: "A_I_U",
  direction: "across",
  cells: [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }, { row: 0, col: 3 }, { row: 0, col: 4 }],
};

const puzzle: Puzzle = {
  dimensions: { rows: 1, cols: 5 },
  cells: [
    { row: 0, col: 0, isBlack: false, letter: "A", number: 1 },
    { row: 0, col: 1, isBlack: false, letter: null },
    { row: 0, col: 2, isBlack: false, letter: "I" },
    { row: 0, col: 3, isBlack: false, letter: null },
    { row: 0, col: 4, isBlack: false, letter: "U" },
  ],
  clues: [clue],
};

const candidates: Candidate[] = [
  { answer: "ADIEU", confidence: 0.94 },
  { answer: "ADIOS", confidence: 0.62, rejected: true },
];

describe("ClueDetail", () => {
  test("renders empty state when no clue", () => {
    render(<ClueDetail clue={null} puzzle={null} candidates={[]} explanation={null}
      hintMode={false} copied={false} showAnswer={false} revealedCells={{}}
      onShowAnswer={vi.fn()} onCopy={vi.fn()} />);
    expect(screen.getByText(/select a clue/i)).toBeInTheDocument();
  });

  test("renders clue text and direction badge", () => {
    render(<ClueDetail clue={clue} puzzle={puzzle} candidates={[]} explanation={null}
      hintMode={false} copied={false} showAnswer={false} revealedCells={{}}
      onShowAnswer={vi.fn()} onCopy={vi.fn()} />);
    expect(screen.getByText("French farewell")).toBeInTheDocument();
    expect(screen.getByText("1A")).toBeInTheDocument();
  });

  test("shows hint block when hintMode is true and explanation present", () => {
    render(<ClueDetail clue={clue} puzzle={puzzle} candidates={[]} explanation="It's French for goodbye."
      hintMode={true} copied={false} showAnswer={false} revealedCells={{}}
      onShowAnswer={vi.fn()} onCopy={vi.fn()} />);
    expect(screen.getByText("It's French for goodbye.")).toBeInTheDocument();
  });

  test("does not show hint block when hintMode is false", () => {
    render(<ClueDetail clue={clue} puzzle={puzzle} candidates={[]} explanation="It's French for goodbye."
      hintMode={false} copied={false} showAnswer={false} revealedCells={{}}
      onShowAnswer={vi.fn()} onCopy={vi.fn()} />);
    expect(screen.queryByText("It's French for goodbye.")).not.toBeInTheDocument();
  });

  test("renders candidates list", () => {
    render(<ClueDetail clue={clue} puzzle={puzzle} candidates={candidates} explanation={null}
      hintMode={false} copied={false} showAnswer={false} revealedCells={{}}
      onShowAnswer={vi.fn()} onCopy={vi.fn()} />);
    expect(screen.getByText("ADIEU")).toBeInTheDocument();
    expect(screen.getByText("ADIOS")).toBeInTheDocument();
  });

  test("calls onCopy when copy button clicked", () => {
    const onCopy = vi.fn();
    render(<ClueDetail clue={clue} puzzle={puzzle} candidates={[]} explanation={null}
      hintMode={false} copied={false} showAnswer={false} revealedCells={{}}
      onShowAnswer={vi.fn()} onCopy={onCopy} />);
    fireEvent.click(screen.getByRole("button", { name: /copy answer/i }));
    expect(onCopy).toHaveBeenCalledOnce();
  });

  test("show answer button is disabled after answer revealed", () => {
    render(<ClueDetail clue={clue} puzzle={puzzle} candidates={[]} explanation={null}
      hintMode={false} copied={false} showAnswer={true} revealedCells={{}}
      onShowAnswer={vi.fn()} onCopy={vi.fn()} />);
    expect(screen.getByRole("button", { name: /filled/i })).toBeDisabled();
  });

  test("shows filled letter from revealedCells in pattern", () => {
    render(<ClueDetail clue={clue} puzzle={puzzle} candidates={[]} explanation={null}
      hintMode={false} copied={false} showAnswer={false} revealedCells={{ "0:1": "D" }}
      onShowAnswer={vi.fn()} onCopy={vi.fn()} />);
    expect(screen.getByText("D")).toBeInTheDocument();
  });
});
