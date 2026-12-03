"use client";

import { useEffect, useRef } from "react";
import { CheckCircle2, Info, X } from "lucide-react";
import "./toast.css";

export type ToastTone = "success" | "info";
export interface ToastAction {
  label: string;
  onClick: () => void;
}

const DURATION_MS = 5000;

/** One notice in the corner stack. Pauses while hovered or focused; never takes focus. */
export function ToastItem({ message, tone = "success", action, onClose }: {
  message: string;
  tone?: ToastTone;
  action?: ToastAction;
  onClose: () => void;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remaining = useRef(DURATION_MS);
  const started = useRef(0);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);

  function resume() {
    if (timer.current) return;
    started.current = Date.now();
    timer.current = setTimeout(() => close.current(), remaining.current);
  }
  function pause() {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = null;
    remaining.current = Math.max(1500, remaining.current - (Date.now() - started.current));
  }

  useEffect(() => {
    started.current = Date.now();
    timer.current = setTimeout(() => close.current(), remaining.current);
    return () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  }, []);

  const Icon = tone === "info" ? Info : CheckCircle2;
  return (
    <li
      className="pet-toast"
      data-tone={tone}
      onMouseEnter={pause}
      onMouseLeave={(event) => { if (!event.currentTarget.contains(document.activeElement)) resume(); }}
      onFocus={pause}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) resume(); }}
    >
      <Icon size={20} aria-hidden="true" />
      <span className="pet-toast-message">{message}</span>
      {action && (
        <button type="button" className="text-button pet-toast-action" onClick={() => { action.onClick(); onClose(); }}>
          {action.label}
        </button>
      )}
      <button type="button" className="icon-button pet-toast-close" aria-label="Dispensar aviso" onClick={onClose}>
        <X size={16} aria-hidden="true" />
      </button>
    </li>
  );
}
