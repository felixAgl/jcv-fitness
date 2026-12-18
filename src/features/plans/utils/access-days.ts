const DAY_MS = 86_400_000;

/** Whole days left until `end`, counting a partial day as one. Never negative. */
export function daysUntil(end: Date, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((end.getTime() - now.getTime()) / DAY_MS));
}

/**
 * Days the user can still use their plan: it ends at its own expiry or when
 * the subscription paying for it ends, whichever comes first. A paid plan is
 * stored with a 1-year expiry, so without this a monthly or Reto subscriber
 * would see ~364 days.
 */
export function accessDaysRemaining(planExpiresAt: Date, subscriptionEnd: Date | null, now: Date = new Date()): number {
  const end = subscriptionEnd && subscriptionEnd < planExpiresAt ? subscriptionEnd : planExpiresAt;
  return daysUntil(end, now);
}
