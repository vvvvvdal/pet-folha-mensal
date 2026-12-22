"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import "./attachments-ui.css";

export interface ActionMenuItem {
  label: string;
  hint?: string;
  icon: ReactNode;
  tone?: "danger";
  onSelect: () => void;
}

/** A button and the menu that opens attached to it. Keyboard, focus and position are handled here. */
export function ActionMenu({
  children,
  label,
  items,
  width,
  disabled,
  triggerClassName,
  triggerLabel,
  dataHas,
}: {
  /** What the button shows. */
  children: ReactNode;
  /** Name of the menu for screen readers. */
  label: string;
  items: ActionMenuItem[];
  width: number;
  disabled?: boolean;
  triggerClassName: string;
  triggerLabel?: string;
  dataHas?: "true" | "false";
}) {
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const position = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    const panel = panelRef.current;
    if (!rect || !panel) return;
    const menuWidth = Math.min(width, window.innerWidth - 24);
    const preferRight = rect.left + menuWidth > window.innerWidth - 12 || rect.left > window.innerWidth / 2;
    const rawLeft = preferRight ? rect.right - menuWidth : rect.left;
    const left = Math.max(12, Math.min(rawLeft, window.innerWidth - menuWidth - 12));
    const estimatedHeight = 16 + items.length * (items.some((item) => item.hint) ? 76 : 48);
    const openAbove = rect.bottom + estimatedHeight + 16 > window.innerHeight && rect.top > estimatedHeight + 16;
    panel.style.width = `${menuWidth}px`;
    panel.style.left = `${left}px`;
    panel.style.right = "auto";
    if (openAbove) {
      panel.style.top = "auto";
      panel.style.bottom = `${Math.max(12, window.innerHeight - rect.top + 8)}px`;
    } else {
      panel.style.bottom = "auto";
      panel.style.top = `${Math.max(12, rect.bottom + 8)}px`;
    }
  };

  useEffect(() => {
    if (!open) return;
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [open]);

  return (
    <div className="attachment-source-anchor action-menu">
      <button
        ref={triggerRef}
        type="button"
        className={triggerClassName}
        data-has={dataHas}
        popoverTarget={menuId}
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="menu"
        aria-label={triggerLabel}
        disabled={disabled}
        onClick={position}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            position();
            panelRef.current?.showPopover();
            requestAnimationFrame(() => {
              const items = panelRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]');
              if (!items?.length) return;
              items[event.key === "ArrowUp" ? items.length - 1 : 0]?.focus();
            });
          }
        }}
      >
        {children}
      </button>
      <div
        ref={panelRef}
        id={menuId}
        popover="auto"
        role="menu"
        aria-label={label}
        className="attachment-source-popover"
        onBeforeToggle={(event) => {
          if (event.newState === "open") position();
        }}
        onToggle={(event) => {
          const next = event.newState === "open";
          setOpen(next);
          if (!next && (document.activeElement === document.body || panelRef.current?.contains(document.activeElement))) {
            triggerRef.current?.focus();
          }
        }}
        onKeyDown={(event) => {
          const items = Array.from(panelRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);
          const index = items.indexOf(document.activeElement as HTMLButtonElement);
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            items[(index + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
          }
          if (event.key === "Home" || event.key === "End") {
            event.preventDefault();
            items[event.key === "Home" ? 0 : items.length - 1]?.focus();
          }
          if (event.key === "Escape") {
            event.stopPropagation();
            panelRef.current?.hidePopover();
            triggerRef.current?.focus();
          }
        }}
      >
        {items.map((item) => (
          <button key={item.label} type="button" role="menuitem" data-tone={item.tone}
            onClick={() => { panelRef.current?.hidePopover(); item.onSelect(); }}>
            {item.icon}
            <span>
              <strong>{item.label}</strong>
              {item.hint && <small>{item.hint}</small>}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
