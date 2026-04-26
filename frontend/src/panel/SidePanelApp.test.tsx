import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { SidePanelApp } from "./SidePanelApp";

describe("SidePanelApp", () => {
  test("renders puzzle after scan click", async () => {
    render(<SidePanelApp />);
    fireEvent.click(screen.getByRole("button", { name: "Scan Puzzle" }));
    expect(await screen.findByRole("heading", { name: "Clue List" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Clue Detail" })).toBeInTheDocument();
  });
});
