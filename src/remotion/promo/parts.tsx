import { useEffect, useState, type CSSProperties } from "react";
import {
  AbsoluteFill,
  Html5Audio,
  Img,
  cancelRender,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  COLORS,
  PDF_FROM,
  PHONE_FROM,
  PHONE_TO,
  SCREENS,
  SCREEN_H,
  SCREEN_W,
  VO_TRACK,
  WIZARD_TAP,
  COACH_FROM,
  COACH_TO,
  CTA_FROM,
  HOOK_TO,
  MONO_FROM,
  PHOTOS,
  PRICE_FROM,
  type Photo,
} from "./script";

export const DISPLAY = "Anton, Impact, sans-serif";
export const BODY = "'DM Sans', Arial, sans-serif";

/**
 * Loads the local fonts once per render. Done in a component hook: a
 * module-level delayRender timed out in earlier JCV renders.
 */
export function useFonts() {
  const [handle] = useState(() => delayRender("promo fonts"));
  useEffect(() => {
    const faces = [
      new FontFace("Anton", `url(${staticFile("fonts/Anton-Regular.ttf")})`),
      new FontFace("DM Sans", `url(${staticFile("fonts/DMSans-Bold.ttf")})`, { weight: "700" }),
      new FontFace("DM Sans", `url(${staticFile("fonts/DMSans-Regular.ttf")})`, { weight: "400" }),
    ];
    Promise.all(faces.map((f) => f.load()))
      .then((loaded) => {
        loaded.forEach((f) => document.fonts.add(f));
        continueRender(handle);
      })
      .catch((err) => cancelRender(err));
  }, [handle]);
}

/** Renders "Y *NADA CAMBIA?*" with the starred part in cyan. */
export function Accent({ text }: { text: string }) {
  const parts = text.split("*");
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} style={{ color: COLORS.cyan }}>
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

/** Anton uppercase averages ~0.44em per glyph; shrink long lines to fit. */
export function fitSize(lines: string[], maxWidth: number, base: number) {
  const longest = Math.max(...lines.map((l) => l.replace(/\*/g, "").length));
  return Math.min(base, Math.floor(maxWidth / (longest * 0.47)));
}

/** Line-by-line pop-in, staggered 3 frames. Frame is local to the caption. */
export function PopLines({
  lines,
  size,
  align,
  instant = false,
}: {
  lines: string[];
  size: number;
  align: CSSProperties["textAlign"];
  /** Fully visible on frame 0 (the hook doubles as the cover frame). */
  instant?: boolean;
}) {
  const frame = useCurrentFrame() + (instant ? 30 : 0);
  const { fps } = useVideoConfig();
  return (
    <div style={{ textAlign: align }}>
      {lines.map((line, i) => {
        const s = spring({ frame: frame - i * 3, fps, config: { damping: 18, stiffness: 220 } });
        return (
          <div
            key={line}
            style={{
              fontFamily: DISPLAY,
              fontSize: size,
              lineHeight: 0.98,
              color: COLORS.text,
              textTransform: "uppercase",
              opacity: interpolate(s, [0, 0.4], [0, 1], { extrapolateRight: "clamp" }),
              transform: `translateY(${(1 - s) * 40}px)`,
              textShadow: "0 4px 24px rgba(0,0,0,0.55)",
            }}
          >
            <Accent text={line} />
          </div>
        );
      })}
    </div>
  );
}

export function SubLine({ text, size, delay = 8 }: { text: string; size: number; delay?: number }) {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [delay, delay + 6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        fontFamily: BODY,
        fontWeight: 700,
        fontSize: size,
        color: COLORS.muted,
        marginTop: size * 0.6,
        opacity: o,
        textShadow: "0 2px 12px rgba(0,0,0,0.6)",
      }}
    >
      {text}
    </div>
  );
}

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A still photo that covers a w x h box with a slow push-in toward the face.
 * `mono` (0-1) drains the colour; `dim` (0-1) darkens.
 */
export function PhotoLayer({
  photo,
  w,
  h,
  from,
  to,
  zoom = [1.04, 1.14],
  mono = 0,
  dim = 0,
  blur = 0,
  faceTarget,
}: {
  photo: Photo;
  w: number;
  h: number;
  /** Global frames over which the push-in runs. */
  from: number;
  to: number;
  zoom?: [number, number];
  mono?: number;
  dim?: number;
  blur?: number;
  /** Where the face should sit, as a fraction of the box height. */
  faceTarget?: number;
}) {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [from, to], zoom, clamp);
  const filter = [
    mono > 0 ? `grayscale(${mono}) contrast(${1 + 0.12 * mono})` : "",
    dim > 0 ? `brightness(${1 - dim})` : "",
    blur > 0 ? `blur(${blur}px)` : "",
  ]
    .join(" ")
    .trim();
  const ty = faceTarget === undefined ? photo.faceY : faceTarget;
  return (
    <AbsoluteFill style={{ width: w, height: h, overflow: "hidden" }}>
      <Img
        src={staticFile(photo.src)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: `${photo.faceX * 100}% ${ty * 100}%`,
          transform: `scale(${scale})`,
          transformOrigin: `${photo.faceX * 100}% ${photo.faceY * 100}%`,
          filter: filter || undefined,
        }}
      />
    </AbsoluteFill>
  );
}

/** Animated film grain, so the photos, screens and type share one texture. */
export function Grain({ opacity = 0.07 }: { opacity?: number }) {
  const frame = useCurrentFrame();
  const seed = frame % 12;
  return (
    <AbsoluteFill style={{ opacity, mixBlendMode: "overlay", pointerEvents: "none" }}>
      <svg width="100%" height="100%">
        <filter id={`grain-${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#grain-${seed})`} />
      </svg>
    </AbsoluteFill>
  );
}

/** Phone visibility: rises in at the turn, drops out after "todo en la app". */
export function usePhoneShow() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < PHONE_FROM || frame >= PHONE_TO + 10) return 0;
  const inS = spring({ frame: frame - PHONE_FROM, fps, config: { damping: 20, stiffness: 120 } });
  const out = interpolate(frame, [PHONE_TO - 4, PHONE_TO + 8], [1, 0], clamp);
  return Math.min(inS, out);
}

/**
 * The real app in a phone. `height` sets the size; the screen keeps the
 * capture's 1000:2166 ratio. Screens cross-fade and scroll on SCREENS.
 */
export function Phone({ x, y, height, show }: { x: number; y: number; height: number; show: number }) {
  const frame = useCurrentFrame();
  if (show <= 0) return null;
  const bezel = Math.round(height * 0.018);
  const screenH = height - bezel * 2;
  const screenW = screenH * (SCREEN_W / SCREEN_H);
  const width = screenW + bezel * 2;
  const k = screenW / SCREEN_W;
  const radius = Math.round(width * 0.14);

  // Push in on exercise and meal details, then pull back for the PDF.
  const detail = interpolate(frame, [398, 430, 523, 546], [1, 1.38, 1.38, 1], clamp);
  const tap = interpolate(frame, [WIZARD_TAP.at, WIZARD_TAP.at + 8], [0, 1], clamp);
  const tapOff = interpolate(frame, [366, 372], [1, 0], clamp);

  return (
    <div
      style={{
        position: "absolute",
        left: x - width / 2,
        top: y,
        width,
        height,
        opacity: Math.min(1, show * 1.4),
        transform: `translateY(${(1 - show) * 120}px) rotate(${(1 - show) * -4}deg) scale(${detail})`,
      }}
    >
      {/* Cyan halo behind the phone. */}
      <div
        style={{
          position: "absolute",
          inset: -height * 0.18,
          background: "radial-gradient(ellipse at 50% 50%, rgba(34,211,238,0.16) 0%, rgba(34,211,238,0) 62%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: radius,
          background: "#0b0f17",
          border: `2px solid ${COLORS.border}`,
          boxShadow: "0 40px 120px rgba(0,0,0,0.7), inset 0 0 0 1px rgba(255,255,255,0.04)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: bezel,
          top: bezel,
          width: screenW,
          height: screenH,
          borderRadius: radius - bezel,
          overflow: "hidden",
          background: "#000",
        }}
      >
        {SCREENS.map((s, i) => {
          if (frame < s.from - 6 || frame >= s.to + 6) return null;
          const o = Math.min(
            interpolate(frame, [s.from - 6, s.from], [0, 1], clamp),
            i === SCREENS.length - 1 ? 1 : interpolate(frame, [s.to, s.to + 6], [1, 0], clamp)
          );
          const t = interpolate(frame, [s.from + 4, s.to - 2], [0, 1], clamp);
          const eased = 0.5 - Math.cos(Math.PI * t) / 2;
          const scroll = s.scroll[0] + (s.scroll[1] - s.scroll[0]) * eased;
          return (
            <Img
              key={`${s.src}-${s.from}`}
              src={staticFile(s.src)}
              style={{
                position: "absolute",
                left: 0,
                top: -scroll * k,
                width: screenW,
                opacity: o,
              }}
            />
          );
        })}
        {tap > 0 && tapOff > 0 ? (
          <div
            style={{
              position: "absolute",
              left: WIZARD_TAP.x * k,
              top: WIZARD_TAP.y * k,
              width: WIZARD_TAP.w * k,
              height: WIZARD_TAP.h * k,
              borderRadius: 24 * k,
              border: `${Math.max(2, 6 * k)}px solid ${COLORS.cyan}`,
              background: "rgba(34,211,238,0.10)",
              opacity: tap * tapOff,
              transform: `scale(${1.04 - 0.04 * tap})`,
            }}
          />
        ) : null}
        {/* Island. */}
        <div
          style={{
            position: "absolute",
            top: screenH * 0.012,
            left: "50%",
            width: screenW * 0.28,
            height: screenH * 0.032,
            marginLeft: -screenW * 0.14,
            borderRadius: 999,
            background: "#000",
          }}
        />
      </div>
    </div>
  );
}

/** "Plan en PDF" card that slides out from behind the phone. */
export function PdfCard({ x, y, size }: { x: number; y: number; size: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - PDF_FROM, fps, config: { damping: 16, stiffness: 140 } });
  const out = interpolate(frame, [PHONE_TO - 4, PHONE_TO + 8], [1, 0], clamp);
  if (frame < PDF_FROM || out <= 0) return null;
  const w = size;
  const h = size * 1.3;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: size * 0.08,
        background: COLORS.card,
        border: `2px solid ${COLORS.border}`,
        boxShadow: "0 30px 80px rgba(0,0,0,0.6)",
        opacity: Math.min(s, out),
        transform: `translateX(${(1 - s) * -size * 0.6}px) rotate(${6 * s}deg)`,
        padding: size * 0.11,
        display: "flex",
        flexDirection: "column",
        gap: size * 0.06,
      }}
    >
      <div style={{ height: size * 0.07, width: "55%", borderRadius: 4, background: COLORS.cyan }} />
      {[0.9, 0.75, 0.85, 0.6, 0.8].map((wd, i) => (
        <div key={i} style={{ height: size * 0.04, width: `${wd * 100}%`, borderRadius: 4, background: COLORS.border }} />
      ))}
      <div style={{ flex: 1 }} />
      <div
        style={{
          alignSelf: "flex-start",
          fontFamily: DISPLAY,
          fontSize: size * 0.2,
          lineHeight: 1,
          color: "#000",
          background: COLORS.cyan,
          borderRadius: size * 0.04,
          padding: `${size * 0.04}px ${size * 0.07}px ${size * 0.02}px`,
        }}
      >
        PDF
      </div>
    </div>
  );
}

/**
 * Every photo moment of the story in one w x h box: the hook (colour, then
 * monochrome for the pain beats), the coach portrait, the blurred portrait
 * behind the prices, and the CTA close-up back in colour.
 */
export function PhotoTrack({ w, h, faceTarget }: { w: number; h: number; faceTarget?: (p: Photo) => number }) {
  const frame = useCurrentFrame();
  const ft = (p: Photo) => (faceTarget ? faceTarget(p) : undefined);
  if (frame < HOOK_TO) {
    const o = interpolate(frame, [HOOK_TO - 22, HOOK_TO], [1, 0], clamp);
    return (
      <AbsoluteFill style={{ opacity: o }}>
        <PhotoLayer
          photo={PHOTOS.plate}
          w={w}
          h={h}
          from={frame < MONO_FROM ? 0 : MONO_FROM}
          to={frame < MONO_FROM ? MONO_FROM : HOOK_TO}
          zoom={frame < MONO_FROM ? [1.22, 1.03] : [1.12, 1.25]}
          mono={interpolate(frame, [MONO_FROM, MONO_FROM + 10], [0, 1], clamp)}
          dim={interpolate(frame, [MONO_FROM, MONO_FROM + 10, 168, 200], [0, 0.12, 0.12, 0.3], clamp)}
          faceTarget={ft(PHOTOS.plate)}
        />
      </AbsoluteFill>
    );
  }
  if (frame >= COACH_FROM - 8 && frame < CTA_FROM) {
    const o = interpolate(frame, [COACH_FROM - 8, COACH_FROM + 6], [0, 1], clamp);
    const prices = faceTarget ? 0 : interpolate(frame, [COACH_TO - 4, COACH_TO + 8], [0, 1], clamp);
    return (
      <AbsoluteFill style={{ opacity: o * (1 - 0.55 * prices) }}>
        <PhotoLayer
          photo={PHOTOS.cap}
          w={w}
          h={h}
          from={COACH_FROM}
          to={PRICE_FROM + 140}
          zoom={[1.02, 1.16]}
          dim={0.08 + 0.5 * prices}
          blur={28 * prices}
          faceTarget={ft(PHOTOS.cap)}
        />
      </AbsoluteFill>
    );
  }
  if (frame >= CTA_FROM) {
    const o = interpolate(frame, [CTA_FROM, CTA_FROM + 10], [0, 1], clamp);
    return (
      <AbsoluteFill style={{ opacity: o }}>
        <PhotoLayer
          photo={PHOTOS.plate}
          w={w}
          h={h}
          from={CTA_FROM}
          to={CTA_FROM + 155}
          zoom={[1.12, 1.22]}
          faceTarget={ft(PHOTOS.plate)}
        />
      </AbsoluteFill>
    );
  }
  return null;
}

/** Voiceover (built by make-vo.mjs into the assets folder). */
export function Voiceover() {
  return <Html5Audio src={staticFile(VO_TRACK)} />;
}

/** Pair the spoken COP amount with the catalog's approximate USD equivalent. */
export function PricePair({ price, usd, vertical = false }: { price: string; usd: string; vertical?: boolean }) {
  return (
    <div style={{ textAlign: "right", whiteSpace: "nowrap", fontFamily: BODY, fontWeight: 700 }}>
      <div style={{ fontSize: vertical ? 36 : 32, color: COLORS.text }}>{price} COP</div>
      <div style={{ fontSize: vertical ? 52 : 44, color: COLORS.cyan, lineHeight: 1.12 }}>
        ≈ {usd}
      </div>
    </div>
  );
}
