"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import "./update-notice.css";

const BUILD_VERSION = process.env.NEXT_PUBLIC_BUILD_VERSION ?? "dev";
const CHECK_EVERY_MS = 30 * 60_000;
const MIN_GAP_MS = 5 * 60_000;

/**
 * Tabs left open for days keep running the build they loaded (phones and tablets rarely reload).
 * When the site was published again, offer a reload instead of letting the old app run.
 */
export function UpdateNotice() {
  const [available, setAvailable] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const lastCheck = useRef(0);

  useEffect(() => {
    if (BUILD_VERSION === "dev") return;
    let active = true;
    async function check() {
      if (Date.now() - lastCheck.current < MIN_GAP_MS) return;
      lastCheck.current = Date.now();
      try {
        const response = await fetch("/api/version", { cache: "no-store" });
        if (!response.ok) return;
        const { version } = (await response.json()) as { version?: string };
        if (active && version && version !== "dev" && version !== BUILD_VERSION) setAvailable(true);
      } catch {
        // Offline: check again later.
      }
    }
    const first = setTimeout(() => void check(), 15_000);
    const interval = setInterval(() => void check(), CHECK_EVERY_MS);
    const visibility = () => { if (document.visibilityState === "visible") void check(); };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("focus", visibility);
    return () => {
      active = false;
      clearTimeout(first);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("focus", visibility);
    };
  }, []);

  if (!available || dismissed) return null;
  return (
    <div className="update-notice screen-only" role="status">
      <RefreshCw size={18} aria-hidden="true" />
      <p>Há uma versão nova do PET Folha. Atualize para usar o login com Google e o PDF mais recente.</p>
      <div>
        <button type="button" className="update-notice-later" onClick={() => setDismissed(true)}>Agora não</button>
        <button type="button" className="primary-button" onClick={() => window.location.reload()}>Atualizar</button>
      </div>
    </div>
  );
}
