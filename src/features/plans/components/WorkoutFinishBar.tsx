"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/features/shared/utils/reduced-motion";

/** How long the inline completion celebration stays visible. */
const CELEBRATION_MS = 2200;

/** 8 CSS particle offsets for the burst (reuses .celebrate-particle). */
const PARTICLE_OFFSETS = Array.from({ length: 8 }, (_, i) => {
  const angle = (i / 8) * Math.PI * 2;
  return {
    x: `${Math.round(Math.cos(angle) * 34)}px`,
    y: `${Math.round(Math.sin(angle) * 34)}px`,
  };
});

interface WorkoutFinishBarProps {
  completedCount: number;
  totalCount: number;
  /** Today's DayProgress.workoutCompleted. */
  completed: boolean;
  onFinish: () => void;
  saving?: boolean;
  error?: boolean;
  gymMode?: boolean;
}

/**
 * End-of-session bar for today's rutina day: "X de Y ejercicios" plus the
 * "Finalizar entreno" action. Celebrates (PR-celebration style) when the day
 * flips to completed while mounted, never on first render.
 */
export function WorkoutFinishBar({
  completedCount,
  totalCount,
  completed,
  onFinish,
  saving = false,
  error = false,
  gymMode = false,
}: WorkoutFinishBarProps) {
  const [celebrating, setCelebrating] = useState(false);
  const wasCompleted = useRef(completed);

  useEffect(() => {
    if (completed && !wasCompleted.current) {
      setCelebrating(true);
      const timer = setTimeout(() => setCelebrating(false), CELEBRATION_MS);
      wasCompleted.current = completed;
      return () => clearTimeout(timer);
    }
    wasCompleted.current = completed;
  }, [completed]);

  return (
    <div
      data-testid="workout-finish-bar"
      className="relative mt-6 space-y-3 rounded-xl border border-gray-800 bg-gray-900/50 p-4"
    >
      <p className="text-sm text-gray-400">
        Has completado {completedCount} de {totalCount} ejercicios
      </p>

      {completed ? (
        <div
          className="relative flex items-center justify-center gap-2 rounded-xl border border-accent-cyan/40 bg-accent-cyan/10 py-3 overflow-visible"
          aria-live="polite"
        >
          <span
            className={`font-display tracking-widest text-accent-cyan leading-none ${
              celebrating ? "celebrate-pop" : ""
            } ${gymMode ? "text-3xl" : "text-2xl"}`}
          >
            Entreno completado
          </span>
          {celebrating && !prefersReducedMotion() && (
            <span className="pointer-events-none absolute inset-0" aria-hidden="true">
              {PARTICLE_OFFSETS.map((offset, i) => (
                <span
                  key={i}
                  className="celebrate-particle"
                  style={{ "--burst-x": offset.x, "--burst-y": offset.y } as React.CSSProperties}
                />
              ))}
            </span>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={onFinish}
          disabled={saving}
          className={`w-full rounded-xl bg-accent-cyan font-bold text-black transition-all hover:shadow-lg hover:shadow-accent-cyan/50 disabled:opacity-60 ${
            gymMode ? "min-h-14 text-base" : "min-h-12 text-sm"
          }`}
        >
          Finalizar entreno
        </button>
      )}

      {error && (
        <p role="alert" className="text-sm text-gray-400">
          No se pudo guardar. Intenta de nuevo.
        </p>
      )}
    </div>
  );
}
