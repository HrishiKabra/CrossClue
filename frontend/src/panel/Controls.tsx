interface ControlsProps {
  hintMode: boolean;
  onToggleHint: () => void;
  speed: "slow" | "med" | "fast";
  onSetSpeed: (v: "slow" | "med" | "fast") => void;
}

const SPEEDS: Array<{ value: "slow" | "med" | "fast"; label: string }> = [
  { value: "slow", label: "Slow" },
  { value: "med",  label: "Med"  },
  { value: "fast", label: "Fast" },
];

export function Controls({ hintMode, onToggleHint, speed, onSetSpeed }: ControlsProps): JSX.Element {
  return (
    <div className="cc-controls">
      <div className="cc-ctl-group">
        <span className="cc-ctl-label">Hints</span>
        <button
          className={`cc-toggle${hintMode ? " on" : ""}`}
          onClick={onToggleHint}
          aria-pressed={hintMode}
          aria-label="Toggle hint mode"
        >
          <i />
        </button>
      </div>
      <div className="cc-ctl-group">
        <span className="cc-ctl-label">Speed</span>
        <div className="cc-seg" role="group" aria-label="Solve speed">
          {SPEEDS.map((s) => (
            <button
              key={s.value}
              className={speed === s.value ? "on" : ""}
              onClick={() => onSetSpeed(s.value)}
              aria-pressed={speed === s.value}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
