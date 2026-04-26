import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { CluesPaste } from "./CluesPaste";

describe("CluesPaste", () => {
  test("renders textarea with placeholder", () => {
    render(<CluesPaste value="" onChange={vi.fn()} />);
    expect(screen.getByRole("textbox")).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/ACROSS/)).toBeInTheDocument();
  });

  test("calls onChange when user types", () => {
    const onChange = vi.fn();
    render(<CluesPaste value="" onChange={onChange} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "ACROSS\n1 Hello" } });
    expect(onChange).toHaveBeenCalledWith("ACROSS\n1 Hello");
  });

  test("shows clue count preview when clues are recognised", () => {
    render(<CluesPaste value={"ACROSS\n1 French farewell\n\nDOWN\n2 Opposite of in"} onChange={vi.fn()} />);
    expect(screen.getByText(/1 across/i)).toBeInTheDocument();
    expect(screen.getByText(/1 down/i)).toBeInTheDocument();
  });

  test("shows warning when text is present but no headings found", () => {
    render(<CluesPaste value="1 Some random text without heading" onChange={vi.fn()} />);
    expect(screen.getByText(/add.*ACROSS.*and.*DOWN/i)).toBeInTheDocument();
  });

  test("does not show warning when value is empty", () => {
    render(<CluesPaste value="" onChange={vi.fn()} />);
    expect(screen.queryByText(/add.*ACROSS/i)).toBeNull();
  });
});
