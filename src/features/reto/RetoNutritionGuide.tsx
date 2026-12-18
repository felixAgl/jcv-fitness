"use client";

import { useState, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import { RETO_NUTRITION_WEEKS, currentRetoWeekIndex } from "./retoNutrition";
import { retoStatus } from "./reto";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="bg-gray-900/50 rounded-xl p-5 border border-gray-800">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-accent-cyan mb-3">{title}</h3>
      {children}
    </section>
  );
}

function List({ items, ok = true }: { items: string[]; ok?: boolean }) {
  const Icon = ok ? Check : X;
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className="flex gap-2 text-gray-300 text-sm leading-relaxed">
          <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${ok ? "text-accent-success" : "text-red-400"}`} aria-hidden />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** The Reto 60 Pro Max nutrition guide, shown in the "Comidas" tab of the V.I.P ONE plan. */
export function RetoNutritionGuide({ name }: { name?: string | null }) {
  const [weekIndex, setWeekIndex] = useState(() => currentRetoWeekIndex(retoStatus().day));
  const N = RETO_NUTRITION_WEEKS[weekIndex];
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Semana del plan" className="flex gap-2">
        {RETO_NUTRITION_WEEKS.map((w, i) => (
          <button
            key={w.week}
            type="button"
            role="tab"
            aria-selected={i === weekIndex}
            onClick={() => setWeekIndex(i)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              i === weekIndex ? "bg-accent-cyan text-black" : "bg-gray-800 text-gray-400 hover:bg-gray-700"
            }`}
          >
            {w.week}
          </button>
        ))}
      </div>
      <header className="bg-gray-900/50 rounded-xl p-5 border border-accent-cyan/30">
        <h2 className="text-xl md:text-2xl font-bold text-white">{N.title}</h2>
        <p className="text-accent-cyan font-medium">{N.subtitle}</p>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-gray-500">Nombre</dt>
            <dd className="text-white">{name || "—"}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Semana</dt>
            <dd className="text-white">{N.week}</dd>
          </div>
        </dl>
      </header>

      <Section title="Reglas de la semana">
        <List items={N.rules} />
      </Section>

      <Section title="Tus comidas del día">
        <ol className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          {N.meals.map((meal) => (
            <li key={meal.name} className="rounded-lg bg-gray-800/60 px-3 py-2 text-center">
              <p className="text-xs text-gray-400">{meal.name}</p>
              <p className="text-white font-semibold">{meal.combo}</p>
            </li>
          ))}
        </ol>
        <p className="text-gray-500 text-xs mt-3">P = proteína · CH = carbohidrato · G = grasa. Elige cualquier alimento de cada grupo.</p>
      </Section>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {N.macros.map((group) => (
          <Section key={group.code} title={`${group.title} (${group.code})`}>
            <table className="w-full text-sm">
              <tbody>
                {group.portions.map((p) => (
                  <tr key={p.food} className="border-b border-gray-800 last:border-0 align-top">
                    <th scope="row" className="py-2 pr-2 text-left font-medium text-gray-300">{p.food}</th>
                    <td className="py-2 text-right text-white">{p.amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Section title="Bebidas permitidas">
          <List items={N.drinksAllowed} />
        </Section>
        <Section title="No permitido">
          <List items={N.drinksForbidden} ok={false} />
        </Section>
      </div>

      <Section title="Salvavidas (máximo 1 porción al día de la que elijas)">
        <List items={N.lifesavers} />
      </Section>

      <Section title="Consejos">
        <List items={N.tips} />
        <p className="text-gray-300 text-sm mt-3">
          <span className="text-white font-medium">Condimentos naturales: </span>
          {N.seasonings}
        </p>
        <p className="text-gray-300 text-sm mt-2">
          <span className="text-white font-medium">Aceites para cocinar: </span>
          {N.oils.join(", ")}
        </p>
      </Section>

      <div className="grid gap-4 md:grid-cols-2">
        {N.fasting && (
          <Section title="En ayunas">
            <p className="text-gray-300 text-sm leading-relaxed">{N.fasting}</p>
          </Section>
        )}
        {N.afterMeal1 && (
          <Section title="Después de la comida 1">
            <p className="text-gray-300 text-sm leading-relaxed">{N.afterMeal1}</p>
          </Section>
        )}
        <Section title="Suplementación">
          <p className="text-gray-300 text-sm leading-relaxed">{N.supplements}</p>
        </Section>
      </div>

      <Section title="Fecha de chequeo">
        <p className="text-white text-sm mb-2">{N.checkDate ?? "Juan Camilo te confirma la fecha por WhatsApp."}</p>
        <p className="text-gray-300 text-sm mb-2">{N.checkIn.how}</p>
        <List items={N.checkIn.measures} />
      </Section>
    </div>
  );
}
