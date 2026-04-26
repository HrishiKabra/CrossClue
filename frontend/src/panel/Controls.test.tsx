import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { Controls } from "./Controls";

describe("Controls", () => {
  test("renders hint toggle and speed controls", () => {
    render(<Controls hintMode={false} onToggleHint={vi.fn()} speed="med" onSetSpeed={vi.fn()} />);
    expect(screen.getByRole("button", { name: /toggle hint mode/i })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: /solve speed/i })).toBeInTheDocument();
  });

  test("hint toggle reflects hintMode prop", () => {
    render(<Controls hintMode={true} onToggleHint={vi.fn()} speed="med" onSetSpeed={vi.fn()} />);
    expect(screen.getByRole("button", { name: /toggle hint mode/i })).toHaveAttribute("aria-pressed", "true");
  });

  test("calls onToggleHint when hints button clicked", () => {
    const onToggleHint = vi.fn();
    render(<Controls hintMode={false} onToggleHint={onToggleHint} speed="med" onSetSpeed={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /toggle hint mode/i }));
    expect(onToggleHint).toHaveBeenCalledOnce();
  });

  test("calls onSetSpeed with correct value", () => {
    const onSetSpeed = vi.fn();
    render(<Controls hintMode={false} onToggleHint={vi.fn()} speed="med" onSetSpeed={onSetSpeed} />);
    fireEvent.click(screen.getByRole("button", { name: "Fast" }));
    expect(onSetSpeed).toHaveBeenCalledWith("fast");
  });
});
