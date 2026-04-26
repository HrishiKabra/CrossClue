import { describe, expect, test } from "vitest";
import { parseClueTextFromString } from "./parser";

describe("parseClueTextFromString", () => {
  test("space-separated with headings", () => {
    const text = "ACROSS\n1 French farewell\n5 Touch of class\n\nDOWN\n2 Opposite of in";
    const result = parseClueTextFromString(text);
    expect(result.get("1A")).toBe("French farewell");
    expect(result.get("5A")).toBe("Touch of class");
    expect(result.get("2D")).toBe("Opposite of in");
  });

  test("dot-separated format", () => {
    const text = "Across\n1. French farewell\n\nDown\n2. Opposite of in";
    const result = parseClueTextFromString(text);
    expect(result.get("1A")).toBe("French farewell");
    expect(result.get("2D")).toBe("Opposite of in");
  });

  test("no-space concatenated format", () => {
    const text = "ACROSS\n1French farewell\n\nDOWN\n2Opposite of in";
    const result = parseClueTextFromString(text);
    expect(result.get("1A")).toBe("French farewell");
    expect(result.get("2D")).toBe("Opposite of in");
  });

  test("case-insensitive headings", () => {
    const text = "across\n1 Clue A\ndown\n2 Clue B";
    const result = parseClueTextFromString(text);
    expect(result.get("1A")).toBe("Clue A");
    expect(result.get("2D")).toBe("Clue B");
  });

  test("returns empty map for text with no recognisable headings", () => {
    const result = parseClueTextFromString("some random text");
    expect(result.size).toBe(0);
  });
});
