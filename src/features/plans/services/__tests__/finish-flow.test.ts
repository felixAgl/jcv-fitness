import { describe, it, expect } from "vitest";
import { getLoggedExerciseIds } from "../progress-service";
import type { LoggedSet } from "../../types";

const set = (date: string, exerciseId: string, setIndex = 0): LoggedSet => ({
  date,
  exerciseId,
  setIndex,
  reps: 10,
  weightKg: 40,
});

const exercises = [{ exerciseId: "bench" }, { exerciseId: "row" }, { exerciseId: "squat" }];

describe("getLoggedExerciseIds", () => {
  it("returns day exercises with at least one set logged on the date", () => {
    const log = [set("2026-01-05", "bench"), set("2026-01-05", "bench", 1), set("2026-01-05", "row")];
    expect(getLoggedExerciseIds(exercises, log, "2026-01-05")).toEqual(["bench", "row"]);
  });

  it("ignores sets logged on other dates", () => {
    const log = [set("2026-01-04", "bench"), set("2026-01-05", "row")];
    expect(getLoggedExerciseIds(exercises, log, "2026-01-05")).toEqual(["row"]);
  });

  it("ignores logged exercises that are not part of the day", () => {
    const log = [set("2026-01-05", "curl")];
    expect(getLoggedExerciseIds(exercises, log, "2026-01-05")).toEqual([]);
  });

  it("returns an empty list for an empty or missing log", () => {
    expect(getLoggedExerciseIds(exercises, [], "2026-01-05")).toEqual([]);
    expect(getLoggedExerciseIds(exercises, undefined, "2026-01-05")).toEqual([]);
  });
});
