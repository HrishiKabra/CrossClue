import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { Header } from "./Header";
import type { Puzzle } from "../../../shared/contracts";

const puzzle: Puzzle = {
  title: "Mini",
  dimensions: { rows: 5, cols: 5 },
  cells: [],
  clues: [],
};

describe("Header", () => {
  test("renders brand name", () => {
    render(
      <Header puzzle={null} solverState="idle" darkMode={false}
        onScan={vi.fn()} onSolve={vi.fn()} onReset={vi.fn()} onToggleDark={vi.fn()} isSolving={false} />
    );
    expect(screen.getByRole("heading", { level: 1, name: "CrossClue" })).toBeInTheDocument();
  });

  test("shows puzzle title when puzzle is present", () => {
    render(
      <Header puzzle={puzzle} solverState="ready" darkMode={false}
        onScan={vi.fn()} onSolve={vi.fn()} onReset={vi.fn()} onToggleDark={vi.fn()} isSolving={false} />
    );
    expect(screen.getByText("MINI")).toBeInTheDocument();
  });

  test("scan button is disabled when not idle or error", () => {
    render(
      <Header puzzle={puzzle} solverState="ready" darkMode={false}
        onScan={vi.fn()} onSolve={vi.fn()} onReset={vi.fn()} onToggleDark={vi.fn()} isSolving={false} />
    );
    expect(screen.getByRole("button", { name: /scan puzzle/i })).toBeDisabled();
  });

  test("calls onToggleDark when dark mode button clicked", () => {
    const onToggleDark = vi.fn();
    render(
      <Header puzzle={null} solverState="idle" darkMode={false}
        onScan={vi.fn()} onSolve={vi.fn()} onReset={vi.fn()} onToggleDark={onToggleDark} isSolving={false} />
    );
    fireEvent.click(screen.getByRole("button", { name: /toggle dark mode/i }));
    expect(onToggleDark).toHaveBeenCalledOnce();
  });

  test("solve button shows Pause when solving", () => {
    render(
      <Header puzzle={puzzle} solverState="solving" darkMode={false}
        onScan={vi.fn()} onSolve={vi.fn()} onReset={vi.fn()} onToggleDark={vi.fn()} isSolving={true} />
    );
    expect(screen.getByRole("button", { name: /pause/i })).toBeInTheDocument();
  });
});
