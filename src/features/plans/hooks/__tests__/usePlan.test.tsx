import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";

const auth = vi.hoisted(() => ({
  value: {
    user: { id: "user-1" } as { id: string } | null,
    profile: null as { id: string } | null,
    isAuthenticated: true,
    isLoading: false,
  },
}));

vi.mock("@/features/auth", () => ({ useAuth: () => auth.value }));

vi.mock("../../services/plan-service", () => ({
  planService: {
    getActivePlan: vi.fn(),
    canCreatePlan: vi.fn(),
  },
}));

import { planService } from "../../services/plan-service";
import { usePlan } from "../usePlan";

const retoPlan = { id: "plan-reto", planData: {} } as never;

describe("usePlan", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    auth.value = { user: { id: "user-1" }, profile: null, isAuthenticated: true, isLoading: false };
    vi.mocked(planService.canCreatePlan).mockResolvedValue({ canCreate: true });
  });

  // First sign-in of a Reto participant: the routine is created while the
  // profile loads, after the first plan read already returned "no plan".
  it("re-reads the plan once the profile has loaded", async () => {
    vi.mocked(planService.getActivePlan)
      .mockResolvedValueOnce({ plan: null })
      .mockResolvedValue({ plan: retoPlan });

    const { result, rerender } = renderHook(() => usePlan());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.plan).toBeNull();

    auth.value = { ...auth.value, profile: { id: "user-1" } };
    rerender();

    await waitFor(() => expect(result.current.plan).toBe(retoPlan));
  });

  it("does not re-read when the same profile is updated", async () => {
    vi.mocked(planService.getActivePlan).mockResolvedValue({ plan: retoPlan });
    auth.value = { ...auth.value, profile: { id: "user-1" } };

    const { result, rerender } = renderHook(() => usePlan());
    await waitFor(() => expect(result.current.plan).toBe(retoPlan));

    auth.value = { ...auth.value, profile: { id: "user-1" } };
    rerender();

    expect(planService.getActivePlan).toHaveBeenCalledTimes(1);
  });
});
