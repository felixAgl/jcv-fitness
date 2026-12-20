import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PlanViewer } from "../PlanViewer";
import { progressService } from "../../services/progress-service";
import { createMockProfile } from "@/test/mocks/supabase";
import { RETO_PLAN_DATA } from "@/features/reto/retoPlan";

// Mock next/navigation
const mockBack = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    back: mockBack,
    push: vi.fn(),
  }),
}));

// Mock useAuth
const mockUseAuth = vi.fn();
vi.mock("@/features/auth", () => ({
  useAuth: () => mockUseAuth(),
}));

// Mock useSubscription (default: no subscription -> plan expiry applies)
const mockUseSubscription = vi.fn();
vi.mock("@/features/subscription", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/subscription")>()),
  useSubscription: () => mockUseSubscription(),
}));

// Mock workout/meal generators
vi.mock("@/features/wizard/data/workout-templates", () => ({
  generateWorkoutPlan: vi.fn(() => [
    {
      name: "Dia 1 - Pecho y Triceps",
      restDay: false,
      duration: 45,
      muscleGroups: ["pecho", "triceps"],
      exercises: [
        { exerciseId: "bench_press", sets: 4, reps: "8-10", rest: "90s", notes: "Controlar el movimiento" },
        { exerciseId: "incline_press", sets: 3, reps: "10-12", rest: "60s", notes: "Ejecuta con buena tecnica" },
      ],
    },
    {
      name: "Dia 2 - Descanso",
      restDay: true,
      duration: 0,
      muscleGroups: [],
      exercises: [],
    },
    {
      name: "Dia 2 - Espalda y Biceps",
      restDay: false,
      duration: 50,
      muscleGroups: ["espalda", "biceps"],
      exercises: [
        { exerciseId: "pull_ups", sets: 4, reps: "8-10", rest: "90s" },
      ],
    },
    { name: "Día 3 - Tren Superior B", restDay: false, duration: 0, muscleGroups: [], exercises: [] },
    { name: "Dia 4 - Piernas", restDay: false, duration: 60, muscleGroups: ["cuadriceps", "gluteos"], exercises: [] },
    { name: "Dia 6 - Descanso", restDay: true, duration: 0, muscleGroups: [], exercises: [] },
    { name: "Dia 7 - Descanso", restDay: true, duration: 0, muscleGroups: [], exercises: [] },
  ]),
}));

vi.mock("@/features/wizard/data/meal-templates", () => ({
  generateMealPlan: vi.fn(() => [
    {
      totalCalories: 2200,
      macros: { protein: 150, carbs: 220, fat: 70 },
      meals: [
        {
          name: "Desayuno",
          time: "7:00 AM",
          calories: 500,
          foods: [
            { name: "Huevos", portion: "3 unidades", calories: 210, protein: 18, carbs: 1, fat: 15 },
            { name: "Avena", portion: "50g", calories: 190, protein: 7, carbs: 34, fat: 4 },
          ],
        },
        {
          name: "Almuerzo",
          time: "12:00 PM",
          calories: 700,
          foods: [
            { name: "Pollo", portion: "150g", calories: 250, protein: 45, carbs: 0, fat: 6 },
          ],
        },
      ],
    },
  ]),
}));

// Mock exercises and foods data
vi.mock("@/features/wizard/data/exercises", () => ({
  exercises: [
    { id: "bench_press", name: "Press de Banca", emoji: "🏋️", altName: "Bench Press" },
    { id: "incline_press", name: "Press Inclinado", emoji: "🔥" },
    { id: "pull_ups", name: "Dominadas", emoji: "💪" },
  ],
}));

// Mock exercise media (no media -> emoji fallback, current behavior)
vi.mock("@/features/wizard/data/exercise-media", () => ({
  EXERCISE_MEDIA: {},
  getExerciseMedia: () => undefined,
}));

vi.mock("@/features/wizard/data/foods", () => ({
  foods: [
    { id: "chicken", name: "Pollo" },
    { id: "rice", name: "Arroz" },
    { id: "eggs", name: "Huevos" },
  ],
}));

// Create mock plan
const createMockPlan = (overrides = {}) => ({
  id: "plan-123",
  userId: "user-123",
  planType: "paid" as const,
  createdAt: new Date(),
  expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  isActive: true,
  isExpired: false,
  daysRemaining: 30,
  downloadCount: 0,
  updatedAt: new Date(),
  planData: {
    currentStep: 9,
    userName: "Juan",
    level: "intermedio" as const,
    goal: "ganar_musculo" as const,
    duration: "3_meses" as const,
    time: 60,
    equipment: ["mancuernas", "barra"] as ("mancuernas" | "barra")[],
    selectedExercises: ["bench_press", "pull_ups"],
    selectedFoods: ["chicken", "rice"],
    userBodyData: {
      currentWeight: 75,
      targetWeight: 80,
      height: 175,
      age: 28,
      gender: "masculino" as const,
      activityLevel: "moderado" as const,
      weightGoal: "ganar" as const,
    },
  },
  ...overrides,
});

describe("PlanViewer", () => {
  const user = userEvent.setup();

  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    mockUseAuth.mockReturnValue({
      profile: createMockProfile({ has_active_subscription: true }),
    });
    mockUseSubscription.mockReturnValue({ subscription: null, hasActiveSubscription: false });
  });

  describe("Days left (Reto 60: subscription ends before the 1-year plan row)", () => {
    const retoPlan = () =>
      createMockPlan({
        planData: RETO_PLAN_DATA,
        expiresAt: new Date("2027-12-18T00:00:00-05:00"),
        daysRemaining: 364,
      });

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-12-17T20:00:00-05:00"));
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it("shows 63 days left on 2026-12-17, not 364", () => {
      mockUseSubscription.mockReturnValue({
        subscription: { end_date: "2027-02-17T23:59:59-05:00" },
        hasActiveSubscription: true,
      });
      render(<PlanViewer plan={retoPlan()} />);

      expect(screen.getByText("63 días")).toBeInTheDocument();
      expect(screen.queryByText("364 días")).not.toBeInTheDocument();
      expect(screen.queryByText(/Tu plan vence en/)).not.toBeInTheDocument();
    });

    it("warns when the subscription ends within the week", () => {
      mockUseSubscription.mockReturnValue({
        subscription: { end_date: "2026-12-22T20:00:00-05:00" },
        hasActiveSubscription: true,
      });
      render(<PlanViewer plan={retoPlan()} />);

      expect(screen.getByText("5 días")).toBeInTheDocument();
      expect(screen.getByText(/Tu plan vence en 5 días/)).toBeInTheDocument();
    });

    it("offers Fase 2 from the subscription end, not the 1-year plan row", () => {
      mockUseSubscription.mockReturnValue({
        subscription: { end_date: "2026-12-22T20:00:00-05:00" },
        hasActiveSubscription: true,
      });
      render(
        <PlanViewer
          plan={createMockPlan({ expiresAt: new Date("2027-12-18T00:00:00-05:00"), daysRemaining: 364 })}
        />
      );

      expect(screen.getByRole("heading", { level: 2, name: /fase 2/i })).toBeInTheDocument();
    });

    it("keeps the plan expiry when there is no subscription", () => {
      render(<PlanViewer plan={retoPlan()} />);

      expect(screen.getByText("364 días")).toBeInTheDocument();
      expect(screen.queryByText(/Tu plan vence en/)).not.toBeInTheDocument();
    });
  });

  describe("Header", () => {
    it("should render plan title with user name", () => {
      render(<PlanViewer plan={createMockPlan()} />);

      expect(screen.getByText("Plan de Juan")).toBeInTheDocument();
    });

    it("should show days remaining", () => {
      render(<PlanViewer plan={createMockPlan({ daysRemaining: 30 })} />);

      expect(screen.getByText("30 días")).toBeInTheDocument();
    });

    // router.back() is a no-op when the plan is the first page in history
    // (installed app, magic link, new tab), so "Volver" must be a real link.
    it("links Volver to the dashboard even with no browser history", () => {
      render(<PlanViewer plan={createMockPlan()} />);

      const back = screen.getByRole("link", { name: /volver/i });

      expect(back).toHaveAttribute("href", "/dashboard");
    });
  });

  describe("Expiration Warning", () => {
    it("should show warning when plan expires in 7 days or less", () => {
      render(<PlanViewer plan={createMockPlan({ daysRemaining: 5, isExpired: false })} />);

      expect(screen.getByText(/Tu plan vence en 5 días/)).toBeInTheDocument();
      expect(screen.getByText("Renovar")).toBeInTheDocument();
    });

    it("should not show warning when more than 7 days remaining", () => {
      render(<PlanViewer plan={createMockPlan({ daysRemaining: 15 })} />);

      expect(screen.queryByText(/Tu plan vence en/)).not.toBeInTheDocument();
    });
  });

  describe("Tabs", () => {
    it("should render all tabs", () => {
      render(<PlanViewer plan={createMockPlan()} />);

      expect(screen.getByText("Resumen")).toBeInTheDocument();
      expect(screen.getByText("Rutina Semanal")).toBeInTheDocument();
      expect(screen.getByText("Plan Alimenticio")).toBeInTheDocument();
      expect(screen.getByText("Calendario")).toBeInTheDocument();
    });

    it("should switch to Rutina tab when clicked", async () => {
      render(<PlanViewer plan={createMockPlan()} />);

      await user.click(screen.getByText("Rutina Semanal"));

      expect(screen.getByText("Dia 1 - Pecho y Triceps")).toBeInTheDocument();
    });

    it("should switch to Alimentacion tab when clicked", async () => {
      render(<PlanViewer plan={createMockPlan()} />);

      await user.click(screen.getByText("Plan Alimenticio"));

      expect(screen.getByText(/Resumen Nutricional/)).toBeInTheDocument();
    });

    it("should switch to Calendario tab when clicked", async () => {
      render(<PlanViewer plan={createMockPlan()} />);

      await user.click(screen.getByText("Calendario"));

      // TrackingCalendar component shows progress header
      expect(screen.getByText("Tu Progreso")).toBeInTheDocument();
    });
  });

  describe("Resumen Tab", () => {
    it("should show plan configuration", () => {
      render(<PlanViewer plan={createMockPlan()} />);

      expect(screen.getByText("Configuración del programa")).toBeInTheDocument();
      expect(screen.getByText("Intermedio")).toBeInTheDocument();
      expect(screen.getByText("Ganar Músculo")).toBeInTheDocument();
      // the today card may also show a duration, depending on the weekday
      expect(screen.getAllByText("60 min").length).toBeGreaterThan(0);
    });

    it("should show body data", () => {
      render(<PlanViewer plan={createMockPlan()} />);

      expect(screen.getByText("Datos Corporales")).toBeInTheDocument();
      expect(screen.getByText("75")).toBeInTheDocument(); // current weight
      expect(screen.getByText("80")).toBeInTheDocument(); // target weight
      expect(screen.getByText("175")).toBeInTheDocument(); // height
    });

    it("should show quick stats", () => {
      render(<PlanViewer plan={createMockPlan()} />);

      // Training days count
      expect(screen.getByText("Dias de Entreno")).toBeInTheDocument();
      expect(screen.getByText("Ejercicios")).toBeInTheDocument();
      expect(screen.getByText("Alimentos")).toBeInTheDocument();
    });

    it("should show download CTA when not expired", () => {
      render(<PlanViewer plan={createMockPlan()} />);

      expect(screen.getByText("Descarga tu plan en PDF")).toBeInTheDocument();
    });

    it("should not show download CTA when expired", () => {
      render(<PlanViewer plan={createMockPlan({ isExpired: true })} />);

      expect(screen.queryByText("Descarga tu plan en PDF")).not.toBeInTheDocument();
    });
  });

  describe("Rutina Tab", () => {
    it("labels Thursday with its workout number, not the weekday index", async () => {
      render(<PlanViewer plan={createMockPlan()} />);
      await user.click(screen.getByText("Rutina Semanal"));
      await user.click(screen.getByRole("button", { name: "Jueves Día 3" }));
      expect(screen.getByRole("heading", { name: "Día 3 - Tren Superior B" })).toBeInTheDocument();
    });

    it("should show day selector", async () => {
      render(<PlanViewer plan={createMockPlan()} />);

      await user.click(screen.getByText("Rutina Semanal"));

      expect(screen.getByText("Lunes")).toBeInTheDocument();
      expect(screen.getByText("Martes")).toBeInTheDocument();
    });

    it("should show exercises for selected day", async () => {
      render(<PlanViewer plan={createMockPlan()} />);

      await user.click(screen.getByText("Rutina Semanal"));

      expect(screen.getByText("Press de Banca")).toBeInTheDocument();
      expect(screen.getByText("4 series · 8-10 reps · 90s descanso")).toBeInTheDocument();
    });

    it("should show real tips but hide the generic default note", async () => {
      render(<PlanViewer plan={createMockPlan()} />);

      await user.click(screen.getByText("Rutina Semanal"));

      expect(screen.getByText("Tip: Controlar el movimiento")).toBeInTheDocument();
      expect(screen.queryByText(/Ejecuta con buena tecnica/)).not.toBeInTheDocument();
    });

    it("should show rest day content", async () => {
      render(<PlanViewer plan={createMockPlan()} />);

      await user.click(screen.getByText("Rutina Semanal"));

      // Click on day 2 (rest day)
      const dayButtons = screen.getAllByText("Descanso");
      await user.click(dayButtons[0].closest("button")!);

      expect(screen.getByText("Día de descanso")).toBeInTheDocument();
    });

    it("should show muscle groups", async () => {
      render(<PlanViewer plan={createMockPlan()} />);

      await user.click(screen.getByText("Rutina Semanal"));

      expect(screen.getByText("Pecho")).toBeInTheDocument();
      expect(screen.getByText("Triceps")).toBeInTheDocument();
    });
  });

  describe("Custom trainer routine (plan_data.customWorkout)", () => {
    const customPlan = () =>
      createMockPlan({
        planData: {
          ...createMockPlan().planData,
          userName: "",
          level: null,
          goal: null,
          customWorkout: {
            name: "PLAN DE ENTRENAMIENTO V.I.P ONE",
            notes: ["Vas a realizar 15 min de cardio liss"],
            days: [
              {
                dayNumber: 1,
                name: "PANTORRILLA + ABS",
                muscleGroups: ["ABS"],
                duration: 0,
                restDay: false,
                exercises: [
                  {
                    exerciseId: "bench_press",
                    name: "SENTADILLA LIBRE CON BARRA",
                    sets: 7,
                    reps: "30, 18, 18, rest-pause 15 x4",
                    rest: "15 seg en el rest-pause",
                    notes: "1 Rest-pause; 4 Series x 15 Rep descansando 15 seg entre serie",
                  },
                ],
              },
              { dayNumber: 2, name: "DESCANSO", muscleGroups: [], duration: 0, restDay: true, exercises: [] },
            ],
          },
        },
      });

    it("renders the trainer routine instead of the generated one", async () => {
      const { generateWorkoutPlan } = await import("@/features/wizard/data/workout-templates");
      render(<PlanViewer plan={customPlan()} />);

      expect(screen.getByRole("heading", { level: 1, name: "PLAN DE ENTRENAMIENTO V.I.P ONE" })).toBeInTheDocument();
      // Resumen counts the routine's own exercises; no foods stat, no wizard-based PDF.
      expect(screen.getByText("Ejercicios").previousElementSibling).toHaveTextContent("1");
      expect(screen.queryByText("Alimentos")).not.toBeInTheDocument();
      expect(screen.queryByText("Descarga tu plan en PDF")).not.toBeInTheDocument();
      await user.click(screen.getByText("Rutina Semanal"));

      expect(screen.getByText("Vas a realizar 15 min de cardio liss")).toBeInTheDocument();
      expect(screen.getByText("PANTORRILLA + ABS")).toBeInTheDocument();
      expect(screen.getByText("SENTADILLA LIBRE CON BARRA")).toBeInTheDocument();
      expect(screen.queryByText("Press de Banca")).not.toBeInTheDocument();
      // The trainer's lines are shown verbatim, without the generated summary or "Tip:".
      expect(
        screen.getByText("1 Rest-pause; 4 Series x 15 Rep descansando 15 seg entre serie")
      ).toBeInTheDocument();
      expect(screen.queryByText(/series · .* reps · .* descanso/)).not.toBeInTheDocument();
      expect(screen.queryByText(/^Tip:/)).not.toBeInTheDocument();
      expect(screen.getByText("1 ejercicios")).toBeInTheDocument();
      expect(generateWorkoutPlan).not.toHaveBeenCalled();
    });
  });

  describe("Reto nutrition guide (Plan definición muscular)", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("opens week 2 from Dec 24 with its own portions and meal 5", async () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-12-26T10:00:00-05:00"));
      render(<PlanViewer plan={createMockPlan({ planData: RETO_PLAN_DATA })} />);

      await user.click(screen.getByText("Plan Alimenticio"));

      expect(screen.getByRole("tab", { name: "Semana 2" })).toHaveAttribute("aria-selected", "true");
      expect(screen.getByRole("rowheader", { name: "PECHUGA DE POLLO" }).nextElementSibling).toHaveTextContent("135g");
      expect(screen.getByRole("rowheader", { name: "QUINOA" })).toBeInTheDocument();
      expect(screen.getByText("P + G + V")).toBeInTheDocument();
      expect(screen.getByText(/vinagre de sidra de manzana/i)).toBeInTheDocument();

      await user.click(screen.getByRole("tab", { name: "Semana 1" }));
      expect(screen.getByRole("rowheader", { name: "PECHUGA DE POLLO" }).nextElementSibling).toHaveTextContent("125g");
    });

    it("shows the trainer's nutrition guide instead of a generated meal plan", async () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-12-18T10:00:00-05:00"));
      mockUseAuth.mockReturnValue({
        user: { id: "user-123" },
        profile: createMockProfile({ has_active_subscription: true, full_name: "Carlos Pérez" }),
      });
      render(<PlanViewer plan={createMockPlan({ planData: RETO_PLAN_DATA })} />);

      await user.click(screen.getByText("Plan Alimenticio"));

      expect(screen.getByRole("heading", { name: /plan definición muscular/i })).toBeInTheDocument();
      expect(screen.getByText("Carlos Pérez")).toBeInTheDocument();
      expect(screen.getByRole("rowheader", { name: "PECHUGA DE POLLO" }).nextElementSibling).toHaveTextContent("125g");
      expect(screen.getByText("Comida 5")).toBeInTheDocument();
      expect(screen.getByText("P + G")).toBeInTheDocument();
      expect(screen.queryByText(/no se pudo generar el plan alimenticio/i)).not.toBeInTheDocument();
    });
  });

  describe("Alimentacion Tab", () => {
    it("should show meal plan", async () => {
      render(<PlanViewer plan={createMockPlan()} />);

      await user.click(screen.getByText("Plan Alimenticio"));

      expect(screen.getByText("2200")).toBeInTheDocument(); // Total calories
      expect(screen.getByText("150g")).toBeInTheDocument(); // Protein
    });

    it("should show individual meals", async () => {
      render(<PlanViewer plan={createMockPlan()} />);

      await user.click(screen.getByText("Plan Alimenticio"));

      expect(screen.getByText("Desayuno")).toBeInTheDocument();
      expect(screen.getByText("Almuerzo")).toBeInTheDocument();
    });

    it("should show foods in meals", async () => {
      render(<PlanViewer plan={createMockPlan()} />);

      await user.click(screen.getByText("Plan Alimenticio"));

      expect(screen.getByText("Huevos")).toBeInTheDocument();
      expect(screen.getByText("(3 unidades)")).toBeInTheDocument();
    });
  });

  describe("Calendario Tab", () => {
    it("should render tracking calendar component", async () => {
      render(<PlanViewer plan={createMockPlan()} />);

      await user.click(screen.getByText("Calendario"));

      // TrackingCalendar shows progress header
      expect(screen.getByText("Tu Progreso")).toBeInTheDocument();
    });

    it("should show progress stats", async () => {
      render(<PlanViewer plan={createMockPlan()} />);

      await user.click(screen.getByText("Calendario"));

      // Stats row shows Entrenos, Completado, Semana, Restantes
      expect(screen.getByText("Entrenos")).toBeInTheDocument();
      // "Completado" appears in multiple places, just verify Entrenos and Semana
      expect(screen.getByText("Semana")).toBeInTheDocument();
    });

    it("should show streak section", async () => {
      render(<PlanViewer plan={createMockPlan()} />);

      await user.click(screen.getByText("Calendario"));

      // Streak section shows best streak
      expect(screen.getByText("Mejor racha")).toBeInTheDocument();
    });
  });

  describe("Modo Gimnasio", () => {
    beforeEach(() => {
      window.localStorage.removeItem("jcv-gym-mode");
    });

    it("should toggle gym mode, persist it, and restore it on a fresh mount", async () => {
      const { unmount } = render(<PlanViewer plan={createMockPlan()} initialTab="rutina" />);

      const toggle = screen.getByRole("button", { name: /Modo Gimnasio/ });
      expect(toggle).toHaveAttribute("aria-pressed", "false");

      await user.click(toggle);

      expect(toggle).toHaveAttribute("aria-pressed", "true");
      expect(window.localStorage.getItem("jcv-gym-mode")).toBe("1");

      unmount();

      // Fresh mount restores the persisted preference
      render(<PlanViewer plan={createMockPlan()} initialTab="rutina" />);
      expect(screen.getByRole("button", { name: /Modo Gimnasio/ })).toHaveAttribute(
        "aria-pressed",
        "true"
      );
      window.localStorage.removeItem("jcv-gym-mode");
    });

    it("should show giant numerals and hide tips in gym mode", async () => {
      render(<PlanViewer plan={createMockPlan()} initialTab="rutina" />);

      // Normal mode shows the tip and the compact chips
      expect(screen.getByText("Tip: Controlar el movimiento")).toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: /Modo Gimnasio/ }));

      // One-thumb layout: giant Bebas numerals with uppercase labels
      expect(screen.getAllByText("Series").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Reps").length).toBeGreaterThan(0);
      // Simplified chrome: tips and muscle chips hidden
      expect(screen.queryByText("Tip: Controlar el movimiento")).not.toBeInTheDocument();
      expect(screen.queryByText("Pecho")).not.toBeInTheDocument();
      window.localStorage.removeItem("jcv-gym-mode");
    });
  });

  describe("Finalizar entreno", () => {
    // Monday 2026-01-05 => rutina day index 0 ("Dia 1", 2 exercises).
    const TODAY = "2026-01-05";
    const progressWith = (completed: boolean) => ({
      totalWeeks: 1,
      currentWeek: 1,
      weeks: [
        {
          weekNumber: 1,
          startDate: TODAY,
          endDate: "2026-01-11",
          days: { [TODAY]: { date: TODAY, workoutCompleted: completed, mealsTracked: false } },
        },
      ],
      stats: { totalWorkoutsCompleted: 0, totalWorkoutsPlanned: 4, currentStreak: 0, longestStreak: 0, completionRate: 0 },
    });
    const planFor = (progress = progressWith(false)) =>
      createMockPlan({
        planData: {
          ...createMockPlan().planData,
          progress,
          workoutLog: [{ date: TODAY, exerciseId: "bench_press", setIndex: 0, reps: 8, weightKg: 60 }],
        },
      });

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"], now: new Date(`${TODAY}T12:00:00Z`) });
    });
    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });

    it("shows progress and finishes today's workout through the progress service", async () => {
      const updateSpy = vi
        .spyOn(progressService, "updateDayProgress")
        .mockResolvedValue(progressWith(true));
      render(<PlanViewer plan={planFor()} />);
      await user.click(screen.getByText("Rutina Semanal"));

      expect(screen.getByText("Has completado 1 de 2 ejercicios")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Finalizar entreno" }));

      expect(updateSpy).toHaveBeenCalledWith("plan-123", TODAY, {
        workoutCompleted: true,
        exercisesCompleted: ["bench_press"],
      });
      expect(await screen.findByText("Entreno completado")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Finalizar entreno" })).not.toBeInTheDocument();
    });

    it.each([
      ["the service returns progress where today is still not completed", () => Promise.resolve(progressWith(false))],
      ["the service returns null", () => Promise.resolve(null)],
      ["the service rejects", () => Promise.reject(new Error("offline"))],
    ])("shows an error and keeps the button when %s", async (_label, outcome) => {
      vi.spyOn(progressService, "updateDayProgress").mockImplementation(outcome);
      render(<PlanViewer plan={planFor()} />);
      await user.click(screen.getByText("Rutina Semanal"));
      await user.click(screen.getByRole("button", { name: "Finalizar entreno" }));

      expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo guardar");
      expect(screen.getByRole("button", { name: "Finalizar entreno" })).toBeEnabled();
      expect(screen.queryByText("Entreno completado")).not.toBeInTheDocument();
    });

    it("reflects the completed state in the resumen card afterwards", async () => {
      vi.spyOn(progressService, "updateDayProgress").mockResolvedValue(progressWith(true));
      render(<PlanViewer plan={planFor()} />);
      await user.click(screen.getByText("Rutina Semanal"));
      await user.click(screen.getByRole("button", { name: "Finalizar entreno" }));
      await screen.findByText("Entreno completado");
      await user.click(screen.getByText("Resumen"));

      expect(screen.getAllByText("Completado").length).toBeGreaterThan(0);
    });

    it("shows series progress and opens the first unfinished exercise's table", async () => {
      render(<PlanViewer plan={planFor()} />);
      await user.click(screen.getByText("Rutina Semanal"));

      const bar = screen.getByRole("progressbar", { name: "Progreso del entreno" });
      expect(bar).toHaveAttribute("aria-valuenow", "1");
      expect(Number(bar.getAttribute("aria-valuemax"))).toBeGreaterThan(1);
      // bench_press has a set logged but sets remaining, so its table is open
      expect(screen.getAllByLabelText("Peso serie 1")).toHaveLength(1);
    });

    it("does not show the finish bar for a day that is not today", async () => {
      render(<PlanViewer plan={planFor()} />);
      await user.click(screen.getByText("Rutina Semanal"));
      await user.click(screen.getByText("Día 3"));

      expect(screen.queryByText(/Has completado/)).not.toBeInTheDocument();
    });

    it("does not show the finish bar in preview mode", async () => {
      render(<PlanViewer plan={planFor()} isPreview />);
      await user.click(screen.getByText("Rutina Semanal"));

      expect(screen.queryByText(/Has completado/)).not.toBeInTheDocument();
    });
  });

  describe("Subscription Status", () => {
    it("should show PDF download button when has subscription", () => {
      mockUseAuth.mockReturnValue({
        profile: createMockProfile({ has_active_subscription: true }),
      });

      render(<PlanViewer plan={createMockPlan()} />);

      expect(screen.getByText("Descargar PDF")).toBeInTheDocument();
    });

    it("should show upgrade CTA when no subscription", () => {
      mockUseAuth.mockReturnValue({
        profile: createMockProfile({ has_active_subscription: false }),
      });

      render(<PlanViewer plan={createMockPlan()} />);

      expect(screen.getByText("Ver Planes Premium")).toBeInTheDocument();
    });
  });
});
