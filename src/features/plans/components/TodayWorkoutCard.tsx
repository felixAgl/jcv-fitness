"use client";

import { ArrowRight, CheckCircle2, Moon } from "lucide-react";
import type { WorkoutDay } from "@/features/wizard/types";

interface TodayWorkoutCardProps {
  /** Today's day from the weekly template; null renders nothing. */
  day: WorkoutDay | null;
  /** Optional weekday label (e.g. "Lunes") shown above the title. */
  weekdayLabel?: string;
  /** DayProgress.workoutCompleted for today. */
  completed: boolean;
  /** Opens today's routine (the parent switches to the rutina tab). */
  onOpen: () => void;
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-display text-3xl leading-none text-white">{value}</span>
      <span className="text-xs text-gray-400">{label}</span>
    </div>
  );
}

export function TodayWorkoutCard({ day, weekdayLabel, completed, onOpen }: TodayWorkoutCardProps) {
  if (!day) return null;

  if (day.restDay) {
    return (
      <div
        data-testid="today-workout-card"
        data-state="rest"
        className="flex items-center gap-3 rounded-2xl border border-gray-800 bg-gray-900/50 p-5"
      >
        <Moon className="h-5 w-5 text-gray-400" aria-hidden="true" />
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-gray-400">Entreno de hoy</div>
          <div className="font-medium text-gray-300">Hoy toca descanso</div>
        </div>
      </div>
    );
  }

  const muscles = day.muscleGroups.join(" · ");
  const totalSets = day.exercises.reduce((sum, exercise) => sum + exercise.sets, 0);

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-bold uppercase tracking-widest text-accent-cyan">
            Entreno de hoy{weekdayLabel ? ` · ${weekdayLabel}` : ""}
          </div>
          <div className="mt-1.5 font-display text-4xl leading-none tracking-wide text-white">{day.name}</div>
          {muscles && (
            <div data-testid="today-muscles" className="mt-1.5 text-sm capitalize text-gray-300">
              {muscles}
            </div>
          )}
        </div>
        {completed && (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gray-700 bg-gray-800 px-3 py-1.5 text-sm font-semibold text-accent-cyan">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Completado
          </span>
        )}
      </div>

      <div data-testid="today-stats" className="grid grid-cols-3 gap-2">
        <Stat value={day.exercises.length} label="ejercicios" />
        <Stat value={totalSets} label="series" />
        {day.duration > 0 && <Stat value={`${day.duration} min`} label="estimado" />}
      </div>

      {!completed && (
        <span className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-accent-cyan text-base font-bold text-black">
          Empezar entreno
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </span>
      )}
    </>
  );

  const shell = "flex w-full flex-col gap-4 rounded-2xl border bg-gray-900/50 p-5 text-left";

  if (completed) {
    return (
      <div data-testid="today-workout-card" data-state="completed" className={`${shell} border-gray-800`}>
        {body}
      </div>
    );
  }

  // The whole card is the tap target; the cyan bar is its visible call to action.
  return (
    <button
      type="button"
      data-testid="today-workout-card"
      data-state="pending"
      onClick={onOpen}
      className={`${shell} border-accent-cyan/40 transition-colors hover:border-accent-cyan`}
    >
      {body}
    </button>
  );
}
