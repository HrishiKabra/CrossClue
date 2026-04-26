import type { Cell, Puzzle } from "../../../shared/contracts";
import { ensureGridNumbers, deriveGridClues } from "./parser";

interface NytRawCell {
  cell: number;
  answer?: string;
  type?: number;
}

interface NytRawClue {
  cells: number[];
  direction: number;
  label: string;
  text: Array<{ plain: string }>;
}

interface NytRawBody {
  board: { cells: NytRawCell[] };
  clues: NytRawClue[][] | NytRawClue[];
  dimensions: { width: number; height: number };
}

interface NytRawData {
  body: NytRawBody[];
}

function isNytData(obj: unknown): obj is NytRawData {
  if (!obj || typeof obj !== "object") return false;
  const d = obj as Record<string, unknown>;
  if (!Object.hasOwn(d, "body")) return false;
  const body = d["body"];
  if (!Array.isArray(body) || body.length === 0) return false;
  const first = body[0] as Record<string, unknown>;
  return (Object.hasOwn(first, "board") && Boolean(first["board"])) ||
         (Object.hasOwn(first, "clues") && Boolean(first["clues"]));
}

function normalizeNytData(raw: NytRawData): Puzzle | null {
  const body = raw.body[0];
  if (!body?.board?.cells || !body.dimensions) return null;
  if (!body.clues) return null;

  const cols = body.dimensions.width;
  const rows = body.dimensions.height;

  const cells: Cell[] = body.board.cells.map((c, idx) => ({
    row: Math.floor(idx / cols),
    col: idx % cols,
    isBlack: c.type === 1 || c.answer === ".",
    letter: c.answer && c.answer !== "." ? c.answer : null,
  }));

  const clueTextById = new Map<string, string>();
  const rawClues = body.clues;
  const flat: NytRawClue[] = Array.isArray(rawClues[0])
    ? [...(rawClues[0] as NytRawClue[]), ...((rawClues[1] as NytRawClue[]) ?? [])]
    : (rawClues as NytRawClue[]);

  for (const clue of flat) {
    // NYT API: direction 1 = Across, direction 2 = Down
    const dir = clue.direction === 2 ? "D" : "A";
    const id = `${Number(clue.label)}${dir}`;
    clueTextById.set(id, clue.text[0]?.plain ?? `Clue ${id}`);
  }

  ensureGridNumbers(cells, { rows, cols });
  const clues = deriveGridClues(cells, { rows, cols }, clueTextById);
  return { dimensions: { rows, cols }, cells, clues };
}

function tryWindowGlobals(): NytRawData | null {
  const w = window as Record<string, unknown>;
  for (const key of ["gamePageData", "__PRELOADED_STATE__", "pzPageData", "__gamePageData"]) {
    const val = w[key];
    if (isNytData(val)) return val as NytRawData;
  }
  return null;
}

function tryEmbeddedJson(): NytRawData | null {
  const scripts = document.querySelectorAll<HTMLScriptElement>('script[type="application/json"]');
  for (const script of scripts) {
    try {
      const parsed = JSON.parse(script.textContent ?? "") as unknown;
      if (isNytData(parsed)) return parsed;
    } catch {
      // not valid JSON or not NYT data shape
    }
  }
  return null;
}

function tryReactFiber(): NytRawData | null {
  const svg = document.querySelector("svg") as (Element & Record<string, unknown>) | null;
  if (!svg) return null;

  const fiberKey = Object.keys(svg).find((k) => k.startsWith("__reactFiber$"));
  if (!fiberKey) return null;

  let fiber = svg[fiberKey] as Record<string, unknown> | null;
  let depth = 0;

  while (fiber && depth < 30) {
    for (const key of ["memoizedProps", "memoizedState"]) {
      const candidate = fiber[key] as Record<string, unknown> | null;
      if (!candidate) continue;
      if (isNytData(candidate)) return candidate as NytRawData;
      for (const val of Object.values(candidate)) {
        if (isNytData(val)) return val as NytRawData;
        // Check one level deeper for nested namespaces
        if (val && typeof val === "object") {
          for (const nested of Object.values(val as Record<string, unknown>)) {
            if (isNytData(nested)) return nested as NytRawData;
          }
        }
      }
    }
    fiber = fiber["return"] as Record<string, unknown> | null;
    depth += 1;
  }
  return null;
}

function tryExtract(): Puzzle | null {
  try {
    const raw = tryEmbeddedJson() ?? tryWindowGlobals() ?? tryReactFiber();
    if (!raw) return null;
    return normalizeNytData(raw);
  } catch {
    return null;
  }
}

window.addEventListener("crossclue-scan", () => {
  const puzzle = tryExtract();
  window.dispatchEvent(new CustomEvent("crossclue-extracted", { detail: puzzle }));
});
