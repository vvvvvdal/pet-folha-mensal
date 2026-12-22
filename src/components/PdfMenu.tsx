"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, CloudUpload, Download, ExternalLink, FileText, FolderOpen, Printer, Share2 } from "lucide-react";
import { formatMegabytes } from "@/lib/attachments";
import { InlineSpinner } from "./LoadingStates";
import "./pdf-menu.css";

export interface PdfMenuDrive {
  onSave: () => void;
  savedUrl?: string;
}

/**
 * One "PDF" button with the actions stacked in a menu, like the Drive menu.
 * Opening the menu prepares the PDF; once it is ready each item acts on the person's own tap,
 * so browsers allow the download, the print dialog and the new tab.
 */
export function PdfMenu({ file, partial, preparing, progress, disabled, onPrepare, drive }: {
  file: File | null;
  partial?: boolean;
  preparing: boolean;
  progress: { done: number; total: number } | null;
  disabled?: boolean;
  onPrepare: () => void;
  drive?: PdfMenuDrive;
}) {
  const menuId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [frameReady, setFrameReady] = useState(false);
  const [printFallback, setPrintFallback] = useState(false);
  const [touch, setTouch] = useState(false);

  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)");
    const update = () => setTouch(coarse.matches);
    update();
    coarse.addEventListener("change", update);
    return () => coarse.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const frameId = requestAnimationFrame(() => { setUrl(objectUrl); setFrameReady(false); setPrintFallback(false); });
    return () => {
      cancelAnimationFrame(frameId);
      URL.revokeObjectURL(objectUrl);
      setUrl("");
    };
  }, [file]);

  const share = Boolean(file && touch && typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] }));
  const ready = Boolean(file && url);

  function position() {
    const button = trigger.current;
    const menu = panel.current;
    if (!button || !menu) return;
    const rect = button.getBoundingClientRect();
    const width = Math.min(320, window.innerWidth - 24);
    const left = Math.min(Math.max(12, rect.right - width), window.innerWidth - width - 12);
    menu.style.setProperty("--pdf-top", `${Math.round(rect.bottom + 8)}px`);
    menu.style.setProperty("--pdf-left", `${Math.round(left)}px`);
  }

  useEffect(() => {
    if (!open) return;
    const update = () => position();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open]);

  const close = () => panel.current?.hidePopover();

  function print() {
    if (!file) return;
    if (share) {
      close();
      void navigator.share({ files: [file] }).catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) setPrintFallback(true);
      });
      return;
    }
    try {
      const preview = frame.current?.contentWindow;
      if (!preview) throw new Error();
      close();
      preview.focus();
      preview.print();
    } catch {
      setPrintFallback(true);
    }
  }

  const canPrintHere = !touch && !printFallback;

  return (
    <div className="pdf-menu">
      <button
        ref={trigger}
        type="button"
        className="primary-button pdf-menu-trigger"
        popoverTarget={menuId}
        aria-expanded={open}
        aria-controls={menuId}
        disabled={disabled}
      >
        {preparing ? <InlineSpinner size={18} /> : <FileText size={18} aria-hidden="true" />}
        PDF
        <ChevronDown size={16} className="pdf-menu-chevron" aria-hidden="true" />
      </button>
      <div
        ref={panel}
        id={menuId}
        popover="auto"
        className="pdf-menu-panel"
        role="region"
        aria-label="Opções do PDF"
        onBeforeToggle={(event) => {
          if (event.newState !== "open") return;
          position();
          if (!file && !preparing) onPrepare();
        }}
        onToggle={(event) => {
          setOpen(event.newState === "open");
          // Preparing the PDF disables the button for a moment, and the focus is lost with it.
          if (event.newState === "closed" && document.activeElement === document.body) trigger.current?.focus();
        }}
      >
        <div className="pdf-menu-file" aria-live="polite">
          {ready && file ? (
            <>
              <FileText size={20} aria-hidden="true" />
              <span>
                <strong>{file.name}</strong>
                <small>{formatMegabytes(file.size)}{partial ? " · sem os comprovantes" : ""}</small>
              </span>
            </>
          ) : (
            <>
              <InlineSpinner size={20} />
              <span>
                <strong>Preparando PDF…</strong>
                <small>{progress?.total ? `Comprovante ${progress.done} de ${progress.total}` : "Montando a folha"}</small>
              </span>
              {progress?.total ? (
                <span className="pdf-menu-progress" aria-hidden="true">
                  <span style={{ width: `${Math.max(6, Math.round((progress.done / progress.total) * 100))}%` }} />
                </span>
              ) : null}
            </>
          )}
        </div>

        <div className="pdf-menu-items">
          {/* Phones: the system share sheet comes first. It sends to WhatsApp, saves to Files and prints. */}
          {share && (
            <button type="button" disabled={!ready} onClick={print}><Share2 size={18} aria-hidden="true" />Compartilhar ou imprimir</button>
          )}
          {ready ? (
            <a href={url} download={file!.name} onClick={() => close()}>
              <Download size={18} aria-hidden="true" />Baixar PDF
            </a>
          ) : (
            <button type="button" disabled><Download size={18} aria-hidden="true" />Baixar PDF</button>
          )}
          {share ? null : canPrintHere ? (
            <button type="button" disabled={!ready || !frameReady} onClick={print}>
              <Printer size={18} aria-hidden="true" />Imprimir
            </button>
          ) : ready ? (
            <a href={url} target="_blank" rel="noopener" onClick={() => close()}>
              <Printer size={18} aria-hidden="true" />
              <span>Abrir para imprimir<small>Use Imprimir no menu do navegador.</small></span>
            </a>
          ) : null}
          {ready ? (
            <a href={url} target="_blank" rel="noopener" onClick={() => close()}>
              <ExternalLink size={18} aria-hidden="true" />Abrir em nova aba
            </a>
          ) : (
            <button type="button" disabled><ExternalLink size={18} aria-hidden="true" />Abrir em nova aba</button>
          )}
          {drive && (
            <>
              <hr />
              <button type="button" disabled={!ready || partial} onClick={() => { close(); drive.onSave(); }}>
                <CloudUpload size={18} aria-hidden="true" />Salvar no Drive
              </button>
              {drive.savedUrl && (
                <a href={drive.savedUrl} target="_blank" rel="noopener" onClick={() => close()}>
                  <FolderOpen size={18} aria-hidden="true" />Abrir PDF no Drive
                </a>
              )}
            </>
          )}
        </div>
      </div>
      {ready && !touch && !printFallback && (
        <iframe ref={frame} src={url} title="Documento para impressão" tabIndex={-1} aria-hidden="true" className="pdf-print-frame" onLoad={() => setFrameReady(true)} />
      )}
    </div>
  );
}
