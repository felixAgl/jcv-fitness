import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ExerciseHistory } from "../ExerciseHistory";
import type { LoggedSet } from "../../types";

const log: LoggedSet[] = [
  { date: "2026-01-01", exerciseId: "e1", setIndex: 0, reps: 10, weightKg: 50 },
  { date: "2026-01-08", exerciseId: "e1", setIndex: 0, reps: 8, weightKg: 60, rir: 2 },
  { date: "2026-01-08", exerciseId: "e1", setIndex: 1, reps: 6, weightKg: 55, setType: "drop" },
  { date: "2026-01-08", exerciseId: "e1", setIndex: 2, reps: 4, weightKg: 50, setType: "fail" },
];

describe("ExerciseHistory", () => {
  it("renders one block per session, newest first, with volume and 1RM", () => {
    render(<ExerciseHistory workoutLog={log} exerciseId="e1" />);
    const blocks = screen.getAllByTestId("history-session");
    expect(blocks).toHaveLength(2);
    expect(blocks[0]).toHaveTextContent("2026-01-08");
    expect(blocks[0]).toHaveTextContent("Volumen");
    expect(blocks[0]).toHaveTextContent(String(60 * 8 + 55 * 6 + 50 * 4));
    expect(blocks[0]).toHaveTextContent("Estimación de 1RM");
    expect(blocks[0]).toHaveTextContent("76"); // 60*(1+8/30)=76
  });

  it("shows D and F markers on drop/fail sets", () => {
    render(<ExerciseHistory workoutLog={log} exerciseId="e1" />);
    expect(screen.getByText("D")).toBeInTheDocument();
    expect(screen.getByText("F")).toBeInTheDocument();
  });

  it("shows an empty state without sessions", () => {
    render(<ExerciseHistory workoutLog={log} exerciseId="other" />);
    expect(screen.getByText(/Sin historial/i)).toBeInTheDocument();
  });
});
