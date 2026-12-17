// Gives a Reto 60 Pro Max participant the challenge routine as their plan.
// Called after claim_reto_access() confirms access. Never overwrites a plan
// (create_user_plan deactivates the current one, so we only create when the
// read succeeds and returns no active plan) and never throws: sign-in must
// not depend on it.
import { planService } from "@/features/plans/services/plan-service";
import type { CreatePlanResult, GetActivePlanResult } from "@/features/plans/services/plan-service";
import type { PlanType } from "@/features/plans/types";
import type { WizardState } from "@/features/wizard/types";
import { RETO_PLAN_DATA } from "./retoPlan";

export type AssignRetoPlanResult = "created" | "exists" | "failed";

export interface RetoPlanStore {
  getActivePlan(userId: string): Promise<GetActivePlanResult>;
  createPlan(userId: string, planData: WizardState, planType: PlanType): Promise<CreatePlanResult>;
}

// One in-flight run per user: fetchProfile can run twice at sign-in.
const inFlight = new Map<string, Promise<AssignRetoPlanResult>>();

async function run(userId: string, store: RetoPlanStore): Promise<AssignRetoPlanResult> {
  try {
    const { plan, error } = await store.getActivePlan(userId);
    if (error) return "failed";
    if (plan) return "exists";
    // "paid": the 5-week free plan would end before the challenge does.
    const created = await store.createPlan(userId, RETO_PLAN_DATA, "paid");
    return created.success ? "created" : "failed";
  } catch {
    return "failed";
  }
}

export function assignRetoPlan(
  userId: string,
  store: RetoPlanStore = planService
): Promise<AssignRetoPlanResult> {
  const pending = inFlight.get(userId);
  if (pending) return pending;
  const job = run(userId, store).finally(() => inFlight.delete(userId));
  inFlight.set(userId, job);
  return job;
}
