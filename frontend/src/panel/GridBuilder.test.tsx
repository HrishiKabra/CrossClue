import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { GridBuilder } from "./GridBuilder";

describe("GridBuilder", () => {
  test("renders correct number of cells for default 15×15 grid", () => {
    render(<GridBuilder onGridChange={vi.fn()} />);
    expect(screen.getAllByRole("checkbox")).toHaveLength(225);
  });

  test("clicking a white cell marks it black", () => {
    const onChange = vi.fn();
    render(<GridBuilder onGridChange={onChange} />);
    const cells = screen.getAllByRole("checkbox");
    fireEvent.click(cells[0]);
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    const [updatedCells] = lastCall as [import("../../../shared/contracts").Cell[], unknown];
    expect(updatedCells[0].isBlack).toBe(true);
  });

  test("clicking a black cell makes it white again", () => {
    const onChange = vi.fn();
    render(<GridBuilder onGridChange={onChange} />);
    const cells = screen.getAllByRole("checkbox");
    fireEvent.click(cells[0]); // make black
    fireEvent.click(cells[0]); // make white again
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    const [updatedCells] = lastCall as [import("../../../shared/contracts").Cell[], unknown];
    expect(updatedCells[0].isBlack).toBe(false);
  });

  test("mirror button applies 180-degree rotational symmetry", () => {
    const onChange = vi.fn();
    render(<GridBuilder onGridChange={onChange} />);
    const cells = screen.getAllByRole("checkbox");
    fireEvent.click(cells[0]); // mark top-left black
    fireEvent.click(screen.getByRole("button", { name: /mirror/i }));
    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1];
    const [updatedCells] = lastCall as [import("../../../shared/contracts").Cell[], unknown];
    expect(updatedCells[0].isBlack).toBe(true);
    expect(updatedCells[224].isBlack).toBe(true);
  });

  test("changing rows dimension updates cell count", () => {
    render(<GridBuilder onGridChange={vi.fn()} />);
    const rowInput = screen.getByLabelText(/rows/i);
    fireEvent.change(rowInput, { target: { value: "5" } });
    expect(screen.getAllByRole("checkbox")).toHaveLength(75); // 5 × 15
  });
});
