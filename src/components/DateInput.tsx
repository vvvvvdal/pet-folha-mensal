"use client";

import { useRef, type ComponentPropsWithoutRef } from "react";
import { Calendar, Clock } from "lucide-react";

type PickerInputProps = Omit<ComponentPropsWithoutRef<"input">, "type">;

/** Native date/time field with a visible picker button in the theme's text color (the native icon is hidden or faint). */
function PickerInput({ kind, pickerLabel, disabled, readOnly, ...props }: PickerInputProps & { kind: "date" | "time"; pickerLabel: string }) {
  const inputRef = useRef<HTMLInputElement>(null);

  function openPicker() {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    try {
      input.showPicker();
    } catch {
      input.click();
    }
  }

  const Icon = kind === "date" ? Calendar : Clock;
  return (
    <div className="date-input" data-kind={kind}>
      <input {...props} ref={inputRef} type={kind} disabled={disabled} readOnly={readOnly} />
      <button
        type="button"
        className="date-input-trigger"
        aria-label={pickerLabel}
        disabled={disabled || readOnly}
        onClick={openPicker}
      >
        <Icon size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export function DateInput(props: PickerInputProps) {
  return <PickerInput {...props} kind="date" pickerLabel="Abrir calendário" />;
}

export function TimeInput({ pickerLabel = "Escolher horário", ...props }: PickerInputProps & { pickerLabel?: string }) {
  return <PickerInput {...props} kind="time" pickerLabel={pickerLabel} />;
}
