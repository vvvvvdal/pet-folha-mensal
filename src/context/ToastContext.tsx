"use client";

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ToastItem, type ToastAction, type ToastTone } from "@/components/Toast";

export interface ToastOptions {
  message: string;
  tone?: ToastTone;
  action?: ToastAction;
  /** Same id replaces the toast already on screen instead of stacking a new one. */
  id?: string;
}

interface ToastEntry extends ToastOptions {
  id: string;
  revision: number;
}

interface ToastApi {
  toast: (options: ToastOptions | string) => void;
  /** Adds or removes the action of a toast still on screen. */
  setAction: (id: string, action: ToastAction | undefined) => void;
  dismiss: (id: string) => void;
}

const MAX_TOASTS = 3;
const ToastContext = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const viewport = useRef<HTMLElement>(null);
  const counter = useRef(0);
  const shown = useRef(0);

  const toast = useCallback((input: ToastOptions | string) => {
    const options = typeof input === "string" ? { message: input } : input;
    counter.current += 1;
    const entry: ToastEntry = { ...options, id: options.id ?? `toast-${counter.current}`, revision: counter.current };
    setToasts((current) => [...current.filter((item) => item.id !== entry.id), entry].slice(-MAX_TOASTS));
  }, []);

  const setAction = useCallback((id: string, action: ToastAction | undefined) => {
    setToasts((current) => current.some((item) => item.id === id && item.action !== action)
      ? current.map((item) => item.id === id ? { ...item, action } : item)
      : current);
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  // The stack lives in the top layer, so a new toast also shows above an open dialog.
  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element || typeof element.showPopover !== "function") return;
    const newest = toasts.at(-1)?.revision ?? 0;
    try {
      if (!toasts.length) {
        if (element.matches(":popover-open")) element.hidePopover();
      } else if (newest !== shown.current || !element.matches(":popover-open")) {
        if (element.matches(":popover-open")) element.hidePopover();
        element.showPopover();
      }
    } catch {
      // Popover unsupported: the stack still shows as a fixed element.
    }
    shown.current = newest;
  }, [toasts]);

  const api = useMemo(() => ({ toast, setAction, dismiss }), [toast, setAction, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <section ref={viewport} className="toast-viewport screen-only" popover="manual" aria-label="Avisos">
        <ol aria-live="polite" aria-relevant="additions">
          {toasts.map((item) => (
            <ToastItem
              key={`${item.id}-${item.revision}`}
              message={item.message}
              tone={item.tone}
              action={item.action}
              onClose={() => dismiss(item.id)}
            />
          ))}
        </ol>
      </section>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast precisa estar dentro de ToastProvider");
  return context;
}
