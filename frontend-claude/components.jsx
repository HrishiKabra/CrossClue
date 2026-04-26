// CrossClue — UI components.
// Editorial newsprint Chrome side panel.

// ── Icons (tiny, hand-tuned, no external deps) ──────────────────────────────
const Ico = {
  scan: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 4V2.5A.5.5 0 0 1 2.5 2H4M12 2h1.5a.5.5 0 0 1 .5.5V4M14 12v1.5a.5.5 0 0 1-.5.5H12M4 14H2.5a.5.5 0 0 1-.5-.5V12" />
      <line x1="2.5" y1="8" x2="13.5" y2="8" />
    </svg>
  ),
  play: (s = 12) => (
    <svg width={s} height={s} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M3 2v8l7-4z" /></svg>
  ),
  pause: (s = 12) => (
    <svg width={s} height={s} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="3" y="2" width="2.5" height="8" /><rect x="6.5" y="2" width="2.5" height="8" /></svg>
  ),
  copy: (s = 12) => (
    <svg width={s} height={s} viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="4" width="8" height="8" rx="1.2" /><path d="M2 9V3a1 1 0 0 1 1-1h6" />
    </svg>
  ),
  bulb: (s = 12) => (
    <svg width={s} height={s} viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 2a4 4 0 0 0-2.5 7.2V11h5V9.2A4 4 0 0 0 7 2z" /><line x1="5.5" y1="12.5" x2="8.5" y2="12.5" />
    </svg>
  ),
  arrow: (s = 10) => (
    <svg width={s} height={s} viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 5h6M5 2l3 3-3 3" />
    </svg>
  ),
  reload: (s = 12) => (
    <svg width={s} height={s} viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 7a5 5 0 0 1 8.5-3.5L12 5M12 2v3h-3M12 7a5 5 0 0 1-8.5 3.5L2 9M2 12V9h3" />
    </svg>
  ),
  warn: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 2 1.5 13.5h13L8 2zM8 6.5v3.5M8 12h.01" />
    </svg>
  ),
  check: (s = 10) => (
    <svg width={s} height={s} viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 5l2 2 4-4" />
    </svg>
  ),
  spark: (s = 12) => (
    <svg width={s} height={s} viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
      <path d="M6 0l1.2 4 .8.8 4 1.2-4 1.2-.8.8L6 12l-1.2-4-.8-.8L0 6l4-1.2.8-.8z" />
    </svg>
  ),
  x: (s = 10) => (
    <svg width={s} height={s} viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
      <path d="M2 2l6 6M8 2l-6 6" />
    </svg>
  ),
  pin: (s = 12) => (
    <svg width={s} height={s} viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 1.5l2.5 2.5-1 1L11 7.5 9 9.5l-2.5-2.5-1 1L3 5.5l4-4z" /><line x1="6" y1="8" x2="3" y2="11" />
    </svg>
  ),
  dot: (s = 8) => (
    <svg width={s} height={s} viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="3" fill="currentColor" /></svg>
  ),
};

// ── Header ──────────────────────────────────────────────────────────────────
function Header({ puzzle, state, onScan, onSolve, onReset, isSolving }) {
  return (
    <header className="cc-hd">
      <div className="cc-hd-row">
        <div className="cc-brand">
          <div className="cc-brand-mark">
            <span className="cc-brand-letter">C</span>
            <span className="cc-brand-letter">C</span>
          </div>
          <div className="cc-brand-text">
            <h1 className="cc-brand-name">CrossClue</h1>
            <div className="cc-brand-sub">
              <span className="cc-mono">{puzzle.title.toUpperCase()}</span>
              <span className="cc-dot-sep">·</span>
              <span>{puzzle.date}</span>
            </div>
          </div>
        </div>
        <button className="cc-icon-btn" onClick={onReset} title="Reset puzzle" aria-label="Reset">
          {Ico.reload(13)}
        </button>
      </div>

      <div className="cc-hd-actions">
        <button
          className="cc-btn cc-btn-ghost"
          onClick={onScan}
          disabled={state !== 'empty' && state !== 'error'}
        >
          {Ico.scan(13)}
          <span>Scan puzzle</span>
        </button>
        <button
          className="cc-btn cc-btn-primary"
          onClick={onSolve}
          disabled={state === 'empty' || state === 'scanning' || state === 'error'}
        >
          {isSolving ? Ico.pause(11) : Ico.play(11)}
          <span>{isSolving ? 'Pause' : state === 'solved' ? 'Solved' : 'Solve'}</span>
        </button>
      </div>
    </header>
  );
}

// ── Controls bar ────────────────────────────────────────────────────────────
function Controls({ hintMode, setHintMode, speed, setSpeed }) {
  const speeds = [
    { value: 'slow', label: 'Slow' },
    { value: 'med', label: 'Medium' },
    { value: 'fast', label: 'Fast' },
  ];
  return (
    <div className="cc-controls">
      <div className="cc-ctl-group">
        <span className="cc-ctl-label">Hints</span>
        <button
          className={`cc-toggle ${hintMode ? 'on' : ''}`}
          onClick={() => setHintMode(!hintMode)}
          aria-pressed={hintMode}
        >
          <i />
        </button>
      </div>
      <div className="cc-ctl-group">
        <span className="cc-ctl-label">Speed</span>
        <div className="cc-seg">
          {speeds.map((s) => (
            <button
              key={s.value}
              className={speed === s.value ? 'on' : ''}
              onClick={() => setSpeed(s.value)}
            >{s.label}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Grid ────────────────────────────────────────────────────────────────────
function Grid({ puzzle, gridState, selectedClueId, onCellClick, scanProgress, justFilledKey, density }) {
  const { width: W, height: H, grid, clues } = puzzle;
  const selected = clues.find((c) => c.id === selectedClueId);
  const selectedKeys = new Set((selected?.cells || []).map(([r, c]) => `${r},${c}`));

  // Intersections of the selected word: cells in any other clue that crosses it.
  const crossKeys = new Set();
  if (selected) {
    selected.cells.forEach(([r, c]) => {
      clues.forEach((cl) => {
        if (cl.id === selected.id || cl.dir === selected.dir) return;
        if (cl.cells.some(([rr, cc]) => rr === r && cc === c)) {
          cl.cells.forEach(([rr, cc]) => crossKeys.add(`${rr},${cc}`));
        }
      });
    });
  }

  // Scanning sweep: highlight rows up to scanProgress.
  const scanRow = scanProgress != null ? Math.floor(scanProgress * H) : -1;

  // Cell pixel size based on density.
  const cellPx = density === 'compact' ? (W === 5 ? 56 : 22) : density === 'comfy' ? (W === 5 ? 62 : 24) : (W === 5 ? 60 : 23);

  return (
    <div className="cc-grid-wrap" style={{ '--cell': `${cellPx}px` }}>
      <div
        className={`cc-grid ${W === 5 ? 'cc-grid-mini' : 'cc-grid-daily'}`}
        style={{ gridTemplateColumns: `repeat(${W}, var(--cell))`, gridTemplateRows: `repeat(${H}, var(--cell))` }}
      >
        {grid.map((row, r) =>
          row.map((cell, c) => {
            if (cell.black) {
              return <div key={`${r}-${c}`} className="cc-cell cc-cell-black" />;
            }
            const key = `${r},${c}`;
            const filled = gridState[key];
            const isSelected = selectedKeys.has(key);
            const isCross = crossKeys.has(key) && !isSelected;
            const isScanning = scanRow >= 0 && r <= scanRow;
            const justFilled = justFilledKey === key;
            const justFilledRecent = justFilledKey && (justFilledKey === key);
            return (
              <div
                key={key}
                className={[
                  'cc-cell',
                  isSelected ? 'cc-cell-active' : '',
                  isCross ? 'cc-cell-cross' : '',
                  isScanning ? 'cc-cell-scan' : '',
                  filled ? 'cc-cell-filled' : '',
                  justFilled ? 'cc-cell-pop' : '',
                ].join(' ')}
                onClick={() => onCellClick(r, c)}
              >
                {cell.num != null && <span className="cc-cell-num">{cell.num}</span>}
                <span className="cc-cell-letter">{filled || ''}</span>
              </div>
            );
          })
        )}
      </div>
      {scanProgress != null && (
        <div className="cc-scan-sweep" style={{ top: `calc(${scanProgress * 100}% )` }} />
      )}
    </div>
  );
}

// ── Clue list ───────────────────────────────────────────────────────────────
function ClueList({ puzzle, selectedClueId, onSelect, clueStatus, currentSolveId }) {
  const acrosses = puzzle.clues.filter((c) => c.dir === 'across').sort((a, b) => a.num - b.num);
  const downs = puzzle.clues.filter((c) => c.dir === 'down').sort((a, b) => a.num - b.num);
  const Section = ({ title, items }) => (
    <div className="cc-clue-section">
      <h3 className="cc-clue-h">{title}</h3>
      <ul className="cc-clue-ul">
        {items.map((cl) => {
          const status = clueStatus[cl.id] || 'unsolved';
          const isCurrent = currentSolveId === cl.id;
          return (
            <li
              key={cl.id}
              className={[
                'cc-clue-li',
                selectedClueId === cl.id ? 'on' : '',
                isCurrent ? 'solving' : '',
              ].join(' ')}
              onClick={() => onSelect(cl.id)}
            >
              <span className={`cc-clue-status cc-clue-status-${status}`} aria-label={status} />
              <span className="cc-clue-num">{cl.num}</span>
              <span className="cc-clue-text">{cl.text}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
  return (
    <div className="cc-cluelist">
      <Section title="Across" items={acrosses} />
      <Section title="Down" items={downs} />
    </div>
  );
}

// ── Pattern display ─────────────────────────────────────────────────────────
function Pattern({ answer, gridState, cells }) {
  return (
    <div className="cc-pattern">
      {answer.split('').map((ch, i) => {
        const [r, c] = cells[i];
        const filled = gridState[`${r},${c}`];
        return (
          <span key={i} className={`cc-pat-cell ${filled ? 'on' : ''}`}>
            {filled || '·'}
          </span>
        );
      })}
    </div>
  );
}

// ── Clue detail panel ───────────────────────────────────────────────────────
function ClueDetail({ clue, gridState, hintMode, hintVerbosity, onShowAnswer, onCopy, onShowStrong, copied, showAnswer, showStrong }) {
  if (!clue) {
    return (
      <div className="cc-detail cc-detail-empty">
        <div className="cc-detail-empty-mark">{Ico.spark(14)}</div>
        <p>Select a clue to inspect candidates &amp; reasoning.</p>
      </div>
    );
  }
  const committed = clue.candidates.find((c) => c.status === 'committed');
  return (
    <div className="cc-detail">
      <div className="cc-detail-row1">
        <span className="cc-detail-meta">
          <span className="cc-detail-num">{clue.num}{clue.dir === 'across' ? 'A' : 'D'}</span>
          <span className="cc-detail-len cc-mono">{clue.answer.length}</span>
        </span>
        <button className="cc-icon-btn cc-icon-btn-sm" onClick={onCopy} title="Copy answer">
          {copied ? Ico.check(11) : Ico.copy(11)}
        </button>
      </div>
      <p className="cc-detail-clue">{clue.text}</p>
      <Pattern answer={clue.answer} gridState={gridState} cells={clue.cells} />

      {hintMode && clue.hint?.soft && (
        <div className="cc-hint">
          <div className="cc-hint-h">
            {Ico.bulb(11)}
            <span>Hint</span>
          </div>
          <p className="cc-hint-text">
            {hintVerbosity === 'minimal'
              ? clue.hint.soft.split('.')[0] + '.'
              : showStrong || hintVerbosity === 'verbose'
              ? clue.hint.strong || clue.hint.soft
              : clue.hint.soft}
          </p>
          {hintVerbosity !== 'verbose' && clue.hint.strong && !showStrong && (
            <button className="cc-link-btn" onClick={onShowStrong}>
              Show stronger hint {Ico.arrow(9)}
            </button>
          )}
        </div>
      )}

      {clue.candidates.length > 0 && (
        <div className="cc-candidates">
          <div className="cc-cand-h">
            <span>Candidates</span>
            <span className="cc-cand-h-sub">solver reasoning</span>
          </div>
          <ul className="cc-cand-ul">
            {clue.candidates.map((c, i) => (
              <li key={i} className={`cc-cand cc-cand-${c.status}`}>
                <span className="cc-cand-num">{i + 1}</span>
                <span className={`cc-cand-word ${c.status === 'rejected' ? 'rej' : ''}`}>{c.word}</span>
                <span className="cc-cand-conf cc-mono">{Math.round(c.conf * 100)}%</span>
                <span className="cc-cand-bar">
                  <span style={{ width: `${c.conf * 100}%` }} />
                </span>
                {c.status === 'committed' && <span className="cc-cand-tag cc-cand-tag-ok">{Ico.check(9)} committed</span>}
                {c.status === 'rejected' && <span className="cc-cand-tag cc-cand-tag-rej">{Ico.x(9)} rejected</span>}
                {c.why && <span className="cc-cand-why">{c.why}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {clue.reasoning?.length > 0 && (
        <details className="cc-reasoning" open>
          <summary>
            <span>Reasoning trace</span>
            <span className="cc-mono cc-reasoning-count">{clue.reasoning.length} steps</span>
          </summary>
          <ol className="cc-reasoning-ol">
            {clue.reasoning.map((step, i) => (
              <li key={i}><span className="cc-mono cc-reasoning-i">0{i + 1}</span>{step}</li>
            ))}
          </ol>
        </details>
      )}

      <div className="cc-detail-actions">
        <button className="cc-btn cc-btn-ghost" onClick={onShowAnswer} disabled={showAnswer}>
          {showAnswer ? '✓ Filled' : 'Show answer'}
        </button>
        <button className="cc-btn cc-btn-ghost" onClick={onCopy}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
}

// ── Solver activity rail (visible reasoning) ───────────────────────────────
function ActivityRail({ events }) {
  if (!events?.length) return null;
  return (
    <div className="cc-rail">
      <div className="cc-rail-h">
        <span className="cc-rail-pulse" />
        <span>Solver thinking</span>
        <span className="cc-mono cc-rail-c">{events.length}</span>
      </div>
      <ul className="cc-rail-ul">
        {events.slice(-4).map((e, i) => (
          <li key={i} className={`cc-rail-li cc-rail-${e.kind}`}>
            <span className="cc-mono cc-rail-t">{e.t}</span>
            <span className="cc-rail-msg">{e.msg}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Empty state ─────────────────────────────────────────────────────────────
function EmptyState({ onScan }) {
  return (
    <div className="cc-empty">
      <div className="cc-empty-art">
        <div className="cc-empty-grid">
          {Array.from({ length: 25 }).map((_, i) => {
            const r = (i / 5) | 0, c = i % 5;
            const isBlack = (r === 1 && c === 4) || (r === 3 && c === 0) || (r === 4 && c === 4);
            return <div key={i} className={`cc-empty-cell ${isBlack ? 'b' : ''}`} />;
          })}
        </div>
      </div>
      <h2 className="cc-empty-h">No puzzle detected</h2>
      <p className="cc-empty-p">
        Open a crossword in your active tab, then scan to import the grid.
        CrossClue works with most major puzzle sites.
      </p>
      <button className="cc-btn cc-btn-primary cc-btn-lg" onClick={onScan}>
        {Ico.scan(13)}
        <span>Scan this tab</span>
      </button>
      <div className="cc-empty-tips">
        <span className="cc-mono">SUPPORTS</span>
        <span>· editorial dailies</span>
        <span>· printable PDFs</span>
        <span>· grid images</span>
      </div>
    </div>
  );
}

// ── Error state ─────────────────────────────────────────────────────────────
function ErrorState({ onRetry }) {
  return (
    <div className="cc-error">
      <div className="cc-error-mark">{Ico.warn(20)}</div>
      <h2 className="cc-error-h">Couldn’t read this page</h2>
      <p className="cc-error-p">
        We didn’t find a crossword grid on the active tab. Try refreshing the page,
        opening the puzzle directly, or pointing CrossClue at a screenshot.
      </p>
      <div className="cc-error-actions">
        <button className="cc-btn cc-btn-primary" onClick={onRetry}>
          {Ico.reload(11)}<span>Try again</span>
        </button>
        <button className="cc-btn cc-btn-ghost">Upload image</button>
      </div>
      <div className="cc-error-log">
        <div className="cc-error-log-h">
          <span className="cc-mono">DIAGNOSTICS</span>
          <span className="cc-mono cc-error-log-time">14:02:11</span>
        </div>
        <ol>
          <li><span className="cc-mono">·</span> Active tab: medium-confidence text article</li>
          <li><span className="cc-mono">·</span> No SVG grid or table.crossword detected</li>
          <li><span className="cc-mono">·</span> No image with grid-like aspect found</li>
        </ol>
      </div>
    </div>
  );
}

Object.assign(window, { Header, Controls, Grid, ClueList, ClueDetail, ActivityRail, EmptyState, ErrorState, Ico });
