import { describe, it, expect } from "vitest";
import { SUBSCRIPTION_PLANS } from "@/features/subscription/types";
import { TOTAL_FRAMES, VO_LINES } from "@/remotion/promo/script";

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

  it("keeps every cue inside the video, in order", () => {
    const cues = VO_LINES.map((l) => l.at);
    expect(cues).toEqual([...cues].sort((a, b) => a - b));
    expect(cues[0]).toBeGreaterThanOrEqual(0);
    expect(cues[cues.length - 1]).toBeLessThan(TOTAL_FRAMES);
  });
});
