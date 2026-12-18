import { AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";
import {
  CAPTIONS,
  COLORS,
  CTA_FROM,
  PLANS,
  PRICE_FROM,
  PRICE_TO,
  SHOTS,
  SITE,
  type Shot,
} from "./script";
import { BODY, DISPLAY, Plates, PopLines, SubLine, fitSize, useFonts } from "./parts";

// Instagram Stories safe area: keep text and faces out of the top 250 px
// (progress bar, handle) and the bottom 340 px (reply bar).
const SAFE_TOP = 250;
const SAFE_BOTTOM = 1920 - 340;
const SIDE = 90;
const TEXT_W = 1080 - SIDE * 2;

function zoneAt(frame: number) {
  return CAPTIONS.find((c) => frame >= c.from && frame < c.to)?.zone ?? "low";
}

// Low captions want the face in the upper half; high captions, lower.
const faceTarget = (shot: Shot) => (zoneAt(shot.from) === "low" ? 560 : 1020);

function StoryCaption({
  lines,
  sub,
  zone,
  instant,
}: {
  lines: string[];
  sub?: string;
  zone: "high" | "low";
  instant: boolean;
}) {
  const size = fitSize(lines, TEXT_W, 168);
  return (
    <AbsoluteFill
      style={{
        padding: `0 ${SIDE}px`,
        justifyContent: zone === "high" ? "flex-start" : "flex-end",
        paddingTop: zone === "high" ? SAFE_TOP + 60 : 0,
        paddingBottom: zone === "low" ? 1920 - SAFE_BOTTOM + 30 : 0,
      }}
    >
      <PopLines lines={lines} size={size} align="left" instant={instant} />
      {sub ? <SubLine text={sub} size={50} /> : null}
    </AbsoluteFill>
  );
}

function PriceCard({ index }: { index: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const plan = PLANS[index];
  const s = spring({ frame: frame - 10 - index * 6, fps, config: { damping: 20, stiffness: 180 } });
  return (
    <div
      style={{
        position: "relative",
        background: COLORS.card,
        border: `${plan.popular ? 4 : 2}px solid ${plan.popular ? COLORS.cyan : COLORS.border}`,
        borderRadius: 28,
        padding: "44px 44px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        opacity: s,
        transform: `translateX(${(1 - s) * 80}px)`,
      }}
    >
      {plan.popular ? (
        <div
          style={{
            position: "absolute",
            top: -24,
            right: 36,
            background: COLORS.cyan,
            color: "#000",
            fontFamily: BODY,
            fontWeight: 700,
            fontSize: 28,
            letterSpacing: 2,
            padding: "8px 20px",
            borderRadius: 999,
          }}
        >
          MÁS POPULAR
        </div>
      ) : null}
      <div>
        <div style={{ fontFamily: DISPLAY, fontSize: 88, color: COLORS.text, lineHeight: 1 }}>
          {plan.name.toUpperCase()}
        </div>
        <div style={{ fontFamily: BODY, fontWeight: 400, fontSize: 32, color: COLORS.muted, marginTop: 10 }}>
          {plan.line}
        </div>
      </div>
      <div style={{ textAlign: "right" }}>
        <div
          style={{
            fontFamily: DISPLAY,
            fontSize: 96,
            lineHeight: 1,
            color: plan.popular ? COLORS.cyan : COLORS.text,
          }}
        >
          {plan.price}
        </div>
        <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 30, color: COLORS.muted, marginTop: 8 }}>
          COP/mes
        </div>
      </div>
    </div>
  );
}

function StoryPrices() {
  return (
    <AbsoluteFill
      style={{
        top: SAFE_TOP,
        height: SAFE_BOTTOM - SAFE_TOP,
        padding: `0 ${SIDE - 30}px`,
        justifyContent: "center",
      }}
    >
      <PopLines lines={["ELIGE TU *PLAN*"]} size={150} align="left" />
      <div style={{ display: "flex", flexDirection: "column", gap: 44, marginTop: 60 }}>
        {PLANS.map((p, i) => (
          <PriceCard key={p.id} index={i} />
        ))}
      </div>
      <SubLine text={SITE} size={46} delay={30} />
    </AbsoluteFill>
  );
}

function StoryCta() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pill = spring({ frame: frame - 10, fps, config: { damping: 14, stiffness: 200 } });
  return (
    <AbsoluteFill
      style={{ padding: `0 ${SIDE}px`, justifyContent: "flex-end", paddingBottom: 1920 - SAFE_BOTTOM + 30 }}
    >
      <PopLines lines={["CREA", "TU *PLAN*"]} size={220} align="left" />
      <div style={{ display: "flex", alignItems: "center", gap: 28, marginTop: 34 }}>
        <div
          style={{
            background: COLORS.cyan,
            color: "#000",
            fontFamily: DISPLAY,
            fontSize: 64,
            padding: "14px 34px 10px",
            borderRadius: 999,
            transform: `scale(${pill})`,
            transformOrigin: "left center",
          }}
        >
          LINK EN BIO
        </div>
      </div>
      <SubLine text={SITE} size={44} delay={16} />
    </AbsoluteFill>
  );
}

export function PromoStory() {
  useFonts();
  const frame = useCurrentFrame();
  // Darken the lower frame under low captions, the upper frame under high.
  const priceOrCta = frame >= PRICE_FROM;
  const zone = zoneAt(frame);
  const topDark = !priceOrCta && zone === "high" ? 0.75 : 0.55;
  const bottomDark = priceOrCta || zone === "low" ? 0.85 : 0.45;
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <AbsoluteFill>
        <Plates shots={SHOTS} width={1210} frameWidth={1080} frameHeight={1920} faceTarget={faceTarget} maxGap={220} />
        <AbsoluteFill
          style={{
            background: `linear-gradient(180deg, rgba(0,0,0,${topDark}) 0%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 50%, rgba(0,0,0,${bottomDark}) 88%)`,
          }}
        />
        {CAPTIONS.map((c) => (
          <Sequence key={c.from} from={c.from} durationInFrames={c.to - c.from}>
            <StoryCaption lines={c.lines} sub={c.sub} zone={c.zone} instant={c.from === 0} />
          </Sequence>
        ))}
        <Sequence from={PRICE_FROM} durationInFrames={PRICE_TO - PRICE_FROM}>
          <StoryPrices />
        </Sequence>
        <Sequence from={CTA_FROM}>
          <StoryCta />
        </Sequence>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
