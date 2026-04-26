import type { Candidate, ClueStatus, Puzzle, SolverEvent } from "../../../shared/contracts";

export type SolverState = "idle" | "scanning" | "ready" | "solving" | "complete" | "error";

export interface PanelState {
  puzzle: Puzzle | null;
  solverState: SolverState;
  selectedClueId: string | null;
  clueStatus: Record<string, ClueStatus>;
  candidates: Record<string, Candidate[]>;
  explanations: Record<string, string>;
  recentCells: Set<string>;
  lastSequence: number;
  errorMessage: string | null;
}

export const initialPanelState: PanelState = {
  puzzle: null,
  solverState: "idle",
  selectedClueId: null,
  clueStatus: {},
  candidates: {},
  explanations: {},
  recentCells: new Set<string>(),
  lastSequence: -1,
  errorMessage: null,
};

type Action =
  | { type: "scan_started" }
  | { type: "scan_completed"; puzzle: Puzzle }
  | { type: "scan_failed"; message: string }
  | { type: "select_clue"; clueId: string }
  | { type: "solve_started" }
  | { type: "solver_event"; event: SolverEvent };

const cellKey = (row: number, col: number): string => `${row}:${col}`;

export function panelReducer(state: PanelState, action: Action): PanelState {
  if (action.type === "scan_started") {
    return { ...state, solverState: "scanning", errorMessage: null };
  }
  if (action.type === "scan_completed") {
    const clueStatus: Record<string, ClueStatus> = {};
    for (const clue of action.puzzle.clues) {
      clueStatus[clue.id] = "unsolved";
    }
    return {
      ...state,
      puzzle: action.puzzle,
      solverState: "ready",
      selectedClueId: action.puzzle.clues[0]?.id ?? null,
      clueStatus,
      errorMessage: null,
      lastSequence: -1,
    };
  }
  if (action.type === "scan_failed") {
    return { ...state, solverState: "error", errorMessage: action.message };
  }
  if (action.type === "select_clue") {
    return { ...state, selectedClueId: action.clueId };
  }
  if (action.type === "solve_started") {
    return { ...state, solverState: "solving", errorMessage: null };
  }
  if (action.type === "solver_event") {
    const event = action.event;
    if (event.sequence <= state.lastSequence) {
      return state;
    }
    if (event.type === "solve_error") {
      return {
        ...state,
        solverState: "error",
        errorMessage: event.message,
        lastSequence: event.sequence,
      };
    }
    if (event.type === "candidate_found") {
      const existing = state.candidates[event.clue_id] ?? [];
      return {
        ...state,
        candidates: {
          ...state.candidates,
          [event.clue_id]: [
            ...existing,
            {
              answer: event.answer,
              confidence: event.confidence,
              explanation: event.explanation,
              rejected: false,
            },
          ],
        },
        explanations: event.explanation
          ? { ...state.explanations, [event.clue_id]: event.explanation }
          : state.explanations,
        clueStatus: {
          ...state.clueStatus,
          [event.clue_id]: state.clueStatus[event.clue_id] === "solved" ? "solved" : "partial",
        },
        lastSequence: event.sequence,
      };
    }
    if (event.type === "answer_committed") {
      const existing = state.candidates[event.clue_id] ?? [];
      return {
        ...state,
        candidates: {
          ...state.candidates,
          [event.clue_id]: [
            {
              answer: event.answer,
              confidence: event.confidence,
              explanation: event.explanation,
              rejected: false,
            },
            ...existing.filter((item) => item.answer !== event.answer),
          ],
        },
        explanations: event.explanation
          ? { ...state.explanations, [event.clue_id]: event.explanation }
          : state.explanations,
        clueStatus: { ...state.clueStatus, [event.clue_id]: "solved" },
        lastSequence: event.sequence,
      };
    }
    if (event.type === "grid_updated" && state.puzzle) {
      const nextCells = state.puzzle.cells.map((cell) => {
        const update = event.cells.find((candidate) => candidate.row === cell.row && candidate.col === cell.col);
        if (!update) {
          return cell;
        }
        return { ...cell, letter: update.letter };
      });
      const recentCells = new Set<string>();
      for (const updated of event.cells) {
        recentCells.add(cellKey(updated.row, updated.col));
      }
      return {
        ...state,
        puzzle: { ...state.puzzle, cells: nextCells },
        recentCells,
        lastSequence: event.sequence,
      };
    }
    if (event.type === "solve_complete") {
      return { ...state, solverState: "complete", lastSequence: event.sequence };
    }
  }
  return state;
}

export function isRecentCell(state: PanelState, row: number, col: number): boolean {
  return state.recentCells.has(cellKey(row, col));
}
