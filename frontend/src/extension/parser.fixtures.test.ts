import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, test } from "vitest";
import { parseVisiblePuzzleFromDocument } from "./parser";

function readFixture(name: string): string {
  const dirname = path.dirname(fileURLToPath(import.meta.url));
  const fixturePath = path.join(dirname, "fixtures", name);
  return fs.readFileSync(fixturePath, "utf8");
}

describe("parser fixtures", () => {
  test("parses empty-state fixture", () => {
    const html = readFixture("empty-state.html");
    const document = new DOMParser().parseFromString(html, "text/html");
    const puzzle = parseVisiblePuzzleFromDocument(document);
    expect(puzzle.cells.filter((cell) => !cell.letter && !cell.isBlack)).toHaveLength(8);
  });

  test("parses partial-state fixture", () => {
    const html = readFixture("partial-state.html");
    const document = new DOMParser().parseFromString(html, "text/html");
    const puzzle = parseVisiblePuzzleFromDocument(document);
    expect(puzzle.cells.find((cell) => cell.row === 0 && cell.col === 0)?.letter).toBe("A");
    expect(puzzle.clues[0].pattern).toBe("A_I");
  });
});
