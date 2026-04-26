import { IcoReload, IcoWarn } from "./icons";

interface ErrorStateProps {
  message: string | null;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps): JSX.Element {
  return (
    <div className="cc-error">
      <div className="cc-error-mark">
        <IcoWarn size={20} />
      </div>
      <h2 className="cc-error-h">Couldn't read this page</h2>
      <p className="cc-error-p">
        {message ?? "No crossword grid was found on the active tab."}
      </p>
      <div className="cc-error-actions">
        <button className="cc-btn cc-btn-primary" onClick={onRetry}>
          <IcoReload size={11} />
          <span>Try again</span>
        </button>
      </div>
    </div>
  );
}
