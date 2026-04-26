export type Direction = "across" | "down";

export interface Cell {
  row: number;
  col: number;
  isBlack: boolean;
  letter: string | null;
  number?: number;
}

export interface Clue {
  id: string;
  number: number;
  text: string;
  length: number;
  pattern: string;
  direction: Direction;
  cells: Array<{ row: number; col: number }>;
}

export interface Puzzle {
  puzzleId?: string;
  title?: string;
  dimensions: {
    rows: number;
    cols: number;
  };
  cells: Cell[];
  clues: Clue[];
}

export type ClueStatus = "unsolved" | "partial" | "solved";

export interface Candidate {
  answer: string;
  confidence: number;
  explanation?: string;
  rejected?: boolean;
}

export type SolverEvent =
  | {
      type: "candidate_found";
      sequence: number;
      clue_id: string;
      answer: string;
      confidence: number;
      explanation?: string;
    }
  | {
      type: "answer_committed";
      sequence: number;
      clue_id: string;
      answer: string;
      confidence: number;
      explanation?: string;
    }
  | {
      type: "grid_updated";
      sequence: number;
      clue_id?: string;
      cells: Array<{ row: number; col: number; letter: string }>;
    }
  | {
      type: "solve_error";
      sequence: number;
      message: string;
    }
  | {
      type: "solve_complete";
      sequence: number;
    };

export interface SolveRequest {
  puzzle: Puzzle;
  selectedClueId?: string;
}
