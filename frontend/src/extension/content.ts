import { parseVisiblePuzzleFromDocument, parseNytTestidClues } from "./parser";
import type { Puzzle } from "../../../shared/contracts";
import type { ExtensionRequest, ExtensionResponse } from "./messages";

function sendResponse(response: ExtensionResponse): void {
  chrome.runtime.sendMessage(response);
}

interface ScanDiagnostics {
  url: string;
  svgCount: number;
  rectCount: number;
  testidCount: number;
  iframeCount: number;
  parsePath: string;
  failReason: string;
}

function buildDiagnostics(root: Document, parsePath: string, failReason: string): ScanDiagnostics {
  const svgs = [...root.querySelectorAll("svg")];
  const rectCount = svgs
    .map((s) => s.querySelectorAll("rect").length)
    .reduce((max, n) => Math.max(max, n), 0);
  return {
    url: root.URL,
    svgCount: svgs.length,
    rectCount,
    testidCount: root.querySelectorAll('[data-testid^="clue-"]').length,
    iframeCount: root.querySelectorAll("iframe").length,
    parsePath,
    failReason,
  };
}

function runLayer2(requestId: string): void {
  try {
    const testidClues = parseNytTestidClues(document);
    const puzzle = parseVisiblePuzzleFromDocument(document);
    if (testidClues.size > 0) {
      for (const clue of puzzle.clues) {
        const text = testidClues.get(clue.id);
        if (text) clue.text = text;
      }
    }
    sendResponse({
      ok: true,
      type: "scan_result",
      requestId,
      puzzle,
      source: window.location.href,
    });
  } catch (error) {
    const diag = buildDiagnostics(document, "", String(error));
    diag.parsePath = diag.testidCount > 0 ? "testid" : "svg";
    sendResponse({
      ok: false,
      type: "scan_error",
      requestId,
      message: JSON.stringify(diag),
      source: window.location.href,
    });
  }
}

chrome.runtime.onMessage.addListener((message: ExtensionRequest) => {
  if (message.type !== "scan_puzzle") {
    return;
  }

  const requestId = message.requestId ?? "";
  let handled = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const handleExtracted = (e: Event): void => {
    if (handled) return;
    handled = true;
    if (timer) clearTimeout(timer);

    const puzzle = (e as CustomEvent<Puzzle | null>).detail;
    if (puzzle) {
      sendResponse({
        ok: true,
        type: "scan_result",
        requestId,
        puzzle,
        source: window.location.href,
      });
    } else {
      runLayer2(requestId);
    }
  };

  // Register listener BEFORE dispatching the trigger — crossclue-extracted
  // may fire synchronously inside the crossclue-scan handler.
  window.addEventListener("crossclue-extracted", handleExtracted, { once: true });
  window.dispatchEvent(new CustomEvent("crossclue-scan"));

  timer = setTimeout(() => {
    if (handled) return;
    handled = true;
    // If the event never fired, { once: true } did not auto-remove it — do so manually.
    window.removeEventListener("crossclue-extracted", handleExtracted);
    runLayer2(requestId);
  }, 500);
});
