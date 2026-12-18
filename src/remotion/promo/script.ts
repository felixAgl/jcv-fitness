/**
 * JCV Fitness promo: one story, two frames (1920x1080 web hero, 1080x1920
 * Instagram Stories / web vertical). Pain first, then the plan, prices, CTA.
 * Typography and the voiceover lead; the footage sits in a framed inset in a
 * corner over a blurred, dimmed copy of itself.
 *
 * Footage and audio are NOT in the repo. Render with `--public-dir <assets>`:
 *   <assets>/plates-v2/<reel>_<shot>.mp4  the 1080x1920 proxies in plates/
 *     (from the graded 4K plates in ~/Movies/jcv-pecho/<reel>/plates/) with
 *     a lighter grade: lifted blacks, softer highlights, warmer skin, less
 *     clipped red. Made with:
 *     ffmpeg -i plates/rN_sNN.mp4 -vf "curves=all=0/0.045 0.12/0.15 0.45/0.52
 *       0.8/0.84 1/0.95,huesaturation=colors=r:saturation=-0.18:strength=2,
 *       colorbalance=rs=-0.02:bs=0.03:rm=0.035:bm=-0.025:rh=0.01:bh=-0.01,
 *       eq=saturation=0.97,format=yuv420p" -c:v libx264 -crf 14 -g 15 -an
 *       plates-v2/rN_sNN.mp4
 *     (r1 = r1-pecho-sin-excusas, r2 = r2-3-ejercicios,
 *      r3 = r3-aperturas-bien, r4 = r4-vienes-manana-loop)
 *   <assets>/audio/promo-vo.wav  built from vo.json by make-vo.mjs
 *   <assets>/fonts/Anton-Regular.ttf, DMSans-Bold.ttf, DMSans-Regular.ttf
 *
 * Scenes are timed to the voiceover cues in vo.json: change both together.
 *
 * Copy rules: only real features, no invented numbers or testimonials.
 * Prices come from SUBSCRIPTION_PLANS at render time; re-render after any
 * price change so the video never drifts from checkout (the spoken price in
 * vo.json is pinned by a test).
 */
import { SUBSCRIPTION_PLANS, type PlanType } from "../../features/subscription/types";
import voiceover from "./vo.json";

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
// are used once. A shot never plays past its plate (most are 0.5-2.5 s), so
// long scenes chain plates or freeze the last frame.
export const SHOTS: Shot[] = [
  // Hook: exhausted, hands on head.
  { src: "r3_s06", from: 0, dur: 60, faceY: 0.2 },
  { src: "r1_s11", from: 60, dur: 20, faceY: 0.42 },
  // Pain beats.
  { src: "r2_s14", from: 80, dur: 30, faceY: 0.6 },
  { src: "r2_s03", from: 110, dur: 14, faceY: 0.56 },
  { src: "r1_s04", from: 124, dur: 30, faceY: 0.42 },
  { src: "r4_s03", from: 154, dur: 14, faceY: 0.42 },
  // Turn.
  { src: "r4_s11", from: 168, dur: 52, faceY: 0.4, freeze: 7 },
  { src: "r4_s01", from: 220, dur: 52, faceY: 0.16, freeze: 7 },
  // Solution.
  { src: "r2_s05", from: 272, dur: 60, faceY: 0.55 },
  { src: "r2_s16", from: 332, dur: 36, faceY: 0.32, freeze: 6 },
  { src: "r2_s17", from: 368, dur: 60, faceY: 0.38 },
  { src: "r2_s08", from: 428, dur: 56, faceY: 0.6 },
  { src: "r2_s15", from: 484, dur: 30, faceY: 0.36 },
  { src: "r2_s12", from: 514, dur: 31, faceY: 0.42 },
  { src: "r1_s15", from: 545, dur: 60, faceY: 0.36 },
  { src: "r3_s04", from: 605, dur: 120, faceY: 0.42 },
  { src: "r2_s09", from: 725, dur: 20, faceY: 0.38 },
  // Prices (background only).
  { src: "r3_s02", from: 745, dur: 140, faceY: 0.42, dim: true },
  // CTA: the smile, then hold.
  { src: "r2_s18", from: 885, dur: 155, faceY: 0.14, freeze: 110 },
];

export const TOTAL_FRAMES = 1040;

/** Plate folder under the assets dir (see the header comment). */
export const PLATE_DIR = "plates-v2";

/** Voiceover track and its cues (frames), from vo.json. */
export const VO_TRACK = "audio/promo-vo.wav";
export const VO_LINES: { id: string; at: number; text: string; price?: string }[] = voiceover.lines;

/** Caption line; wrap the accent (cyan) part in *asterisks*. */
export interface Caption {
  from: number;
  to: number;
  lines: string[];
  /** 16:9 only: alternative line breaks for the narrower type panel. */
  wideLines?: string[];
  sub?: string;
}

export const CAPTIONS: Caption[] = [
  {
    from: 0,
    to: 80,
    lines: ["¿MESES ENTRENANDO", "Y *NADA CAMBIA?*"],
    wideLines: ["¿MESES", "ENTRENANDO", "Y *NADA CAMBIA?*"],
  },
  { from: 80, to: 124, lines: ["ENTRENAS", "*SIN PLAN.*"] },
  { from: 124, to: 168, lines: ["COMES", "*ADIVINANDO.*"] },
  { from: 168, to: 220, lines: ["NO ES FALTA", "DE GANAS."] },
  { from: 220, to: 272, lines: ["ES FALTA", "DE UN *PLAN.*"] },
  {
    from: 272,
    to: 368,
    lines: ["TU PLAN", "*PERSONALIZADO*"],
    sub: "Rutina + nutrición para tu objetivo",
  },
  {
    from: 368,
    to: 484,
    lines: ["RUTINA", "*GYM O CASA*"],
    sub: "Con video de cada ejercicio",
  },
  {
    from: 484,
    to: 545,
    lines: ["PLAN DE", "*ALIMENTACIÓN*"],
    sub: "Hecho para tu objetivo",
  },
  {
    from: 545,
    to: 605,
    lines: ["TODO EN", "LA *APP + PDF*"],
    sub: "Tu plan siempre en el celular",
  },
  {
    from: 605,
    to: 745,
    lines: ["COACHING", "CON *JUAN CAMILO*"],
    sub: "1 a 1 por WhatsApp en Pro y Elite",
  },
];

export const PRICE_FROM = 745;
export const PRICE_TO = 885;
export const CTA_FROM = 885;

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
