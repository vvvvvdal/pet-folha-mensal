"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CloudAlert, CloudCheck, CloudOff, CloudUpload, RefreshCw } from "lucide-react";
import type { DriveSync } from "@/lib/use-drive-sync";
import { GOOGLE_LOGIN_URL } from "@/lib/google-session";
import { InlineSpinner } from "./LoadingStates";
import "./google-sync.css";

function relative(iso: string | undefined, now: number) {
  if (!iso) return "";
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

/** Replaces "Salvar cópia" in the top bar when the account syncs with Google Drive. */
export function SyncStatus({ sync }: { sync: Pick<DriveSync, "status" | "pending" | "lastSynced" | "error" | "flush"> }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const { status, pending, lastSynced } = sync;

  if (status === "reauth")
    return (
      <span className="sync-status" data-state="reauth">
        <span className="sync-status-text">Cópia no Drive parada</span>
        <a className="secondary-button sync-reconnect" href={GOOGLE_LOGIN_URL} aria-label="Cópia no Drive parada. Reconectar ao Google" title="Cópia no Drive parada. Toque para reconectar">
          <CloudAlert className="sync-phone-icon" size={20} aria-hidden="true" />
          <span className="sync-reconnect-label">Reconectar<span className="sync-reconnect-suffix"> ao Google</span></span>
        </a>
      </span>
    );

  // Phones show only the icon: while sending, a blue cloud inside a spinning ring.
  const sending = (
    <>
      <InlineSpinner size={18} />
      <CloudUpload className="sync-phone-icon" size={20} aria-hidden="true" />
    </>
  );
  const labels: Record<string, { icon: ReactNode; text: string }> = {
    syncing: { icon: sending, text: "Enviando para o Drive…" },
    pending: { icon: sending, text: pending ? "Alterações aguardando envio" : "Enviando para o Drive…" },
    offline: { icon: <CloudOff size={18} aria-hidden="true" />, text: pending ? `Sem conexão · ${pending} ${pending === 1 ? "mês vai" : "meses vão"} quando voltar` : "Sem conexão" },
    error: { icon: <CloudAlert size={18} aria-hidden="true" />, text: "Falha ao enviar" },
    saved: { icon: <CloudCheck size={18} aria-hidden="true" />, text: lastSynced ? `Salvo no Drive · ${relative(lastSynced, now)}` : "Google Drive conectado" },
    idle: { icon: <CloudCheck size={18} aria-hidden="true" />, text: lastSynced ? `Salvo no Drive · ${relative(lastSynced, now)}` : "Google Drive conectado" },
  };
  const { icon, text } = labels[status] ?? labels.idle;
  const detail = status === "error" && sync.error ? `${text}: ${sync.error}` : text;
  // Only the text is the live region, so the phone bubble (same text) is not announced twice.
  return (
    <span className="sync-status" data-state={status} title={detail}>
      {icon}
      <span className="sync-status-text" role="status">{text}</span>
      {status === "error" && (
        <button type="button" className="sync-retry" aria-label="Falha ao enviar. Tentar de novo" onClick={() => void sync.flush()}>
          <RefreshCw size={16} aria-hidden="true" />
        </button>
      )}
      <SyncDetails text={text} error={status === "error" ? sync.error : undefined} onRetry={status === "error" ? () => void sync.flush() : undefined} />
    </span>
  );
}

/** Phones show only the icon; tapping it opens a small bubble with the same text as the desktop pill (like the cloud in Google Docs). */
function SyncDetails({ text, error, onRetry }: { text: string; error?: string; onRetry?: () => void }) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  function place() {
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!trigger || !panel) return;
    // Right edge under the icon when it fits; otherwise slide left/right to stay 12px inside the screen.
    const rect = trigger.getBoundingClientRect();
    const width = Math.min(280, window.innerWidth - 24);
    const left = Math.min(Math.max(12, rect.right - width), window.innerWidth - width - 12);
    panel.style.setProperty("--sync-top", `${rect.bottom + 8}px`);
    panel.style.setProperty("--sync-left", `${left}px`);
    panel.style.setProperty("--sync-width", `${width}px`);
  }
  return (
    <>
      <button ref={triggerRef} type="button" className="sync-phone-trigger" popoverTarget={id} aria-expanded={open} aria-controls={id} aria-label={`${text}. Ver detalhes`} />
      <div ref={panelRef} id={id} popover="auto" className="sync-popover" role="dialog" aria-label="Cópia no Drive"
        onBeforeToggle={(event) => { if (event.newState === "open") place(); }}
        onToggle={(event) => setOpen(event.newState === "open")}>
        <p>{text}</p>
        {error && <small>{error}</small>}
        {onRetry && (
          <button type="button" className="secondary-button" onClick={() => { panelRef.current?.hidePopover(); onRetry(); }}>
            <RefreshCw size={16} aria-hidden="true" />Tentar de novo
          </button>
        )}
      </div>
    </>
  );
}
