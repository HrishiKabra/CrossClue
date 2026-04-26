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
    expect(screen.getByText(/automatic scan failed/i)).toBeInTheDocument();
  });

  test("calls onRetry when button clicked", () => {
    const onRetry = vi.fn();
    render(<ErrorState message={null} onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  test("renders manual input button when onManualInput provided", () => {
    const onManualInput = vi.fn();
    render(<ErrorState message={null} onRetry={vi.fn()} onManualInput={onManualInput} />);
    expect(screen.getByRole("button", { name: /enter manually/i })).toBeInTheDocument();
  });

  test("calls onManualInput when manual input button clicked", () => {
    const onManualInput = vi.fn();
    render(<ErrorState message={null} onRetry={vi.fn()} onManualInput={onManualInput} />);
    fireEvent.click(screen.getByRole("button", { name: /enter manually/i }));
    expect(onManualInput).toHaveBeenCalledOnce();
  });
});
