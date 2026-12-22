"use client";

import { useEffect, useRef } from "react";
import { PetSymbol } from "./PetSymbol";
import "./app-splash.css";

/** Where the symbol lands: the logo in the computer sidebar, beside the title on phones, or in the home page header. */
const TARGETS = [".app-sidebar .brand img", ".mobile-brand .brand img", ".entry-header .brand img"];
/** Pieces and name finish assembling at about 1.06 s; a short hold lets the logo read before it flies. */
const HOLD_MS = 150;
/** Never keep the opening longer than this, even if the app is still loading. */
const MAX_MS = 4000;
const NAME = "PET Folha";

function visibleTarget(): HTMLElement | null {
  for (const selector of TARGETS) {
    const element = document.querySelector<HTMLElement>(selector);
    const rect = element?.getBoundingClientRect();
    if (element && rect && rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight) return element;
  }
  return null;
}

const appReady = () => !!visibleTarget() || !!document.querySelector(".app-topbar");

/**
 * Opening animation, once per app session (the theme script in layout.tsx sets html[data-pet-splash]).
 * The pieces assemble with CSS alone, before React loads; this component then flies the symbol onto
 * the app's own logo, when there is one, and removes the layer. A tap, click or key skips it.
 */
export function AppSplash() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const splash = ref.current;
    if (!splash || !root.hasAttribute("data-pet-splash")) return;
    const symbol = splash.querySelector<SVGSVGElement>(".app-splash-symbol")!;
    const backdrop = splash.querySelector<HTMLElement>(".app-splash-bg")!;
    const words = splash.querySelectorAll<HTMLElement>(".app-splash-name, .app-splash-sub");
    // Development runs effects twice (StrictMode): everything below stops once cleaned up.
    let cancelled = false;
    let done = false;
    let skipped = false;
    let deadline = 0;
    let hold = 0;
    let observer: MutationObserver | undefined;

    const finish = () => {
      root.removeAttribute("data-pet-splash");
      splash.removeAttribute("data-waiting");
    };

    const fly = async () => {
      if (done || cancelled) return;
      done = true;
      observer?.disconnect();
      window.clearTimeout(deadline);
      splash.removeAttribute("data-waiting");
      const fast = skipped;
      // Jump the assembly to its end (a skip mid-way) and stop the breathing loop before measuring.
      for (const animation of splash.getAnimations({ subtree: true })) {
        try { animation.finish(); } catch { animation.cancel(); }
      }
      const from = symbol.getBoundingClientRect();
      const logo = visibleTarget();
      const target = logo?.getBoundingClientRect();
      // One logo on screen at a time: the app's own waits until the symbol lands on it.
      if (logo) logo.style.opacity = "0";
      const ease = "cubic-bezier(0.32, 0.72, 0, 1)";
      const duration = fast ? 150 : 420;
      const transform = target
        ? `translate(${target.left + target.width / 2 - (from.left + from.width / 2)}px, ${target.top + target.height / 2 - (from.top + from.height / 2)}px) scale(${target.width / from.width})`
        : "scale(0.6)";
      words.forEach((word) => word.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(-6px)" }], { duration: fast ? 100 : 160, easing: "ease-in", fill: "forwards" }));
      backdrop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duration - 60, delay: fast ? 0 : 120, easing: "ease-out", fill: "forwards" });
      const flight = symbol.animate([{ transform: "none" }, { transform }], { duration, easing: ease, fill: "forwards" });
      await flight.finished.catch(() => undefined);
      if (logo) logo.style.opacity = "";
      // The symbol now sits exactly over the app's logo; a quick fade hands over to it.
      await symbol.animate([{ opacity: 1 }, { opacity: 0 }], { duration: target ? 90 : 160, fill: "forwards" }).finished.catch(() => undefined);
      finish();
    };

    const skip = () => {
      skipped = true;
      void fly();
    };

    const whenReady = () => {
      if (appReady()) {
        void fly();
        return;
      }
      // The app is still loading: the assembled logo breathes until the app shows up.
      splash.setAttribute("data-waiting", "");
      observer = new MutationObserver(() => { if (appReady()) void fly(); });
      observer.observe(document.body, { childList: true, subtree: true });
    };

    const pieces = splash.getAnimations({ subtree: true });
    const assembled = Promise.all(pieces.map((animation) => animation.finished)).catch(() => undefined);
    void assembled.then(() => {
      if (!cancelled) hold = window.setTimeout(() => { if (!done && !cancelled) whenReady(); }, HOLD_MS);
    });
    deadline = window.setTimeout(() => void fly(), Math.max(0, MAX_MS - performance.now()));

    splash.addEventListener("pointerdown", skip);
    window.addEventListener("keydown", skip, { once: true });
    return () => {
      cancelled = true;
      observer?.disconnect();
      window.clearTimeout(deadline);
      window.clearTimeout(hold);
      splash.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, []);

  return (
    <div ref={ref} className="app-splash" aria-hidden="true">
      <div className="app-splash-bg" />
      <div className="app-splash-stage">
        <PetSymbol className="app-splash-symbol" />
        <p className="app-splash-name">
          {NAME.split("").map((letter, index) => (
            <span key={index} style={{ animationDelay: `${450 + index * 35}ms` }}>{letter === " " ? " " : letter}</span>
          ))}
        </p>
        <p className="app-splash-sub">PET-Saúde Clima · UFG</p>
      </div>
    </div>
  );
}
