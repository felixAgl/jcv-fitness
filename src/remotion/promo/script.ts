/**
 * JCV Fitness promo: one story, two frames (1920x1080 web hero, 1080x1920
 * Instagram Stories / web vertical). Pain first, then the plan, prices, CTA.
 *
 * Footage is NOT in the repo. Render with `--public-dir <assets>` where:
 *   <assets>/plates/<reel>_<shot>.mp4  1080x1920 proxies of the graded 4K
 *     plates in ~/Movies/jcv-pecho/<reel>/plates/<shot>.mov, made with:
 *     ffmpeg -i sNN.mov -vf scale=1080:1920:flags=lanczos,format=yuv420p \
 *       -c:v libx264 -crf 14 -g 15 -an r1_sNN.mp4
 *     (r1 = r1-pecho-sin-excusas, r2 = r2-3-ejercicios,
 *      r3 = r3-aperturas-bien, r4 = r4-vienes-manana-loop)
 *   <assets>/fonts/Anton-Regular.ttf, DMSans-Bold.ttf, DMSans-Regular.ttf
 *
 * Copy rules: only real features, no invented numbers or testimonials.
 * Prices come from SUBSCRIPTION_PLANS at render time; re-render after any
 * price change so the video never drifts from checkout.
 */
import { SUBSCRIPTION_PLANS, type PlanType } from "../../features/subscription/types";

export const FPS = 30;

export interface Shot {
  /** Proxy file name under plates/, without extension. */
  src: string;
  from: number;
  dur: number;
  /** Face center as a fraction of the 1920px plate height. */
  faceY: number;
  /** Frame of the plate to start from. */
  trim?: number;
  /** Hold the last played frame this many extra frames. */
  freeze?: number;
  /** Dim the shot (price card background). */
  dim?: boolean;
}

// Every plate is the same athlete: Juan Camilo (red Nike shirt). Plates that
// repeat a segment across reels (r1_s14 = r2_s19 = r4_s01, r1_s13 = r2_s18)
// are used once.
export const SHOTS: Shot[] = [
  // Hook: exhausted, hands on head.
  { src: "r3_s06", from: 0, dur: 60, faceY: 0.2 },
  { src: "r1_s11", from: 60, dur: 30, faceY: 0.42 },
  // Pain beats, 120 BPM cuts (15 f).
  { src: "r2_s14", from: 90, dur: 30, faceY: 0.6 },
  { src: "r2_s03", from: 120, dur: 15, faceY: 0.56 },
  { src: "r2_s04", from: 135, dur: 15, faceY: 0.42 },
  { src: "r1_s04", from: 150, dur: 30, faceY: 0.42 },
  { src: "r4_s03", from: 180, dur: 15, faceY: 0.42 },
  { src: "r4_s09", from: 195, dur: 15, faceY: 0.42 },
  // Turn.
  { src: "r4_s11", from: 210, dur: 45, faceY: 0.4 },
  { src: "r4_s01", from: 255, dur: 45, faceY: 0.16 },
  // Solution.
  { src: "r2_s05", from: 300, dur: 60, faceY: 0.55 },
  { src: "r2_s16", from: 360, dur: 30, faceY: 0.32 },
  { src: "r2_s17", from: 390, dur: 30, faceY: 0.38 },
  { src: "r2_s08", from: 420, dur: 60, faceY: 0.6 },
  { src: "r3_s04", from: 480, dur: 60, faceY: 0.42 },
  { src: "r2_s15", from: 540, dur: 30, faceY: 0.36 },
  { src: "r2_s12", from: 570, dur: 30, faceY: 0.42 },
  // Prices.
  { src: "r3_s02", from: 600, dur: 150, faceY: 0.42, dim: true },
  // CTA: the smile, then hold.
  { src: "r2_s18", from: 750, dur: 105, faceY: 0.14, freeze: 60 },
];

export const TOTAL_FRAMES = 855;

/** Caption line; wrap the accent (cyan) part in *asterisks*. */
export interface Caption {
  from: number;
  to: number;
  lines: string[];
  /** 16:9 only: alternative line breaks for the narrower type panel. */
  wideLines?: string[];
  sub?: string;
  /** Story only: where the text sits so it stays off the face. */
  zone: "high" | "low";
}

export const CAPTIONS: Caption[] = [
  {
    from: 0,
    to: 90,
    lines: ["¿MESES ENTRENANDO", "Y *NADA CAMBIA?*"],
    wideLines: ["¿MESES", "ENTRENANDO", "Y *NADA CAMBIA?*"],
    zone: "low",
  },
  { from: 90, to: 150, lines: ["ENTRENAS", "*SIN PLAN.*"], zone: "high" },
  { from: 150, to: 210, lines: ["COMES", "*ADIVINANDO.*"], zone: "low" },
  { from: 210, to: 255, lines: ["NO ES FALTA", "DE GANAS."], zone: "low" },
  { from: 255, to: 300, lines: ["ES FALTA", "DE UN *PLAN.*"], zone: "low" },
  {
    from: 300,
    to: 360,
    lines: ["TU PLAN", "*PERSONALIZADO*"],
    sub: "Rutina + nutrición para tu objetivo",
    zone: "high",
  },
  {
    from: 360,
    to: 420,
    lines: ["RUTINA", "*GYM O CASA*"],
    sub: "Con video de cada ejercicio",
    zone: "low",
  },
  {
    from: 420,
    to: 480,
    lines: ["PLAN DE", "*ALIMENTACIÓN*"],
    sub: "Hecho para tu objetivo",
    zone: "high",
  },
  {
    from: 480,
    to: 540,
    lines: ["TODO EN", "LA *APP + PDF*"],
    sub: "Tu plan siempre en el celular",
    zone: "low",
  },
  {
    from: 540,
    to: 600,
    lines: ["COACHING", "CON *JUAN CAMILO*"],
    sub: "1 a 1 por WhatsApp en Pro y Elite",
    zone: "low",
  },
];

export const PRICE_FROM = 600;
export const PRICE_TO = 750;
export const CTA_FROM = 750;

// Short, truthful one-liners per plan (full lists live on the pricing page).
const PLAN_LABELS: Record<PlanType, { name: string; line: string }> = {
  PLAN_BASICO: { name: "Básico", line: "Rutina + alimentación + app" },
  PLAN_PRO: { name: "Pro", line: "+ Coaching 1 a 1 por WhatsApp" },
  PLAN_PREMIUM: { name: "Elite", line: "+ Sesiones presenciales" },
};

export const PLANS = SUBSCRIPTION_PLANS.map((plan) => ({
  id: plan.id,
  name: PLAN_LABELS[plan.id].name,
  line: PLAN_LABELS[plan.id].line,
  price: plan.priceDisplay,
  popular: Boolean(plan.popular),
}));

export const SITE = "jcv24fitness.com";

export const COLORS = {
  bg: "#0a0a0a",
  card: "#151a24",
  border: "#232a38",
  cyan: "#22d3ee",
  text: "#ffffff",
  muted: "#cbd5e1",
};
