"use client";

import { ChevronRight, Clock, MapPin, Paperclip, Pencil, Trash2, X } from "lucide-react";
import type { Activity } from "@/types";
import { cleanActivityDescription, formatDateBR, weekdayShort } from "@/lib/pet-calculator";
import type { FormReportState } from "@/lib/form-report";
import { FORM_STATE_LOOK } from "./form-state-look";
import { AttachmentSourceMenu, type AttachmentSource } from "./AttachmentSourceMenu";
import { Modal } from "./Modal";

/** Opened by a tap on an activity: everything about it, with each action spelled out. */
export function ActivityDetails({
  activity,
  state,
  proofs,
  attachDisabled,
  onClose,
  onForms,
  onEdit,
  onDelete,
  onOpenProofs,
  onQuickAttach,
}: {
  activity: Activity;
  state: FormReportState;
  /** Undefined while the attachments are being read. */
  proofs?: number;
  attachDisabled?: boolean;
  onClose: () => void;
  onForms?: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onOpenProofs?: () => void;
  onQuickAttach?: (source: AttachmentSource) => void;
}) {
  const look = FORM_STATE_LOOK[state];
  const FormsIcon = look.icon;
  // The window closes first, so the next one (or the file picker) opens from the list.
  const leave = (next?: () => void) => () => { onClose(); next?.(); };
  return (
    <Modal isOpen onClose={onClose} label="Detalhes da atividade">
      <section className="activity-details">
        <header>
          <p>{weekdayShort(activity.date)}, {formatDateBR(activity.date)}</p>
          <button type="button" className="icon-button" aria-label="Fechar detalhes" onClick={onClose}><X size={20} aria-hidden="true" /></button>
        </header>
        <h2>{cleanActivityDescription(activity.description)}</h2>
        <ul className="activity-details-facts">
          <li><Clock size={18} aria-hidden="true" />{activity.start} às {activity.end}<strong>{activity.hours} h</strong></li>
          <li><MapPin size={18} aria-hidden="true" />{activity.modality}</li>
        </ul>
        <div className="activity-details-actions">
          {onForms && (
            <button type="button" data-state={state} onClick={leave(onForms)}>
              <FormsIcon size={20} aria-hidden="true" />
              <span>{state === "Pendente" ? "Enviar ao Forms" : state === "Enviado" ? "Enviado ao Forms" : "Revisar no Forms"}</span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          )}
          {proofs ? (
            <button type="button" onClick={leave(onOpenProofs)}>
              <Paperclip size={20} aria-hidden="true" />
              <span>Ver {proofs} {proofs === 1 ? "comprovante" : "comprovantes"}</span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          ) : proofs === 0 && onQuickAttach && (
            <AttachmentSourceMenu
              label="Anexar comprovante"
              triggerClassName="activity-details-attach"
              leadingIcon={<Paperclip size={20} aria-hidden="true" />}
              disabled={Boolean(attachDisabled)}
              onChoose={(source) => { onClose(); onQuickAttach(source); }}
            />
          )}
        </div>
        <footer>
          <button type="button" className="secondary-button" onClick={leave(onEdit)}><Pencil size={18} aria-hidden="true" />Editar</button>
          <button type="button" className="secondary-button" data-tone="danger" onClick={leave(onDelete)}><Trash2 size={18} aria-hidden="true" />Excluir</button>
        </footer>
      </section>
    </Modal>
  );
}
