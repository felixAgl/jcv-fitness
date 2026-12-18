import { useEffect, useState, type CSSProperties } from "react";
import {
  AbsoluteFill,
  Freeze,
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
import { COLORS, type Shot } from "./script";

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
}: {
  shot: Shot;
  width: number;
  frameWidth: number;
  frameHeight: number;
  faceTarget: number;
  maxGap: number;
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
      src={staticFile(`plates/${shot.src}.mp4`)}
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
          filter: shot.dim ? "brightness(0.38) saturate(0.8)" : undefined,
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
}: {
  shots: Shot[];
  width: number;
  frameWidth: number;
  frameHeight: number;
  faceTarget: (shot: Shot) => number;
  maxGap?: number;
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
          />
        </Sequence>
      ))}
    </>
  );
}
