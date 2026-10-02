"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Mic, MicOff } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

interface Props {
  onTranscript: (text: string) => void;
  disabled?: boolean;
}

// Extend window for SpeechRecognition
interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

export function VoiceInput({ onTranscript, disabled }: Props) {
  const { language, t } = useLanguage();
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupported(false);
    }
  }, []);

  const toggleListening = useCallback(() => {
    if (!supported) return;

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = language === "fr" ? "fr-FR" : "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) {
        onTranscript(transcript);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.warn("Speech recognition error:", event.error);
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }, [listening, supported, language, onTranscript]);

  if (!supported) return null;

  return (
    <>
      <button
        className={`voice-btn ${listening ? "active" : ""}`}
        onClick={toggleListening}
        disabled={disabled}
        title={listening ? t("voice.listening") : t("voice.start")}
        aria-label={listening ? t("voice.listening") : t("voice.start")}
      >
        {listening ? <MicOff size={18} /> : <Mic size={18} />}
        {listening && <span className="voice-pulse" />}
      </button>

      <style jsx>{`
        .voice-btn {
          width: 38px;
          height: 38px;
          border-radius: 4px;
          border: 1px solid var(--border);
          background: transparent;
          color: var(--text-secondary);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.25s var(--ease-out-expo);
          flex-shrink: 0;
          position: relative;
          overflow: visible;
        }
        .voice-btn:hover:not(:disabled) {
          border-color: var(--accent);
          color: var(--accent);
          background: var(--accent-dim);
        }
        .voice-btn.active {
          border-color: var(--error);
          color: white;
          background: var(--error);
          animation: none;
        }
        .voice-btn:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }
        .voice-pulse {
          position: absolute;
          inset: -4px;
          border-radius: 999px;
          border: 2px solid var(--error);
          animation: voicePulse 1.5s ease-in-out infinite;
          pointer-events: none;
        }
        @keyframes voicePulse {
          0%, 100% { opacity: 0.6; transform: scale(1); }
          50% { opacity: 0; transform: scale(1.3); }
        }
      `}</style>
    </>
  );
}
