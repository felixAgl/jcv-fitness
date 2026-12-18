import type { Tables } from "@/lib/supabase/database.types";

export type Subscription = Tables<"subscriptions">;
export type Profile = Tables<"profiles">;
export type WizardData = Tables<"wizard_data">;
export type PlanDownload = Tables<"plan_downloads">;

export type PlanType = "PLAN_BASICO" | "PLAN_PRO" | "PLAN_PREMIUM";
export type SubscriptionStatus = "active" | "expired" | "cancelled";
export type PaymentProvider = "mercadopago" | "wompi";

export interface SubscriptionPlan {
  id: PlanType;
  name: string;
  durationMonths: number;
  price: number;
  priceDisplay: string;
  /** Fixed USD reference for international buyers; checkout still charges COP. */
  priceUsdDisplay: string;
  features: string[];
  popular?: boolean;
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: "PLAN_BASICO",
    name: "Basico",
    durationMonths: 1,
    price: 499000,
    priceDisplay: "$499.000",
    priceUsdDisplay: "US$125",
    features: [
      "Plan de alimentacion personalizado",
      "Rutina gimnasio + casa con videos",
      "Acceso a la app",
      "Soporte por email",
    ],
  },
  {
    id: "PLAN_PRO",
    name: "Pro",
    durationMonths: 1,
    price: 899000,
    priceDisplay: "$899.000",
    priceUsdDisplay: "US$225",
    features: [
      "Todo lo del plan Basico",
      "Coaching 1 a 1 con Juan Camilo por WhatsApp cada semana",
      "Revision de tu tecnica por video",
      "Ajustes de tu plan cada mes",
      "Soporte prioritario",
    ],
    popular: true,
  },
  {
    id: "PLAN_PREMIUM",
    name: "Elite",
    durationMonths: 1,
    price: 1499000,
    priceDisplay: "$1.499.000",
    priceUsdDisplay: "US$375",
    features: [
      "Todo lo del plan Pro",
      "Sesiones presenciales con Juan Camilo",
      "Prioridad en la agenda",
      "Acceso a comunidad VIP",
    ],
  },
];

export function getPlanDuration(planType: PlanType): number {
  const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planType);
  return plan?.durationMonths || 1;
}
