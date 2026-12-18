/**
 * JCV Fitness promo v3: one story, two frames (1920x1080 web hero, 1080x1920
 * Instagram Stories / web vertical). Pain first, then the plan, prices, CTA.
 * The gym plates of v2 are gone (their lighting did not match). The visuals
 * are two well-lit owner photos of Juan Camilo and the real app, shown as
 * screens inside a phone. The pain beats turn the photo monochrome; colour
 * comes back with the solution.
 *
 * Photos, screens and audio are NOT in the repo. Render with
 * `--public-dir ~/Movies/jcv-promo-assets`:
 *   <assets>/v3/photos/plate-pose.jpg   owner photo (plate-pose-hi.jpg in
 *     owner-2026-12-18/), cropped to x<1220 to drop a bystander, graded:
 *     ffmpeg -i plate-pose-hi.jpg -vf "crop=1220:2576:0:0,$GRADE" -q:v 2 ...
 *   <assets>/v3/photos/cap-portrait.jpg owner photo, blue cap pulled to teal:
 *     ffmpeg -i cap-portrait-hi.jpg -vf "huesaturation=colors=b:hue=-32:
 *       saturation=-0.6:strength=3,$GRADE" -q:v 2 ...
 *     GRADE="curves=all=0/0 0.08/0.05 0.5/0.5 0.85/0.88 1/0.97,
 *       colorbalance=rs=-0.03:bs=0.05:rh=0.015:bh=-0.01,
 *       eq=saturation=0.8:contrast=1.04"
 *   <assets>/v3/screens/{wizard,resumen,rutina,alimentacion}.png  staging
 *     captures at a 500 css px viewport, 2x (headless Chrome --screenshot):
 *     /wizard and /plan/view?preview=true&tab=resumen|rutina|alimentacion
 *     (the public sample plan, no login, no user data). The exercise
 *     thumbnails in rutina.png are blurred: they are Gymvisual media, whose
 *     licence is not paid.
 *   <assets>/audio/promo-vo.wav  built from vo.json by make-vo.mjs
 *   <assets>/fonts/Anton-Regular.ttf, DMSans-Bold.ttf, DMSans-Regular.ttf
 *
 * Scenes are timed to the voiceover cues in vo.json: change both together.
 *
 * Copy rules: only real features, no invented numbers or testimonials, no
 * billing period. Prices come from SUBSCRIPTION_PLANS at render time;
 * re-render after any price change so the video never drifts from checkout
 * (the spoken price in vo.json is pinned by a test).
 */
import { SUBSCRIPTION_PLANS, type PlanType } from "../../features/subscription/types";
import voiceover from "./vo.json";

export const FPS = 30;

export const TOTAL_FRAMES = 1040;

/** Asset folder under the public dir (see the header comment). */
export const V3_DIR = "v3";

export interface Photo {
  src: string;
  /** Face position as fractions of the photo (zoom origin, framing). */
  faceX: number;
  faceY: number;
}

export const PHOTOS = {
  plate: { src: `${V3_DIR}/photos/plate-pose.jpg`, faceX: 0.56, faceY: 0.24 },
  cap: { src: `${V3_DIR}/photos/cap-portrait.jpg`, faceX: 0.5, faceY: 0.34 },
} satisfies Record<string, Photo>;

/** Phone screen captures: 1000 px wide, the screen shows 1000x2166. */
export const SCREEN_W = 1000;
export const SCREEN_H = 2166;

export interface ScreenShot {
  src: string;
  from: number;
  to: number;
  /** Scroll offset (source px) at `from` and at `to`. */
  scroll: [number, number];
}

// One phone stays up from the turn to "todo en la app"; its screen changes
// under the captions.
export const PHONE_FROM = 220;
export const PHONE_TO = 605;
export const SCREENS: ScreenShot[] = [
  { src: `${V3_DIR}/screens/wizard.png`, from: PHONE_FROM, to: 368, scroll: [0, 0] },
  { src: `${V3_DIR}/screens/resumen.png`, from: 368, to: 420, scroll: [0, 160] },
  { src: `${V3_DIR}/screens/rutina.png`, from: 420, to: 484, scroll: [0, 1150] },
  { src: `${V3_DIR}/screens/alimentacion.png`, from: 484, to: 545, scroll: [120, 1300] },
  { src: `${V3_DIR}/screens/resumen.png`, from: 545, to: PHONE_TO, scroll: [0, 0] },
];

/** The wizard's "Intermedio" card (source px), tapped during the plan line. */
export const WIZARD_TAP = { at: 318, x: 77, y: 1353, w: 833, h: 200 };

/** Frames where the PDF card slides out beside the phone. */
export const PDF_FROM = 556;

/** Photo scenes. Pain beats are monochrome; colour returns with the plan. */
export const HOOK_TO = 240;
export const MONO_FROM = 80;
export const COACH_FROM = 605;
export const COACH_TO = 745;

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
