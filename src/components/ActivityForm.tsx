"use client";

import { createPortal } from "react-dom";
import { useEffect, useState, type FormEvent } from "react";
import type { SpeechActivity, SpeechField } from "@/lib/voice-activity";
import { Activity, ModalityType, ActivityTemplate } from "@/types";
import {
  calcPetHours,
  cleanActivityDescription,
  getCurrentMonth,
  getDefaultActivityDate,
} from "@/lib/pet-calculator";
import { Plus, X } from "lucide-react";
import { DateInput, TimeInput } from "./DateInput";
import { Modal } from "./Modal";
import { VoiceFill } from "./VoiceFill";
import { useDialog } from "@/context/DialogContext";
import "./frequency-redesign.css";

interface ActivityFormProps {
  onSave: (
    data: Omit<Activity, "id" | "hours">,
    editingId?: string,
  ) => boolean | void;
  defaultGatNumber?: string;
  defaultGatName?: string;
  templates?: ActivityTemplate[];
  monthKey?: string;
  onDirtyChange?: (dirty: boolean) => void;
  /** Where the "Adicionar atividade" button goes (title row of Frequência). */
  actionSlot?: HTMLDivElement | null;
}

export function ActivityForm({
  onSave,
  defaultGatNumber = "04",
  defaultGatName = "Mangaba",
  templates = [],
  monthKey = getCurrentMonth(),
  onDirtyChange,
  actionSlot,
}: ActivityFormProps) {
  const [date, setDate] = useState(() => getDefaultActivityDate(monthKey));
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [modality, setModality] = useState<ModalityType>("Síncrona virtual");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  // Fields just filled by "Preencher falando", marked for a moment so the person sees what changed.
  const [spoken, setSpoken] = useState<string[]>([]);
  const { confirm } = useDialog();
  useEffect(() => {
    if (error) document.getElementById("activity-error")?.scrollIntoView({ block: "nearest" });
  }, [error]);
  useEffect(() => {
    if (!spoken.length) return;
    const timer = window.setTimeout(() => setSpoken([]), 1800);
    return () => window.clearTimeout(timer);
  }, [spoken]);
  const hours = calcPetHours(start, end);
  const [year, month] = monthKey.split("-").map(Number);
  const lastDate = `${monthKey}-${new Date(year, month, 0).getDate()}`;
  function dirty() {
    setHasDraft(true);
    onDirtyChange?.(true);
    setError("");
  }
  function fillFromSpeech(result: SpeechActivity): SpeechField[] {
    const changed: string[] = [];
    if (result.description) {
      setDescription(result.description);
      setTemplateId(result.templateId ?? "");
      changed.push("description");
    }
    if (result.date) {
      setDate(result.date);
      changed.push("date");
    }
    if (result.modality) {
      setModality(result.modality);
      changed.push("modality");
    }
    if (result.start) {
      setStart(result.start);
      changed.push("start");
    }
    if (result.end) {
      setEnd(result.end);
      changed.push("end");
    }
    if (changed.length) dirty();
    setSpoken(changed);
    // A second sentence can complete what the first left out, so check the form, not only this result.
    const missing: SpeechField[] = [];
    if (!(result.description || description.trim())) missing.push("description");
    if (!(result.start || start)) missing.push("start");
    if (!(result.end || end)) missing.push("end");
    const ids: Record<SpeechField, string> = { description: "activity-description", start: "activity-start", end: "activity-end" };
    if (missing.length) {
      requestAnimationFrame(() => {
        const field = document.getElementById(ids[missing[0]]);
        field?.scrollIntoView({ block: "nearest" });
        field?.focus({ preventScroll: true });
      });
    }
    return missing;
  }
  const fieldClass = (name: string, base = "field") => (spoken.includes(name) ? `${base} voice-filled` : base);
  function clearDraft() {
    setDate(getDefaultActivityDate(monthKey));
    setStart("");
    setEnd("");
    setModality("Síncrona virtual");
    setDescription("");
    setTemplateId("");
    setError("");
    setHasDraft(false);
    onDirtyChange?.(false);
  }
  // Closing with something filled asks first, like discarding a draft in Mail or Calendar.
  async function requestClose() {
    if (!hasDraft) {
      setDialogOpen(false);
      return;
    }
    const discard = await confirm({
      title: "Descartar atividade?",
      message: "O que você preencheu será perdido.",
      confirmText: "Descartar",
      cancelText: "Continuar editando",
      variant: "danger",
    });
    if (!discard) return;
    clearDraft();
    setDialogOpen(false);
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!date.startsWith(monthKey) || !description.trim() || hours <= 0) {
      setError(
        !date.startsWith(monthKey)
          ? "Escolha uma data no mês desta folha."
          : !description.trim()
            ? "Descreva a atividade realizada."
            : "A saída deve ser posterior à entrada.",
      );
      return;
    }
    const saved = onSave({
      date,
      start,
      end,
      modality,
      description: cleanActivityDescription(description),
    });
    if (saved !== false) {
      setDescription("");
      setTemplateId("");
      setError("");
      setHasDraft(false);
      setDialogOpen(false);
      onDirtyChange?.(false);
    } else {
      setError("Não foi possível salvar. Seu preenchimento foi mantido. Tente novamente.");
    }
  }

  const templateField = templates.length > 0 && (
    <div className="field entry-template">
      <label htmlFor="activity-template">Modelo</label>
      <select id="activity-template" value={templateId} onChange={(event) => {
        const id = event.target.value;
        const template = templates.find((item) => item.id === id);
        setTemplateId(id);
        setDescription(template ? cleanActivityDescription(template.name.replaceAll("{gatNumber}", defaultGatNumber).replaceAll("{gatName}", defaultGatName)) : "");
        if (template) setModality(template.modality);
        dirty();
      }}>
        <option value="">Em branco</option>
        {templates.map((template) => <option key={template.id} value={template.id}>{template.name.replaceAll("{gatNumber}", defaultGatNumber).replaceAll("{gatName}", defaultGatName)}</option>)}
      </select>
    </div>
  );
  const descriptionField = (
    <div className={fieldClass("description", "field entry-description")}>
      <label htmlFor="activity-description">Atividade realizada</label>
      <textarea
        id="activity-description"
        required
        rows={2}
        placeholder="Descreva o que você realizou"
        value={description}
        onChange={(event) => {
          setDescription(event.target.value);
          setTemplateId("");
          dirty();
        }}
      />
    </div>
  );
  const dateField = (
    <div className={fieldClass("date")}>
      <label htmlFor="activity-date">Data</label>
      <DateInput
        id="activity-date"
        required
        min={`${monthKey}-01`}
        max={lastDate}
        value={date}
        onChange={(event) => {
          setDate(event.target.value);
          dirty();
        }}
      />
    </div>
  );
  const modalityField = (
    <div className={fieldClass("modality")}>
      <label htmlFor="activity-modality">Modalidade</label>
      <select
        id="activity-modality"
        value={modality}
        onChange={(event) => {
          setModality(event.target.value as ModalityType);
          dirty();
        }}
      >
        <option>Síncrona virtual</option>
        <option>Síncrona presencial</option>
        <option>Assíncrona virtual</option>
      </select>
    </div>
  );
  const timeField = (id: string, label: string, value: string, set: (value: string) => void) => (
    <div className={fieldClass(id === "activity-start" ? "start" : "end")}>
      <label htmlFor={id}>{label}</label>
      <TimeInput
        id={id}
        pickerLabel={`Escolher horário de ${label.toLowerCase()}`}
        required
        value={value}
        onChange={(event) => {
          set(event.target.value);
          dirty();
        }}
        aria-describedby={error ? "activity-error" : undefined}
      />
    </div>
  );
  const hoursPreview = (
    <div className="hours-preview">
      <span>Horas</span>
      <strong>{hours}h</strong>
    </div>
  );
  const errorMessage = error && (
    <p id="activity-error" role="alert" className="inline-error">
      {error}
    </p>
  );

  return (
    <>
      {actionSlot && createPortal(
        <button id="add-activity-trigger" type="button" className="primary-button" aria-label="Adicionar atividade" onClick={() => setDialogOpen(true)}>
          <Plus size={18} aria-hidden="true" />
          <span>Adicionar<span className="add-activity-suffix"> atividade</span></span>
        </button>,
        actionSlot,
      )}
      <Modal isOpen={dialogOpen} onClose={() => void requestClose()} label="Adicionar atividade" variant="editor">
        <section id="nova-atividade" className="new-activity-dialog">
          <form onSubmit={submit} className="editor-panel activity-entry">
            <header className="editor-head">
              <div>
                <h2 id="activity-form-title">Adicionar atividade</h2>
                <p>Atividades de {monthKey.split("-").reverse().join("/")}</p>
              </div>
              <button type="button" className="icon-button" onClick={() => void requestClose()} aria-label="Fechar atividade">
                <X size={20} aria-hidden="true" />
              </button>
            </header>
            <div className="editor-body editor-fields">
              {dialogOpen && (
                <VoiceFill
                  context={{ monthKey, templates, gatNumber: defaultGatNumber, gatName: defaultGatName }}
                  onFill={fillFromSpeech}
                />
              )}
              {templateField}
              {descriptionField}
              {dateField}
              {modalityField}
              <div className="time-fields">
                {timeField("activity-start", "Entrada", start, setStart)}
                {timeField("activity-end", "Saída", end, setEnd)}
                {hoursPreview}
              </div>
              {hours > 0 && <p className="pet-hours-explained">Entram <strong>{hours} {hours === 1 ? "hora" : "horas"}</strong> na folha. A hora iniciada conta inteira.</p>}
              {errorMessage}
            </div>
            <footer className="editor-foot activity-editor-actions">
              <button type="button" className="secondary-button" aria-label="Voltar à lista" onClick={() => void requestClose()}>Voltar</button>
              <button type="submit" className="primary-button" aria-label="Adicionar atividade">Adicionar</button>
            </footer>
          </form>
        </section>
      </Modal>
    </>
  );
}
