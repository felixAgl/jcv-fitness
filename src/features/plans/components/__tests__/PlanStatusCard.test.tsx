import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlanStatusCard } from "../PlanStatusCard";
import { RETO_PLAN_DATA } from "@/features/reto/retoPlan";

const planState = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
const subState = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));

vi.mock("../../hooks/usePlan", () => ({ usePlan: () => planState.value }));
vi.mock("@/features/subscription", () => ({ useSubscription: () => subState.value }));
vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

const NOW = new Date("2026-12-17T20:00:00-05:00");

function withPlan(planData: unknown, expiresAt: string, subscriptionEnd: string | null) {
  planState.value = {
    isLoading: false,
    canCreatePlan: true,
    canCreateReason: null,
    plan: { planData, expiresAt: new Date(expiresAt), isExpired: false, daysRemaining: 364 },
  };
  subState.value = {
    hasActiveSubscription: subscriptionEnd !== null,
    subscription: subscriptionEnd ? { end_date: subscriptionEnd } : null,
  };
}

describe("PlanStatusCard", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the days until the subscription ends, not the 1-year plan expiry (Reto 60)", () => {
    withPlan(RETO_PLAN_DATA, "2027-12-18T00:00:00-05:00", "2027-02-17T23:59:59-05:00");
    render(<PlanStatusCard />);
    expect(screen.getByText("63")).toBeInTheDocument();
    expect(screen.queryByText("364")).not.toBeInTheDocument();
  });

  it("hides level and session length when the plan does not define them", () => {
    withPlan(RETO_PLAN_DATA, "2027-12-18T00:00:00-05:00", "2027-02-17T23:59:59-05:00");
    render(<PlanStatusCard />);
    expect(screen.queryByText("Nivel")).not.toBeInTheDocument();
    expect(screen.queryByText("Sesion")).not.toBeInTheDocument();
    expect(screen.getByText("Duracion")).toBeInTheDocument();
  });

  it("shows complete level and duration labels", () => {
    withPlan({ ...RETO_PLAN_DATA, level: "intermedio", duration: "3_meses" }, "2027-01-21T20:00:00-05:00", null);
    render(<PlanStatusCard />);
    expect(screen.getByText("Intermedio")).toBeInTheDocument();
    expect(screen.getByText("3 Meses")).toBeInTheDocument();
  });

  it("keeps the plan expiry for a free plan with no subscription", () => {
    withPlan({ ...RETO_PLAN_DATA, level: "principiante", time: 45 }, "2027-01-21T20:00:00-05:00", null);
    render(<PlanStatusCard />);
    expect(screen.getByText("35")).toBeInTheDocument();
    expect(screen.getByText("Nivel")).toBeInTheDocument();
    expect(screen.getByText("45 min")).toBeInTheDocument();
  });
});
