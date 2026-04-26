export interface ActivityEvent {
  kind: "info" | "candidate" | "commit";
  msg: string;
  t: string;
}

interface ActivityRailProps {
  events: ActivityEvent[];
}

export function ActivityRail({ events }: ActivityRailProps): JSX.Element | null {
  if (!events.length) return null;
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
