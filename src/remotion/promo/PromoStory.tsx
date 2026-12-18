import { AbsoluteFill, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CAPTIONS, COLORS, CTA_FROM, PLANS, PRICE_FROM, PRICE_TO, SITE } from "./script";
import {
  BODY,
  DISPLAY,
  Grain,
  PdfCard,
  Phone,
  PhotoTrack,
  PopLines,
  SubLine,
  Voiceover,
  fitSize,
  useFonts,
  usePhoneShow,
} from "./parts";

// Instagram Stories safe area: keep text and faces out of the top 250 px
// (progress bar, handle) and the bottom 340 px (reply bar).
const SAFE_TOP = 250;
const SAFE_BOTTOM = 1920 - 340;
const SIDE = 90;
const TEXT_W = 1080 - SIDE * 2;

// The photo fills the frame (face in the upper third); the phone sits in
// the upper safe area. The type owns the lower part of the frame.
const PHONE = { x: 540, y: SAFE_TOP + 20, height: 840 };

function StoryCaption({ lines, sub, instant }: { lines: string[]; sub?: string; instant: boolean }) {
  const size = fitSize(lines, TEXT_W, 150);
  return (
    <AbsoluteFill
      style={{ padding: `0 ${SIDE}px`, justifyContent: "flex-end", paddingBottom: 1920 - SAFE_BOTTOM + 40 }}
    >
      <PopLines lines={lines} size={size} align="left" instant={instant} />
      {sub ? <SubLine text={sub} size={48} /> : null}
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
          COP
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
      style={{ padding: `0 ${SIDE}px`, justifyContent: "flex-end", paddingBottom: 1920 - SAFE_BOTTOM + 40 }}
    >
      <PopLines lines={["CREA", "TU *PLAN*"]} size={170} align="left" />
      <div style={{ display: "flex", alignItems: "center", gap: 28, marginTop: 30 }}>
        <div
          style={{
            background: COLORS.cyan,
            color: "#000",
            fontFamily: DISPLAY,
            fontSize: 60,
            padding: "12px 32px 8px",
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

function Wordmark() {
  return (
    <div
      style={{
        position: "absolute",
        left: SIDE,
        top: SAFE_TOP + 40,
        fontFamily: DISPLAY,
        fontSize: 44,
        lineHeight: 1.05,
        letterSpacing: 6,
        color: COLORS.text,
      }}
    >
      JCV
      <br />
      <span style={{ color: COLORS.cyan }}>FITNESS</span>
    </div>
  );
}

export function PromoStory() {
  useFonts();
  const frame = useCurrentFrame();
  const phone = usePhoneShow();
  const prices = frame >= PRICE_FROM && frame < CTA_FROM;
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <Voiceover />
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at 50% 32%, rgba(34,211,238,0.08) 0%, rgba(10,10,10,0) 55%)",
        }}
      />
      <PhotoTrack w={1080} h={1920} />
      {/* Dark floor under the type; lighter on top so the face reads. */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, rgba(10,10,10,0.25) 0%, rgba(10,10,10,0.05) 30%, rgba(10,10,10,${prices ? 0.7 : 0.55}) 52%, rgba(10,10,10,0.92) 72%)`,
        }}
      />
      <Phone {...PHONE} show={phone} />
      <PdfCard x={700} y={SAFE_TOP + 380} size={230} />
      <Grain />
      {frame < PRICE_FROM && phone <= 0 ? <Wordmark /> : null}
      {CAPTIONS.map((c) => (
        <Sequence key={c.from} from={c.from} durationInFrames={c.to - c.from}>
          <StoryCaption lines={c.lines} sub={c.sub} instant={c.from === 0} />
        </Sequence>
      ))}
      <Sequence from={PRICE_FROM} durationInFrames={PRICE_TO - PRICE_FROM}>
        <StoryPrices />
      </Sequence>
      <Sequence from={CTA_FROM}>
        <StoryCta />
      </Sequence>
    </AbsoluteFill>
  );
}
