import { describe, expect, test, beforeEach, afterEach } from "vitest";

// extractor.ts registers a window event listener on import.
// We test the tryExtract logic by directly importing the internal helpers.
// Since tryExtract is not exported, we test observable behaviour via the
// CustomEvent protocol in a jsdom environment.

describe("extractor CustomEvent protocol", () => {
  beforeEach(() => {
    // Provide minimal jsdom SVG element so querySelector("svg") works
    document.body.innerHTML = '<svg id="grid"></svg>';
  });
  afterEach(() => {
    document.body.innerHTML = "";
    // Clean up window globals set by tests
    delete (window as Record<string, unknown>)["gamePageData"];
  });

  test("dispatches crossclue-extracted with puzzle when gamePageData present", async () => {
    (window as Record<string, unknown>)["gamePageData"] = {
      body: [{
        board: {
          cells: [
            { cell: 1, answer: "A", type: 0 },
            { cell: 2, answer: ".", type: 1 },
            { cell: 3, answer: "B", type: 0 },
            { cell: 4, answer: "C", type: 0 },
          ],
        },
        clues: [
          [{ cells: [1], direction: 1, label: "1", text: [{ plain: "French farewell" }] }],
          [{ cells: [1, 3], direction: 2, label: "1", text: [{ plain: "Opposite of in" }] }],
        ],
        dimensions: { width: 2, height: 2 },
      }],
    };

    await import("./extractor");

    const result = await new Promise<CustomEvent>((resolve) => {
      window.addEventListener("crossclue-extracted", (e) => resolve(e as CustomEvent), { once: true });
      window.dispatchEvent(new CustomEvent("crossclue-scan"));
    });

    expect(result.detail).not.toBeNull();
    expect(result.detail.dimensions).toEqual({ rows: 2, cols: 2 });
    expect(result.detail.cells).toHaveLength(4);
  });

  test("dispatches crossclue-extracted with null when no data found", async () => {
    await import("./extractor");

    const result = await new Promise<CustomEvent>((resolve) => {
      window.addEventListener("crossclue-extracted", (e) => resolve(e as CustomEvent), { once: true });
      window.dispatchEvent(new CustomEvent("crossclue-scan"));
    });

    expect(result.detail).toBeNull();
  });
});
