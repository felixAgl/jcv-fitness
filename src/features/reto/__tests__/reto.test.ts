import { describe, expect, it } from "vitest";
import { isRetoSubscription, parseEmails, retoStatus } from "../reto";

const at = (iso: string) => new Date(iso);

describe("retoStatus (Reto 60 Pro Max: 17 dic -> 17 feb, Bogota)", () => {
  it("is 'before' until 17 de diciembre", () => {
    expect(retoStatus(at("2026-12-16T23:00:00-05:00")).phase).toBe("before");
  });
  it("starts on day 1 on 17 de diciembre", () => {
    expect(retoStatus(at("2026-12-17T08:00:00-05:00"))).toMatchObject({ phase: "running", day: 1 });
  });
  it("offers renewal in the last 7 days", () => {
    expect(retoStatus(at("2027-02-11T08:00:00-05:00")).phase).toBe("ending");
    expect(retoStatus(at("2027-02-09T08:00:00-05:00")).phase).toBe("running");
  });
  it("is still on during 17 de febrero and ended after it", () => {
    expect(retoStatus(at("2027-02-17T22:00:00-05:00")).phase).toBe("ending");
    expect(retoStatus(at("2027-02-18T00:30:00-05:00"))).toEqual({ phase: "ended", day: 60, daysLeft: 0 });
  });
});

describe("isRetoSubscription", () => {
  it("matches only challenge subscriptions", () => {
    expect(isRetoSubscription({ payment_reference: "reto-60-pro-max:abc" })).toBe(true);
    expect(isRetoSubscription({ payment_reference: "JCV-123-abc" })).toBe(false);
    expect(isRetoSubscription({ payment_reference: null })).toBe(false);
    expect(isRetoSubscription(null)).toBe(false);
  });
});

describe("parseEmails", () => {
  it("splits, lowercases, dedupes and reports invalid entries", () => {
    expect(parseEmails(" Ana@Correo.com, pedro@correo.com\nana@correo.com;no-es-correo ")).toEqual({
      valid: ["ana@correo.com", "pedro@correo.com"],
      invalid: ["no-es-correo"],
    });
  });
});
