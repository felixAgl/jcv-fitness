"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { Dumbbell, Moon, WifiOff } from "lucide-react";
import { useAuth } from "@/features/auth";
import { useSubscription } from "@/features/subscription";
import { getRetoHowTo } from "@/features/reto/retoInstructions";
import { RETO_PLAN_NAME } from "@/features/reto/retoPlan";
import { RetoNutritionGuide } from "@/features/reto/RetoNutritionGuide";
import { InstallPill } from "@/features/shared/pwa";
import { exercises } from "@/features/wizard/data/exercises";
import { foods } from "@/features/wizard/data/foods";
import { TRANSLATIONS, type TrainingLevel, type TrainingGoal, type WorkoutDay, type MealPlanDay } from "@/features/wizard/types";
import { generateWorkoutPlan } from "@/features/wizard/data/workout-templates";
import { generateMealPlan } from "@/features/wizard/data/meal-templates";
import { TrackingCalendar } from "./TrackingCalendar";
import { ExerciseMediaThumb } from "./ExerciseMediaThumb";
import { ExerciseLogSection } from "./ExerciseLogSection";
import { Phase2Card } from "./Phase2Card";
import { TodayWorkoutCard } from "./TodayWorkoutCard";
import { WorkoutFinishBar } from "./WorkoutFinishBar";
import { getTodayWorkout, getLoggedExerciseIds, progressService } from "../services/progress-service";
import { localDateKey } from "../services/streak";
import { useWorkoutLog } from "../hooks/useWorkoutLog";
import { accessDaysRemaining } from "../utils/access-days";
import type { UserPlan, PlanDataWithProgress, PlanProgress } from "../types";

type TabType = "resumen" | "rutina" | "alimentacion" | "calendario";

interface PlanViewerProps {
  plan: UserPlan & { isExpired: boolean; daysRemaining: number };
  initialTab?: TabType;
  isPreview?: boolean;
  /** Plan served from the localStorage mirror (no connection). */
  isOffline?: boolean;
}

const DAYS_OF_WEEK = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

// Default filler note emitted by generateWorkoutPlan when an exercise has no
// specific tip; hidden at render to avoid repeating it on every card.
const GENERIC_EXERCISE_NOTE = "Ejecuta con buena tecnica";

// Modo Gimnasio preference (rutina tab, one-thumb high-contrast layout).
const GYM_MODE_STORAGE_KEY = "jcv-gym-mode";

type WakeLockSentinelLike = { release: () => Promise<void> };
type NavigatorWithWakeLock = Navigator & {
  wakeLock?: { request: (type: "screen") => Promise<WakeLockSentinelLike> };
};

export function PlanViewer({ plan, initialTab, isPreview = false, isOffline = false }: PlanViewerProps) {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>(initialTab || "resumen");
  const [selectedWorkoutDay, setSelectedWorkoutDay] = useState(0);
  const [selectedMealDay, setSelectedMealDay] = useState(0);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [gymMode, setGymMode] = useState(false);
  // Progress returned by the finish flow; overrides planData.progress so the
  // resumen card and a freshly mounted TrackingCalendar see the new state.
  const [finishedProgress, setFinishedProgress] = useState<PlanProgress | null>(null);
  const [isFinishing, setIsFinishing] = useState(false);
  const [finishError, setFinishError] = useState(false);

  // Restore Modo Gimnasio preference (client only, static export safe).
  useEffect(() => {
    try {
      setGymMode(window.localStorage.getItem(GYM_MODE_STORAGE_KEY) === "1");
    } catch {
      // Storage unavailable (private mode): default off.
    }
  }, []);

  const toggleGymMode = () => {
    setGymMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(GYM_MODE_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Preference simply won't persist.
      }
      return next;
    });
  };

  // Keep the screen awake while training in Modo Gimnasio. The browser
  // releases the lock when the tab hides; re-acquire when it comes back.
  useEffect(() => {
    if (!gymMode || activeTab !== "rutina") return;
    const nav = navigator as NavigatorWithWakeLock;
    if (!nav.wakeLock) return;

    let active = true;
    let sentinel: WakeLockSentinelLike | null = null;

    const acquire = async () => {
      try {
        const lock = await nav.wakeLock!.request("screen");
        if (!active) {
          lock.release().catch(() => {});
          return;
        }
        sentinel = lock;
      } catch {
        // Unsupported, denied or low battery: degrade silently.
      }
    };

    acquire();
    const onVisibility = () => {
      if (document.visibilityState === "visible") acquire();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisibility);
      sentinel?.release().catch(() => {});
    };
  }, [gymMode, activeTab]);

  const planData = plan.planData;
  const hasSubscription = profile?.has_active_subscription ?? false;

  // Days the user can still train: a paid plan row expires in 1 year, but
  // access ends with the subscription paying for it (Reto 60: 2 months), as
  // in PlanStatusCard. Without a subscription the plan's own expiry applies.
  const { subscription } = useSubscription();
  const daysLeft = subscription?.end_date
    ? accessDaysRemaining(new Date(plan.expiresAt), new Date(subscription.end_date))
    : plan.daysRemaining;

  // Workout logging (idea #10): optimistic per-set logging with PR detection.
  // Disabled in preview mode (no real plan row to persist into).
  const { log: workoutLog, logSet } = useWorkoutLog(
    plan.id,
    planData.workoutLog,
    !isPreview
  );

  // A trainer's fixed routine (customWorkout) wins; otherwise generate the
  // workout plan from the user's wizard selections.
  const customWorkout = planData.customWorkout;
  // Reto plans carry the trainer's fixed nutrition guide instead of a generated meal plan.
  const isRetoPlan = customWorkout?.name === RETO_PLAN_NAME;
  const workoutPlan: WorkoutDay[] = useMemo(() => {
    if (customWorkout) return customWorkout.days;
    if (!planData.level || !planData.goal) return [];
    return generateWorkoutPlan(
      planData.level,
      planData.goal,
      planData.selectedExercises,
      planData.time
    );
  }, [customWorkout, planData.level, planData.goal, planData.selectedExercises, planData.time]);

  // Calorie targets (simplified - in real app use the calculateCalories function)
  const calories = useMemo(() => {
    if (!planData.userBodyData) return null;
    const { currentWeight, targetWeight, height, age, gender, activityLevel } = planData.userBodyData;

    // Harris-Benedict BMR
    const bmr = gender === "masculino"
      ? 88.362 + (13.397 * currentWeight) + (4.799 * height) - (5.677 * age)
      : 447.593 + (9.247 * currentWeight) + (3.098 * height) - (4.330 * age);

    const activityMultipliers: Record<string, number> = {
      sedentario: 1.2,
      ligero: 1.375,
      moderado: 1.55,
      activo: 1.725,
      muy_activo: 1.9,
    };

    const tdee = Math.round(bmr * (activityMultipliers[activityLevel] || 1.55));
    let targetCalories = tdee;

    if (targetWeight < currentWeight) {
      targetCalories = tdee - 500; // Deficit for weight loss
    } else if (targetWeight > currentWeight) {
      targetCalories = tdee + 300; // Surplus for weight gain
    }

    return { bmr: Math.round(bmr), tdee, target: targetCalories };
  }, [planData.userBodyData]);

  // Generate meal plan based on calorie target
  const mealPlan: MealPlanDay[] = useMemo(() => {
    if (!planData.userBodyData || !calories) return [];
    return generateMealPlan(calories.target, planData.userBodyData.weightGoal, 7);
  }, [planData.userBodyData, calories]);

  const handleDownloadPdf = async () => {
    if (isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      // Lazy import: keeps jspdf/qrcode out of the initial bundle
      const { generateWorkoutPDF } = await import("@/features/wizard/utils/generate-pdf");
      await generateWorkoutPDF({ state: planData, exercises, calories });
    } catch (error) {
      console.error("Error generando el PDF:", error);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Get exercise details by ID
  const getExerciseById = (exerciseId: string) => {
    return exercises.find((ex) => ex.id === exerciseId);
  };

  const selectedExercises = exercises.filter((ex) =>
    planData.selectedExercises.includes(ex.id)
  );

  const selectedFoods = foods.filter((food) =>
    planData.selectedFoods.includes(food.id)
  );

  // `short` is what fits a four-column segmented control on a phone.
  const allTabs: { id: TabType; label: string; short: string }[] = [
    { id: "resumen", label: "Resumen", short: "Hoy" },
    { id: "rutina", label: "Rutina Semanal", short: "Rutina" },
    { id: "alimentacion", label: "Plan Alimenticio", short: "Comidas" },
    { id: "calendario", label: "Calendario", short: "Progreso" },
  ];

  // Hide calendar tab in preview mode (requires Supabase for progress tracking)
  const tabs = isPreview ? allTabs.filter((t) => t.id !== "calendario") : allTabs;

  // Current workout day details
  const currentWorkout = workoutPlan[selectedWorkoutDay];

  // Today's day per the weekday mapping the rutina and calendar already use.
  // Same date convention as the existing tracking code (UTC ISO date).
  const todayKey = localDateKey();
  const effectiveProgress = finishedProgress ?? planData.progress;
  const todayWorkout = getTodayWorkout(workoutPlan, effectiveProgress, todayKey);
  const calendarPlanData = useMemo(
    () => ({ ...planData, progress: effectiveProgress }) as PlanDataWithProgress,
    [planData, effectiveProgress]
  );

  // Series progress and the exercise to open, only while viewing today's day.
  const isViewingToday = !isPreview && selectedWorkoutDay === todayWorkout.dayIndex;
  const dayExercises = currentWorkout?.exercises ?? [];
  const loggedSetsFor = (exerciseId: string, sets: number) =>
    workoutLog.filter((s) => s.date === todayKey && s.exerciseId === exerciseId && s.setIndex < sets).length;
  const totalSets = dayExercises.reduce((sum, e) => sum + e.sets, 0);
  const loggedSets = dayExercises.reduce((sum, e) => sum + loggedSetsFor(e.exerciseId, e.sets), 0);
  const currentExerciseIndex = isViewingToday
    ? dayExercises.findIndex((e) => loggedSetsFor(e.exerciseId, e.sets) < e.sets)
    : -1;

  const finishWorkout = async () => {
    if (!todayWorkout.day) return;
    setIsFinishing(true);
    setFinishError(false);
    try {
      const updated = await progressService.updateDayProgress(plan.id, todayKey, {
        workoutCompleted: true,
        exercisesCompleted: getLoggedExerciseIds(todayWorkout.day.exercises, workoutLog, todayKey),
      });
      // The service returns unchanged progress when today is outside the plan's
      // weeks, so only trust it when today really flipped to completed.
      const saved = updated?.weeks.some((week) => week.days[todayKey]?.workoutCompleted);
      if (updated && saved) setFinishedProgress(updated);
      else setFinishError(true);
    } catch {
      setFinishError(true);
    } finally {
      setIsFinishing(false);
    }
  };
  const currentMealDay = mealPlan[selectedMealDay];

  return (
    <div className="py-8 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            {!isPreview && (
              // Fixed target: history.back() is a no-op when the plan is the first page (PWA, magic link).
              <Link
                href="/dashboard"
                className="text-gray-500 hover:text-white text-sm mb-2 inline-flex items-center gap-1 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Volver
              </Link>
            )}
            <h1 className="text-2xl md:text-3xl font-bold text-white">
              {isPreview
                ? "Plan de Ejemplo - JCV Fitness"
                : customWorkout
                  ? customWorkout.name
                  : planData.userName ? `Plan de ${planData.userName}` : "Tu Plan de Entrenamiento"}
            </h1>
          </div>
          {!isPreview && !plan.isExpired && (
            <div className="text-right">
              <div className="text-sm text-gray-500">Tiempo restante</div>
              <div className="font-display text-2xl tracking-wide text-accent-cyan">
                {daysLeft} días
              </div>
            </div>
          )}
        </div>

        {/* Offline banner: plan served from the localStorage mirror */}
        {!isPreview && isOffline && (
          <div className="bg-gray-800/80 border border-gray-600 rounded-xl p-4 mb-6 flex items-center gap-3">
            <WifiOff className="w-5 h-5 text-accent-cyan flex-shrink-0" aria-hidden="true" />
            <div>
              <span className="text-white font-semibold text-sm">Modo offline</span>
              <p className="text-gray-400 text-xs">
                Estás viendo tu plan guardado. El progreso se sincronizará cuando vuelva la conexión.
              </p>
            </div>
          </div>
        )}

        {/* Install prompt: engaged users only (never on the landing) */}
        {!isPreview && <InstallPill />}

        {/* Status Banner */}
        {!isPreview && !plan.isExpired && daysLeft <= 7 && (
          <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <svg className="w-6 h-6 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="text-yellow-200">Tu plan vence en {daysLeft} días</span>
            </div>
            <Link
              href="/pricing"
              className="px-4 py-2 rounded-lg bg-yellow-500 text-black font-semibold text-sm hover:bg-yellow-400 transition-colors"
            >
              Renovar
            </Link>
          </div>
        )}

        {/* Fase 2 renewal preview: day 32+ (daysLeft <= 8) or expired */}
        {!isPreview && (plan.isExpired || daysLeft <= 8) && (
          <Phase2Card planData={planData} />
        )}

        {/* Tabs */}
        <div
          className="grid gap-1 mb-6 p-1 rounded-xl bg-gray-900 border border-gray-800"
          style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={activeTab === tab.id ? "page" : undefined}
              aria-label={tab.label}
              className={`min-h-11 px-1 rounded-lg text-sm transition-colors ${
                activeTab === tab.id
                  ? "bg-accent-cyan text-black font-bold"
                  : "text-gray-300 font-semibold hover:bg-gray-800 hover:text-white"
              }`}
            >
              <span className="sm:hidden" aria-hidden="true">{tab.short}</span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="space-y-6">
          {/* RESUMEN TAB */}
          {activeTab === "resumen" && (
            <>
              {/* Entreno de hoy */}
              <TodayWorkoutCard
                day={todayWorkout.day}
                weekdayLabel={DAYS_OF_WEEK[todayWorkout.dayIndex]}
                completed={todayWorkout.dayProgress?.workoutCompleted ?? false}
                onOpen={() => {
                  setSelectedWorkoutDay(todayWorkout.dayIndex);
                  setActiveTab("rutina");
                }}
              />

              {/* Plan Overview (a trainer routine has no wizard settings: show its notes) */}
              {customWorkout ? (
                <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-800">
                  <h2 className="text-lg font-bold text-accent-cyan mb-4">{customWorkout.name}</h2>
                  {customWorkout.notes.map((note) => (
                    <p key={note} className="text-sm text-gray-300">{note}</p>
                  ))}
                </div>
              ) : (
              <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-800">
                <h2 className="text-lg font-bold text-accent-cyan mb-4">Configuración del programa</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <div className="text-gray-300 text-xs mb-1">Nivel</div>
                    <div className="text-white font-medium">
                      {planData.level ? TRANSLATIONS.levels[planData.level] : "-"}
                    </div>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <div className="text-gray-300 text-xs mb-1">Objetivo</div>
                    <div className="text-white font-medium">
                      {planData.goal ? TRANSLATIONS.goals[planData.goal] : "-"}
                    </div>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <div className="text-gray-300 text-xs mb-1">Duración</div>
                    <div className="text-white font-medium">
                      {planData.duration ? TRANSLATIONS.durations[planData.duration] : "-"}
                    </div>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-4">
                    <div className="text-gray-300 text-xs mb-1">Tiempo/sesion</div>
                    <div className="text-white font-medium">{planData.time} min</div>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-4 col-span-2">
                    <div className="text-gray-300 text-xs mb-1">Equipo</div>
                    <div className="text-white font-medium text-sm">
                      {planData.equipment.map((e) => TRANSLATIONS.equipment[e]).join(", ")}
                    </div>
                  </div>
                </div>
              </div>
              )}

              {/* Body Data */}
              {planData.userBodyData && (
                <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-800">
                  <h2 className="text-lg font-bold text-accent-cyan mb-4">Datos Corporales</h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-gray-800/50 rounded-lg p-4 text-center">
                      <div className="font-display text-4xl tracking-wide text-white">{planData.userBodyData.currentWeight}</div>
                      <div className="text-gray-300 text-xs">kg actuales</div>
                    </div>
                    <div className="bg-gray-800/50 rounded-lg p-4 text-center">
                      <div className="font-display text-4xl tracking-wide text-accent-success">{planData.userBodyData.targetWeight}</div>
                      <div className="text-gray-300 text-xs">kg objetivo</div>
                    </div>
                    <div className="bg-gray-800/50 rounded-lg p-4 text-center">
                      <div className="font-display text-4xl tracking-wide text-white">{planData.userBodyData.height}</div>
                      <div className="text-gray-300 text-xs">cm altura</div>
                    </div>
                    <div className="bg-gray-800/50 rounded-lg p-4 text-center">
                      <div className="font-display text-4xl tracking-wide text-white">{planData.userBodyData.age}</div>
                      <div className="text-gray-300 text-xs">años</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Stats */}
              {/* A trainer routine has no wizard selections: count its own exercises, no foods */}
              <div className={`grid ${customWorkout ? "grid-cols-2" : "grid-cols-3"} gap-4`}>
                <div className="bg-gradient-to-br from-accent-cyan/20 to-accent-cyan/5 rounded-xl p-6 border border-accent-cyan/30 hover-lift">
                  <div className="font-display text-5xl tracking-wide text-accent-cyan">{workoutPlan.filter(d => !d.restDay).length}</div>
                  <div className="text-gray-400 text-sm">Dias de Entreno</div>
                </div>
                <div className="bg-gradient-to-br from-accent-cyan/20 to-accent-cyan/5 rounded-xl p-6 border border-accent-cyan/30 hover-lift">
                  <div className="font-display text-5xl tracking-wide text-accent-cyan">
                    {customWorkout
                      ? customWorkout.days.reduce((n, d) => n + d.exercises.length, 0)
                      : selectedExercises.length}
                  </div>
                  <div className="text-gray-400 text-sm">Ejercicios</div>
                </div>
                {!customWorkout && (
                <div className="bg-gradient-to-br from-accent-success/20 to-accent-success/5 rounded-xl p-6 border border-accent-success/30 hover-lift">
                  <div className="font-display text-5xl tracking-wide text-accent-success">{selectedFoods.length}</div>
                  <div className="text-gray-400 text-sm">Alimentos</div>
                </div>
                )}
              </div>

              {/* Download CTA / Preview CTA */}
              {isPreview ? (
                <div className="bg-gradient-to-r from-accent-cyan/10 to-accent-success/10 rounded-xl p-6 border border-accent-cyan/30">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-1">Quieres tu plan personalizado?</h3>
                      <p className="text-gray-400 text-sm">
                        Genera el tuyo gratis en 2 minutos con nuestro wizard
                      </p>
                    </div>
                    <Link
                      href="/wizard"
                      className="px-6 py-3 rounded-lg bg-accent-cyan text-black font-bold hover:shadow-lg hover:shadow-accent-cyan/50 transition-all flex items-center gap-2"
                    >
                      Crear Mi Plan Gratis
                    </Link>
                  </div>
                </div>
              ) : !plan.isExpired && !customWorkout && (
                // ponytail: the PDF is built from wizard answers; a trainer routine has none, so no PDF yet.
                <div className="bg-gradient-to-r from-accent-cyan/10 to-accent-success/10 rounded-xl p-6 border border-accent-cyan/30">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-white mb-1">Descarga tu plan en PDF</h3>
                      <p className="text-gray-400 text-sm">
                        {hasSubscription
                          ? "Descarga tu plan completo con rutinas detalladas"
                          : "Actualiza a Premium para descargar tu plan"}
                      </p>
                    </div>
                    {hasSubscription ? (
                      <button
                        type="button"
                        onClick={handleDownloadPdf}
                        disabled={isGeneratingPdf}
                        className="px-6 py-3 rounded-lg bg-accent-cyan text-black font-bold hover:shadow-lg hover:shadow-accent-cyan/50 transition-all flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isGeneratingPdf ? (
                          <>
                            <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            Generando PDF...
                          </>
                        ) : (
                          <>
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                            Descargar PDF
                          </>
                        )}
                      </button>
                    ) : (
                      <Link
                        href="/pricing"
                        className="px-6 py-3 rounded-lg bg-accent-cyan text-black font-bold hover:shadow-lg hover:shadow-accent-cyan/50 transition-all flex items-center gap-2"
                      >
                        Ver Planes Premium
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* RUTINA TAB */}
          {activeTab === "rutina" && (
            <div className="space-y-6">
              {/* Modo Gimnasio toggle */}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={toggleGymMode}
                  aria-pressed={gymMode}
                  className={`min-h-11 inline-flex items-center gap-2 px-4 rounded-xl font-semibold text-sm transition-all ${
                    gymMode
                      ? "bg-accent-cyan text-black glow-cyan-soft"
                      : "bg-gray-800 text-gray-300 border border-gray-700 hover:bg-gray-700 hover:text-white"
                  }`}
                >
                  <Dumbbell className="w-4 h-4" aria-hidden="true" />
                  Modo Gimnasio
                </button>
              </div>

              {/* Trainer notes for the whole routine (e.g. daily cardio) */}
              {customWorkout && customWorkout.notes.length > 0 && (
                <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-4 space-y-1">
                  {customWorkout.notes.map((note) => (
                    <p key={note} className="text-sm text-gray-300">{note}</p>
                  ))}
                </div>
              )}

              {/* Day Selector */}
              <div className="flex gap-2 overflow-x-auto pb-2">
                {workoutPlan.map((day, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setSelectedWorkoutDay(index)}
                    className={`flex-shrink-0 rounded-lg font-medium transition-all ${
                      gymMode ? "min-h-14 px-5 py-3 text-base" : "px-4 py-3 text-sm"
                    } ${
                      selectedWorkoutDay === index
                        ? day.restDay
                          ? "bg-gray-600 text-white"
                          : "bg-accent-cyan text-black glow-cyan-soft"
                        : "bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white"
                    }`}
                  >
                    <div className="text-xs opacity-70">{DAYS_OF_WEEK[index]}</div>
                    <div className={day.restDay ? "font-semibold" : `font-display tracking-wide ${gymMode ? "text-2xl" : "text-lg"}`}>
                      {day.restDay ? "Descanso" : `Día ${day.name.match(/^d[ií]a\s+(\d+|[a-z])\b/i)?.[1] ?? index + 1}`}
                    </div>
                  </button>
                ))}
              </div>

              {/* Current Day Workout */}
              {currentWorkout && (
                <div className="sm:bg-gray-900/50 sm:rounded-xl sm:border sm:border-gray-800">
                  <div className="pb-4 sm:px-6 sm:pt-4 border-b border-gray-800">
                    <h3 className="font-display text-3xl leading-none tracking-wide text-white">{currentWorkout.name}</h3>
                    {!currentWorkout.restDay && (
                      <p className="mt-2 text-sm text-gray-400">
                        {currentWorkout.exercises.length} ejercicios
                        {currentWorkout.duration > 0 && ` · ~${currentWorkout.duration} min`}
                      </p>
                    )}
                    {isViewingToday && totalSets > 0 && (
                      <div className="mt-3">
                        <div className="flex justify-between text-xs text-gray-400 mb-1.5">
                          <span>Progreso de hoy</span>
                          <span>
                            {loggedSets} de {totalSets} series
                          </span>
                        </div>
                        <div
                          role="progressbar"
                          aria-label="Progreso del entreno"
                          aria-valuemin={0}
                          aria-valuemax={totalSets}
                          aria-valuenow={loggedSets}
                          className="h-1.5 rounded-full bg-gray-800 overflow-hidden"
                        >
                          <div
                            className="h-full rounded-full bg-accent-cyan transition-all"
                            style={{ width: `${(loggedSets / totalSets) * 100}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {currentWorkout.restDay ? (
                    <div className="p-8 text-center">
                      <Moon className="w-10 h-10 mx-auto mb-4 text-gray-500" aria-hidden="true" />
                      <h4 className="text-xl font-bold text-white mb-2">Día de descanso</h4>
                      <p className="text-gray-400">
                        El descanso es esencial para la recuperación muscular. Aprovecha para hacer estiramientos suaves o caminatas.
                      </p>
                    </div>
                  ) : (
                    <div className="pt-4 sm:p-6 space-y-4">
                      {/* Muscle groups (hidden in Modo Gimnasio: simplified chrome) */}
                      {!gymMode && currentWorkout.muscleGroups.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-4">
                          {currentWorkout.muscleGroups.map((muscle) => (
                            <span key={muscle} className="px-3 py-1 bg-accent-cyan/20 text-accent-cyan rounded-full text-xs font-medium">
                              {muscle.charAt(0).toUpperCase() + muscle.slice(1)}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Exercise List */}
                      <div className="flex flex-col gap-3">
                        {currentWorkout.exercises.map((exercise, idx) => {
                          const exerciseDetails = getExerciseById(exercise.exerciseId);
                          const exerciseName = exercise.name ?? exerciseDetails?.name;
                          return (
                            <div
                              key={idx}
                              className={
                                gymMode
                                  ? "bg-black rounded-2xl p-4 border-2 border-gray-600"
                                  : `bg-gray-900/60 rounded-2xl p-4 border transition-colors ${
                                      idx === currentExerciseIndex ? "border-accent-cyan/60" : "border-gray-800"
                                    }`
                              }
                            >
                              <div className="flex items-start gap-3 sm:gap-4">
                                <ExerciseMediaThumb
                                  exerciseId={exercise.exerciseId}
                                  emoji={exerciseDetails?.emoji}
                                  name={exerciseName}
                                  workoutLog={workoutLog}
                                  howToSteps={customWorkout ? getRetoHowTo(exercise.exerciseId) : undefined}
                                  notes={customWorkout ? exercise.notes : undefined}
                                />
                                <div className="flex-1 min-w-0">
                                  <h4 className={`font-semibold text-white ${gymMode ? "text-2xl leading-tight" : ""}`}>
                                    {exerciseName || exercise.exerciseId}
                                  </h4>
                                  {!gymMode && exerciseDetails?.altName && (
                                    <p className="text-xs text-gray-500 mt-0.5">{exerciseDetails.altName}</p>
                                  )}
                                  {/* A trainer routine is shown exactly as the trainer wrote it, in gym mode too */}
                                  {customWorkout ? (
                                    <p className="mt-1 text-sm text-gray-300 whitespace-pre-line">{exercise.notes}</p>
                                  ) : !gymMode && (
                                    <p className="mt-1 text-sm text-gray-300">
                                      {exercise.sets} series · {exercise.reps} reps · {exercise.rest} descanso
                                    </p>
                                  )}
                                  {!customWorkout && !gymMode && exercise.notes && exercise.notes !== GENERIC_EXERCISE_NOTE && (
                                    <p className="text-sm text-gray-400 mt-2 italic">
                                      Tip: {exercise.notes}
                                    </p>
                                  )}
                                </div>
                              </div>
                              {/* Gym numerals at full card width: next to the thumbnail they overlap on phones */}
                              {gymMode && (
                              <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                                <div className="min-h-14 bg-white/5 ring-1 ring-white/15 rounded-xl py-2 px-1 flex flex-col justify-center">
                                  <div className="font-display text-4xl leading-none text-accent-cyan">
                                    {exercise.sets}
                                  </div>
                                  <div className="text-xs text-gray-300 uppercase tracking-widest mt-1">
                                    Series
                                  </div>
                                </div>
                                <div className="min-h-14 bg-white/5 ring-1 ring-white/15 rounded-xl py-2 px-1 flex flex-col justify-center">
                                  <div className="font-display text-4xl leading-none text-white whitespace-nowrap">
                                    {exercise.reps}
                                  </div>
                                  <div className="text-xs text-gray-300 uppercase tracking-widest mt-1">
                                    Reps
                                  </div>
                                </div>
                                <div className="min-h-14 bg-white/5 ring-1 ring-white/15 rounded-xl py-2 px-1 flex flex-col justify-center">
                                  <div className="font-display text-4xl leading-none text-white whitespace-nowrap">
                                    {exercise.rest}
                                  </div>
                                  <div className="text-xs text-gray-300 uppercase tracking-widest mt-1">
                                    Descanso
                                  </div>
                                </div>
                              </div>
                              )}
                              {/* Workout logging, full card width so set inputs stay usable on phones */}
                              {!isPreview && (
                                <ExerciseLogSection
                                  exerciseId={exercise.exerciseId}
                                  setsCount={exercise.sets}
                                  log={workoutLog}
                                  onLogSet={logSet}
                                  gymMode={gymMode}
                                  defaultOpen={idx === currentExerciseIndex}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {currentWorkout.exercises.length === 0 && (
                        <div className="text-center py-8 text-gray-500">
                          No hay ejercicios asignados para este día.
                        </div>
                      )}

                      {!isPreview &&
                        selectedWorkoutDay === todayWorkout.dayIndex &&
                        currentWorkout.exercises.length > 0 && (
                          <WorkoutFinishBar
                            completedCount={
                              getLoggedExerciseIds(currentWorkout.exercises, workoutLog, todayKey).length
                            }
                            totalCount={currentWorkout.exercises.length}
                            completed={todayWorkout.dayProgress?.workoutCompleted ?? false}
                            onFinish={finishWorkout}
                            saving={isFinishing}
                            error={finishError}
                            gymMode={gymMode}
                          />
                        )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ALIMENTACION TAB */}
          {activeTab === "alimentacion" && isRetoPlan && (
            <RetoNutritionGuide name={profile?.full_name || planData.userName} />
          )}
          {activeTab === "alimentacion" && !isRetoPlan && (
            <div className="space-y-6">
              {/* Day Selector */}
              <div className="flex gap-2 overflow-x-auto pb-2">
                {mealPlan.map((day, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setSelectedMealDay(index)}
                    className={`flex-shrink-0 px-4 py-3 rounded-lg font-medium text-sm transition-all ${
                      selectedMealDay === index
                        ? "bg-accent-success text-black"
                        : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                    }`}
                  >
                    <div className="text-xs opacity-70">{DAYS_OF_WEEK[index]}</div>
                    <div className="font-semibold">Día {index + 1}</div>
                  </button>
                ))}
              </div>

              {/* Current Day Meal Plan */}
              {currentMealDay && (
                <div className="space-y-4">
                  {/* Daily Summary */}
                  <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-800">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <h3 className="text-lg font-bold text-white">{DAYS_OF_WEEK[selectedMealDay]} - Resumen Nutricional</h3>
                      <div className="flex gap-4">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-accent-success">{currentMealDay.totalCalories}</div>
                          <div className="text-xs text-gray-500">kcal</div>
                        </div>
                        <div className="text-center">
                          <div className="text-xl font-bold text-macro-protein">{currentMealDay.macros.protein}g</div>
                          <div className="text-xs text-gray-500">Proteina</div>
                        </div>
                        <div className="text-center">
                          <div className="text-xl font-bold text-macro-carbs">{currentMealDay.macros.carbs}g</div>
                          <div className="text-xs text-gray-500">Carbos</div>
                        </div>
                        <div className="text-center">
                          <div className="text-xl font-bold text-macro-fat">{currentMealDay.macros.fat}g</div>
                          <div className="text-xs text-gray-500">Grasas</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Meals */}
                  <div className="grid gap-4">
                    {currentMealDay.meals.map((meal, mealIdx) => (
                      <div key={mealIdx} className="bg-gray-900/50 rounded-xl border border-gray-800 overflow-hidden">
                        <div className="bg-gray-800/50 px-4 py-3 border-b border-gray-700 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-xl">
                              {meal.name === "Desayuno" ? "🌅" :
                               meal.name === "Almuerzo" ? "☀️" :
                               meal.name === "Cena" ? "🌙" : "🥤"}
                            </span>
                            <div>
                              <h4 className="font-semibold text-white">{meal.name}</h4>
                              <span className="text-xs text-gray-500">{meal.time}</span>
                            </div>
                          </div>
                          <div className="text-accent-success font-bold">{meal.calories} kcal</div>
                        </div>
                        <div className="p-4">
                          <div className="space-y-2">
                            {meal.foods.map((food, foodIdx) => (
                              <div key={foodIdx} className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0">
                                <div>
                                  <span className="text-white">{food.name}</span>
                                  <span className="text-gray-500 text-sm ml-2">({food.portion})</span>
                                </div>
                                <div className="flex gap-3 text-xs">
                                  <span className="text-gray-400">{food.calories} kcal</span>
                                  <span className="text-macro-protein">P:{food.protein}g</span>
                                  <span className="text-macro-carbs">C:{food.carbs}g</span>
                                  <span className="text-macro-fat">G:{food.fat}g</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {mealPlan.length === 0 && (
                <div className="bg-gray-900/50 rounded-xl p-8 border border-gray-800 text-center">
                  <p className="text-gray-500">
                    No se pudo generar el plan alimenticio. Asegurate de completar tus datos corporales.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* CALENDARIO TAB */}
          {activeTab === "calendario" && (
            <TrackingCalendar
              planId={plan.id}
              planData={calendarPlanData}
              workoutPlan={workoutPlan}
              planStartDate={plan.createdAt}
              daysRemaining={daysLeft}
              userId={user?.id}
            />
          )}
        </div>
      </div>
    </div>
  );
}
