"use client";

import { CheckCircle2, ChevronRight, Moon } from "lucide-react";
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

export function TodayWorkoutCard({ day, weekdayLabel, completed, onOpen }: TodayWorkoutCardProps) {
  if (!day) return null;

  if (day.restDay) {
    return (
      <div
        data-testid="today-workout-card"
        data-state="rest"
        className="flex items-center gap-3 rounded-xl border border-gray-800 bg-gray-900/50 p-4"
      >
        <Moon className="h-5 w-5 text-gray-400" aria-hidden="true" />
        <div>
          <div className="text-xs uppercase tracking-wide text-gray-400">Entreno de hoy</div>
          <div className="font-medium text-gray-300">Hoy toca descanso</div>
        </div>
      </div>
    );
  }

  const muscles = day.muscleGroups.join(" · ");

  const body = (
    <>
      <div className="min-w-0 flex-1 text-left">
        <div className="text-xs uppercase tracking-wide text-gray-400">
          Entreno de hoy{weekdayLabel ? ` · ${weekdayLabel}` : ""}
        </div>
        <div className="mt-1 truncate text-lg font-bold text-white">{day.name}</div>
        {muscles && (
          <div data-testid="today-muscles" className="mt-0.5 text-sm capitalize text-gray-400">
            {muscles}
          </div>
        )}
      </div>
      {completed ? (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-700 bg-gray-800 px-3 py-1.5 text-sm font-semibold text-accent-cyan">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Completado
        </span>
      ) : (
        <ChevronRight className="h-6 w-6 text-accent-cyan" aria-hidden="true" />
      )}
    </>
  );

  if (completed) {
    return (
      <div
        data-testid="today-workout-card"
        data-state="completed"
        className="flex items-center gap-4 rounded-xl border border-gray-800 bg-gray-900/50 p-5"
      >
        {body}
      </div>
    );
  }

  return (
    <button
      type="button"
      data-testid="today-workout-card"
      data-state="pending"
      onClick={onOpen}
      className="flex w-full items-center gap-4 rounded-xl border border-accent-cyan/30 bg-accent-cyan/10 p-5 transition-all hover:border-accent-cyan/60"
    >
      {body}
    </button>
  );
}
