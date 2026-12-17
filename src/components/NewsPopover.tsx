"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { RELEASES } from "@/lib/releases";
import { ReleaseNotes } from "./ReleaseNotes";

const KEY = "pet_folha_last_seen_release";
const releaseKey = (release: typeof RELEASES[number]) => `${release.date} ${release.title}`;

export function NewsPopover({ id, variant = "app" }: { id?: string; variant?: "entry" | "app" }) {
  const generatedId = useId();
  const panelId = id || `news-${generatedId}`;
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState<string | null>(releaseKey(RELEASES[0]));
  const [sessionSeen, setSessionSeen] = useState<string | null>(null);
  useEffect(() => {
    const update = () => {
      try { setSeen(localStorage.getItem(KEY)); } catch { setSeen(null); }
    };
    update();
    window.addEventListener("pet-news-seen", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("pet-news-seen", update);
      window.removeEventListener("storage", update);
    };
  }, []);
  const unseenCount = (marker: string | null) => {
    const index = RELEASES.findIndex((release) => releaseKey(release) === marker);
    if (index >= 0) return index;
    return marker ? RELEASES.filter((release) => release.date > marker.slice(0, 10)).length : RELEASES.length;
  };
  // Phones show Novidades as a bottom sheet (mobile-app.css): no anchoring to the bell there.
  const isPhone = () => window.matchMedia("(max-width: 899px)").matches;
  const position = () => {
    if (isPhone()) return;
    const rect = trigger.current?.getBoundingClientRect();
    if (!rect || !panel.current) return;
    panel.current.style.setProperty("--news-top", `${rect.bottom + 12}px`);
    panel.current.style.setProperty("--news-right", `${Math.max(12, window.innerWidth - rect.right)}px`);
  };
  useEffect(() => {
    if (!open || isPhone()) return;
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [open]);
  // Phones: dragging the sheet down by its header closes it, like the dialogs (Modal.tsx).
  const drag = useRef<{ y: number; offset: number } | null>(null);
  const endDrag = () => {
    const current = drag.current;
    const sheet = panel.current;
    drag.current = null;
    if (!current || !sheet) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sheet.style.transition = reduce ? "" : "transform 180ms ease-out";
    sheet.style.transform = "";
    if (current.offset > Math.min(120, sheet.offsetHeight / 4)) sheet.hidePopover();
  };
  const dragHandlers = {
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      if (!isPhone() || (event.target as Element).closest("button")) return;
      drag.current = { y: event.clientY, offset: 0 };
      if (panel.current) panel.current.style.transition = "none";
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      if (!drag.current || !panel.current) return;
      drag.current.offset = Math.max(0, event.clientY - drag.current.y);
      panel.current.style.transform = drag.current.offset ? `translateY(${drag.current.offset}px)` : "";
    },
    onPointerUp: () => endDrag(),
    onPointerCancel: () => endDrag(),
  };
  return <div className={`news-anchor news-${variant}`}>
    <button ref={trigger} type="button" className="icon-button news-button" popoverTarget={panelId}
      aria-expanded={open} aria-controls={panelId} aria-label={open ? "Fechar novidades" : "Novidades"}
      title="Novidades" onClick={position}>
      <Bell size={20} aria-hidden="true" />
      {unseenCount(seen) > 0 && <span className="news-dot" aria-label="Atualização disponível" />}
    </button>
    <div ref={panel} id={panelId} popover="auto" role="region" aria-label="Novidades" className="news-popover"
      onBeforeToggle={(event) => {
        if (event.newState === "open") {
          position();
          setSessionSeen(seen);
          // Mark as read here: "beforetoggle" fires at once, while "toggle" is queued and an open
          // followed quickly by a close coalesces into a single "closed" event.
          const latest = releaseKey(RELEASES[0]);
          setSeen(latest);
          try { localStorage.setItem(KEY, latest); } catch { /* Readable without storage. */ }
          window.dispatchEvent(new Event("pet-news-seen"));
        }
      }}
      onToggle={(event) => {
        const next = event.newState === "open";
        setOpen(next);
        if (next) return;
        if (document.activeElement === document.body || panel.current?.contains(document.activeElement)) {
          trigger.current?.focus();
        }
      }}>
      <header {...dragHandlers}>
        <div><h2>Novidades</h2><p>{unseenCount(sessionSeen) ? `${unseenCount(sessionSeen)} novas desde a sua última visita` : "Você está em dia com as atualizações."}</p></div>
        <button type="button" className="secondary-button news-done" onClick={() => panel.current?.hidePopover()}>OK</button>
      </header>
      <div className="news-scroll"><ReleaseNotes variant="popover" unreadCount={unseenCount(sessionSeen)} /></div>
    </div>
  </div>;
}
