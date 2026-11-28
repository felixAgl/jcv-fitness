import { describe, it, expect } from "vitest";
import {
  upsertSet,
  getLastSessionFor,
  detectPR,
  nextSetType,
  parseRir,
  resolveSetValues,
} from "../workout-log";
import type { LoggedSet } from "../../types";

function set(overrides: Partial<LoggedSet> = {}): LoggedSet {
  return {
    date: "2026-07-10",
    exerciseId: "bench-press",
    setIndex: 0,
    reps: 10,
    weightKg: 40,
    ...overrides,
  };
}

describe("LoggedSet rir/setType backward compatibility", () => {
  it("upsertSet keeps rir and setType on the stored entry", () => {
    const log = upsertSet([], set({ rir: 2, setType: "drop" }));
    expect(log[0].rir).toBe(2);
    expect(log[0].setType).toBe("drop");
  });

  it("re-logging the same date+exercise+setIndex replaces rir/setType (identity unchanged)", () => {
    const first = upsertSet([], set({ rir: 2, setType: "fail" }));
    const second = upsertSet(first, set({ reps: 9 }));
    expect(second).toHaveLength(1);
    expect(second[0].rir).toBeUndefined();
    expect(second[0].setType).toBeUndefined();
  });

  it("old stored sets without the new fields still flow through upsert, last-session and PR detection", () => {
    const old = [set({ date: "2026-07-01", weightKg: 40 }), set({ date: "2026-07-01", setIndex: 1, weightKg: 40 })];
    const log = upsertSet(old, set({ date: "2026-07-10", rir: 1, weightKg: 45 }));
    expect(log).toHaveLength(3);
    expect(getLastSessionFor(log, "bench-press", "2026-07-10")?.sets).toHaveLength(2);
    expect(detectPR(old, set({ date: "2026-07-10", weightKg: 45, rir: 1 })).weightPR).toBe(true);
  });
});

describe("nextSetType", () => {
  it("cycles normal -> drop -> fail -> normal, treating absent as normal", () => {
    expect(nextSetType(undefined)).toBe("drop");
    expect(nextSetType("normal")).toBe("drop");
    expect(nextSetType("drop")).toBe("fail");
    expect(nextSetType("fail")).toBe("normal");
  });
});

describe("parseRir", () => {
  it("accepts integers 0-5 and rejects everything else", () => {
    expect(parseRir("0")).toBe(0);
    expect(parseRir("5")).toBe(5);
    expect(parseRir("")).toBeUndefined();
    expect(parseRir("6")).toBeUndefined();
    expect(parseRir("-1")).toBeUndefined();
    expect(parseRir("2.5")).toBeUndefined();
    expect(parseRir("abc")).toBeUndefined();
  });
});

describe("resolveSetValues", () => {
  const empty = { reps: "", weight: "", rir: "" };

  it("uses draft values over saved and previous", () => {
    const out = resolveSetValues(
      { reps: "8", weight: "42,5", rir: "2", setType: "drop" },
      set({ reps: 10, weightKg: 40 }),
      set({ reps: 12, weightKg: 30 })
    );
    expect(out).toEqual({ reps: 8, weightKg: 42.5, rir: 2, setType: "drop" });
  });

  it("falls back to saved values, then previous-session values", () => {
    expect(resolveSetValues(empty, set({ reps: 10, weightKg: 40, rir: 1 }), set({ reps: 12, weightKg: 30 }))).toEqual({
      reps: 10,
      weightKg: 40,
      rir: 1,
    });
    expect(resolveSetValues(empty, undefined, set({ reps: 12, weightKg: 30, rir: 3 }))).toEqual({
      reps: 12,
      weightKg: 30,
      rir: 3,
    });
  });

  it("returns null when reps or weight cannot be resolved or are invalid", () => {
    expect(resolveSetValues(empty, undefined, undefined)).toBeNull();
    expect(resolveSetValues({ ...empty, reps: "0", weight: "40" }, undefined, undefined)).toBeNull();
    expect(resolveSetValues({ ...empty, reps: "8", weight: "-5" }, undefined, undefined)).toBeNull();
  });

  it("omits setType when normal so stored logs stay compact", () => {
    const out = resolveSetValues({ reps: "8", weight: "40", rir: "", setType: "normal" }, undefined, undefined);
    expect(out).toEqual({ reps: 8, weightKg: 40 });
  });

  it("keeps the saved setType unless the draft overrides it, and never inherits it from the previous session", () => {
    expect(resolveSetValues(empty, set({ setType: "fail" }), undefined)?.setType).toBe("fail");
    expect(resolveSetValues(empty, undefined, set({ setType: "fail" }))?.setType).toBeUndefined();
  });
});
