import { describe, expect, it, vi } from "vitest";
import { RETO_PLAN_DATA, RETO_PLAN_NAME } from "../retoPlan";
import { assignRetoPlan, type RetoPlanStore } from "../assignRetoPlan";

const plan = RETO_PLAN_DATA.customWorkout!;
const day = (i: number) => plan.days[i];
const byName = (i: number, name: string) => {
  const found = day(i).exercises.find((e) => e.name === name);
  if (!found) throw new Error(`${name} not on day ${i}`);
  return found;
};

describe("RETO_PLAN_DATA (PLAN DE ENTRENAMIENTO V.I.P ONE)", () => {
  it("is named as the owner wrote it", () => {
    expect(RETO_PLAN_NAME).toBe("PLAN DE ENTRENAMIENTO V.I.P ONE");
    expect(plan.name).toBe(RETO_PLAN_NAME);
  });

  it("has 7 days, Lunes..Domingo, with the source titles and rest days", () => {
    expect(plan.days.map((d) => d.name)).toEqual([
      "PANTORRILLA + ABS",
      "SUPERIOR",
      "PIERNA ANTERIOR + ABS",
      "DESCANSO",
      "PANTORRILLA + ABS",
      "SÁBADO: A ELECCIÓN",
      "DESCANSO",
    ]);
    expect(plan.days.map((d) => d.restDay)).toEqual([false, false, false, true, false, false, true]);
    expect(plan.days.map((d) => d.dayNumber)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("keeps every exercise of the source, in order", () => {
    expect(plan.days.map((d) => d.exercises.length)).toEqual([6, 6, 7, 0, 7, 2, 0]);
    expect(day(0).exercises.map((e) => e.name)).toEqual([
      "SENTADILLA LIBRE CON EL PESO CORPORAL",
      "SENTADILLA LIBRE CON BARRA",
      "SUMO",
      "ADUCCIÓN DE CADERA (hacia adentro) EN MÁQUINA SENTADO",
      "SENTADILLA EN HACK INVERTIDA",
      "ELEVACIÓN DE PIERNAS EN MÁQUINA",
    ]);
    expect(day(4).exercises.map((e) => e.name)).toEqual([
      "SENTADILLA LIBRE CON BARRA",
      "HIP THRUST",
      "EXTENSIÓN DE CADERA EN MÁQUINA (o polea individual)",
      "ABDUCCIÓN DE CA (hacia adentro) EN MÁQUINA SENTADO",
      "SENTADILLA SUMO",
      "PESO MUERTO CON BARRA",
      "BISERIE DE RODILLO + PLANCHA",
    ]);
  });

  it("keeps the exact set lines in the notes", () => {
    const squat = byName(0, "SENTADILLA LIBRE CON BARRA");
    expect(squat.notes).toContain("1 Rest-pause; 4 Series x 15 Rep descansando 15 seg entre serie");
    expect(squat.sets).toBe(7);

    const mtut = byName(4, "SENTADILLA LIBRE CON BARRA");
    expect(mtut.notes).toContain("1 MTUT: 3 Rep lentas subiendo x 5 Rep normales x 2 veces seguidas");

    const shoulders = day(1).exercises[5];
    expect(shoulders.name).toMatch(/^TRISERIE DE HOMBRO/);
    expect(shoulders.sets).toBe(4);
    expect(shoulders.reps).toBe("12 + 12 + 12");
    expect(shoulders.notes).toContain("4 Triseries x 12 Rep");

    expect(byName(0, "SUMO").notes).toContain("1 Serie x 15 Rep sostiene arriba 1 seg en cada Rep");
    expect(byName(2, "ISOMETRÍA").notes).toContain("4 Series x 1 minuto con descanso de 1 minuto entre serie");
  });

  it("carries the cardio LISS note and the Saturday free-choice instruction", () => {
    expect(plan.notes.join(" ")).toContain("15 min de cardio liss");
    expect(plan.notes.join(" ")).toContain("entre 125 y 130 pulsaciones x minuto");
    expect(day(5).exercises[0].notes).toContain(
      "ESCOGES DOS EJERCICIOS ( los que más te gusten de cada día ) Y VAS A REALIZAR 2 SERIES X 30 REP DE CADA UNO"
    );
    expect(day(5).exercises[1].notes).toContain("o si eliges plancha 10 Series x 1 min");
  });

  it("maps only unambiguous exercises to the catalog and keeps ids unique per day", () => {
    expect(byName(0, "SENTADILLA LIBRE CON BARRA").exerciseId).toBe("sentadilla");
    expect(byName(4, "HIP THRUST").exerciseId).toBe("hip_thrust");
    expect(byName(0, "SUMO").exerciseId).toMatch(/^reto-/);
    for (const d of plan.days) {
      const ids = d.exercises.map((e) => e.exerciseId);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

const store = (overrides: Partial<RetoPlanStore> = {}): RetoPlanStore => ({
  getActivePlan: vi.fn().mockResolvedValue({ plan: null }),
  createPlan: vi.fn().mockResolvedValue({ success: true, planId: "p1" }),
  ...overrides,
});

describe("assignRetoPlan", () => {
  it("saves the reto plan as a paid plan when the user has none", async () => {
    const s = store();
    await expect(assignRetoPlan("u-none", s)).resolves.toBe("created");
    expect(s.createPlan).toHaveBeenCalledWith("u-none", RETO_PLAN_DATA, "paid");
  });

  it("never overwrites an existing plan", async () => {
    const s = store({ getActivePlan: vi.fn().mockResolvedValue({ plan: { id: "p0" } }) });
    await expect(assignRetoPlan("u-has", s)).resolves.toBe("exists");
    expect(s.createPlan).not.toHaveBeenCalled();
  });

  it("does not create when the active plan cannot be read", async () => {
    const s = store({ getActivePlan: vi.fn().mockResolvedValue({ plan: null, error: "boom" }) });
    await expect(assignRetoPlan("u-err", s)).resolves.toBe("failed");
    expect(s.createPlan).not.toHaveBeenCalled();
  });

  it("swallows errors", async () => {
    const s = store({ createPlan: vi.fn().mockRejectedValue(new Error("network")) });
    await expect(assignRetoPlan("u-throw", s)).resolves.toBe("failed");
  });

  it("creates once when called twice at the same time", async () => {
    const s = store();
    const [a, b] = await Promise.all([assignRetoPlan("u-race", s), assignRetoPlan("u-race", s)]);
    expect([a, b]).toEqual(["created", "created"]);
    expect(s.createPlan).toHaveBeenCalledTimes(1);
  });
});
