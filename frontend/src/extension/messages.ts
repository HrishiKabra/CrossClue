import type { Puzzle, SolveRequest, SolverEvent } from "../../../shared/contracts";

export type ExtensionRequest =
  | { type: "scan_puzzle"; requestId?: string }
  | ({ type: "solve_stream" } & SolveRequest);

export type ExtensionResponse =
  | { ok: true; type: "scan_result"; requestId?: string; puzzle: Puzzle; source?: string }
  | { ok: true; type: "solve_event"; event: SolverEvent }
  | { ok: false; type: "scan_error" | "solve_error"; requestId?: string; message: string; source?: string };
