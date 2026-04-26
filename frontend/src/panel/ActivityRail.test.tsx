import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { ActivityRail } from "./ActivityRail";
import type { ActivityEvent } from "./ActivityRail";

const events: ActivityEvent[] = [
  { kind: "info",      msg: "pattern_match :: building constraints", t: "00.00" },
  { kind: "candidate", msg: "1A ← ADIEU  94%",                       t: "00.22" },
  { kind: "commit",    msg: "1A = ADIEU  ✓",                          t: "00.44" },
];

describe("ActivityRail", () => {
  test("renders null when no events", () => {
    const { container } = render(<ActivityRail events={[]} />);
    expect(container.firstChild).toBeNull();
  });

  test("renders up to last 4 events", () => {
    render(<ActivityRail events={events} />);
    expect(screen.getByText(/1A.*ADIEU.*94%/)).toBeInTheDocument();
    expect(screen.getByText(/1A.*ADIEU.*✓/)).toBeInTheDocument();
  });

  test("shows event count", () => {
    render(<ActivityRail events={events} />);
    expect(screen.getByText("3")).toBeInTheDocument();
  });
});
