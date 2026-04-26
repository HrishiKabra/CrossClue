import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { ErrorState } from "./ErrorState";

describe("ErrorState", () => {
  test("renders default message when none provided", () => {
    render(<ErrorState message={null} onRetry={vi.fn()} />);
    expect(screen.getByRole("heading", { name: /couldn't read this page/i })).toBeInTheDocument();
    expect(screen.getByText(/no crossword grid was found/i)).toBeInTheDocument();
  });

  test("renders custom error message", () => {
    render(<ErrorState message="Crossword grid not found in visible DOM" onRetry={vi.fn()} />);
    expect(screen.getByText("Crossword grid not found in visible DOM")).toBeInTheDocument();
  });

  test("calls onRetry when button clicked", () => {
    const onRetry = vi.fn();
    render(<ErrorState message={null} onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
