"use client";

import Link from "next/link";
import { useSubscription } from "@/features/subscription";
import { RETO_NAME, RETO_TOTAL_DAYS, isRetoSubscription, retoStatus } from "./reto";

export function RetoCard({ now }: { now?: Date }) {
  const { phase, day, daysLeft } = retoStatus(now);

  return (
    <div className="rounded-xl border border-accent-cyan/40 bg-accent-cyan/10 p-6">
      <p className="text-xs font-bold uppercase tracking-widest text-accent-cyan">{RETO_NAME}</p>
      {phase === "before" && (
        <p className="mt-2 text-white">
          Arrancamos el <strong>17 de diciembre</strong>. Arma tu plan desde ya y toma tus fotos iniciales.
        </p>
      )}
      {(phase === "running" || phase === "ending") && (
        <p className="mt-2 text-white">
          Día <strong>{day}</strong> de {RETO_TOTAL_DAYS} · te quedan <strong>{daysLeft}</strong> {daysLeft === 1 ? "día" : "días"}, hoy incluido.
        </p>
      )}
      {phase === "ended" && <p className="mt-2 text-white">¡Terminaste el reto! Toma tus fotos finales.</p>}

      {(phase === "ending" || phase === "ended") && (
        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="text-gray-300 text-sm">No pierdas lo que lograste: sigue con tu plan cada mes.</p>
          <Link
            href="/pricing"
            className="rounded-lg bg-accent-cyan px-5 py-3 text-center font-bold text-black transition-all hover:shadow-lg hover:shadow-accent-cyan/50"
          >
            Seguir con JCV
          </Link>
        </div>
      )}
    </div>
  );
}

/** Shows the challenge card only to users whose active subscription comes from the challenge. */
export function RetoDashboardCard() {
  const { subscription } = useSubscription();
  return isRetoSubscription(subscription) ? <RetoCard /> : null;
}
