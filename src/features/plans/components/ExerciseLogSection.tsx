"use client";

import { formatSessionDate, localDateKey } from "../services/streak";
import { useMemo, useRef, useState } from "react";
import { ClipboardList } from "lucide-react";
import { track } from "@/features/shared/analytics/track";
import { prefersReducedMotion } from "@/features/shared/utils/reduced-motion";
import {
  getLastSessionFor,
  nextSetType,
  resolveSetValues,
  type PRResult,
  type SetDraft,
} from "../services/workout-log";
import type { LoggedSet, SetType } from "../types";

interface ExerciseLogSectionProps {
  exerciseId: string;
  /** Planned sets for the exercise; one input row per set. */
  setsCount: number;
  /** Full workout log (all exercises) — the section filters what it needs. */
  log: LoggedSet[];
  /** Optimistic log + PR detection, provided by useWorkoutLog. */
  onLogSet: (set: LoggedSet) => PRResult;
  gymMode: boolean;
  /** Start with the set table open (the exercise the user is on). */
  defaultOpen?: boolean;
}

/** How long the inline PR celebration stays visible. */
const PR_CELEBRATION_MS = 2200;

/** 8 CSS particle offsets for the PR burst (reuses .celebrate-particle). */
const PR_PARTICLE_OFFSETS = Array.from({ length: 8 }, (_, i) => {
  const angle = (i / 8) * Math.PI * 2;
  return {
    x: `${Math.round(Math.cos(angle) * 34)}px`,
    y: `${Math.round(Math.sin(angle) * 34)}px`,
  };
});

function formatKg(weightKg: number): string {
  return `${Math.round(weightKg * 10) / 10}kg`;
}

/**
 * Expandable "Registrar" section on each rutina exercise card: a per-set table
 * (SERIE | KG | REPS | RIR), one row per planned set, a per-set check that logs
 * the row and a "Marcar todo" action for the remaining sets (optimistic;
 * persist is debounced upstream in useWorkoutLog). The serie cell toggles the
 * set type normal -> drop (D) -> fail (F). Placeholders show the previous
 * session ("ultima vez: 10 x 40kg"). A new PR triggers an inline Bebas-cyan
 * celebration with a small particle burst (TrackingCalendar pattern) and a
 * pr_detected analytics beacon.
 */
export function ExerciseLogSection({
  exerciseId,
  setsCount,
  log,
  onLogSet,
  gymMode,
  defaultOpen = false,
}: ExerciseLogSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [pr, setPr] = useState<PRResult | null>(null);
  const prTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Draft input values keyed by setIndex, kept as strings for free typing.
  const [drafts, setDrafts] = useState<Record<number, SetDraft>>({});
  const [savedFlash, setSavedFlash] = useState<number | null>(null);

  const today = useMemo(() => localDateKey(), []);

  const todaySets = useMemo(() => {
    const byIndex = new Map<number, LoggedSet>();
    for (const entry of log) {
      if (entry.exerciseId === exerciseId && entry.date === today) {
        byIndex.set(entry.setIndex, entry);
      }
    }
    return byIndex;
  }, [log, exerciseId, today]);

  const lastSession = useMemo(
    () => getLastSessionFor(log, exerciseId, today),
    [log, exerciseId, today]
  );

  const lastSetFor = (setIndex: number): LoggedSet | undefined => {
    if (!lastSession) return undefined;
    return (
      lastSession.sets.find((entry) => entry.setIndex === setIndex) ??
      lastSession.sets[lastSession.sets.length - 1]
    );
  };

  const draftFor = (setIndex: number): SetDraft =>
    drafts[setIndex] ?? { reps: "", weight: "", rir: "" };

  const updateDraft = (setIndex: number, field: "reps" | "weight" | "rir", value: string) => {
    setDrafts((current) => ({
      ...current,
      [setIndex]: { ...draftFor(setIndex), [field]: value },
    }));
  };

  const effectiveType = (setIndex: number): SetType =>
    drafts[setIndex]?.setType ?? todaySets.get(setIndex)?.setType ?? "normal";

  const cycleType = (setIndex: number) => {
    const next = nextSetType(effectiveType(setIndex));
    setDrafts((current) => ({
      ...current,
      [setIndex]: { ...draftFor(setIndex), setType: next },
    }));
  };

  const showPR = (result: PRResult, exerciseWeight: number) => {
    track("pr_detected", exerciseWeight, exerciseId);
    if (prTimer.current) clearTimeout(prTimer.current);
    setPr(result);
    prTimer.current = setTimeout(() => setPr(null), PR_CELEBRATION_MS);
    if (!prefersReducedMotion() && typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([40, 60, 40]);
    }
  };

  /** Log one row; `fallback` lets "Marcar todo" reuse another set's values. */
  const logRow = (setIndex: number, fallback?: LoggedSet): PRResult | null => {
    const values = resolveSetValues(
      { ...draftFor(setIndex), setType: effectiveType(setIndex) },
      todaySets.get(setIndex),
      fallback
    );
    if (!values) return null;
    return onLogSet({ date: today, exerciseId, setIndex, ...values });
  };

  const flashSaved = (setIndex: number) => {
    setSavedFlash(setIndex);
    setTimeout(() => setSavedFlash((current) => (current === setIndex ? null : current)), 1200);
  };

  const handleSave = (setIndex: number) => {
    const result = logRow(setIndex);
    if (!result) return;
    flashSaved(setIndex);
    if (result.isPR) showPR(result, result.weightKg);
  };

  const handleMarkAll = () => {
    let best: PRResult | null = null;
    // First session of an exercise has no history: repeat today's last logged set.
    const lastToday = [...todaySets.values()].sort((x, y) => y.setIndex - x.setIndex)[0];
    for (let setIndex = 0; setIndex < setsCount; setIndex++) {
      if (todaySets.has(setIndex)) continue;
      const result = logRow(setIndex, lastSetFor(setIndex) ?? lastToday);
      if (result?.isPR && (!best || result.weightKg > best.weightKg)) best = result;
    }
    if (best) showPR(best, best.weightKg);
  };

  const remainingCount = setsCount - todaySets.size;

  // 56px targets in gym mode (min-h-14), regular 44px otherwise.
  const controlHeight = gymMode ? "min-h-14 text-lg" : "min-h-11 text-sm";

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={`inline-flex items-center gap-2 rounded-lg font-semibold transition-all ${
          gymMode ? "min-h-14 px-5 text-base" : "min-h-11 px-4 text-sm"
        } ${
          open
            ? "bg-accent-cyan/20 text-accent-cyan ring-1 ring-accent-cyan/50"
            : "bg-white/5 text-gray-300 ring-1 ring-white/10 hover:text-white hover:ring-accent-cyan/40"
        }`}
      >
        <ClipboardList className={gymMode ? "w-5 h-5" : "w-4 h-4"} aria-hidden="true" />
        Registrar
        {todaySets.size > 0 && (
          <span className="text-xs font-normal opacity-80">
            {todaySets.size}/{setsCount}
          </span>
        )}
      </button>

      {open && (
        <div className="relative mt-3 space-y-2" data-testid="exercise-log-section">
          {/* Inline PR celebration: Bebas cyan + small burst */}
          {pr && (
            <div
              data-testid="pr-celebration"
              className="relative flex items-center justify-center gap-2 py-2 rounded-xl bg-accent-cyan/10 border border-accent-cyan/40 overflow-visible"
              aria-live="polite"
            >
              <span className="celebrate-pop font-display text-3xl tracking-widest text-accent-cyan leading-none">
                PR! {formatKg(pr.weightKg)}
              </span>
              {!prefersReducedMotion() && (
                <span className="pointer-events-none absolute inset-0" aria-hidden="true">
                  {PR_PARTICLE_OFFSETS.map((offset, i) => (
                    <span
                      key={i}
                      className="celebrate-particle"
                      style={{ "--burst-x": offset.x, "--burst-y": offset.y } as React.CSSProperties}
                    />
                  ))}
                </span>
              )}
            </div>
          )}

          {/* Table header */}
          <div
            className="flex items-center gap-2 px-2 text-[10px] font-semibold tracking-widest text-gray-500"
            aria-hidden="true"
          >
            <span className={`shrink-0 text-center ${gymMode ? "w-10" : "w-8"}`}>SERIE</span>
            <span className="flex-1 grow-[2] text-center">KG</span>
            <span className="flex-1 text-center">REPS</span>
            <span className="flex-1 text-center">RIR</span>
            <span className={`shrink-0 ${gymMode ? "w-14" : "w-11"}`} />
          </div>

          {Array.from({ length: setsCount }, (_, setIndex) => {
            const saved = todaySets.get(setIndex);
            const last = lastSetFor(setIndex);
            const draft = draftFor(setIndex);
            const type = effectiveType(setIndex);
            // 16px text: iOS Safari zooms the page on focus below that, and it still fits "12.5" in a narrow column.
            const inputClass = `w-0 flex-1 rounded-lg bg-black/40 border border-gray-700 px-1 text-white text-center placeholder:text-gray-600 placeholder:text-xs focus:border-accent-cyan focus:outline-none ${gymMode ? "min-h-14" : "min-h-11"} text-base`;
            return (
              <div
                key={setIndex}
                data-testid={`set-row-${setIndex}`}
                className={`flex items-center gap-2 rounded-xl p-2 ${
                  saved ? "bg-accent-cyan/5 ring-1 ring-accent-cyan/30" : "bg-white/5 ring-1 ring-white/10"
                }`}
              >
                <button
                  type="button"
                  onClick={() => cycleType(setIndex)}
                  aria-label={`Tipo serie ${setIndex + 1}: ${
                    type === "drop" ? "drop" : type === "fail" ? "fallo" : "normal"
                  }`}
                  className={`font-display shrink-0 text-center rounded-lg ${controlHeight} ${
                    gymMode ? "w-10 text-2xl" : "w-8 text-lg"
                  } ${type === "normal" ? "text-accent-cyan" : "bg-accent-cyan/20 text-accent-cyan ring-1 ring-accent-cyan/50"}`}
                >
                  {type === "drop" ? "D" : type === "fail" ? "F" : setIndex + 1}
                </button>
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label={`Peso serie ${setIndex + 1}`}
                  placeholder={saved ? formatKg(saved.weightKg) : last ? formatKg(last.weightKg) : "kg"}
                  value={draft.weight}
                  onChange={(e) => updateDraft(setIndex, "weight", e.target.value)}
                  // Wider than reps/RIR: weights like "112.5" are the longest value in the row.
                  className={`${inputClass} grow-[2]`}
                />
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  aria-label={`Reps serie ${setIndex + 1}`}
                  placeholder={saved ? String(saved.reps) : last ? String(last.reps) : "reps"}
                  value={draft.reps}
                  onChange={(e) => updateDraft(setIndex, "reps", e.target.value)}
                  className={inputClass}
                />
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-5]"
                  maxLength={1}
                  aria-label={`RIR serie ${setIndex + 1}`}
                  placeholder={
                    saved?.rir !== undefined ? String(saved.rir) : last?.rir !== undefined ? String(last.rir) : "RIR"
                  }
                  value={draft.rir}
                  onChange={(e) => updateDraft(setIndex, "rir", e.target.value)}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => handleSave(setIndex)}
                  aria-label={`Guardar serie ${setIndex + 1}`}
                  className={`shrink-0 rounded-lg font-bold transition-all ${controlHeight} ${
                    gymMode ? "w-14" : "w-11"
                  } ${
                    savedFlash === setIndex
                      ? "bg-accent-success text-black"
                      : saved
                        ? "bg-accent-cyan/20 text-accent-cyan hover:bg-accent-cyan/30"
                        : "bg-accent-cyan text-black hover:shadow-lg hover:shadow-accent-cyan/40"
                  }`}
                >
                  ✓
                </button>
              </div>
            );
          })}

          {remainingCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAll}
              className={`w-full rounded-lg font-semibold bg-white/5 text-accent-cyan ring-1 ring-accent-cyan/40 hover:bg-accent-cyan/10 transition-all ${controlHeight}`}
            >
              Marcar todo
            </button>
          )}

          {lastSession && (
            <p className="text-xs text-gray-500">
              Última vez ({formatSessionDate(lastSession.date)}):{" "}
              {lastSession.sets
                .map(
                  (entry) =>
                    `${entry.reps} x ${formatKg(entry.weightKg)}${entry.rir !== undefined ? ` @${entry.rir}` : ""}`
                )
                .join(" · ")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
