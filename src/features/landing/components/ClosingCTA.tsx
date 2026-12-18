"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { WhatsAppIcon } from "./WhatsAppIcon";
import { useLanguage } from "@/features/shared/hooks/useLanguage";
import { LANDING_STRINGS } from "../i18n";
import { buildWhatsAppUrl } from "../utils/whatsapp";

/**
 * Last block of the landing (after the FAQ). People who read to the end
 * leave with one clear next step instead of a dead end: create the plan, or
 * ask on WhatsApp.
 */
export function ClosingCTA() {
  const { lang } = useLanguage();
  const strings = LANDING_STRINGS[lang];
  const t = strings.closingCta;

  return (
    <section id="closing-cta" aria-labelledby="closing-cta-title" className="py-20 px-4">
      <div className="max-w-2xl mx-auto text-center">
        <h2 id="closing-cta-title" className="text-4xl md:text-5xl font-black text-white mb-4">
          {t.title}
        </h2>
        <p className="text-lg text-gray-300 mb-8">{t.text}</p>
        <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 items-center justify-center">
          <Link
            href="/wizard"
            className="btn-cta inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-bold"
          >
            {t.cta}
            <ArrowRight className="h-5 w-5" />
          </Link>
          <a
            href={buildWhatsAppUrl(strings.whatsapp.genericMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 min-h-11 px-4 text-left font-semibold text-gray-300 hover:text-white transition-colors"
          >
            <WhatsAppIcon className="w-5 h-5" />
            {strings.pricing.whatsappAsk}
          </a>
        </div>
      </div>
    </section>
  );
}
