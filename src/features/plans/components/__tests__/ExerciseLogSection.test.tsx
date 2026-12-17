import { localDateKey } from "../../services/streak";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ExerciseLogSection } from "../ExerciseLogSection";
import { detectPR } from "../../services/workout-log";
import type { LoggedSet } from "../../types";

vi.mock("@/features/shared/analytics/track", () => ({ track: vi.fn() }));

const today = localDateKey();

function renderSection(opts: { log?: LoggedSet[]; setsCount?: number; gymMode?: boolean } = {}) {
  const log = opts.log ?? [];
  const onLogSet = vi.fn((set: LoggedSet) => detectPR(log, set));
  render(
    <ExerciseLogSection
      exerciseId="bench-press"
      setsCount={opts.setsCount ?? 3}
      log={log}
      onLogSet={onLogSet}
      gymMode={opts.gymMode ?? false}
    />
  );
  fireEvent.click(screen.getByRole("button", { name: /Registrar/ }));
  return onLogSet;
}

const prev = (o: Partial<LoggedSet>): LoggedSet => ({
  date: "2026-01-01",
  exerciseId: "bench-press",
  setIndex: 0,
  reps: 10,
  weightKg: 40,
  ...o,
});

describe("ExerciseLogSection set table", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders SERIE | KG | REPS | RIR headers and one row per planned set", () => {
    renderSection({ setsCount: 4 });
    for (const h of ["SERIE", "KG", "REPS", "RIR"]) expect(screen.getByText(h)).toBeTruthy();
    expect(screen.getAllByTestId(/^set-row-/)).toHaveLength(4);
  });

  it("logs a row with kg, reps and rir through onLogSet", () => {
    const onLogSet = renderSection();
    fireEvent.change(screen.getByLabelText("Peso serie 1"), { target: { value: "42,5" } });
    fireEvent.change(screen.getByLabelText("Reps serie 1"), { target: { value: "8" } });
    fireEvent.change(screen.getByLabelText("RIR serie 1"), { target: { value: "2" } });
    fireEvent.click(screen.getByLabelText("Guardar serie 1"));
    expect(onLogSet).toHaveBeenCalledWith({
      date: today,
      exerciseId: "bench-press",
      setIndex: 0,
      reps: 8,
      weightKg: 42.5,
      rir: 2,
    });
  });

  it("does not log a row with missing values", () => {
    const onLogSet = renderSection();
    fireEvent.click(screen.getByLabelText("Guardar serie 1"));
    expect(onLogSet).not.toHaveBeenCalled();
  });

  it("cycles the set type D then F and logs it", () => {
    const onLogSet = renderSection();
    fireEvent.change(screen.getByLabelText("Peso serie 1"), { target: { value: "40" } });
    fireEvent.change(screen.getByLabelText("Reps serie 1"), { target: { value: "8" } });
    const toggle = screen.getByLabelText(/Tipo serie 1/);
    fireEvent.click(toggle);
    expect(toggle.textContent).toBe("D");
    fireEvent.click(screen.getByLabelText(/Tipo serie 1/));
    expect(screen.getByLabelText(/Tipo serie 1/).textContent).toBe("F");
    fireEvent.click(screen.getByLabelText("Guardar serie 1"));
    expect(onLogSet.mock.calls[0][0].setType).toBe("fail");
  });

  it("Marcar todo logs every remaining set using previous-session values", () => {
    const onLogSet = renderSection({
      log: [prev({ setIndex: 0, reps: 10, weightKg: 40 }), prev({ setIndex: 1, reps: 9, weightKg: 42, rir: 1 })],
    });
    fireEvent.click(screen.getByRole("button", { name: "Marcar todo" }));
    expect(onLogSet).toHaveBeenCalledTimes(3);
    expect(onLogSet.mock.calls[0][0]).toMatchObject({ setIndex: 0, reps: 10, weightKg: 40 });
    expect(onLogSet.mock.calls[1][0]).toMatchObject({ setIndex: 1, reps: 9, weightKg: 42, rir: 1 });
    // set 2 has no same-index history: falls back to the last set of the session
    expect(onLogSet.mock.calls[2][0]).toMatchObject({ setIndex: 2, reps: 9, weightKg: 42 });
  });

  it("Marcar todo prefers a row's draft values and skips sets already logged today", () => {
    const onLogSet = renderSection({
      log: [prev({ setIndex: 0 }), prev({ date: today, setIndex: 0, reps: 8, weightKg: 45 })],
    });
    fireEvent.change(screen.getByLabelText("Reps serie 2"), { target: { value: "6" } });
    fireEvent.click(screen.getByRole("button", { name: "Marcar todo" }));
    expect(onLogSet).toHaveBeenCalledTimes(2);
    expect(onLogSet.mock.calls[0][0]).toMatchObject({ setIndex: 1, reps: 6, weightKg: 40 });
    expect(onLogSet.mock.calls.every((c) => c[0].setIndex !== 0)).toBe(true);
  });

  it("Marcar todo repeats today's last logged set when there is no previous session", () => {
    const onLogSet = renderSection({
      log: [prev({ date: today, setIndex: 0, reps: 10, weightKg: 12.5, rir: 2, setType: "drop" })],
    });
    fireEvent.click(screen.getByRole("button", { name: "Marcar todo" }));
    expect(onLogSet).toHaveBeenCalledTimes(2);
    expect(onLogSet.mock.calls[0][0]).toMatchObject({ setIndex: 1, reps: 10, weightKg: 12.5, rir: 2 });
    expect(onLogSet.mock.calls[1][0]).toMatchObject({ setIndex: 2, reps: 10, weightKg: 12.5, rir: 2 });
    // the set type is a per-set choice and is never copied
    expect(onLogSet.mock.calls[0][0].setType).toBeUndefined();
  });

  it("Marcar todo logs nothing when there are no values to reuse", () => {
    const onLogSet = renderSection();
    fireEvent.click(screen.getByRole("button", { name: "Marcar todo" }));
    expect(onLogSet).not.toHaveBeenCalled();
  });

  it("shows the previous session placeholders and summary", () => {
    renderSection({ log: [prev({ reps: 10, weightKg: 40 })] });
    expect((screen.getByLabelText("Peso serie 1") as HTMLInputElement).placeholder).toBe("40kg");
    expect((screen.getByLabelText("Reps serie 1") as HTMLInputElement).placeholder).toBe("10");
    expect(screen.getByText(/Última vez/).textContent).toContain("10 x 40kg");
  });

  it("celebrates a PR", () => {
    renderSection({ log: [prev({ weightKg: 40 })] });
    fireEvent.change(screen.getByLabelText("Peso serie 1"), { target: { value: "50" } });
    fireEvent.change(screen.getByLabelText("Reps serie 1"), { target: { value: "5" } });
    fireEvent.click(screen.getByLabelText("Guardar serie 1"));
    expect(screen.getByTestId("pr-celebration").textContent).toContain("PR!");
  });

  it("starts with the set table open when defaultOpen is set", () => {
    render(
      <ExerciseLogSection exerciseId="bench-press" setsCount={3} log={[]} onLogSet={vi.fn()} gymMode={false} defaultOpen />
    );
    expect(screen.getByLabelText("Peso serie 1")).toBeInTheDocument();
  });

  it("keeps the set table closed by default", () => {
    render(<ExerciseLogSection exerciseId="bench-press" setsCount={3} log={[]} onLogSet={vi.fn()} gymMode={false} />);
    expect(screen.queryByLabelText("Peso serie 1")).not.toBeInTheDocument();
  });

  it("uses big-tap sizing in gym mode", () => {
    renderSection({ gymMode: true });
    expect(screen.getByLabelText("Peso serie 1").className).toContain("min-h-14");
    expect(screen.getByLabelText("Guardar serie 1").className).toContain("min-h-14");
  });
});
