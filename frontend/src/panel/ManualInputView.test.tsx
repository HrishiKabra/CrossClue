import { describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ManualInputView } from "./ManualInputView";

describe("ManualInputView", () => {
  test("renders grid builder and clue paste sections", () => {
    render(<ManualInputView onPuzzleReady={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText(/grid layout/i)).toBeInTheDocument();
    expect(screen.getByText(/2\. Clues/i)).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  test("Use this puzzle button is disabled when no clues pasted", () => {
    render(<ManualInputView onPuzzleReady={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByRole("button", { name: /use this puzzle/i })).toBeDisabled();
  });

  test("Use this puzzle button enables after clues are pasted", async () => {
    render(<ManualInputView onPuzzleReady={vi.fn()} onCancel={vi.fn()} />);
    await act(async () => {
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "ACROSS\n1 French farewell\n\nDOWN\n2 Opposite of in" },
      });
    });
    expect(screen.getByRole("button", { name: /use this puzzle/i })).not.toBeDisabled();
  });

  test("calls onPuzzleReady with a valid Puzzle when submitted", async () => {
    const onReady = vi.fn();
    render(<ManualInputView onPuzzleReady={onReady} onCancel={vi.fn()} />);
    await act(async () => {
      fireEvent.change(screen.getByRole("textbox"), {
        target: { value: "ACROSS\n1 French farewell\n\nDOWN\n2 Opposite of in" },
      });
    });
    fireEvent.click(screen.getByRole("button", { name: /use this puzzle/i }));
    expect(onReady).toHaveBeenCalledOnce();
    const puzzle = onReady.mock.calls[0][0] as import("../../../shared/contracts").Puzzle;
    expect(puzzle.dimensions).toEqual({ rows: 15, cols: 15 });
    expect(puzzle.clues).toBeInstanceOf(Array);
    expect(puzzle.clues.length).toBeGreaterThan(0);
  });

  test("calls onCancel when Cancel is clicked", () => {
    const onCancel = vi.fn();
    render(<ManualInputView onPuzzleReady={vi.fn()} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
