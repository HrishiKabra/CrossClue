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

export function ensureGridNumbers(cells: Cell[], dimensions: { rows: number; cols: number }): void {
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

export function deriveGridClues(cells: Cell[], dimensions: { rows: number; cols: number }, clueTextById: Map<string, string>): Clue[] {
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

function collectLeafTexts(node: Node): string[] {
  const parts: string[] = [];
  for (const child of node.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) {
      const t = child.textContent?.trim() ?? "";
      if (t) parts.push(t);
    } else if ((child as Element).children?.length === 0) {
      const t = child.textContent?.trim() ?? "";
      if (t) parts.push(t);
    } else {
      parts.push(...collectLeafTexts(child));
    }
  }
  return parts;
}

function parseNytClueText(root: Document): Map<string, string> {
  const output = new Map<string, string>();

  // Walk elements in document order, tracking ACROSS/DOWN headings.
  // Heading detection is case-insensitive and matches any element whose full
  // text is exactly "across" or "down" (NYT uses "ACROSS", "Across", etc.).
  const elements = [...root.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6,li,div,p")];
  let direction: "A" | "D" | null = null;

  for (const el of elements) {
    const ownText = (el.textContent ?? "").replace(/\s+/g, " ").trim();

    if (/^across$/i.test(ownText)) { direction = "A"; continue; }
    if (/^down$/i.test(ownText)) { direction = "D"; continue; }

    if (!direction) continue;

    const tag = el.tagName.toLowerCase();

    if (tag === "li") {
      // Structural extraction: gather leaf-level text fragments from the <li>.
      // Handles nested button wrappers: <li><button><span>1</span><span>text</span></button></li>.
      const parts = collectLeafTexts(el);

      if (parts.length >= 2 && /^\d+$/.test(parts[0])) {
        const clueId = `${Number(parts[0])}${direction}`;
        if (!output.has(clueId)) {
          output.set(clueId, parts.slice(1).join(" ").trim());
        }
        continue;
      }
    }

    // For leaf elements (no children) or <li> fallback: regex on full text.
    // Handles "12 Clue text" (space) and "12Clue text" (no space).
    // Restrict to leaf elements for non-li tags to avoid matching parent containers.
    if (tag !== "li" && el.children.length > 0) continue;

    const m =
      /^(\d{1,3})\s+(.+)$/.exec(ownText) ??
      /^(\d{1,3})([A-Z].{3,})$/.exec(ownText);
    if (m) {
      const clueId = `${Number(m[1])}${direction}`;
      if (!output.has(clueId)) output.set(clueId, m[2].trim());
    }
  }

  return output;
}

export function parseClueTextFromString(text: string): Map<string, string> {
  const output = new Map<string, string>();
  const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  let direction: "A" | "D" | null = null;
  for (const line of lines) {
    if (/^across$/i.test(line)) { direction = "A"; continue; }
    if (/^down$/i.test(line)) { direction = "D"; continue; }
    if (!direction) continue;
    const m =
      /^(\d{1,3})\.\s+(\S.*)$/.exec(line) ??
      /^(\d{1,3})\s+(.+)$/.exec(line) ??
      /^(\d{1,3})([A-Z].{3,})$/.exec(line);
    if (m) {
      const clueId = `${Number(m[1])}${direction}`;
      if (!output.has(clueId)) output.set(clueId, m[2].trim());
    }
  }
  return output;
}

export function parseNytTestidClues(root: Document): Map<string, string> {
  const output = new Map<string, string>();
  const elements = [...root.querySelectorAll<HTMLElement>('[data-testid^="clue-"]')];
  for (const el of elements) {
    const testid = el.getAttribute("data-testid") ?? "";
    const m = /^clue-(\d+)-(across|down)$/.exec(testid);
    if (!m) continue;
    const clueId = `${Number(m[1])}${m[2] === "across" ? "A" : "D"}`;
    if (!output.has(clueId)) {
      const text = el.textContent?.trim() ?? "";
      if (text) output.set(clueId, text);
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
