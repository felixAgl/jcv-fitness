import { describe, expect, it } from "vitest";
import { accessDaysRemaining, daysUntil } from "../access-days";

const at = (iso: string) => new Date(iso);
const NOW = at("2026-12-17T20:00:00-05:00");

describe("daysUntil", () => {
  it("rounds a partial day up, so the last day still counts", () => {
    expect(daysUntil(at("2027-02-17T23:59:59-05:00"), NOW)).toBe(63);
  });
  it("never goes negative", () => {
    expect(daysUntil(at("2026-12-01T00:00:00-05:00"), NOW)).toBe(0);
  });
});

describe("accessDaysRemaining", () => {
  const planEnd = at("2027-12-18T00:00:00-05:00"); // paid plans last 1 year

  it("uses the subscription end when it comes first (Reto 60: 63, not 364)", () => {
    expect(accessDaysRemaining(planEnd, at("2027-02-17T23:59:59-05:00"), NOW)).toBe(63);
  });
  it("uses the plan expiry when there is no subscription (free plan)", () => {
    expect(accessDaysRemaining(at("2027-01-21T20:00:00-05:00"), null, NOW)).toBe(35);
  });
  it("uses the plan expiry when the subscription outlasts it", () => {
    expect(accessDaysRemaining(at("2027-01-21T20:00:00-05:00"), at("2027-06-01T00:00:00-05:00"), NOW)).toBe(35);
  });
});
