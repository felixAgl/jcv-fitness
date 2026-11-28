import { afterEach, describe, expect, it, vi } from "vitest";
import { localDateKey } from "../streak";
import { getTodayWorkout } from "../progress-service";

// 22:30 on Friday in UTC-5 is already Saturday in UTC. "Today" must follow
// the user's wall clock, not UTC. Run with TZ=America/Bogota to exercise the skew.
describe("local date key", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("formats the local calendar date, zero padded", () => {
    expect(localDateKey(new Date(2026, 10, 27, 22, 30))).toBe("2026-11-27");
    expect(localDateKey(new Date(2026, 0, 5, 0, 0))).toBe("2026-01-05");
    expect(localDateKey(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  });

  it("getTodayWorkout resolves the local weekday late in the evening", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 27, 22, 30)); // local Friday night
    const week = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
    const result = getTodayWorkout(week, undefined);
    expect(result.dayIndex).toBe(4);
    expect(result.day).toBe("fri");
  });
});

import { formatSessionDate } from "../streak";

describe("formatSessionDate", () => {
  it("shows a short Spanish weekday, day and month", () => {
    expect(formatSessionDate("2026-11-20", "2026-11-27")).toBe("vie 20 nov");
    expect(formatSessionDate("2026-01-08", "2026-11-27")).toBe("jue 8 ene");
  });

  it("says Hoy for today's key", () => {
    expect(formatSessionDate("2026-11-27", "2026-11-27")).toBe("Hoy");
  });

  it("returns the raw value when it is not a date key", () => {
    expect(formatSessionDate("not-a-date", "2026-11-27")).toBe("not-a-date");
  });
});
