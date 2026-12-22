"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ChevronLeft, X } from "lucide-react";
import "./mobile-app.css";

const PHONE = "(max-width: 899px)";
/** How far from the top of a sheet a drag may start (the grip and the title). */
const HANDLE_ZONE = 64;

/** Phones: dragging a sheet down by its grip or header closes it, like native bottom sheets. */
function useDragToClose(ref: React.RefObject<HTMLDialogElement | null>, active: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !active) return;
    let sheet: HTMLElement | null = null;
    let startY = 0;
    let offset = 0;
    const down = (event: PointerEvent) => {
      const target = event.target as Element;
      if (!window.matchMedia(PHONE).matches) return;
      if (target.closest("button, a, input, select, textarea, label")) return;
      sheet = dialog.firstElementChild as HTMLElement | null;
      if (!sheet) return;
      const inHandle = target.closest(".editor-head") || event.clientY - sheet.getBoundingClientRect().top < HANDLE_ZONE;
      if (!inHandle || sheet.scrollTop > 0) { sheet = null; return; }
      startY = event.clientY;
      offset = 0;
      sheet.style.transition = "none";
      dialog.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!sheet) return;
      offset = Math.max(0, event.clientY - startY);
      sheet.style.transform = offset ? `translateY(${offset}px)` : "";
    };
    const up = () => {
      const current = sheet;
      if (!current) return;
      sheet = null;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      current.style.transition = reduce ? "" : "transform 180ms ease-out";
      current.style.transform = "";
      if (offset > Math.min(120, current.offsetHeight / 4)) closeRef.current();
    };
    dialog.addEventListener("pointerdown", down);
    dialog.addEventListener("pointermove", move);
    dialog.addEventListener("pointerup", up);
    dialog.addEventListener("pointercancel", up);
    return () => {
      dialog.removeEventListener("pointerdown", down);
      dialog.removeEventListener("pointermove", move);
      dialog.removeEventListener("pointerup", up);
      dialog.removeEventListener("pointercancel", up);
    };
  }, [ref, active]);
}

let openPages = 0;

/** Phones: a page takes one step in the history, so the system's back gesture closes it instead of leaving the app. */
function useBackCloses(active: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });
  useEffect(() => {
    if (!active || !window.matchMedia(PHONE).matches) return;
    const onPage = () => Boolean((window.history.state as { petPage?: boolean } | null)?.petPage);
    // The router's own state is copied: Next.js reloads when it finds an entry without it.
    if (!onPage()) window.history.pushState({ ...window.history.state, petPage: true }, "");
    openPages += 1;
    const back = () => { if (!onPage()) closeRef.current(); };
    window.addEventListener("popstate", back);
    return () => {
      window.removeEventListener("popstate", back);
      openPages -= 1;
      // Closed by its button: remove the step. The wait lets React remount the effect in development.
      setTimeout(() => { if (openPages === 0 && onPage()) window.history.back(); }, 0);
    };
  }, [active]);
}

/** The close button of a `phonePage`: an X on computers, a back arrow on phones. */
export function PageCloseIcon() {
  return <><X size={20} className="page-close" aria-hidden="true" /><ChevronLeft size={24} className="page-back" aria-hidden="true" /></>;
}

// Native dialogs provide focus containment, Escape and focus restoration,
// including when a confirmation opens above another dialog.
export function Modal({
  isOpen,
  onClose,
  label,
  variant = "default",
  phonePage = false,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  label: string;
  /** default: a sheet on phones, a centered card on computers; editor: a tall form sheet; alert: a centered confirmation. */
  variant?: "default" | "editor" | "alert";
  /** Phones: a full page that comes in from the right, for rows with a chevron. Its header needs `data-page-head`. */
  phonePage?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const downOnBackdrop = useRef(false);
  useDragToClose(ref, isOpen && variant !== "alert" && !phonePage, onClose);
  useBackCloses(isOpen && phonePage, onClose);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !isOpen) return;
    const previousFocus = document.activeElement;
    // The page behind stops scrolling through CSS on <html> (mobile-app.css). Locking <body> as
    // well would turn it into its own scroll box and drop the sticky bottom bar to the page end.
    dialog.showModal();
    return () => {
      dialog.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus();
    };
  }, [isOpen]);

  return (
    <dialog
      ref={ref}
      className={"pet-dialog screen-only " + (variant === "editor" ? "pet-dialog-editor" : variant === "alert" ? "pet-dialog-alert" : "pet-dialog-sheet") + (phonePage ? " pet-dialog-page" : "")}
      aria-label={label}
      // Phones: a tap on the dim around a sheet closes it, as on iOS. Alerts wait for a choice.
      onPointerDown={(event) => { downOnBackdrop.current = event.target === event.currentTarget; }}
      onClick={(event) => {
        if (variant === "alert" || !downOnBackdrop.current || event.target !== event.currentTarget) return;
        downOnBackdrop.current = false;
        if (window.matchMedia(PHONE).matches) onClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {children}
    </dialog>
  );
}
