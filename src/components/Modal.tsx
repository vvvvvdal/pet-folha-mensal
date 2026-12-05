"use client";

import { useEffect, useRef, type ReactNode } from "react";

const PHONE = "(max-width: 899px)";

/** Phones: dragging an editor sheet down by its header closes it, like native bottom sheets. */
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
      if (event.pointerType === "mouse" || !window.matchMedia(PHONE).matches) return;
      if (!target.closest(".editor-head") || target.closest("button, a, input, select, textarea")) return;
      sheet = dialog.firstElementChild as HTMLElement | null;
      if (!sheet) return;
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

// Native dialogs provide focus containment, Escape and focus restoration,
// including when a confirmation opens above another dialog.
export function Modal({
  isOpen,
  onClose,
  label,
  variant = "default",
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  label: string;
  variant?: "default" | "editor";
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useDragToClose(ref, isOpen && variant === "editor", onClose);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !isOpen) return;
    const previousFocus = document.activeElement;
    dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus();
    };
  }, [isOpen]);

  return (
    <dialog
      ref={ref}
      className={"pet-dialog screen-only" + (variant === "editor" ? " pet-dialog-editor" : "")}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {children}
    </dialog>
  );
}
