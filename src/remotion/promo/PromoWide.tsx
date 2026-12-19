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

// Type leads on the left; the right half holds Juan Camilo's photo (a tall
// panel that fades into the dark) or the app in a phone.
const PANEL_X = 1080;
const PAD = 110;
const TEXT_W = PANEL_X - PAD * 2;
const PHOTO_X = 860;
const PHONE = { x: 1460, y: 80, height: 920 };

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
          COP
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
  const phone = usePhoneShow();
  const prices = frame >= PRICE_FROM && frame < CTA_FROM;
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <Voiceover />
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at 76% 50%, rgba(34,211,238,0.07) 0%, rgba(10,10,10,0) 55%)",
        }}
      />
      {/* Photo panel on the right, fading into the type side. */}
      <div
        style={{
          position: "absolute",
          left: prices ? 0 : PHOTO_X,
          top: 0,
          width: prices ? 1920 : 1920 - PHOTO_X,
          height: 1080,
          WebkitMaskImage: prices ? undefined : "linear-gradient(90deg, transparent 0%, #000 38%)",
          maskImage: prices ? undefined : "linear-gradient(90deg, transparent 0%, #000 38%)",
        }}
      >
        <PhotoTrack w={prices ? 1920 : 1920 - PHOTO_X} h={1080} faceTarget={(p) => p.faceY * 0.75} />
      </div>
      <AbsoluteFill
        style={{
          background: `linear-gradient(90deg, rgba(10,10,10,${prices ? 0.85 : 0.6}) 0%, rgba(10,10,10,0.25) 55%, rgba(10,10,10,0) 100%)`,
        }}
      />
      <Phone {...PHONE} show={phone} />
      <PdfCard x={1640} y={520} size={210} />
      <Grain />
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
