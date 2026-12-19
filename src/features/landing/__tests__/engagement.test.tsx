import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { Hero } from "../components/Hero";
import { FAQ } from "../components/FAQ";
import { ClosingCTA } from "../components/ClosingCTA";
import { StickyCTABar } from "../components/StickyCTABar";
import { LANDING_STRINGS } from "../i18n";
import { transformationImages } from "../data/transformations";
import { SUBSCRIPTION_PLANS } from "@/features/subscription/types";

describe("Hero", () => {
  it("shows the cheapest real plan price upfront", () => {
    render(<Hero />);
    const cheapest = SUBSCRIPTION_PLANS.reduce((a, b) => (b.price < a.price ? b : a));
    const usd = cheapest.priceUsdDisplay.replace("$", "\\$");
    expect(
      screen.getByText(new RegExp(`Desde \\${cheapest.priceDisplay} COP \\(≈ ${usd}\\) al mes`))
    ).toBeInTheDocument();
    expect(screen.queryByText(/\{price\}|\{usd\}/)).not.toBeInTheDocument();
  });

  it("primary CTA names the outcome and goes to the wizard", () => {
    render(<Hero />);
    const cta = screen.getByRole("link", { name: /CREAR MI PLAN/ });
    expect(cta).toHaveAttribute("href", "/wizard");
    expect(screen.getByRole("link", { name: "Ver planes" })).toHaveAttribute("href", "#pricing");
  });

  it("puts the primary CTA before the video in focus/reading order", () => {
    render(<Hero />);
    const cta = screen.getByRole("link", { name: /CREAR MI PLAN/ });
    const video = screen.getByRole("button", { name: /Mira como funciona/ });
    expect(cta.compareDocumentPosition(video) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows the coach's real face next to the byline", () => {
    render(<Hero />);
    expect(screen.getByAltText("Juan Camilo, entrenador de JCV 24 Fitness")).toBeInTheDocument();
  });

  it("plays the promo inline after the thumbnail is clicked", () => {
    const { container } = render(<Hero />);
    fireEvent.click(screen.getByRole("button", { name: /Mira como funciona/ }));
    const video = container.querySelector("video");
    expect(video).not.toBeNull();
    expect(video).toHaveAttribute("playsinline");
    expect(video).toHaveAttribute("poster", "/images/hero/promo-poster.webp");
  });
});

describe("FAQ accordion", () => {
  it("opens the first answer by default and exposes state to assistive tech", () => {
    render(<FAQ />);
    const buttons = screen.getAllByRole("button");
    expect(buttons[0]).toHaveAttribute("aria-expanded", "true");
    expect(buttons[1]).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("region", { name: buttons[0].textContent ?? "" })).toBeInTheDocument();
  });

  it("toggles one answer at a time", () => {
    render(<FAQ />);
    const buttons = screen.getAllByRole("button");
    fireEvent.click(buttons[1]);
    expect(buttons[0]).toHaveAttribute("aria-expanded", "false");
    expect(buttons[1]).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(buttons[1]);
    expect(buttons[1]).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });
});

describe("ClosingCTA", () => {
  it("ends the page with a wizard CTA and a WhatsApp option", () => {
    render(<ClosingCTA />);
    expect(screen.getByRole("heading", { name: "Tu plan esta a 8 preguntas" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /CREAR MI PLAN/ })).toHaveAttribute("href", "/wizard");
    expect(screen.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute(
      "href",
      expect.stringContaining("wa.me")
    );
  });
});

describe("landing copy honesty", () => {
  it("does not promise client quotes the gallery does not show", () => {
    const anyQuote = transformationImages.some((img) => img.quote);
    if (!anyQuote) {
      for (const lang of ["es", "en"] as const) {
        expect(LANDING_STRINGS[lang].gallery.introPost.trim().endsWith(":")).toBe(false);
      }
    }
  });

  it("states the wizard's real question count (8 question steps + summary)", () => {
    expect(LANDING_STRINGS.es.howItWorks.steps[0].description).toMatch(/8 preguntas/);
    expect(LANDING_STRINGS.en.howItWorks.steps[0].description).toMatch(/8 questions/);
    expect(LANDING_STRINGS.es.faq.items[0].answer).toMatch(/8 preguntas/);
  });
});

describe("StickyCTABar", () => {
  type Callback = (entries: Array<Partial<IntersectionObserverEntry>>) => void;
  const observers: Array<{ cb: Callback; targets: Element[] }> = [];

  afterEach(() => {
    observers.length = 0;
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  it("hides while the closing CTA is on screen", () => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        targets: Element[] = [];
        constructor(cb: Callback) {
          observers.push({ cb, targets: this.targets });
        }
        observe(el: Element) {
          this.targets.push(el);
        }
        disconnect() {}
        unobserve() {}
        takeRecords() {
          return [];
        }
      }
    );
    const hero = document.createElement("section");
    hero.id = "hero";
    const closing = document.createElement("section");
    closing.id = "closing-cta";
    document.body.append(hero, closing);

    const { container } = render(<StickyCTABar />);
    const bar = container.firstElementChild as HTMLElement;
    const heroObs = observers.find((o) => o.targets.includes(hero))!;
    const zoneObs = observers.find((o) => o.targets.includes(closing))!;

    act(() =>
      heroObs.cb([{ target: hero, isIntersecting: false, boundingClientRect: { bottom: -10 } as DOMRect }])
    );
    expect(bar).toHaveAttribute("aria-hidden", "false");

    act(() => zoneObs.cb([{ target: closing, isIntersecting: true }]));
    expect(bar).toHaveAttribute("aria-hidden", "true");

    act(() => zoneObs.cb([{ target: closing, isIntersecting: false }]));
    expect(bar).toHaveAttribute("aria-hidden", "false");
  });
});
