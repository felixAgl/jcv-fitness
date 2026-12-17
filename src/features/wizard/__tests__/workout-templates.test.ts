import { describe, it, expect } from "vitest";
import {
  generateWorkoutPlan,
  getVideoUrl,
  EXERCISE_VIDEOS,
  EXERCISES_BY_MUSCLE,
} from "../data/workout-templates";
import type { WorkoutDay } from "../types";

const MAJOR_MUSCLES = [
  "pecho",
  "espalda",
  "hombros",
  "biceps",
  "triceps",
  "cuadriceps",
  "femoral",
  "gluteos",
];

/** Days of the week on which `muscle` gets at least one exercise. */
function daysTraining(plan: WorkoutDay[], muscle: string): number {
  const ids = new Set(EXERCISES_BY_MUSCLE[muscle].map((e) => e.id));
  return plan.filter((d) => d.exercises.some((ex) => ids.has(ex.exerciseId)))
    .length;
}

describe("Weekly frequency for hypertrophy", () => {
  it.each(["basico", "intermedio", "avanzado", "elite"] as const)(
    "%s trains every major muscle on at least two days per week",
    (level) => {
      const plan = generateWorkoutPlan(level, "ganar_musculo", [], 60);
      const trainedOnce = MAJOR_MUSCLES.filter(
        (m) => daysTraining(plan, m) < 2,
      );
      expect(trainedOnce).toEqual([]);
    },
  );

  it.each([
    "principiante",
    "basico",
    "intermedio",
    "avanzado",
    "elite",
  ] as const)(
    "%s gives every muscle group of a day an exercise even in a short session",
    (level) => {
      // 30 min = 3 exercise slots; a day with 3 groups must not spend two on the first group.
      const plan = generateWorkoutPlan(level, "ganar_musculo", [], 30);
      for (const day of plan.filter((d) => !d.restDay)) {
        const covered = day.muscleGroups.filter((m) => {
          const ids = new Set((EXERCISES_BY_MUSCLE[m] ?? []).map((e) => e.id));
          return day.exercises.some((ex) => ids.has(ex.exerciseId));
        });
        expect({ day: day.name, covered }).toEqual({
          day: day.name,
          covered: day.muscleGroups.slice(0, day.exercises.length),
        });
      }
    },
  );

  it.each(["principiante", "basico", "intermedio", "avanzado", "elite"] as const)(
    "%s never repeats an exercise within the same day",
    (level) => {
      for (const day of generateWorkoutPlan(level, "ganar_musculo", [], 90)) {
        const ids = day.exercises.map((e) => e.exerciseId);
        expect({ day: day.name, ids }).toEqual({ day: day.name, ids: [...new Set(ids)] });
      }
    },
  );

  it("keeps two exercises per group, grouped in template order, when the session has room", () => {
    const plan = generateWorkoutPlan("elite", "ganar_musculo", [], 90);
    expect(plan[0].name).toBe("Día 1 - Push");
    expect(plan[0].exercises.map((e) => e.exerciseId)).toEqual([
      "press_banca",
      "press_inclinado",
      "press_militar",
      "elevaciones_laterales",
      "extension_tricep",
      "tricep_fondos",
    ]);
  });
});

describe("Workout Plan Generator", () => {
  describe("generateWorkoutPlan", () => {
    it("should generate 7 days of workouts", () => {
      const plan = generateWorkoutPlan("intermedio", "ganar_musculo", [], 45);
      expect(plan).toHaveLength(7);
    });

    it("should include rest days", () => {
      const plan = generateWorkoutPlan("principiante", "perder_grasa", [], 30);
      const restDays = plan.filter((d) => d.restDay);
      expect(restDays.length).toBeGreaterThan(0);
    });

    it("should have exercises on non-rest days", () => {
      const plan = generateWorkoutPlan("intermedio", "tonificar", [], 45);
      const workDays = plan.filter((d) => !d.restDay);

      workDays.forEach((day) => {
        expect(day.exercises.length).toBeGreaterThan(0);
      });
    });

    it("should adjust sets based on level", () => {
      const beginnerPlan = generateWorkoutPlan("principiante", "salud", [], 30);
      const advancedPlan = generateWorkoutPlan("avanzado", "salud", [], 30);

      const beginnerSets = beginnerPlan
        .flatMap((d) => d.exercises)
        .reduce((sum, e) => sum + e.sets, 0);
      const advancedSets = advancedPlan
        .flatMap((d) => d.exercises)
        .reduce((sum, e) => sum + e.sets, 0);

      expect(advancedSets).toBeGreaterThanOrEqual(beginnerSets);
    });

    it("should include rest times in exercises", () => {
      const plan = generateWorkoutPlan("basico", "fuerza", [], 45);
      const workDay = plan.find((d) => !d.restDay);

      if (workDay) {
        workDay.exercises.forEach((ex) => {
          expect(ex.rest).toMatch(/\d+s/);
        });
      }
    });

    it("should include exercise IDs", () => {
      const plan = generateWorkoutPlan("intermedio", "ganar_musculo", [], 60);
      const workDay = plan.find((d) => !d.restDay);

      if (workDay) {
        workDay.exercises.forEach((ex) => {
          expect(ex.exerciseId).toBeDefined();
          expect(ex.exerciseId.length).toBeGreaterThan(0);
        });
      }
    });

    it("should vary workouts for PPL split at higher levels", () => {
      const plan = generateWorkoutPlan("elite", "ganar_musculo", [], 90);
      const workDays = plan.filter((d) => !d.restDay);
      const uniqueNames = new Set(workDays.map((d) => d.name));

      expect(uniqueNames.size).toBeGreaterThan(1);
    });
  });

  describe("EXERCISE_VIDEOS", () => {
    it("should have video URLs for compound exercises", () => {
      expect(EXERCISE_VIDEOS.sentadilla).toBeDefined();
      expect(EXERCISE_VIDEOS.peso_muerto).toBeDefined();
      expect(EXERCISE_VIDEOS.press_banca).toBeDefined();
      expect(EXERCISE_VIDEOS.dominadas).toBeDefined();
    });

    it("should have valid YouTube URLs", () => {
      Object.values(EXERCISE_VIDEOS).forEach((url) => {
        expect(url).toMatch(/^https:\/\/youtu\.be\//);
      });
    });
  });

  describe("getVideoUrl", () => {
    it("should return video URL for known exercises", () => {
      const url = getVideoUrl("sentadilla");
      expect(url).toBeDefined();
      expect(url).toContain("youtu.be");
    });

    it("should return undefined for unknown exercises", () => {
      const url = getVideoUrl("ejercicio_inventado_123");
      expect(url).toBeUndefined();
    });
  });
});
