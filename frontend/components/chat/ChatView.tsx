"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowDown, ArrowRight, Check, Copy, SquarePen } from "lucide-react";
import { useChat, type ChatMessage } from "@/hooks/useChat";
import { useChatNav } from "@/hooks/useChatNav";
import { useCopy } from "@/hooks/useCopy";
import { useBookmarks, useSessions } from "@/hooks/useStore";
import { submitFeedback } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { addBookmark, exportConversationAsMarkdown, removeBookmark } from "@/lib/storage";
import { IconButton } from "@/components/ui/Button";
import { PageHeader } from "@/components/shell/PageHeader";
import { Composer } from "./Composer";
import { Message, Thinking } from "./Message";
import { Welcome } from "./Welcome";

/** Distance from the bottom (px) under which new content keeps the view pinned to the end. */
const STICK_TO_BOTTOM = 200;

export function ChatView() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("s");
  const targetMessageId = searchParams.get("m");
  const initialQuestion = searchParams.get("q");

  const { t } = useLanguage();
  const openChat = useChatNav();
  const { copied, copy } = useCopy();
  const [category, setCategory] = useState<string | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // The URL carries the session; rewriting it in place avoids a navigation.
  const onSessionCreated = useCallback((id: string) => {
    window.history.replaceState(null, "", `/chat?s=${encodeURIComponent(id)}`);
  }, []);

  const { messages, send, stop, retry, busy, pending, sourcesReady } = useChat({ sessionId, onSessionCreated, category, provider });

  const sessions = useSessions();
  const title = sessions.find((session) => session.id === sessionId)?.title ?? t("chat.newTitle");
  const bookmarks = useBookmarks();
  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.messageId)), [bookmarks]);

  // A question passed in the URL (from the home page) is asked right away. The timer keeps
  // React's development double-mount from sending it twice.
  useEffect(() => {
    if (!initialQuestion || sessionId) return;
    const timer = setTimeout(() => send(initialQuestion), 0);
    return () => clearTimeout(timer);
  }, [initialQuestion, sessionId, send]);

  // ── Scrolling ──
  const scrollRef = useRef<HTMLDivElement>(null);
  const openedSessionRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const area = scrollRef.current;
    if (!area) return;

    // First render of a conversation: jump to the requested message, or to the end.
    if (openedSessionRef.current !== sessionId) {
      if (sessionId && messages.length === 0) return; // stored messages not loaded yet
      openedSessionRef.current = sessionId;
      const target = targetMessageId ? document.getElementById(`m-${targetMessageId}`) : null;
      if (target) target.scrollIntoView({ block: "start" });
      else area.scrollTop = area.scrollHeight;
      return;
    }

    if (area.scrollHeight - area.scrollTop - area.clientHeight < STICK_TO_BOTTOM) {
      area.scrollTop = area.scrollHeight;
    }
  }, [messages, pending, sessionId, targetMessageId]);

  // Opening a saved answer inside the conversation already on screen.
  useEffect(() => {
    if (!targetMessageId) return;
    document.getElementById(`m-${targetMessageId}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
    setHighlightedId(targetMessageId);
    const timer = setTimeout(() => setHighlightedId(null), 1800);
    return () => clearTimeout(timer);
  }, [targetMessageId]);

  useEffect(() => {
    const area = scrollRef.current;
    if (!area) return;
    const onScroll = () => setShowScrollDown(area.scrollHeight - area.scrollTop - area.clientHeight > STICK_TO_BOTTOM);
    area.addEventListener("scroll", onScroll, { passive: true });
    return () => area.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToBottom = useCallback(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, []);

  const ask = useCallback(
    (question: string) => {
      send(question);
      // The user's own message should always come into view.
      requestAnimationFrame(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      });
    },
    [send]
  );

  // ── Message actions ──
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const handleBookmark = useCallback(
    (message: ChatMessage) => {
      if (bookmarkedIds.has(message.id)) removeBookmark(message.id);
      else addBookmark(sessionId ?? "", message.id, message.content);
    },
    [bookmarkedIds, sessionId]
  );

  const handleFeedback = useCallback((message: ChatMessage, feedback: "up" | "down") => {
    const all = messagesRef.current;
    const question = all[all.findIndex((m) => m.id === message.id) - 1];
    if (question?.role === "user") submitFeedback(question.content, message.content, feedback);
  }, []);

  const last = messages[messages.length - 1];
  const followUps = !busy && last?.role === "assistant" && !last.failed ? last.suggestions ?? [] : [];
  const isEmpty = messages.length === 0 && !busy;

  return (
    <>
      <PageHeader title={title}>
        {sessionId && messages.length > 0 && (
          <IconButton
            label={t(copied ? "common.copied" : "chat.copyConversation")}
            onClick={() => copy(exportConversationAsMarkdown(sessionId))}
          >
            {copied ? <Check size={17} className="text-success" /> : <Copy size={17} />}
          </IconButton>
        )}
        <IconButton label={t("nav.newChat")} onClick={() => openChat(null)}>
          <SquarePen size={17} />
        </IconButton>
      </PageHeader>

      <div className="relative min-h-0 flex-1">
        <div ref={scrollRef} className="h-full overflow-x-hidden overflow-y-auto">
          {isEmpty ? (
            <Welcome onAsk={ask} />
          ) : (
            <div className="mx-auto flex max-w-3xl flex-col gap-7 px-4 pt-6 pb-8">
              {messages.map((message) => (
                <Message
                  key={message.id}
                  message={message}
                  bookmarked={bookmarkedIds.has(message.id)}
                  highlighted={message.id === highlightedId}
                  onBookmark={handleBookmark}
                  onFeedback={handleFeedback}
                  onRetry={message.failed && message === last ? retry : undefined}
                />
              ))}

              {pending && <Thinking sourcesReady={sourcesReady} />}

              {followUps.length > 0 && (
                <section className="animate-fade-in sm:pl-8">
                  <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-faint uppercase">{t("chat.followups")}</h3>
                  <div className="flex flex-col items-start gap-1.5">
                    {followUps.map((suggestion) => (
                      <button
                        key={suggestion}
                        onClick={() => ask(suggestion)}
                        className="group flex max-w-full items-center gap-2 rounded-lg border border-line-soft px-3 py-2 text-left text-[13.5px] text-fg-soft transition-colors hover:border-brand/60 hover:text-fg"
                      >
                        <ArrowRight size={14} className="shrink-0 text-brand" />
                        <span className="min-w-0">{suggestion}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>

        {showScrollDown && !isEmpty && (
          <button
            onClick={scrollToBottom}
            aria-label={t("chat.scrollDown")}
            title={t("chat.scrollDown")}
            className="absolute bottom-3 left-1/2 grid size-9 -translate-x-1/2 animate-fade-in place-items-center rounded-full border border-line bg-surface text-fg-soft shadow-elevated transition-colors hover:text-brand"
          >
            <ArrowDown size={17} />
          </button>
        )}
      </div>

      <Composer
        onSend={ask}
        onStop={stop}
        busy={busy}
        category={category}
        onCategoryChange={setCategory}
        provider={provider}
        onProviderChange={setProvider}
      />
    </>
  );
}
