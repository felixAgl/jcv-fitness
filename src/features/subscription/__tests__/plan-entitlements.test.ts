/**
 * QA audit: does each paid tier get what its pricing card promises, and are
 * higher-tier promises withheld from lower tiers?
 * Report: odd/qa/pricing-promises-audit.md
 *
 * Today every entitlement check in the app is `has_active_subscription`
 * (true/false); nothing reads `plan_type` / `current_plan` to gate content.
 * Tier-specific promises are therefore `it.fails` (executable, currently
 * broken) or `it.todo` (no code surface to test yet — owner decision).
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { SUBSCRIPTION_PLANS, getPlanDuration, type PlanType } from "@/features/subscription";
import { VIDEO_TUTORIALS } from "@/features/dashboard/data/video-tutorials";
import VideosPage from "@/app/videos/page";

const subscriptionState = vi.hoisted(() => ({
  current: {
    hasActiveSubscription: false,
    subscription: null as null | { plan_type: string },
    isLoading: false,
  },
}));

vi.mock("@/features/subscription", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/subscription")>();
  return { ...actual, useSubscription: () => subscriptionState.current };
});

function subscribe(plan: PlanType | null) {
  subscriptionState.current = {
    hasActiveSubscription: plan !== null,
    subscription: plan ? { plan_type: plan } : null,
    isLoading: false,
  };
}

const premiumVideos = VIDEO_TUTORIALS.filter((t) => t.isPremium);
const freeVideos = VIDEO_TUTORIALS.filter((t) => !t.isPremium);

describe("Plan entitlements: plan catalogue", () => {
  it("offers exactly Basico, Pro, Premium in that order", () => {
    expect(SUBSCRIPTION_PLANS.map((p) => p.id)).toEqual(["PLAN_BASICO", "PLAN_PRO", "PLAN_PREMIUM"]);
    expect(SUBSCRIPTION_PLANS.map((p) => p.name)).toEqual(["Basico", "Pro", "Premium"]);
  });

  it("every plan is sold as one month", () => {
    for (const p of SUBSCRIPTION_PLANS) expect(getPlanDuration(p.id)).toBe(1);
  });
});

describe("Plan entitlements: exercise videos (/videos)", () => {
  beforeEach(() => subscribe(null));

  it("without a subscription only the free videos are playable", () => {
    render(createElement(VideosPage));
    for (const v of freeVideos) expect(screen.getByRole("button", { name: new RegExp(v.title) })).toBeInTheDocument();
    for (const v of premiumVideos) expect(screen.queryByRole("button", { name: new RegExp(v.title) })).toBeNull();
    expect(screen.getByText(`${freeVideos.length} videos gratuitos - ${premiumVideos.length} mas con Premium`)).toBeInTheDocument();
  });

  it('Pro ("Videos de ejercicios") unlocks every video', () => {
    subscribe("PLAN_PRO");
    render(createElement(VideosPage));
    expect(screen.getByText(`${VIDEO_TUTORIALS.length} videos disponibles`)).toBeInTheDocument();
    for (const v of premiumVideos) expect(screen.getByRole("button", { name: new RegExp(v.title) })).toBeInTheDocument();
  });

  it("Premium (Todo lo del plan Pro) unlocks every video", () => {
    subscribe("PLAN_PREMIUM");
    render(createElement(VideosPage));
    expect(screen.getByText(`${VIDEO_TUTORIALS.length} videos disponibles`)).toBeInTheDocument();
  });

  // "Videos de ejercicios" is a Pro promise, not on the Basico card. Today the
  // page checks only hasActiveSubscription, so Basico gets the Pro videos.
  it.fails('"Videos de ejercicios" is a Pro feature: Basico does not unlock the premium videos', () => {
    subscribe("PLAN_BASICO");
    render(createElement(VideosPage));
    for (const v of premiumVideos) expect(screen.queryByRole("button", { name: new RegExp(v.title) })).toBeNull();
  });
});

describe("Plan entitlements: promises with no code surface yet", () => {
  // Basico
  it.todo('Basico "Soporte por email": a support email channel is reachable from the paid app (only a footer mailto exists)');

  // Pro
  it.todo('Pro "Soporte prioritario": Pro/Premium support requests are prioritised over Basico');
  it.todo('Pro "Seguimiento semanal": a weekly follow-up (check-in) is scheduled or recorded for Pro and Premium only');

  // Premium
  it.todo('Premium "Coaching 1 a 1": booking a 1:1 session (book_slot) requires an active PLAN_PREMIUM subscription');
  it.todo('Premium "Ajustes mensuales": the plan is adjusted each month for Premium (Fase 2 renewal is offered to every tier at the Basico price)');
  it.todo('Premium "Acceso a comunidad VIP": Premium users get a VIP community link/invite that lower tiers do not');
  it.todo('Premium "Garantia de resultados": the results guarantee is recorded/claimable for Premium subscribers');

  // Every plan
  it.todo('"Si no ves resultados en 40 dias, rehacemos tu plan gratis": a paid user can regenerate the plan for free after 40 days');
});
