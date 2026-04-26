import { describe, expect, test } from "vitest";
import { parseVisiblePuzzleFromDocument } from "./parser";

const sampleHtml = `
  <div data-crossclue-grid data-rows="3" data-cols="3">
    <button data-cell data-row="0" data-col="0" data-letter="A" data-number="1"></button>
    <button data-cell data-row="0" data-col="1" data-letter=""></button>
    <button data-cell data-row="0" data-col="2" data-letter="I"></button>
    <button data-cell data-row="1" data-col="0" data-letter="" data-number="2"></button>
    <button data-cell data-row="1" data-col="1" data-black="true"></button>
    <button data-cell data-row="1" data-col="2" data-letter=""></button>
    <button data-cell data-row="2" data-col="0" data-letter=""></button>
    <button data-cell data-row="2" data-col="1" data-letter=""></button>
    <button data-cell data-row="2" data-col="2" data-letter=""></button>
  </div>
  <ol data-crossclue-clues="across">
    <li data-clue-id="1A" data-number="1" data-length="3" data-pattern="A_I">French farewell</li>
  </ol>
  <ol data-crossclue-clues="down">
    <li data-clue-id="2D" data-number="2" data-length="3" data-pattern="___">Opposite of yes</li>
  </ol>
`;

describe("parseVisiblePuzzleFromDocument", () => {
  test("returns parsed puzzle object from visible DOM", () => {
    const dom = new DOMParser().parseFromString(sampleHtml, "text/html");
    const puzzle = parseVisiblePuzzleFromDocument(dom);
    expect(puzzle.dimensions.rows).toBe(3);
    expect(puzzle.cells).toHaveLength(9);
    expect(puzzle.clues).toHaveLength(2);
    expect(puzzle.clues[0].id).toBe("1A");
  });

  test("throws if puzzle grid is missing", () => {
    const dom = new DOMParser().parseFromString(`<div>No grid</div>`, "text/html");
    expect(() => parseVisiblePuzzleFromDocument(dom)).toThrow("Crossword grid not found");
  });
});
