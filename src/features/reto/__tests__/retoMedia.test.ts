import { describe, expect, it } from "vitest";
import { RETO_PLAN_DATA } from "../retoPlan";
import { RETO_HOW_TO, getRetoHowTo } from "../retoInstructions";
import {
  EXERCISE_MEDIA,
  getExerciseMedia,
  getExerciseMediaParts,
} from "@/features/wizard/data/exercise-media";

// Ids exactly as stored in user_plans.plan_data (renaming them would orphan
// the persisted plans), so media and instructions are keyed by these ids.
const retoIds = [
  ...new Set(
    RETO_PLAN_DATA.customWorkout!.days.flatMap((d) => d.exercises.map((e) => e.exerciseId))
  ),
];

// Biseries / triseries / "a elección" entries: one media per movement.
const MULTI_MOVEMENT_IDS = [
  "reto-biserie-biceps",
  "reto-biserie-triceps",
  "reto-biserie-pecho",
  "reto-triserie-hombro",
  "reto-biserie-rodillo-plancha",
  "reto-sabado-a-eleccion",
  "reto-sabado-abdomen",
];

describe("Reto 60 plan media and instructions", () => {
  it("covers the 25 exercise ids stored for the reto plan", () => {
    expect(retoIds).toHaveLength(25);
  });

  it.each(retoIds)("%s has media (thumb + modal video)", (id) => {
    expect(EXERCISE_MEDIA[id]).toBeDefined();
    const media = getExerciseMedia(id)!;
    expect(media.image).toMatch(/^https:\/\/media\.jcv24fitness\.com\/images\/\d{4}-\w+\.jpg$/);
    expect(media.mp4).toMatch(/\/videos-mp4\/\d{4}-\w+\.mp4$/);
  });

  it.each(retoIds)("%s has 3 to 5 Spanish 'Cómo hacerlo' steps", (id) => {
    const steps = RETO_HOW_TO[id];
    expect(steps).toBeDefined();
    expect(steps.length).toBeGreaterThanOrEqual(3);
    expect(steps.length).toBeLessThanOrEqual(5);
    steps.forEach((step) => expect(step.trim().length).toBeGreaterThan(10));
    expect(getRetoHowTo(id)).toEqual(steps);
  });

  it.each(MULTI_MOVEMENT_IDS)("%s lists one media per movement; the thumb shows the first", (id) => {
    const parts = getExerciseMediaParts(id);
    expect(parts.length).toBeGreaterThanOrEqual(2);
    parts.forEach((part) => expect(part.label.length).toBeGreaterThan(0));
    expect(parts[0].media.image).toBe(getExerciseMedia(id)!.image);
  });

  it("returns the triserie de hombro movements in the trainer's order", () => {
    expect(getExerciseMediaParts("reto-triserie-hombro").map((p) => p.label)).toEqual([
      "Vuelos laterales",
      "Press militar sentado",
      "Posterior con mancuernas",
    ]);
  });

  it("single-movement exercises have no parts and unknown ids have no how-to", () => {
    expect(getExerciseMediaParts("sentadilla")).toEqual([]);
    expect(getRetoHowTo("press_banca")).toBeUndefined();
  });
});
