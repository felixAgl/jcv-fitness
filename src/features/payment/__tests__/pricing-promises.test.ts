/**
 * QA audit: pricing-page promises vs. what payment code actually charges.
 * Report: odd/qa/pricing-promises-audit.md
 *
 * Regression tests pin behaviour that is correct today. `it.fails` tests
 * state a promise the code does not keep yet (they pass while the promise is
 * broken and will start failing once it is delivered — then flip them to `it`).
 */
import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { SUBSCRIPTION_PLANS } from "@/features/subscription";
import { LANDING_STRINGS } from "@/features/landing/i18n";
import { JCV_PRODUCTS } from "../utils/mercado-pago";
import { JCV_PRODUCTS_COP } from "../utils/wompi";
import { CheckoutModal } from "../components";

vi.mock("../utils/mercado-pago", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../utils/mercado-pago")>();
  return { ...actual, loadMercadoPagoSDK: vi.fn().mockResolvedValue(undefined) };
});

const COPY_PRICES = { PLAN_BASICO: 499000, PLAN_PRO: 899000, PLAN_PREMIUM: 1499000 } as const;
const COPY_DISPLAY = { PLAN_BASICO: "$499.000", PLAN_PRO: "$899.000", PLAN_PREMIUM: "$1.499.000" } as const;
// Prices before 2026-12-18. A checkout opened before the deploy may be paid after it,
// so the worker must keep granting the matching plan for these amounts.
const LEGACY_PRICES = { PLAN_BASICO: [49900, 450000], PLAN_PRO: [89900, 1000000], PLAN_PREMIUM: [149900, 1800000] } as const;
const PLAN_IDS = ["PLAN_BASICO", "PLAN_PRO", "PLAN_PREMIUM"] as const;

const WORKER_SRC = readFileSync(
  resolve(process.cwd(), "cloudflare-worker/mercadopago-worker.js"),
  "utf8"
);

/** Parse `49900: { type: 'PLAN_BASICO', days: 40 }` rows of the worker PLAN_CONFIG (several amounts per plan). */
function workerPlanConfig(): Record<string, { amounts: number[]; days: number[] }> {
  const out: Record<string, { amounts: number[]; days: number[] }> = {};
  const re = /(\d+):\s*\{\s*type:\s*'(PLAN_[A-Z]+)',\s*days:\s*(\d+)\s*\}/g;
  for (const m of WORKER_SRC.matchAll(re)) {
    const row = (out[m[2]] ??= { amounts: [], days: [] });
    row.amounts.push(Number(m[1]));
    row.days.push(Number(m[3]));
  }
  return out;
}

/** Parse the worker PLAN_PRICES reverse map. */
function workerPlanPrices(): Record<string, number> {
  const block = WORKER_SRC.match(/const PLAN_PRICES = \{([\s\S]*?)\};/);
  const out: Record<string, number> = {};
  for (const m of (block?.[1] ?? "").matchAll(/(PLAN_[A-Z]+):\s*(\d+)/g)) {
    out[m[1]] = Number(m[2]);
  }
  return out;
}

describe("Pricing promises: prices match the copy everywhere", () => {
  it.each(PLAN_IDS)("%s pricing card shows the copy price", (id) => {
    const plan = SUBSCRIPTION_PLANS.find((p) => p.id === id)!;
    expect(plan.price).toBe(COPY_PRICES[id]);
    expect(plan.priceDisplay).toBe(COPY_DISPLAY[id]);
  });

  it("pricing card unit reads COP/mes", () => {
    expect(LANDING_STRINGS.es.pricing.perMonth).toBe("COP/mes");
  });

  it.each(PLAN_IDS)("%s Mercado Pago product price matches the pricing card", (id) => {
    expect(JCV_PRODUCTS[id].unitPrice).toBe(COPY_PRICES[id]);
    expect(JCV_PRODUCTS[id].currencyId).toBe("COP");
  });

  it.each(PLAN_IDS)("%s Wompi product amount (cents) matches the pricing card", (id) => {
    expect(JCV_PRODUCTS_COP[id].amountInCents).toBe(COPY_PRICES[id] * 100);
  });

  it.each(PLAN_IDS)("%s worker charges and recognises the copy price", (id) => {
    expect(workerPlanPrices()[id]).toBe(COPY_PRICES[id]);
    expect(workerPlanConfig()[id]?.amounts).toContain(COPY_PRICES[id]);
  });

  it.each(PLAN_IDS)("%s worker still grants the plan for its legacy price (checkouts opened before the change)", (id) => {
    for (const amount of LEGACY_PRICES[id]) expect(workerPlanConfig()[id]?.amounts).toContain(amount);
  });

  it("worker grants every paid plan 40 days of access", () => {
    const cfg = workerPlanConfig();
    expect(Object.keys(cfg).sort()).toEqual([...PLAN_IDS].sort());
    for (const id of PLAN_IDS) expect(new Set(cfg[id].days)).toEqual(new Set([40]));
  });

  it("worker pins currency to COP", () => {
    expect(WORKER_SRC).toMatch(/const PLAN_CURRENCY = 'COP';/);
  });
});

describe("Pricing promises: card copy is what the owner published", () => {
  const es = LANDING_STRINGS.es;

  it("Basico lists exactly its four promises", () => {
    expect(es.pricing.planFeatures.PLAN_BASICO).toEqual([
      "Plan de alimentacion personalizado",
      "Rutina gimnasio + casa con videos",
      "Acceso a la app",
      "Soporte por email",
    ]);
  });

  it("Pro lists exactly its five promises and is marked Mas popular", () => {
    expect(es.pricing.planFeatures.PLAN_PRO).toEqual([
      "Todo lo del plan Basico",
      "Coaching 1 a 1 con Juan Camilo por WhatsApp cada semana",
      "Revision de tu tecnica por video",
      "Ajustes de tu plan cada mes",
      "Soporte prioritario",
    ]);
    expect(es.pricing.popularBadge).toBe("Mas popular");
    expect(SUBSCRIPTION_PLANS.filter((p) => p.popular).map((p) => p.id)).toEqual(["PLAN_PRO"]);
  });

  it("Elite lists exactly its four promises", () => {
    expect(es.pricing.planNames.PLAN_PREMIUM).toBe("Elite");
    expect(es.pricing.planFeatures.PLAN_PREMIUM).toEqual([
      "Todo lo del plan Pro",
      "Sesiones presenciales con Juan Camilo",
      "Prioridad en la agenda",
      "Acceso a comunidad VIP",
    ]);
  });

  it("every card carries the guarantee, secure-payment line and WhatsApp prompt", () => {
    expect(LANDING_STRINGS.es.guarantee.text).toBe(
      "Si no ves resultados en 40 dias, rehacemos tu plan gratis"
    );
    expect(es.pricing.securePayment).toBe("Pago seguro con Mercado Pago o Wompi");
    expect(es.pricing.whatsappAsk).toBe("Tienes dudas? Escribeme por WhatsApp");
  });

  it("checkout product descriptions repeat the card promises (MP and Wompi agree)", () => {
    for (const id of PLAN_IDS) {
      expect(JCV_PRODUCTS[id].description).toBe(JCV_PRODUCTS_COP[id].description);
      expect(JCV_PRODUCTS[id].description).toBe(es.pricing.planFeatures[id].join(" + "));
    }
  });
});

describe("Pricing promises: payment methods", () => {
  it("checkout offers Mercado Pago", () => {
    render(createElement(CheckoutModal, { isOpen: true, onClose: () => {}, selectedPlan: "PLAN_PRO" }));
    expect(screen.getByText("Pagar con Mercado Pago")).toBeInTheDocument();
  });

  // Promise: "Pago seguro con Mercado Pago o Wompi"
  // The Wompi button is commented out in CheckoutModal.tsx (TODO block).
  it.fails('"Pago seguro con Mercado Pago o Wompi": checkout offers a Wompi button', () => {
    render(createElement(CheckoutModal, { isOpen: true, onClose: () => {}, selectedPlan: "PLAN_PRO" }));
    expect(screen.getByText("Pagar con Wompi")).toBeInTheDocument();
  });

  // Even with the button back, no server-side code turns a Wompi payment into
  // a subscription: the only webhook worker is Mercado Pago's.
  it.fails('"Pago seguro con Mercado Pago o Wompi": a server webhook grants access for Wompi payments', () => {
    expect(WORKER_SRC.toLowerCase()).toContain("wompi");
  });
});

describe("Pricing promises: legacy prices are honored only for old checkouts", () => {
  it("grants the plan for an old price paid on a checkout created before the cutoff", async () => {
    const { planForPayment } = await import("../../../../cloudflare-worker/mercadopago-worker.js");
    expect(planForPayment({ transaction_amount: 149900, date_created: "2026-12-20T10:00:00.000-04:00" })?.type).toBe("PLAN_PREMIUM");
  });
  it("rejects an old price on a payment created after the cutoff, or with no date", async () => {
    const { planForPayment } = await import("../../../../cloudflare-worker/mercadopago-worker.js");
    expect(planForPayment({ transaction_amount: 149900, date_created: "2026-12-26T10:00:00.000-04:00" })).toBeNull();
    expect(planForPayment({ transaction_amount: 49900 })).toBeNull();
  });
  it("always grants the plan for a current price", async () => {
    const { planForPayment } = await import("../../../../cloudflare-worker/mercadopago-worker.js");
    expect(planForPayment({ transaction_amount: 899000, date_created: "2027-03-01T10:00:00.000-05:00" })?.type).toBe("PLAN_PRO");
    expect(planForPayment({ transaction_amount: 1000000, date_created: "2027-03-01T10:00:00.000-05:00" })).toBeNull();
    expect(planForPayment({ transaction_amount: 123 })).toBeNull();
  });
});
