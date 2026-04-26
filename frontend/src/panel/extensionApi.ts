import type { Puzzle, SolveRequest, SolverEvent } from "../../../shared/contracts";
import type { ExtensionRequest, ExtensionResponse } from "../extension/messages";

export async function scanPuzzle(): Promise<Puzzle> {
  return new Promise((resolve, reject) => {
    const requestId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const listener = (response: ExtensionResponse): void => {
      if (response.type === "scan_result" && response.ok && response.requestId === requestId) {
        chrome.runtime.onMessage.removeListener(listener);
        resolve(response.puzzle);
      }
      if (response.type === "scan_error" && !response.ok && response.requestId === requestId) {
        chrome.runtime.onMessage.removeListener(listener);
        reject(new Error(response.message));
      }
    };
    chrome.runtime.onMessage.addListener(listener);
    const request: ExtensionRequest = { type: "scan_puzzle", requestId };
    chrome.runtime.sendMessage(request);
  });
}

export async function streamSolve(
  request: SolveRequest,
  onEvent: (event: SolverEvent) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const listener = (response: ExtensionResponse): void => {
      if (response.type === "solve_event" && response.ok) {
        onEvent(response.event);
        if (response.event.type === "solve_complete") {
          chrome.runtime.onMessage.removeListener(listener);
          resolve();
        }
      }
      if (response.type === "solve_error" && !response.ok) {
        chrome.runtime.onMessage.removeListener(listener);
        reject(new Error(response.message));
      }
    };
    chrome.runtime.onMessage.addListener(listener);
    chrome.runtime.sendMessage({
      type: "solve_stream",
      puzzle: request.puzzle,
      selectedClueId: request.selectedClueId,
    } as ExtensionRequest);
  });
}
