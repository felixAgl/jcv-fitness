import { describe, it, expect } from "vitest";
import { getExerciseHistory } from "../workout-log";
import type { LoggedSet } from "../../types";

const set = (o: Partial<LoggedSet> & Pick<LoggedSet, "date" | "setIndex" | "reps" | "weightKg">): LoggedSet => ({
  exerciseId: "press_banca",
  ...o,
});

describe("getExerciseHistory", () => {
  it("returns [] when the exercise has no logs", () => {
    expect(getExerciseHistory([set({ date: "2026-01-01", setIndex: 0, reps: 5, weightKg: 50, exerciseId: "x" })], "press_banca")).toEqual([]);
  });

  it("groups by date newest first, sets ordered by setIndex", () => {
    const log = [
      set({ date: "2026-01-01", setIndex: 1, reps: 8, weightKg: 50 }),
      set({ date: "2026-01-08", setIndex: 0, reps: 8, weightKg: 55 }),
      set({ date: "2026-01-01", setIndex: 0, reps: 10, weightKg: 50 }),
    ];
    const history = getExerciseHistory(log, "press_banca");
    expect(history.map((s) => s.date)).toEqual(["2026-01-08", "2026-01-01"]);
    expect(history[1].sets.map((s) => s.setIndex)).toEqual([0, 1]);
  });

  it("computes volume (sum kg x reps) and Epley 1RM (max, rounded)", () => {
    const log = [
      set({ date: "2026-01-01", setIndex: 0, reps: 10, weightKg: 50 }),
      set({ date: "2026-01-01", setIndex: 1, reps: 5, weightKg: 60 }),
    ];
    const [session] = getExerciseHistory(log, "press_banca");
    expect(session.volume).toBe(50 * 10 + 60 * 5);
    // 50*(1+10/30)=66.67 ; 60*(1+5/30)=70
    expect(session.estimated1RM).toBe(70);
  });

  it("passes through rir and setType, and tolerates old logs without them", () => {
    const log = [
      set({ date: "2026-01-01", setIndex: 0, reps: 8, weightKg: 50, rir: 2, setType: "drop" }),
      set({ date: "2026-01-01", setIndex: 1, reps: 6, weightKg: 50, setType: "fail" }),
      set({ date: "2026-01-01", setIndex: 2, reps: 6, weightKg: 50 }),
    ];
    const [session] = getExerciseHistory(log, "press_banca");
    expect(session.sets[0]).toMatchObject({ rir: 2, setType: "drop" });
    expect(session.sets[1].setType).toBe("fail");
    expect(session.sets[2].rir).toBeUndefined();
    expect(session.sets[2].setType).toBeUndefined();
  });
});
