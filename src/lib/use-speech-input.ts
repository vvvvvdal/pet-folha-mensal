"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * Browser speech recognition (Chrome, Edge, Safari). The browser sends the audio to its
 * own speech service (Google in Chrome, Apple in Safari); the app only receives the text.
 * Firefox has no SpeechRecognition: `supported` is false and the form offers a typed sentence.
 */

type SpeechErrorCode =
  | "not-allowed"
  | "service-not-allowed"
  | "no-speech"
  | "network"
  | "audio-capture"
  | "language-not-supported"
  | "aborted"
  | (string & {});

interface RecognitionResultList {
  length: number;
  [index: number]: { isFinal: boolean; 0: { transcript: string } };
}

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { resultIndex: number; results: RecognitionResultList }) => void) | null;
  onerror: ((event: { error: SpeechErrorCode }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionConstructor = new () => Recognition;

function recognitionConstructor(): RecognitionConstructor | undefined {
  if (typeof window === "undefined") return undefined;
  const scope = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

const subscribe = () => () => {};

export type SpeechProblem = "denied" | "silence" | "offline" | "no-service" | "no-microphone" | "unavailable";

const PROBLEMS: Record<string, SpeechProblem> = {
  "not-allowed": "denied",
  "service-not-allowed": "unavailable",
  "no-speech": "silence",
  network: "offline",
  "audio-capture": "no-microphone",
  "language-not-supported": "unavailable",
};

export function useSpeechInput(onSentence: (sentence: string) => void) {
  // Known only in the browser. The form mounts this after a tap, so the server value never shows.
  const supported = useSyncExternalStore(subscribe, () => Boolean(recognitionConstructor()), () => false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [problem, setProblem] = useState<SpeechProblem | null>(null);
  const recognition = useRef<Recognition | null>(null);
  const callback = useRef(onSentence);
  useEffect(() => {
    callback.current = onSentence;
  }, [onSentence]);

  const stop = useCallback(() => recognition.current?.stop(), []);

  const start = useCallback(() => {
    const Constructor = recognitionConstructor();
    if (!Constructor || recognition.current) return;
    const session = new Constructor();
    session.lang = "pt-BR";
    session.continuous = false; // Stops by itself after a pause.
    session.interimResults = true;
    session.maxAlternatives = 1;
    let finalText = "";
    let lastHeard = "";
    let failed = false;
    session.onresult = (event) => {
      let partial = "";
      finalText = "";
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else partial += result[0].transcript;
      }
      lastHeard = `${finalText} ${partial}`.trim();
      setInterim(lastHeard);
    };
    session.onerror = (event) => {
      if (event.error === "aborted") return;
      failed = true;
      // Brave, Chromium and app webviews expose the API without Google's speech service:
      // they fail with "network" even online, so only call it a connection problem when offline.
      if (event.error === "network" && navigator.onLine) setProblem("no-service");
      else setProblem(PROBLEMS[event.error] ?? "unavailable");
    };
    session.onend = () => {
      recognition.current = null;
      setListening(false);
      setInterim("");
      // Safari sometimes ends without marking the last result final: use what it showed.
      const sentence = (finalText || lastHeard).trim();
      if (sentence) callback.current(sentence);
      else if (!failed) setProblem("silence");
    };
    recognition.current = session;
    setProblem(null);
    setInterim("");
    setListening(true);
    try {
      session.start();
    } catch {
      recognition.current = null;
      setListening(false);
      setProblem("unavailable");
    }
  }, []);

  // Closing the form unmounts this: the microphone must not stay on.
  useEffect(() => () => {
    const session = recognition.current;
    if (!session) return;
    session.onend = null;
    session.onresult = null;
    session.onerror = null;
    session.abort();
    recognition.current = null;
  }, []);

  return { supported, listening, interim, problem, start, stop };
}
