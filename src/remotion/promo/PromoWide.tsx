import { AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CAPTIONS, COLORS, CTA_FROM, PLANS, PRICE_FROM, PRICE_TO, SHOTS, SITE } from "./script";
import { BODY, DISPLAY, Plates, PopLines, SubLine, fitSize, useFonts } from "./parts";

// Split layout: type panel on the left, the vertical footage as a tall
// panel on the right (no blurred letterbox).
const PANEL_X = 1000;
const PANEL_W = 1920 - PANEL_X;
const PAD = 110;
const TEXT_W = PANEL_X - PAD * 2;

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
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      {/* Faint cool glow so the type panel is not flat black. */}
      <AbsoluteFill
        style={{
          width: PANEL_X + 200,
          background: "radial-gradient(ellipse at 20% 55%, rgba(34,211,238,0.07) 0%, rgba(10,10,10,0) 60%)",
        }}
      />
      <div style={{ position: "absolute", left: PANEL_X, top: 0, width: PANEL_W, height: 1080, overflow: "hidden" }}>
        <Plates shots={SHOTS} width={PANEL_W} frameWidth={PANEL_W} frameHeight={1080} faceTarget={() => 420} />
        <AbsoluteFill
          style={{
            background: `linear-gradient(90deg, ${COLORS.bg} 0%, rgba(10,10,10,0) 22%), linear-gradient(0deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 30%)`,
          }}
        />
      </div>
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
