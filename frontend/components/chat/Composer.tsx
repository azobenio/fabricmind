"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Square } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { ModelPicker } from "./ModelPicker";
import { TopicPicker } from "./TopicPicker";
import { VoiceButton } from "./VoiceButton";

const MAX_HEIGHT = 200;

interface ComposerProps {
  onSend: (text: string) => void;
  onStop: () => void;
  /** An answer is being fetched or written. */
  busy: boolean;
  category: string | null;
  onCategoryChange: (category: string | null) => void;
  provider: string | null;
  onProviderChange: (provider: string | null) => void;
}

export function Composer({ onSend, onStop, busy, category, onCategoryChange, provider, onProviderChange }: ComposerProps) {
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { t } = useLanguage();

  // Grow with the text, up to a limit.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`;
  }, [input]);

  // Ready to type on desktop; on touch devices this would pop the keyboard open.
  useEffect(() => {
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) inputRef.current?.focus();
  }, []);

  function submit() {
    if (!input.trim() || busy) return;
    onSend(input);
    setInput("");
  }

  const handleTranscript = useCallback((text: string) => {
    setInput((current) => (current ? `${current} ${text}` : text));
    inputRef.current?.focus();
  }, []);

  return (
    <div className="shrink-0 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4">
      <div className="mx-auto max-w-3xl">
        <div className="rounded-xl border border-line bg-surface shadow-[0_2px_14px_rgba(0,0,0,0.14)] transition-colors focus-within:border-brand/70">
          {/* 16px on phones: iOS zooms the page when a smaller field takes focus. */}
          <textarea
            id="composer-input"
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={t("chat.placeholder")}
            aria-label={t("chat.placeholder")}
            rows={1}
            className="block w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-base leading-relaxed outline-none placeholder:text-faint sm:text-[15px]"
          />
          <div className="flex items-center gap-1.5 px-2 pb-2">
            <TopicPicker value={category} onChange={onCategoryChange} />
            <ModelPicker value={provider} onChange={onProviderChange} />
            <div className="ml-auto flex shrink-0 items-center gap-1">
              <VoiceButton onTranscript={handleTranscript} disabled={busy} />
              {busy ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label={t("chat.stop")}
                  title={t("chat.stop")}
                  className="grid size-9 place-items-center rounded-md bg-fg text-canvas transition-opacity hover:opacity-85"
                >
                  <Square size={13} fill="currentColor" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={submit}
                  disabled={!input.trim()}
                  aria-label={t("chat.send")}
                  title={t("chat.send")}
                  className="grid size-9 place-items-center rounded-md bg-brand-strong text-white transition-colors hover:bg-brand-strong-hover disabled:pointer-events-none disabled:opacity-35"
                >
                  <ArrowUp size={18} strokeWidth={2.5} />
                </button>
              )}
            </div>
          </div>
        </div>
        <p className="mt-2 text-center text-[11px] text-faint">{t("chat.disclaimer")}</p>
      </div>
    </div>
  );
}
