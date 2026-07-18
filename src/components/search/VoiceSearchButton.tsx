"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseVoiceSearchTranscript } from "@/lib/search/voice-parse";
import type { SmartSearchFilters } from "@/lib/search/types";

type VoiceSearchButtonProps = {
  extraCities?: string[];
  onResult: (filters: Partial<SmartSearchFilters>, interpreted: string[]) => void;
  className?: string;
};

type SpeechRecognitionCtor = new () => {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function VoiceSearchButton({ extraCities = [], onResult, className = "" }: VoiceSearchButtonProps) {
  const [listening, setListening] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const recognitionRef = useRef<InstanceType<SpeechRecognitionCtor> | null>(null);

  useEffect(() => {
    if (!getSpeechRecognition()) setUnsupported(true);
  }, []);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
  }, []);

  const start = useCallback(() => {
    const Ctor = getSpeechRecognition();
    if (!Ctor) {
      setUnsupported(true);
      return;
    }

    const recognition = new Ctor();
    recognition.lang = "fr-FR";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognitionRef.current = recognition;

    recognition.onresult = (ev) => {
      const transcript = ev.results[0]?.[0]?.transcript ?? "";
      const parsed = parseVoiceSearchTranscript(transcript, extraCities);
      const { interpreted, ...filters } = parsed;
      onResult(filters, interpreted);
    };

    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);

    setListening(true);
    recognition.start();
  }, [extraCities, onResult]);

  if (unsupported) {
    return (
      <button
        type="button"
        className={className}
        disabled
        title="Reconnaissance vocale non supportée sur ce navigateur"
      >
        <i className="fas fa-microphone-slash" aria-hidden /> Voix
      </button>
    );
  }

  return (
    <button
      type="button"
      className={`${className} ${listening ? "ring-2 ring-red-400" : ""}`}
      onClick={() => (listening ? stop() : start())}
      aria-pressed={listening}
      title={listening ? "Arrêter l'écoute" : "Recherche vocale"}
    >
      <i className={`fas ${listening ? "fa-stop" : "fa-microphone"}`} aria-hidden />
      {listening ? " Écoute…" : " Voix"}
    </button>
  );
}
