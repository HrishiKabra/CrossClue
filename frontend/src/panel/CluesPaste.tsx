import { useMemo } from "react";
import { parseClueTextFromString } from "../extension/parser";

interface CluesPasteProps {
  value: string;
  onChange: (v: string) => void;
}

export function CluesPaste({ value, onChange }: CluesPasteProps): JSX.Element {
  const parsed = useMemo(() => parseClueTextFromString(value), [value]);

  const acrossCount = useMemo(
    () => [...parsed.keys()].filter((k) => k.endsWith("A")).length,
    [parsed],
  );
  const downCount = useMemo(
    () => [...parsed.keys()].filter((k) => k.endsWith("D")).length,
    [parsed],
  );

  const hasHeadings = /across|down/i.test(value);
  const showWarning = value.trim().length > 0 && !hasHeadings && parsed.size === 0;

  return (
    <div className="cc-paste">
      <label className="cc-paste-label" htmlFor="cc-paste-textarea">
        Paste clues here
      </label>
      <textarea
        id="cc-paste-textarea"
        className="cc-paste-area"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={"ACROSS\n1 French farewell\n5 Touch of class\n\nDOWN\n2 Opposite of in"}
        rows={8}
      />
      {value.trim().length > 0 && (
        <div className="cc-paste-preview">
          {parsed.size > 0 ? (
            <span>
              {acrossCount} across · {downCount} down recognised
            </span>
          ) : (
            <span className="cc-paste-none">No clues recognised yet</span>
          )}
        </div>
      )}
      {showWarning && (
        <p className="cc-paste-warn">
          Could not detect Across/Down sections — add &ldquo;ACROSS&rdquo; and &ldquo;DOWN&rdquo; headings to your pasted text.
        </p>
      )}
    </div>
  );
}
