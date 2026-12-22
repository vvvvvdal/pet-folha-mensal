"use client";

import type { ReactNode } from "react";
import { ChevronDown, FileText, Image as ImageIcon } from "lucide-react";
import { ActionMenu } from "./ActionMenu";

export type AttachmentSource = "gallery" | "files";

export function AttachmentSourceMenu({
  label,
  ariaLabel,
  disabled,
  triggerClassName = "secondary-button",
  dataHas,
  leadingIcon,
  onChoose,
}: {
  label: string;
  ariaLabel?: string;
  disabled: boolean;
  triggerClassName?: string;
  dataHas?: "true" | "false";
  leadingIcon?: ReactNode;
  onChoose: (source: AttachmentSource) => void;
}) {
  return (
    <ActionMenu label="Origem do comprovante" width={320} disabled={disabled} dataHas={dataHas} triggerLabel={ariaLabel}
      triggerClassName={`${triggerClassName} attachment-source-trigger`}
      items={[
        { label: "Fotos da galeria", hint: "Imagens e capturas do aparelho.", icon: <ImageIcon size={20} aria-hidden="true" />, onSelect: () => onChoose("gallery") },
        { label: "PDF ou arquivos", hint: "Documentos PDF, pastas ou Drive.", icon: <FileText size={20} aria-hidden="true" />, onSelect: () => onChoose("files") },
      ]}>
      {leadingIcon}
      <span>{label}</span>
      <ChevronDown size={15} className="attachment-source-chevron" aria-hidden="true" />
    </ActionMenu>
  );
}
