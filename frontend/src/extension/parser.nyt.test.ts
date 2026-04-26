import { describe, expect, test } from "vitest";
import { parseVisiblePuzzleFromDocument } from "./parser";

const nytLikeHtml = `
  <section>
    <svg>
      <rect x="0" y="0" width="20" height="20" fill="rgb(255,255,255)"></rect>
      <rect x="20" y="0" width="20" height="20" fill="rgb(255,255,255)"></rect>
      <rect x="40" y="0" width="20" height="20" fill="rgb(0,0,0)"></rect>
      <rect x="0" y="20" width="20" height="20" fill="rgb(255,255,255)"></rect>
      <rect x="20" y="20" width="20" height="20" fill="rgb(255,255,255)"></rect>
      <rect x="40" y="20" width="20" height="20" fill="rgb(255,255,255)"></rect>
      <text x="2" y="8" text-anchor="start" font-size="11">1</text>
      <text x="2" y="28" text-anchor="start" font-size="11">2</text>
      <text x="10" y="14" text-anchor="middle" font-size="22">A</text>
      <text x="30" y="14" text-anchor="middle" font-size="22">D</text>
      <text x="10" y="34" text-anchor="middle" font-size="22"></text>
      <text x="30" y="34" text-anchor="middle" font-size="22">E</text>
      <text x="50" y="34" text-anchor="middle" font-size="22">U</text>
    </svg>
    <div>ACROSS</div>
    <div>1 French farewell</div>
    <div>DOWN</div>
    <div>2 Opposite of in</div>
  </section>
`;

describe("NYT fallback parser", () => {
  test("parses grid and clues from NYT-like svg structure", () => {
    const dom = new DOMParser().parseFromString(nytLikeHtml, "text/html");
    const puzzle = parseVisiblePuzzleFromDocument(dom);
    expect(puzzle.dimensions.rows).toBe(2);
    expect(puzzle.dimensions.cols).toBe(3);
    expect(puzzle.cells).toHaveLength(6);
    expect(puzzle.cells.some((cell) => cell.isBlack)).toBe(true);
    expect(puzzle.clues.find((clue) => clue.id === "1A")?.text).toBe("French farewell");
    expect(puzzle.clues.find((clue) => clue.id === "2D")?.text).toBe("Opposite of in");
  });
});
