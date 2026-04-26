import type { Cell, Clue, Direction, Puzzle } from "../../../shared/contracts";

function parseDirection(value: string | null): Direction {
  if (value === "across" || value === "down") {
    return value;
  }
  throw new Error(`Unknown clue direction: ${value ?? "null"}`);
}

function deriveClueCells(clueId: string, cells: Cell[]): Array<{ row: number; col: number }> {
  const number = Number(clueId.slice(0, -1));
  const direction = clueId.endsWith("A") ? "across" : "down";
  const start = cells.find((cell) => cell.number === number && !cell.isBlack);
  if (!start) {
    return [];
  }
  const output: Array<{ row: number; col: number }> = [];
  if (direction === "across") {
    let col = start.col;
    while (true) {
      const candidate = cells.find((cell) => cell.row === start.row && cell.col === col);
      if (!candidate || candidate.isBlack) {
        break;
      }
      output.push({ row: candidate.row, col: candidate.col });
      col += 1;
    }
    return output;
  }
  let row = start.row;
  while (true) {
    const candidate = cells.find((cell) => cell.row === row && cell.col === start.col);
    if (!candidate || candidate.isBlack) {
      break;
    }
    output.push({ row: candidate.row, col: candidate.col });
    row += 1;
  }
  return output;
}

function buildCellLookup(cells: Cell[]): Map<string, Cell> {
  const lookup = new Map<string, Cell>();
  for (const cell of cells) {
    lookup.set(`${cell.row}:${cell.col}`, cell);
  }
  return lookup;
}

function getCell(lookup: Map<string, Cell>, row: number, col: number): Cell | undefined {
  return lookup.get(`${row}:${col}`);
}

function ensureGridNumbers(cells: Cell[], dimensions: { rows: number; cols: number }): void {
  const lookup = buildCellLookup(cells);
  let number = 1;
  for (let row = 0; row < dimensions.rows; row += 1) {
    for (let col = 0; col < dimensions.cols; col += 1) {
      const current = getCell(lookup, row, col);
      if (!current || current.isBlack) {
        continue;
      }
      const startsAcross = col === 0 || getCell(lookup, row, col - 1)?.isBlack === true;
      const startsDown = row === 0 || getCell(lookup, row - 1, col)?.isBlack === true;
      if ((startsAcross || startsDown) && !current.number) {
        current.number = number;
      }
      if (startsAcross || startsDown) {
        number += 1;
      }
    }
  }
}

function clueLength(clueCells: Array<{ row: number; col: number }>): number {
  return clueCells.length;
}

function cluePattern(clueCells: Array<{ row: number; col: number }>, lookup: Map<string, Cell>): string {
  return clueCells
    .map((ref) => {
      const value = lookup.get(`${ref.row}:${ref.col}`)?.letter;
      return value && value.trim() ? value.trim().toUpperCase() : "_";
    })
    .join("");
}

function deriveGridClues(cells: Cell[], dimensions: { rows: number; cols: number }, clueTextById: Map<string, string>): Clue[] {
  ensureGridNumbers(cells, dimensions);
  const clues: Clue[] = [];
  const lookup = buildCellLookup(cells);
  for (const cell of cells) {
    if (cell.isBlack || !cell.number) {
      continue;
    }
    const left = getCell(lookup, cell.row, cell.col - 1);
    const above = getCell(lookup, cell.row - 1, cell.col);
    const startsAcross = !left || left.isBlack;
    const startsDown = !above || above.isBlack;

    if (startsAcross) {
      const id = `${cell.number}A`;
      const clueCells = deriveClueCells(id, cells);
      clues.push({
        id,
        number: cell.number,
        text: clueTextById.get(id) ?? `Clue ${id}`,
        length: clueLength(clueCells),
        pattern: cluePattern(clueCells, lookup),
        direction: "across",
        cells: clueCells,
      });
    }

    if (startsDown) {
      const id = `${cell.number}D`;
      const clueCells = deriveClueCells(id, cells);
      clues.push({
        id,
        number: cell.number,
        text: clueTextById.get(id) ?? `Clue ${id}`,
        length: clueLength(clueCells),
        pattern: cluePattern(clueCells, lookup),
        direction: "down",
        cells: clueCells,
      });
    }
  }
  return clues;
}

function parseNytClueText(root: Document): Map<string, string> {
  const output = new Map<string, string>();
  const blocks = [...root.querySelectorAll<HTMLElement>("li,button,div,span,p,h1,h2,h3,h4")];
  const normalized = blocks
    .map((element) => element.textContent?.replace(/\s+/g, " ").trim() ?? "")
    .filter(Boolean);

  const headingIndices = normalized
    .map((text, index) => ({ text, index }))
    .filter((entry) => entry.text === "ACROSS" || entry.text === "DOWN");

  for (let i = 0; i < headingIndices.length; i += 1) {
    const current = headingIndices[i];
    const directionSuffix = current.text === "ACROSS" ? "A" : "D";
    const nextIndex = headingIndices[i + 1]?.index ?? normalized.length;
    for (let pointer = current.index + 1; pointer < nextIndex; pointer += 1) {
      const line = normalized[pointer];
      const match = /^(\d+)\s+(.+)$/.exec(line);
      if (!match) {
        continue;
      }
      const clueId = `${Number(match[1])}${directionSuffix}`;
      if (!output.has(clueId)) {
        output.set(clueId, match[2].trim());
      }
    }
  }

  return output;
}

function parseNumericAttribute(value: string | null): number | null {
  if (!value) {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseNytGridFromSvg(root: Document): { dimensions: { rows: number; cols: number }; cells: Cell[] } | null {
  const svgs = [...root.querySelectorAll<SVGElement>("svg")];
  if (!svgs.length) {
    return null;
  }
  const gridSvg = svgs
    .map((svg) => ({ svg, rectCount: svg.querySelectorAll("rect").length }))
    .sort((left, right) => right.rectCount - left.rectCount)[0]?.svg;

  if (!gridSvg) {
    return null;
  }

  const rectNodes = [...gridSvg.querySelectorAll<SVGRectElement>("rect")]
    .map((rect) => ({
      x: parseNumericAttribute(rect.getAttribute("x")),
      y: parseNumericAttribute(rect.getAttribute("y")),
      width: parseNumericAttribute(rect.getAttribute("width")),
      height: parseNumericAttribute(rect.getAttribute("height")),
      fill: rect.getAttribute("fill")?.toLowerCase() ?? "",
    }))
    .filter((rect) => rect.x !== null && rect.y !== null && rect.width && rect.height);

  if (rectNodes.length < 4) {
    return null;
  }

  const xValues = [...new Set(rectNodes.map((rect) => rect.x as number))].sort((a, b) => a - b);
  const yValues = [...new Set(rectNodes.map((rect) => rect.y as number))].sort((a, b) => a - b);
  const xIndex = new Map<number, number>(xValues.map((value, index) => [value, index]));
  const yIndex = new Map<number, number>(yValues.map((value, index) => [value, index]));

  const cells: Cell[] = rectNodes.map((rect) => {
    const isBlack =
      rect.fill.includes("0,0,0") || rect.fill.includes("#000") || rect.fill === "black" || rect.fill === "#000000";
    return {
      row: yIndex.get(rect.y as number) ?? 0,
      col: xIndex.get(rect.x as number) ?? 0,
      isBlack,
      letter: null,
    };
  });

  const lookup = buildCellLookup(cells);
  const textNodes = [...gridSvg.querySelectorAll<SVGTextElement>("text")];
  for (const node of textNodes) {
    const raw = (node.textContent ?? "").trim();
    const x = parseNumericAttribute(node.getAttribute("x"));
    const y = parseNumericAttribute(node.getAttribute("y"));
    if (x === null || y === null) {
      continue;
    }
    const row = yValues.reduce((best, current, index) => (Math.abs(current - y) < Math.abs(yValues[best] - y) ? index : best), 0);
    const col = xValues.reduce((best, current, index) => (Math.abs(current - x) < Math.abs(xValues[best] - x) ? index : best), 0);
    const cell = getCell(lookup, row, col);
    if (!cell || cell.isBlack) {
      continue;
    }
    const fontSize = parseNumericAttribute(node.getAttribute("font-size")) ?? 0;
    const anchor = node.getAttribute("text-anchor") ?? "";
    if (/^\d+$/.test(raw) && (fontSize <= 13 || anchor === "start")) {
      cell.number = Number(raw);
      continue;
    }
    if (fontSize >= 16 && raw.length <= 3) {
      cell.letter = raw.toUpperCase();
    }
  }

  return {
    dimensions: { rows: yValues.length, cols: xValues.length },
    cells,
  };
}

function parseNytFallback(root: Document): Puzzle | null {
  const parsedGrid = parseNytGridFromSvg(root);
  if (!parsedGrid) {
    return null;
  }
  const clueTextById = parseNytClueText(root);
  const clues = deriveGridClues(parsedGrid.cells, parsedGrid.dimensions, clueTextById);
  return {
    title: root.title,
    dimensions: parsedGrid.dimensions,
    cells: parsedGrid.cells,
    clues,
  };
}

function parseGrid(grid: HTMLElement): { dimensions: { rows: number; cols: number }; cells: Cell[] } {
  const rows = Number(grid.getAttribute("data-rows"));
  const cols = Number(grid.getAttribute("data-cols"));
  const cellNodes = [...grid.querySelectorAll<HTMLElement>("[data-cell]")];
  const cells: Cell[] = cellNodes.map((node) => {
    const row = Number(node.getAttribute("data-row"));
    const col = Number(node.getAttribute("data-col"));
    const letter = node.getAttribute("data-letter");
    const isBlack = node.getAttribute("data-black") === "true";
    const number = node.getAttribute("data-number");
    return {
      row,
      col,
      isBlack,
      letter: !letter ? null : letter,
      number: number ? Number(number) : undefined,
    };
  });
  return {
    dimensions: { rows, cols },
    cells,
  };
}

function parseClues(root: Document | HTMLElement, cells: Cell[]): Clue[] {
  const clueLists = [...root.querySelectorAll<HTMLElement>("[data-crossclue-clues]")];
  const clues: Clue[] = [];
  for (const list of clueLists) {
    const direction = parseDirection(list.getAttribute("data-crossclue-clues"));
    const clueNodes = [...list.querySelectorAll<HTMLElement>("[data-clue-id]")];
    for (const node of clueNodes) {
      const id = node.getAttribute("data-clue-id");
      if (!id) {
        continue;
      }
      clues.push({
        id,
        number: Number(node.getAttribute("data-number") ?? id.slice(0, -1)),
        text: node.textContent?.trim() ?? "",
        length: Number(node.getAttribute("data-length") ?? 0),
        pattern: node.getAttribute("data-pattern") ?? "_".repeat(Number(node.getAttribute("data-length") ?? 0)),
        direction,
        cells: deriveClueCells(id, cells),
      });
    }
  }
  return clues;
}

function tryParseDocument(root: Document): Puzzle | null {
  const grid = root.querySelector<HTMLElement>("[data-crossclue-grid]");
  if (grid) {
    const parsedGrid = parseGrid(grid);
    const clues = parseClues(root, parsedGrid.cells);
    return {
      title: root.title,
      dimensions: parsedGrid.dimensions,
      cells: parsedGrid.cells,
      clues,
    };
  }

  const nytFallback = parseNytFallback(root);
  if (nytFallback) {
    return nytFallback;
  }

  return null;
}

function nestedDocuments(root: Document): Document[] {
  const docs: Document[] = [root];
  const iframes = [...root.querySelectorAll<HTMLIFrameElement>("iframe")];
  for (const iframe of iframes) {
    try {
      const nested = iframe.contentDocument;
      if (nested) {
        docs.push(nested);
      }
    } catch {
      // Cross-origin frame, ignore and continue.
    }
  }
  return docs;
}

export function parseVisiblePuzzleFromDocument(root: Document = document): Puzzle {
  for (const doc of nestedDocuments(root)) {
    const parsed = tryParseDocument(doc);
    if (parsed) {
      return parsed;
    }
  }

  const debug = `dataGrid=${root.querySelectorAll("[data-crossclue-grid]").length} svg=${root.querySelectorAll("svg").length} iframe=${root.querySelectorAll("iframe").length}`;
  throw new Error(`Crossword grid not found in visible DOM (${debug})`);
}
