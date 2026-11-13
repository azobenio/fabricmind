"use client";

import { memo, useEffect, useState } from "react";
import { Bookmark, BookmarkCheck, Check, Copy, Download, RotateCcw, ThumbsDown, ThumbsUp } from "lucide-react";
import type { ChatMessage } from "@/hooks/useChat";
import { useCopy } from "@/hooks/useCopy";
import { downloadFile } from "@/lib/clipboard";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/lib/i18n";
import { LogoMark } from "@/components/brand/LogoMark";
import { IconButton } from "@/components/ui/Button";
import { Markdown } from "./Markdown";
import { Sources } from "./Sources";

function AssistantHeader() {
  return (
    <div className="mb-2 flex items-center gap-2">
      <span className="grid size-6 place-items-center rounded-md border border-line-soft bg-surface">
        <LogoMark size={14} />
      </span>
      <span className="text-[13px] font-semibold">FabricMind</span>
    </div>
  );
}

/** Placeholder shown between sending a question and the first words of the answer. */
export function Thinking({ sourcesReady = false }: { sourcesReady?: boolean }) {
  const { t } = useLanguage();
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setElapsed((seconds) => seconds + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div role="status" className="animate-fade-in">
      <AssistantHeader />
      <div className="flex items-center gap-3 text-[13.5px] text-muted sm:pl-8">
        <span className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-1.5 animate-dot rounded-full bg-brand" style={{ animationDelay: `${i * 0.16}s` }} />
          ))}
        </span>
        {t(
          sourcesReady
            ? "chat.loading.writing"
            : elapsed < 5
              ? "chat.loading.searching"
              : elapsed < 15
                ? "chat.loading.analyzing"
                : "chat.loading.waking"
        )}
      </div>
    </div>
  );
}

interface MessageProps {
  message: ChatMessage;
  bookmarked?: boolean;
  onBookmark?: (message: ChatMessage) => void;
  onFeedback?: (message: ChatMessage, feedback: "up" | "down") => void;
  onRetry?: () => void;
  /** Briefly outlined, e.g. when opened from the saved answers. */
  highlighted?: boolean;
}

export const Message = memo(function Message({ message, bookmarked, onBookmark, onFeedback, onRetry, highlighted }: MessageProps) {
  const { t } = useLanguage();
  const { copied, copy } = useCopy();
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);

  if (message.role === "user") {
    return (
      <div id={`m-${message.id}`} className="flex animate-rise justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-br-md border border-brand/20 bg-brand/15 px-4 py-2.5 text-[15px] leading-relaxed break-words whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    );
  }

  const { content, sources = [] } = message;
  const finished = !message.streaming && !message.failed && content.length > 0;

  function download() {
    let markdown = content;
    if (sources.length > 0) {
      markdown += "\n\n---\n\n**Sources:**\n";
      sources.forEach((source, i) => {
        markdown += `${i + 1}. [${source.title}](${source.url}) — ${source.heading} (${Math.round(source.score * 100)}% match)\n`;
      });
    }
    downloadFile(markdown, `fabricmind-response-${Date.now()}.md`, "text/markdown;charset=utf-8");
  }

  function giveFeedback(value: "up" | "down") {
    if (feedback) return;
    setFeedback(value);
    onFeedback?.(message, value);
  }

  return (
    <article
      id={`m-${message.id}`}
      className={cn("scroll-mt-4 rounded-lg outline-offset-8 transition-[outline-color] duration-700", highlighted ? "outline-2 outline-brand/60" : "outline-2 outline-transparent")}
    >
      <AssistantHeader />
      <div className="min-w-0 sm:pl-8">
        {message.failed ? (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-fg">
            <span className="min-w-0 flex-1">{content}</span>
            {onRetry && (
              <button onClick={onRetry} className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-danger hover:underline">
                <RotateCcw size={14} />
                {t("common.retry")}
              </button>
            )}
          </div>
        ) : (
          <Markdown content={content} sources={sources} streaming={message.streaming} />
        )}

        {message.streaming && <span className="mt-1 inline-block h-4 w-0.5 animate-blink bg-brand align-middle" />}

        {finished && sources.length > 0 && <Sources sources={sources} />}

        {finished && (
          <div className="mt-3 -ml-2 flex flex-wrap items-center gap-0.5">
            <IconButton size="sm" label={t(copied ? "common.copied" : "common.copy")} onClick={() => copy(content)}>
              {copied ? <Check size={15} className="text-success" /> : <Copy size={15} />}
            </IconButton>
            <IconButton size="sm" label={t("chat.export")} onClick={download}>
              <Download size={15} />
            </IconButton>
            {onBookmark && (
              <IconButton
                size="sm"
                label={t(bookmarked ? "chat.saved" : "chat.save")}
                aria-pressed={bookmarked}
                active={bookmarked}
                onClick={() => onBookmark(message)}
              >
                {bookmarked ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
              </IconButton>
            )}
            {onFeedback && (
              <>
                <span className="mx-1.5 h-4 w-px bg-line" />
                <IconButton
                  size="sm"
                  label={t("chat.helpful")}
                  aria-pressed={feedback === "up"}
                  disabled={feedback === "down"}
                  className={cn(feedback === "up" && "bg-success/15 text-success hover:bg-success/15 hover:text-success")}
                  onClick={() => giveFeedback("up")}
                >
                  <ThumbsUp size={15} />
                </IconButton>
                <IconButton
                  size="sm"
                  label={t("chat.notHelpful")}
                  aria-pressed={feedback === "down"}
                  disabled={feedback === "up"}
                  className={cn(feedback === "down" && "bg-danger/15 text-danger hover:bg-danger/15 hover:text-danger")}
                  onClick={() => giveFeedback("down")}
                >
                  <ThumbsDown size={15} />
                </IconButton>
                {feedback && <span className="ml-2 animate-fade-in text-xs text-faint">{t("chat.feedbackThanks")}</span>}
              </>
            )}
          </div>
        )}
      </div>
    </article>
  );
});
