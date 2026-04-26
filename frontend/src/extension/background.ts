import type { SolveRequest, SolverEvent } from "../../../shared/contracts";
import type { ExtensionRequest, ExtensionResponse } from "./messages";

const apiBase = "http://127.0.0.1:8000";

async function* readSse(url: string, body: unknown): AsyncGenerator<SolverEvent> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok || !response.body) {
    throw new Error(`Solve stream failed: ${response.status}`);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const next = await reader.read();
    if (next.done) {
      return;
    }
    buffer += decoder.decode(next.value, { stream: true });
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() ?? "";
    for (const chunk of chunks) {
      const dataLine = chunk
        .split("\n")
        .find((line) => line.startsWith("data:"))
        ?.replace(/^data:\s?/, "");
      if (!dataLine) {
        continue;
      }
      yield JSON.parse(dataLine) as SolverEvent;
    }
  }
}

chrome.runtime.onMessage.addListener((message: ExtensionRequest, sender) => {
  if (message.type === "scan_puzzle") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0]?.id;
      if (!tabId) {
        chrome.runtime.sendMessage({
          ok: false,
          type: "scan_error",
          message: "No active tab found",
        });
        return;
      }
      const requestId = message.requestId ?? crypto.randomUUID();
      const successes: Array<Extract<ExtensionResponse, { type: "scan_result" }>> = [];
      const errors: Array<Extract<ExtensionResponse, { type: "scan_error" }>> = [];

      const listener = (response: ExtensionResponse): void => {
        if (response.type === "scan_result" && response.requestId === requestId) {
          successes.push(response);
          return;
        }
        if (response.type === "scan_error" && response.requestId === requestId) {
          errors.push(response);
        }
      };

      chrome.runtime.onMessage.addListener(listener);
      chrome.tabs.sendMessage(tabId, { type: "scan_puzzle", requestId });

      setTimeout(() => {
        chrome.runtime.onMessage.removeListener(listener);
        if (successes.length > 0) {
          chrome.runtime.sendMessage(successes[0]);
          return;
        }
        if (errors.length > 0) {
          const message = errors
            .map((entry) => `${entry.source ?? "unknown-source"} => ${entry.message}`)
            .join(" | ");
          chrome.runtime.sendMessage({
            ok: false,
            type: "scan_error",
            requestId,
            message,
          } as ExtensionResponse);
          return;
        }
        chrome.runtime.sendMessage({
          ok: false,
          type: "scan_error",
          requestId,
          message: "No frame responded to scan request",
        } as ExtensionResponse);
      }, 700);
    });
  }

  if (message.type === "solve_stream") {
    const request: SolveRequest = {
      puzzle: message.puzzle,
      selectedClueId: message.selectedClueId,
    };
    void (async () => {
      try {
        for await (const event of readSse(`${apiBase}/solve/stream`, request)) {
          chrome.runtime.sendMessage({ ok: true, type: "solve_event", event });
        }
      } catch (error) {
        chrome.runtime.sendMessage({
          ok: false,
          type: "solve_error",
          message: error instanceof Error ? error.message : String(error),
        });
      }
    })();
  }

  void sender;
  return true;
});
