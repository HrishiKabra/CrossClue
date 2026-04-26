import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  test("renders heading and scan button", () => {
    const onScan = vi.fn();
    render(<EmptyState onScan={onScan} />);
    expect(screen.getByRole("heading", { name: "No puzzle detected" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /scan this tab/i })).toBeInTheDocument();
  });

  test("calls onScan when button clicked", () => {
    const onScan = vi.fn();
    render(<EmptyState onScan={onScan} />);
    fireEvent.click(screen.getByRole("button", { name: /scan this tab/i }));
    expect(onScan).toHaveBeenCalledOnce();
  });
});
