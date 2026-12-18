"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Dumbbell, Utensils, Play, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useLanguage } from "@/features/shared/hooks/useLanguage";
import { SUBSCRIPTION_PLANS } from "@/features/subscription/types";
import { LANDING_STRINGS } from "../i18n";

// Poster is the hook frame (frame 40) of /videos/promo.mp4; coach face is a
// crop of the coach's own photo. Both kept small for LCP. Re-export the
// poster whenever the promo is re-rendered (src/remotion/promo).
const VIDEO_POSTER = "/images/hero/promo-poster.webp";
const COACH_FACE = "/images/coach/jcv-face.webp";

// Upfront "from" price comes from the plan catalog, so the hero can never
// drift from what checkout actually charges.
const cheapestPlan = SUBSCRIPTION_PLANS.reduce((min, plan) =>
  plan.price < min.price ? plan : min
);

export function Hero() {
  const [showVideo, setShowVideo] = useState(false);
  const { lang } = useLanguage();
  const t = LANDING_STRINGS[lang].hero;
  const guarantee = LANDING_STRINGS[lang].guarantee;

  return (
    // id="hero" is observed by StickyCTABar to know when to slide in.
    <section
      id="hero"
      className="relative min-h-screen flex items-center justify-center px-4 pt-16 overflow-hidden"
    >
      <div className="bg-pattern" />
      <div className="bg-particles" />

      {/* CTAs come before the video (in DOM and visually, so focus order
          matches) to keep the primary action in the first screen. */}
      <div className="relative z-10 max-w-5xl mx-auto text-center">
        <h1 className="text-5xl md:text-7xl font-black mb-6">
          <span className="text-white">{t.titleLine1Pre}</span>{" "}
          <span className="text-accent-cyan glow-cyan">{t.titleLine1Highlight}</span>
          <br />
          <span className="text-white">{t.titleLine2Pre}</span>{" "}
          <span className="text-accent-cyan glow-cyan">{t.titleLine2Highlight}</span>
        </h1>
        <p className="text-xl text-gray-300 mb-4 max-w-2xl mx-auto">
          {t.subtitle.replace("{price}", cheapestPlan.priceDisplay).replace("{usd}", cheapestPlan.priceUsdDisplay)}
        </p>

        <div className="flex items-center justify-center gap-3 mb-8">
          <Image
            src={COACH_FACE}
            alt={t.coachAlt}
            width={40}
            height={40}
            className="w-10 h-10 rounded-full object-cover ring-2 ring-accent-cyan"
            unoptimized
          />
          <p className="text-sm text-gray-400 text-left">{t.coachByline}</p>
        </div>

        <div className="mb-10">
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 items-center justify-center mb-6">
            <Link
              href="/wizard"
              className="btn-cta inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-bold"
            >
              {t.ctaStart}
              <ArrowRight className="h-5 w-5" />
            </Link>
            <a
              href="#pricing"
              className="inline-flex items-center justify-center min-h-11 px-4 font-semibold text-accent-cyan underline underline-offset-4 decoration-accent-cyan/50 hover:text-white transition-colors"
            >
              {t.ctaPlans}
            </a>
          </div>

          {/* Compact guarantee badge.
              NOTE: 40-day guarantee is a business commitment pending owner
              confirmation before production. */}
          <div className="flex justify-center">
            <p className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gray-800 bg-card/50 text-sm text-gray-400">
              <ShieldCheck className="h-4 w-4 text-accent-cyan shrink-0" />
              {guarantee.text}
            </p>
          </div>
        </div>

        <div className="mb-10 max-w-3xl w-full mx-auto">
          {!showVideo ? (
            <button
              type="button"
              onClick={() => setShowVideo(true)}
              className="relative w-full aspect-video bg-card border border-gray-800 rounded-2xl overflow-hidden group hover:border-accent-cyan/50 transition-colors"
            >
              <Image
                src={VIDEO_POSTER}
                alt=""
                fill
                priority
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 768px"
                unoptimized
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-20 h-20 rounded-full bg-black/60 border border-accent-cyan/60 flex items-center justify-center group-hover:bg-black/80 transition-colors">
                  <Play className="w-10 h-10 text-accent-cyan fill-accent-cyan" />
                </div>
              </div>
              <p className="absolute bottom-4 left-0 right-0 text-gray-200 text-sm">
                {t.videoCaption}
              </p>
            </button>
          ) : (
            <div className="relative w-full aspect-video bg-card border border-gray-800 rounded-2xl overflow-hidden">
              <video
                autoPlay
                controls
                playsInline
                poster={VIDEO_POSTER}
                className="w-full h-full object-cover"
                src="/videos/promo.mp4"
              >
                {t.videoNotSupported}
              </video>
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-8">
          <div className="flex items-center gap-2 text-gray-400">
            <Utensils className="h-5 w-5 text-accent-cyan" />
            <span>{t.badgeNutrition}</span>
          </div>
          <div className="flex items-center gap-2 text-gray-400">
            <Dumbbell className="h-5 w-5 text-accent-cyan" />
            <span>{t.badgeWorkout}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
