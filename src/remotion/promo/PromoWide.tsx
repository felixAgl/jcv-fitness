import { AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CAPTIONS, COLORS, CTA_FROM, PLANS, PRICE_FROM, PRICE_TO, SHOTS, SITE } from "./script";
import {
  BODY,
  Backdrop,
  DISPLAY,
  Inset,
  PopLines,
  SubLine,
  Voiceover,
  fitSize,
  useFonts,
  useInsetShow,
} from "./parts";

// Type leads across the left two thirds; the footage is a framed card set
// into the lower-right corner over a blurred, dimmed copy of itself.
const PANEL_X = 1180;
const PAD = 110;
const TEXT_W = PANEL_X - PAD * 2;
const INSET = { x: 1920 - 120 - 500, y: 1080 - 100 - 700, w: 500, h: 700 };

function WideCaption({ lines, sub, instant }: { lines: string[]; sub?: string; instant: boolean }) {
  const size = fitSize(lines, TEXT_W, 176);
  return (
    <AbsoluteFill style={{ width: PANEL_X, padding: `0 ${PAD}px`, justifyContent: "center" }}>
      <PopLines lines={lines} size={size} align="left" instant={instant} />
      {sub ? <SubLine text={sub} size={42} /> : null}
    </AbsoluteFill>
  );
}

function PriceRow({ index }: { index: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const plan = PLANS[index];
  const s = spring({ frame: frame - 10 - index * 6, fps, config: { damping: 20, stiffness: 180 } });
  return (
    <div
      style={{
        position: "relative",
        background: COLORS.card,
        border: `${plan.popular ? 3 : 2}px solid ${plan.popular ? COLORS.cyan : COLORS.border}`,
        borderRadius: 22,
        padding: "22px 34px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        opacity: s,
        transform: `translateX(${(1 - s) * -60}px)`,
      }}
    >
      {plan.popular ? (
        <div
          style={{
            position: "absolute",
            top: -18,
            right: 30,
            background: COLORS.cyan,
            color: "#000",
            fontFamily: BODY,
            fontWeight: 700,
            fontSize: 20,
            letterSpacing: 2,
            padding: "6px 14px",
            borderRadius: 999,
          }}
        >
          MÁS POPULAR
        </div>
      ) : null}
      <div>
        <div style={{ fontFamily: DISPLAY, fontSize: 56, color: COLORS.text, lineHeight: 1 }}>
          {plan.name.toUpperCase()}
        </div>
        <div style={{ fontFamily: BODY, fontWeight: 400, fontSize: 24, color: COLORS.muted, marginTop: 8 }}>
          {plan.line}
        </div>
      </div>
      <div style={{ textAlign: "right" }}>
        <div
          style={{ fontFamily: DISPLAY, fontSize: 64, lineHeight: 1, color: plan.popular ? COLORS.cyan : COLORS.text }}
        >
          {plan.price}
        </div>
        <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 20, color: COLORS.muted, marginTop: 6 }}>
          COP/mes
        </div>
      </div>
    </div>
  );
}

function WidePrices() {
  return (
    <AbsoluteFill style={{ width: PANEL_X, padding: `0 ${PAD - 20}px`, justifyContent: "center" }}>
      <PopLines lines={["ELIGE TU *PLAN*"]} size={110} align="left" />
      <div style={{ display: "flex", flexDirection: "column", gap: 30, marginTop: 40 }}>
        {PLANS.map((p, i) => (
          <PriceRow key={p.id} index={i} />
        ))}
      </div>
    </AbsoluteFill>
  );
}

function WideCta() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pill = spring({ frame: frame - 10, fps, config: { damping: 14, stiffness: 200 } });
  return (
    <AbsoluteFill style={{ width: PANEL_X, padding: `0 ${PAD}px`, justifyContent: "center" }}>
      <PopLines lines={["CREA", "TU *PLAN*"]} size={230} align="left" />
      <div style={{ display: "flex", marginTop: 36 }}>
        <div
          style={{
            background: COLORS.cyan,
            color: "#000",
            fontFamily: DISPLAY,
            fontSize: 64,
            padding: "14px 36px 10px",
            borderRadius: 999,
            transform: `scale(${pill})`,
            transformOrigin: "left center",
          }}
        >
          {SITE.toUpperCase()}
        </div>
      </div>
    </AbsoluteFill>
  );
}

function Wordmark() {
  return (
    <div
      style={{
        position: "absolute",
        left: PAD,
        top: 70,
        fontFamily: DISPLAY,
        fontSize: 40,
        letterSpacing: 6,
        color: COLORS.text,
      }}
    >
      JCV <span style={{ color: COLORS.cyan }}>FITNESS</span>
    </div>
  );
}

export function PromoWide() {
  useFonts();
  const frame = useCurrentFrame();
  const show = useInsetShow();
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <Voiceover />
      <Backdrop shots={SHOTS} frameWidth={1920} frameHeight={1080} />
      {/* Dark under the type, the backdrop breathing through on the right. */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(90deg, rgba(10,10,10,0.88) 0%, rgba(10,10,10,0.78) 45%, rgba(10,10,10,0.45) 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at 20% 55%, rgba(34,211,238,0.06) 0%, rgba(10,10,10,0) 60%)",
        }}
      />
      <Inset shots={SHOTS} {...INSET} show={show} />
      <Wordmark />
      {frame < CTA_FROM ? (
        <div
          style={{
            position: "absolute",
            left: PAD,
            bottom: 64,
            fontFamily: BODY,
            fontWeight: 700,
            fontSize: 26,
            color: COLORS.muted,
            letterSpacing: 1,
          }}
        >
          {SITE}
        </div>
      ) : null}
      {CAPTIONS.map((c) => (
        <Sequence key={c.from} from={c.from} durationInFrames={c.to - c.from}>
          <WideCaption lines={c.wideLines ?? c.lines} sub={c.sub} instant={c.from === 0} />
        </Sequence>
      ))}
      <Sequence from={PRICE_FROM} durationInFrames={PRICE_TO - PRICE_FROM}>
        <WidePrices />
      </Sequence>
      <Sequence from={CTA_FROM}>
        <WideCta />
      </Sequence>
    </AbsoluteFill>
  );
}
