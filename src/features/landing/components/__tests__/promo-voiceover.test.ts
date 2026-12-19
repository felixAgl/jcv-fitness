import { describe, it, expect } from "vitest";
import { SUBSCRIPTION_PLANS } from "@/features/subscription/types";
import { PHONE_FROM, PHONE_TO, PLANS, SCREENS, TOTAL_FRAMES, VO_LINES } from "@/remotion/promo/script";

// The hero video (public/videos/promo.mp4) speaks the entry price; the
// voiceover is rendered audio, so a catalog price change must fail here
// until the VO is regenerated (src/remotion/promo/make-vo.mjs).
describe("promo voiceover", () => {
  it("speaks the current cheapest plan price", () => {
    const cheapest = SUBSCRIPTION_PLANS.reduce((min, p) => (p.price < min.price ? p : min));
    const priceLine = VO_LINES.find((l) => l.price);
    expect(priceLine?.price).toBe(cheapest.priceDisplay);
  });

  it("never states a billing period (pending owner confirmation)", () => {
    for (const line of VO_LINES) {
      expect(line.text).not.toMatch(/\bmes\b|mensual|al mes/i);
    }
  });

  it("never states a billing period on the price cards either", () => {
    for (const plan of PLANS) {
      expect(`${plan.name} ${plan.line} ${plan.price}`).not.toMatch(/\bmes\b|mensual|al mes/i);
    }
    expect(PLANS.map((p) => p.price)).toEqual(SUBSCRIPTION_PLANS.map((p) => p.priceDisplay));
  });

  it("keeps every phone screen inside the phone window, in order", () => {
    for (const s of SCREENS) {
      expect(s.from).toBeGreaterThanOrEqual(PHONE_FROM);
      expect(s.to).toBeLessThanOrEqual(PHONE_TO);
      expect(s.to).toBeGreaterThan(s.from);
    }
    for (let i = 1; i < SCREENS.length; i++) {
      expect(SCREENS[i].from).toBe(SCREENS[i - 1].to);
    }
  });

  it("keeps every cue inside the video, in order", () => {
    const cues = VO_LINES.map((l) => l.at);
    expect(cues).toEqual([...cues].sort((a, b) => a - b));
    expect(cues[0]).toBeGreaterThanOrEqual(0);
    expect(cues[cues.length - 1]).toBeLessThan(TOTAL_FRAMES);
  });
});
