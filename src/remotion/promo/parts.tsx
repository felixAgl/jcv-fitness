import { useEffect, useState, type CSSProperties } from "react";
import {
  AbsoluteFill,
  Freeze,
  Html5Audio,
  OffthreadVideo,
  Sequence,
  cancelRender,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, CTA_FROM, PLATE_DIR, PRICE_FROM, VO_TRACK, type Shot } from "./script";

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

/**
 * One plate, scaled to `width` and placed so the face sits at `faceTarget`
 * (px from the frame top), with a slow push-in.
 */
function Plate({
  shot,
  width,
  frameWidth,
  frameHeight,
  faceTarget,
  maxGap,
  filter,
}: {
  shot: Shot;
  width: number;
  frameWidth: number;
  frameHeight: number;
  faceTarget: number;
  maxGap: number;
  filter?: string;
}) {
  const frame = useCurrentFrame();
  const h = width * (16 / 9);
  // Cover the frame bottom; allow up to `maxGap` px of dark band on top so a
  // face near the plate top can be pushed down (story safe zone).
  const top = Math.min(maxGap, Math.max(frameHeight - h, faceTarget - shot.faceY * h));
  const feather = top > 0 ? `linear-gradient(180deg, transparent 0px, #000 ${Math.round(top * 0.9)}px)` : undefined;
  const scale = interpolate(frame, [0, shot.dur], [1.02, 1.08]);
  const played = shot.dur - (shot.freeze ?? 0);
  const video = (
    <OffthreadVideo
      src={staticFile(`${PLATE_DIR}/${shot.src}.mp4`)}
      muted
      trimBefore={shot.trim}
      style={{ width, height: h, display: "block" }}
    />
  );
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: (frameWidth - width) / 2,
          top,
          width,
          height: h,
          transform: `scale(${scale})`,
          transformOrigin: `50% ${shot.faceY * 100}%`,
          filter: [filter, shot.dim ? "brightness(0.6)" : ""].join(" ").trim() || undefined,
          WebkitMaskImage: feather,
          maskImage: feather,
        }}
      >
        {shot.freeze ? (
          <>
            <Sequence durationInFrames={played}>{video}</Sequence>
            <Sequence from={played}>
              <Freeze frame={played - 1}>{video}</Freeze>
            </Sequence>
          </>
        ) : (
          video
        )}
      </div>
    </AbsoluteFill>
  );
}

export function Plates({
  shots,
  width,
  frameWidth,
  frameHeight,
  faceTarget,
  maxGap = 0,
  filter,
}: {
  shots: Shot[];
  width: number;
  frameWidth: number;
  frameHeight: number;
  faceTarget: (shot: Shot) => number;
  maxGap?: number;
  /** CSS filter for every plate (the backdrop blurs and dims). */
  filter?: string;
}) {
  return (
    <>
      {shots.map((shot) => (
        <Sequence key={shot.src} from={shot.from} durationInFrames={shot.dur}>
          <Plate
            shot={shot}
            width={width}
            frameWidth={frameWidth}
            frameHeight={frameHeight}
            faceTarget={faceTarget(shot)}
            maxGap={maxGap}
            filter={filter}
          />
        </Sequence>
      ))}
    </>
  );
}

/**
 * The footage as atmosphere: the same plates, cover-scaled, blurred and
 * dimmed behind everything so the frame is never flat black.
 */
export function Backdrop({
  shots,
  frameWidth,
  frameHeight,
}: {
  shots: Shot[];
  frameWidth: number;
  frameHeight: number;
}) {
  // Cover the frame, plus margin so the blur never shows a soft edge.
  const width = Math.max(frameWidth, frameHeight * (9 / 16)) * 1.12;
  return (
    <AbsoluteFill style={{ opacity: 0.75 }}>
      <Plates
        shots={shots}
        width={width}
        frameWidth={frameWidth}
        frameHeight={frameHeight}
        faceTarget={() => frameHeight * 0.4}
        filter="blur(36px) brightness(0.7) saturate(0.8)"
      />
    </AbsoluteFill>
  );
}

/**
 * The footage as a supporting element: a framed card set into a corner.
 * `show` (0-1) fades and settles it in and out.
 */
export function Inset({
  shots,
  x,
  y,
  w,
  h,
  show = 1,
}: {
  shots: Shot[];
  x: number;
  y: number;
  w: number;
  h: number;
  show?: number;
}) {
  if (show <= 0) return null;
  // Plate a little wider than the card so the push-in never shows edges.
  const plateW = Math.max(w, h * (9 / 16)) * 1.08;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: 28,
        overflow: "hidden",
        opacity: show,
        transform: `translateY(${(1 - show) * 30}px) scale(${0.96 + 0.04 * show})`,
        boxShadow: "0 30px 80px rgba(0,0,0,0.55)",
        outline: `2px solid ${COLORS.border}`,
        outlineOffset: -2,
      }}
    >
      <Plates shots={shots} width={plateW} frameWidth={w} frameHeight={h} faceTarget={() => h * 0.36} />
      {/* Thin cyan rule on the card's inner edge ties it to the type. */}
      <AbsoluteFill style={{ borderLeft: `4px solid ${COLORS.cyan}`, borderRadius: 28, opacity: 0.9 }} />
    </div>
  );
}

/** Voiceover (built by make-vo.mjs into the assets folder). */
export function Voiceover() {
  return <Html5Audio src={staticFile(VO_TRACK)} />;
}

/** Inset visibility: on through the story, off for the prices, back for the CTA. */
export function useInsetShow() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < CTA_FROM) {
    return interpolate(frame, [PRICE_FROM, PRICE_FROM + 8], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }
  return spring({ frame: frame - CTA_FROM, fps, config: { damping: 18, stiffness: 160 } });
}
