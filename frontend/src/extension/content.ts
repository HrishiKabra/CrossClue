import { parseVisiblePuzzleFromDocument } from "./parser";
import type { ExtensionRequest, ExtensionResponse } from "./messages";

function sendResponse(response: ExtensionResponse): void {
  chrome.runtime.sendMessage(response);
}

function domSnapshot(root: Document): string {
  return `url=${root.URL} svg=${root.querySelectorAll("svg").length} iframe=${root.querySelectorAll("iframe").length} textNodes=${root.querySelectorAll("text").length}`;
}

chrome.runtime.onMessage.addListener((message: ExtensionRequest) => {
  if (message.type !== "scan_puzzle") {
    return;
  }
  try {
    const puzzle = parseVisiblePuzzleFromDocument(document);
    sendResponse({
      ok: true,
      type: "scan_result",
      requestId: message.requestId,
      puzzle,
      source: window.location.href,
    });
  } catch (error) {
    sendResponse({
      ok: false,
      type: "scan_error",
      requestId: message.requestId,
      message: `${error instanceof Error ? error.message : String(error)} :: ${domSnapshot(document)}`,
      source: window.location.href,
    });
  }
});
