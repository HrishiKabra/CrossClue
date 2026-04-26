import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { SidePanelApp } from "./SidePanelApp";

describe("SidePanelApp", () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ["setTimeout", "performance"] }); });
  afterEach(() => { vi.useRealTimers(); });

  test("renders puzzle clues after scan click", async () => {
    render(<SidePanelApp />);
    fireEvent.click(screen.getByRole("button", { name: /scan puzzle/i }));
    // Fast-forward the scan animation (1400ms loop) and mock puzzle resolution
    await act(async () => { await vi.runAllTimersAsync(); });
    expect(screen.getAllByText("French farewell").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Opposite of in").length).toBeGreaterThan(0);
  });

  test("renders grid after scan", async () => {
    render(<SidePanelApp />);
    fireEvent.click(screen.getByRole("button", { name: /scan puzzle/i }));
    await act(async () => { await vi.runAllTimersAsync(); });
    expect(screen.getByRole("grid", { name: "Crossword grid" })).toBeInTheDocument();
  });
});
