"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/lib/i18n";

// Minimal typing for the (still prefixed) Web Speech API.
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

function getRecognitionClass(): (new () => SpeechRecognitionLike) | null {
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as (new () => SpeechRecognitionLike) | null;
}

interface VoiceButtonProps {
  onTranscript: (text: string) => void;
  disabled?: boolean;
}

/** Dictate a question. Rendered only in browsers that support speech recognition. */
export function VoiceButton({ onTranscript, disabled }: VoiceButtonProps) {
  const { language, t } = useLanguage();
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    setSupported(getRecognitionClass() !== null);
    return () => recognitionRef.current?.stop();
  }, []);

  const toggle = useCallback(() => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const Recognition = getRecognitionClass();
    if (!Recognition) return;

    const recognition = new Recognition();
    recognition.lang = language === "fr" ? "fr-FR" : "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) onTranscript(transcript);
    };
    recognition.onerror = (event) => {
      console.warn("Speech recognition error:", event.error);
      setListening(false);
    };
    recognition.onend = () => setListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }, [listening, language, onTranscript]);

  if (!supported) return null;

  const label = t(listening ? "voice.listening" : "voice.start");
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={disabled}
      aria-label={label}
      title={label}
      aria-pressed={listening}
      className={cn(
        "relative grid size-9 shrink-0 place-items-center rounded-md transition-colors disabled:pointer-events-none disabled:opacity-40",
        listening ? "bg-danger text-white" : "text-muted hover:bg-raised hover:text-fg"
      )}
    >
      {listening ? <Square size={14} fill="currentColor" /> : <Mic size={18} />}
      {listening && <span className="absolute -inset-1 animate-ping rounded-lg border-2 border-danger/60" />}
    </button>
  );
}
