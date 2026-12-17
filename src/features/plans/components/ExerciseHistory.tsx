"use client";

import { formatSessionDate } from "../services/streak";
import { getExerciseHistory } from "../services/workout-log";
import type { LoggedSet } from "../types";

interface ExerciseHistoryProps {
  workoutLog: LoggedSet[];
  exerciseId: string;
}

/** "Historial": past sessions of one exercise with volume and estimated 1RM. */
export function ExerciseHistory({ workoutLog, exerciseId }: ExerciseHistoryProps) {
  const sessions = getExerciseHistory(workoutLog, exerciseId);

  return (
    <section data-testid="exercise-history">
      <h3 className="text-white font-semibold text-sm mb-2">Historial</h3>
      {sessions.length === 0 ? (
        <p className="text-xs text-gray-500">Sin historial todavía.</p>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => (
            <div
              key={session.date}
              data-testid="history-session"
              className="bg-white/5 ring-1 ring-white/10 rounded-xl p-3"
            >
              <div className="text-xs font-semibold text-accent-cyan mb-2">{formatSessionDate(session.date)}</div>
              <table className="w-full text-xs text-center">
                <thead>
                  <tr className="text-[10px] text-gray-500 uppercase tracking-widest">
                    <th className="font-normal">Serie</th>
                    <th className="font-normal">Kg</th>
                    <th className="font-normal">Reps</th>
                    <th className="font-normal">RIR</th>
                  </tr>
                </thead>
                <tbody className="text-gray-300">
                  {session.sets.map((s) => (
                    <tr key={s.setIndex}>
                      <td className="py-0.5">
                        {s.setType === "drop" || s.setType === "fail" ? (
                          <span className="inline-block min-w-5 rounded bg-accent-cyan/20 text-accent-cyan ring-1 ring-accent-cyan/50 font-semibold">
                            {s.setType === "drop" ? "D" : "F"}
                          </span>
                        ) : (
                          s.setIndex + 1
                        )}
                      </td>
                      <td>{s.weightKg}</td>
                      <td>{s.reps}</td>
                      <td>{s.rir ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex justify-between mt-2 text-xs text-gray-400">
                <span>
                  Volumen: <span className="text-white">{session.volume} kg</span>
                </span>
                <span>
                  Estimación de 1RM: <span className="text-accent-cyan">{session.estimated1RM} kg</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
