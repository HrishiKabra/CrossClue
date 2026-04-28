import { IcoReload, IcoWarn } from "./icons";

interface ErrorStateProps {
  message: string | null;
  onRetry: () => void;
  onManualInput?: () => void;
}

export function ErrorState({ message, onRetry, onManualInput }: ErrorStateProps): JSX.Element {
  return (
    <div className="cc-error">
      <div className="cc-error-mark">
        <IcoWarn size={20} />
      </div>
      <h2 className="cc-error-h">Couldn&apos;t read this page</h2>
      <p className="cc-error-p">
        {message
          ? "Automatic scan failed. Try again or enter the puzzle manually."
          : "No crossword grid was found on the active tab."}
      </p>
      {message && (
        <pre style={{ fontSize: 9, wordBreak: "break-all", whiteSpace: "pre-wrap", opacity: 0.6, margin: "6px 0 0" }}>
          {(() => { try { return JSON.stringify(JSON.parse(message), null, 2); } catch { return message; } })()}
        </pre>
      )}
      <div className="cc-error-actions">
        <button className="cc-btn cc-btn-primary" onClick={onRetry}>
          <IcoReload size={11} />
          <span>Try again</span>
        </button>
        {onManualInput && (
          <button className="cc-btn cc-btn-ghost" onClick={onManualInput}>
            <span>Enter manually</span>
          </button>
        )}
      </div>
    </div>
  );
}
