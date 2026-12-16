"use client";

import { useState, type KeyboardEvent } from "react";
import { Keyboard, Mic, Square } from "lucide-react";
import { parseActivitySpeech, type SpeechActivity, type SpeechContext, type SpeechField } from "@/lib/voice-activity";
import { useSpeechInput, type SpeechProblem } from "@/lib/use-speech-input";
import "./voice-fill.css";

const EXAMPLE = "reunião do GAT 4 hoje das 19:15 às 21";

const PROBLEM_TEXT: Record<SpeechProblem, string> = {
  denied: "Permita o microfone no navegador para usar, ou escreva a frase abaixo.",
  silence: "Não ouvi nada. Toque e fale de novo.",
  offline: "Sem conexão para transcrever. Escreva a frase abaixo.",
  "no-service": "Este navegador não transcreve voz, como o Brave. Use o Chrome, o Edge ou o Safari, ou escreva a frase abaixo.",
  "no-microphone": "Não encontrei um microfone. Escreva a frase abaixo.",
  unavailable: "O navegador não liberou a transcrição. Escreva a frase abaixo.",
};

const FIELD_NAMES: Record<SpeechField, string> = {
  description: "a atividade",
  start: "a entrada",
  end: "a saída",
};

function listNames(fields: SpeechField[]) {
  const names = fields.map((field) => FIELD_NAMES[field]);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} e ${names.at(-1)}` : names[0];
}

interface VoiceFillProps {
  context: SpeechContext;
  /** Fills the form and returns the fields that are still empty. */
  onFill: (result: SpeechActivity) => SpeechField[];
}

/** "Preencher falando": one sentence fills the activity form, which the person then checks. */
export function VoiceFill({ context, onFill }: VoiceFillProps) {
  const [heard, setHeard] = useState("");
  const [typedSource, setTypedSource] = useState(false);
  const [missing, setMissing] = useState<SpeechField[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [typedOpen, setTypedOpen] = useState(false);
  const [typed, setTyped] = useState("");

  function apply(sentence: string, typedSentence = false) {
    const result = parseActivitySpeech(sentence, context);
    setHeard(sentence);
    setTypedSource(typedSentence);
    setNotes(result.notes);
    setMissing(onFill(result));
  }
  const speech = useSpeechInput(apply);
  const showTyped = typedOpen || (speech.problem !== null && speech.problem !== "silence");

  function applyTyped() {
    const sentence = typed.trim();
    if (!sentence) return;
    apply(sentence, true);
    setTyped("");
  }
  function onTypedKey(event: KeyboardEvent<HTMLInputElement>) {
    // Enter fills the form; it must not submit the activity.
    if (event.key !== "Enter") return;
    event.preventDefault();
    applyTyped();
  }

  let status: string;
  let tone: "hint" | "live" | "problem" | "missing" | "done" = "hint";
  if (speech.listening) {
    status = speech.interim || "Fale a atividade, o dia e os horários.";
    tone = "live";
  } else if (speech.problem) {
    status = PROBLEM_TEXT[speech.problem];
    tone = "problem";
  } else if (heard) {
    const next = missing.length
      ? `Faltou ${listNames(missing)}. Complete abaixo ou ${typedSource ? "escreva" : "fale"} de novo.`
      : "Confira os campos e toque em Adicionar.";
    status = [next, ...notes].join(" ");
    tone = missing.length || notes.length ? "missing" : "done";
  } else {
    status = speech.supported ? `Ex.: ${EXAMPLE}` : "Você pode usar o microfone do teclado.";
  }

  return (
    <div className="voice-fill">
      {speech.supported ? (
        <button
          type="button"
          className="secondary-button voice-fill-button"
          data-listening={speech.listening}
          onClick={speech.listening ? speech.stop : speech.start}
        >
          {speech.listening ? (
            <>
              <span className="voice-dot" aria-hidden="true" />
              <span>Ouvindo… toque para parar</span>
              <Square size={16} aria-hidden="true" />
            </>
          ) : (
            <>
              <Mic size={18} aria-hidden="true" />
              <span>Preencher falando</span>
            </>
          )}
        </button>
      ) : (
        <button
          type="button"
          className="secondary-button voice-fill-button"
          aria-expanded={showTyped}
          aria-controls="voice-fill-typed"
          onClick={() => setTypedOpen((open) => !open)}
        >
          <Keyboard size={18} aria-hidden="true" />
          <span>Preencher com uma frase</span>
        </button>
      )}
      {heard && !speech.listening && (
        <p className="voice-fill-heard">
          {typedSource ? "Você escreveu" : "Você disse"}: <q>{heard}</q>
        </p>
      )}
      {/* Silent while listening: a screen reader reading the words back would be heard by the microphone. */}
      <p className="voice-fill-status" data-tone={tone} aria-live={speech.listening ? "off" : "polite"}>
        {status}
      </p>
      {showTyped && (
        <div id="voice-fill-typed" className="voice-fill-typed">
          <div className="field">
            <label htmlFor="voice-fill-sentence">Frase da atividade</label>
            <input
              id="voice-fill-sentence"
              type="text"
              enterKeyHint="done"
              autoComplete="off"
              placeholder={EXAMPLE}
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              onKeyDown={onTypedKey}
            />
          </div>
          <button type="button" className="secondary-button" onClick={applyTyped} disabled={!typed.trim()}>
            Preencher
          </button>
        </div>
      )}
    </div>
  );
}
