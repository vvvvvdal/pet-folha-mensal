"use client";

import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText, X } from "lucide-react";
import { formatMegabytes } from "@/lib/attachments";
import { Modal } from "./Modal";

export type SheetPdfAction = "download";

/** Download step for flows outside the Folha menu (the exit checklist): the tap here starts the download. */
export function SheetPdfResult({ file, onClose }: {
  file: File;
  action?: SheetPdfAction;
  onClose: () => void;
}) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    const update = requestAnimationFrame(() => setUrl(objectUrl));
    return () => {
      cancelAnimationFrame(update);
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  return (
    <Modal isOpen onClose={onClose} label="PDF pronto">
      <div className="pdf-result">
        <div className="pdf-result-head">
          <FileText size={22} aria-hidden="true" />
          <div>
            <h2>PDF pronto</h2>
            <p>{file.name} · {formatMegabytes(file.size)}</p>
          </div>
          <button type="button" className="icon-button" aria-label="Fechar" onClick={onClose}><X size={18} aria-hidden="true" /></button>
        </div>
        {url && (
          <div className="pdf-result-actions">
            <a href={url} target="_blank" rel="noopener" className="secondary-button"><ExternalLink size={16} aria-hidden="true" />Abrir</a>
            <a href={url} download={file.name} className="primary-button"><Download size={16} aria-hidden="true" />Baixar PDF</a>
          </div>
        )}
      </div>
    </Modal>
  );
}
