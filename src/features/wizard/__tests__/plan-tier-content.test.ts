/**
 * QA audit: what the generated plan contains, per pricing promise.
 * Report: odd/qa/pricing-promises-audit.md
 *
 * The generators take no plan tier: generateMealPlan(calories, goal, days) and
 * generateWorkoutPlan(level, goal, selectedIds, minutes). Every tier (and the
 * free 5-week plan) gets the same content; home vs gym is the user's own
 * equipment/exercise choice in the wizard, not the plan they paid for.
 */
import { describe, it, expect } from "vitest";
import { getFilteredExercises, exercises, type WeightGoal } from "@/features/wizard";
import { generateMealPlan } from "../data/meal-templates";
import { generateWorkoutPlan, EXERCISE_VIDEOS } from "../data/workout-templates";

const GOALS: WeightGoal[] = ["perder", "mantener", "ganar"];

describe('Plan content: "Plan de alimentacion 7 dias"', () => {
  it.each(GOALS)("meal plan defaults to 7 days (goal %s)", (goal) => {
    const plan = generateMealPlan(2000, goal);
    expect(plan.map((d) => d.dayNumber)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const day of plan) {
      expect(day.meals.length).toBeGreaterThan(0);
      expect(day.totalCalories).toBeGreaterThan(0);
    }
  });

  it("menus are fixed templates: the same day is identical whatever the calorie target or goal", () => {
    const a = generateMealPlan(1600, "perder");
    const b = generateMealPlan(3000, "ganar");
    expect(b.map((d) => d.totalCalories)).toEqual(a.map((d) => d.totalCalories));
    expect(b[0].meals.map((m) => m.foods.map((f) => f.name))).toEqual(
      a[0].meals.map((m) => m.foods.map((f) => f.name))
    );
  });
});

describe('Plan content: "Plan de alimentacion personalizado" (Pro)', () => {
  // generateDayPlan computes targetCals per meal but never uses it, and ignores
  // the macro ratios (_macroRatios); calories come from fixed food templates.
  it.fails('"Plan de alimentacion personalizado": meal plan calories follow the user\'s calorie target', () => {
    const low = generateMealPlan(1600, "perder");
    const high = generateMealPlan(3000, "ganar");
    const avg = (p: typeof low) => p.reduce((s, d) => s + d.totalCalories, 0) / p.length;
    expect(avg(high)).toBeGreaterThan(avg(low));
  });
});

describe('Plan content: "Rutina de entrenamiento casa" / "Rutina gimnasio + casa"', () => {
  it("home equipment filter returns only exercises doable without equipment", () => {
    const home = getFilteredExercises("todos", ["sin_equipo"]);
    expect(home.length).toBeGreaterThan(0);
    for (const e of home) expect(e.equipment).toContain("sin_equipo");
  });

  it("gym equipment filter offers exercises that are not home-only", () => {
    // The "Gimnasio Completo" quick-select expands to concrete equipment;
    // no exercise is tagged "gym_completo" itself.
    expect(getFilteredExercises("todos", ["gym_completo"])).toHaveLength(0);
    const gym = getFilteredExercises("todos", ["maquinas", "barra", "mancuernas", "poleas"]);
    expect(gym.length).toBeGreaterThan(0);
    expect(gym.some((e) => !e.equipment.includes("sin_equipo"))).toBe(true);
  });

  it("weekly routine is 7 days and only uses the exercises the user selected", () => {
    const homeIds = getFilteredExercises("todos", ["sin_equipo"]).map((e) => e.id);
    const plan = generateWorkoutPlan("intermedio", "tonificar", homeIds, 45);
    expect(plan).toHaveLength(7);
    expect(plan.flatMap((d) => d.exercises).length).toBeGreaterThan(0);
    for (const day of plan) {
      for (const ex of day.exercises) expect(homeIds).toContain(ex.exerciseId);
    }
  });
});

describe('Plan content: "Videos de ejercicios"', () => {
  it("exercise videos exist for catalogued exercises", () => {
    expect(Object.keys(EXERCISE_VIDEOS).length).toBeGreaterThan(0);
    expect(exercises.length).toBeGreaterThan(0);
  });
});

describe("Plan content: tier-specific promises (no tier input exists yet)", () => {
  it.todo('Basico "Rutina de entrenamiento casa": a PLAN_BASICO plan contains only home (sin_equipo) exercises');
  it.todo('Pro "Rutina gimnasio + casa": a PLAN_PRO plan offers both a gym and a home routine');
  it.todo('Pro "Plan de alimentacion personalizado": the Pro meal plan is personalised beyond the Basico "Plan de alimentacion 7 dias"');
  it.todo('Basico "Plan de alimentacion 7 dias" is a paid feature: the free 5-week plan does not get the same 7-day meal plan');
});
