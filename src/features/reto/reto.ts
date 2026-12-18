// Reto 60 Pro Max: 2026-12-17 -> 2027-02-17 (America/Bogota).
export const RETO_NAME = "Reto 60 Pro Max";
export const RETO_REF_PREFIX = "reto-60-pro-max:";
export const RETO_START = new Date("2026-12-17T00:00:00-05:00");
export const RETO_END = new Date("2027-02-17T23:59:59-05:00");
export const RETO_RENEWAL_WINDOW_DAYS = 7;

const DAY_MS = 86_400_000;
// Calendar days with both ends included: 17 dic .. 17 feb = 63.
export const RETO_TOTAL_DAYS = Math.ceil((RETO_END.getTime() - RETO_START.getTime()) / DAY_MS);

export type RetoPhase = "before" | "running" | "ending" | "ended";

export function isRetoSubscription(sub: { payment_reference?: string | null } | null | undefined): boolean {
  return !!sub?.payment_reference?.startsWith(RETO_REF_PREFIX);
}

export function retoStatus(now: Date = new Date()): { phase: RetoPhase; day: number; daysLeft: number } {
  const daysLeft = Math.max(0, Math.ceil((RETO_END.getTime() - now.getTime()) / DAY_MS));
  const day = Math.min(RETO_TOTAL_DAYS, Math.max(0, Math.floor((now.getTime() - RETO_START.getTime()) / DAY_MS) + 1));
  if (now < RETO_START) return { phase: "before", day: 0, daysLeft };
  if (now > RETO_END) return { phase: "ended", day: RETO_TOTAL_DAYS, daysLeft: 0 };
  return { phase: daysLeft <= RETO_RENEWAL_WINDOW_DAYS ? "ending" : "running", day, daysLeft };
}

/** Splits pasted text (commas, spaces, new lines) into unique, lowercased, valid-looking emails. */
export function parseEmails(text: string): { valid: string[]; invalid: string[] } {
  const tokens = text.split(/[\s,;]+/).map((t) => t.trim().toLowerCase()).filter(Boolean);
  const valid = new Set<string>();
  const invalid: string[] = [];
  for (const t of tokens) {
    if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t)) valid.add(t);
    else invalid.push(t);
  }
  return { valid: [...valid], invalid };
}
