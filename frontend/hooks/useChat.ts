"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { sendMessage, sendMessageStream, trackEvent, type Source } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { isStreamingEnabled } from "@/lib/prefs";
import { autoTagSession, createSession, getMessages, saveMessages } from "@/lib/storage";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  suggestions?: string[];
  /** The answer is still being written. */
  streaming?: boolean;
  /** The request failed; `content` holds the error text and nothing was saved. */
  failed?: boolean;
}

interface ActiveRequest {
  sessionId: string;
  question: string;
  userId: string;
  assistantId: string;
  content: string;
  sources: Source[];
  suggestions: string[];
  controller: AbortController | null;
  settled: boolean;
}

const FOLLOW_UP_MARKER = "FOLLOW_UP:";

/**
 * The model ends its answer with a "FOLLOW_UP: a | b | c" line that the server turns into
 * suggestions. The server holds that line back, but its first characters can slip through
 * while streaming — drop the marker, or any tail that is the start of it.
 */
export function cleanAnswer(raw: string): string {
  let text = raw;
  const markerAt = text.lastIndexOf("FOLLOW_UP");
  if (markerAt !== -1) {
    text = text.slice(0, markerAt);
  } else {
    for (let length = FOLLOW_UP_MARKER.length - 1; length >= 4; length--) {
      if (text.endsWith(FOLLOW_UP_MARKER.slice(0, length))) {
        text = text.slice(0, -length);
        break;
      }
    }
  }
  return text.trimEnd();
}

function upsert(messages: ChatMessage[], message: ChatMessage): ChatMessage[] {
  return messages.some((m) => m.id === message.id)
    ? messages.map((m) => (m.id === message.id ? message : m))
    : [...messages, message];
}

interface UseChatOptions {
  sessionId: string | null;
  onSessionCreated: (id: string) => void;
  category: string | null;
  provider: string | null;
}

/** Conversation state for one session: stored messages, sending, streaming and stopping. */
export function useChat({ sessionId, onSessionCreated, category, provider }: UseChatOptions) {
  const { t, language } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  /** A request is in flight. */
  const [busy, setBusy] = useState(false);
  /** In flight and nothing to show yet. */
  const [pending, setPending] = useState(false);
  /** The documentation search is done; the model is writing (it can take a while to start). */
  const [sourcesReady, setSourcesReady] = useState(false);

  const requestRef = useRef<ActiveRequest | null>(null);
  const frameRef = useRef<number | null>(null);
  // A session created by `send` must not reload (and wipe) the messages being exchanged.
  const justCreatedRef = useRef<string | null>(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  /** Close a request: show the final message and, unless it failed, save the exchange. */
  const settle = useCallback((request: ActiveRequest, content: string, failed = false) => {
    if (request.settled) return;
    request.settled = true;
    request.controller?.abort();
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }

    if (!failed) {
      const now = new Date().toISOString();
      saveMessages(request.sessionId, [
        { id: request.userId, role: "user", content: request.question, sources: [], createdAt: now },
        {
          id: request.assistantId,
          role: "assistant",
          content,
          sources: request.sources,
          suggestions: request.suggestions,
          createdAt: now,
        },
      ]);
    }

    if (requestRef.current !== request) return;
    requestRef.current = null;
    setBusy(false);
    setPending(false);
    setMessages((prev) =>
      upsert(prev, {
        id: request.assistantId,
        role: "assistant",
        content,
        sources: request.sources,
        suggestions: request.suggestions,
        failed,
      })
    );
  }, []);

  /** Stop the current answer, keeping what was already written. */
  const stop = useCallback(() => {
    const request = requestRef.current;
    if (!request || request.settled) return;
    const partial = cleanAnswer(request.content);
    if (partial) {
      settle(request, partial);
      return;
    }
    request.settled = true;
    request.controller?.abort();
    requestRef.current = null;
    setBusy(false);
    setPending(false);
  }, [settle]);

  // Load the stored conversation whenever the session changes.
  useEffect(() => {
    if (sessionId && justCreatedRef.current === sessionId) {
      justCreatedRef.current = null;
      return;
    }
    stop();
    setMessages(
      sessionId
        ? getMessages(sessionId).map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            sources: m.sources,
            suggestions: m.suggestions,
          }))
        : []
    );
  }, [sessionId, stop]);

  // Leaving the page mid-answer keeps the part already received.
  useEffect(() => stop, [stop]);

  const send = useCallback(
    (text: string) => {
      const question = text.trim();
      if (!question || requestRef.current) return;

      let activeSessionId = sessionId;
      if (!activeSessionId) {
        const title = question.length > 80 ? `${question.slice(0, 80)}…` : question;
        activeSessionId = createSession(title).id;
        justCreatedRef.current = activeSessionId;
        autoTagSession(activeSessionId, question);
        onSessionCreated(activeSessionId);
      }

      trackEvent("question", { category, language });

      // Last exchanges as context; empty and failed messages would be rejected by the API.
      const history = messagesRef.current
        .filter((m) => m.content.trim() && !m.failed)
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 5000) }));

      const request: ActiveRequest = {
        sessionId: activeSessionId,
        question,
        userId: crypto.randomUUID(),
        assistantId: crypto.randomUUID(),
        content: "",
        sources: [],
        suggestions: [],
        controller: null,
        settled: false,
      };
      requestRef.current = request;
      setMessages((prev) => [...prev, { id: request.userId, role: "user", content: question }]);
      setBusy(true);
      setPending(true);
      setSourcesReady(false);

      // At most one render per frame while tokens arrive.
      const scheduleRender = () => {
        if (frameRef.current !== null) return;
        frameRef.current = requestAnimationFrame(() => {
          frameRef.current = null;
          if (requestRef.current !== request || request.settled) return;
          setPending(false);
          setMessages((prev) =>
            upsert(prev, {
              id: request.assistantId,
              role: "assistant",
              content: cleanAnswer(request.content),
              sources: request.sources,
              streaming: true,
            })
          );
        });
      };

      const askWithoutStreaming = () => {
        sendMessage(question, category, history, provider)
          .then((response) => {
            request.sources = response.sources ?? [];
            request.suggestions = response.suggestions ?? [];
            if (response.answer) settle(request, response.answer);
            else settle(request, t("chat.error"), true);
          })
          .catch(() => settle(request, t("chat.error"), true));
      };

      if (!isStreamingEnabled()) {
        askWithoutStreaming();
        return;
      }

      // The server sends "done" after "error" too; once the stream has failed, ignore the rest.
      let streamFailed = false;
      const fallBack = () => {
        if (request.settled || streamFailed) return;
        streamFailed = true;
        askWithoutStreaming();
      };

      request.controller = sendMessageStream(
        question,
        category,
        history,
        {
          onToken(token) {
            if (request.settled || streamFailed) return;
            request.content += token;
            scheduleRender();
          },
          onSources(sources) {
            request.sources = sources;
            if (requestRef.current === request && !request.settled) setSourcesReady(true);
            if (request.content) scheduleRender();
          },
          onSuggestions(suggestions) {
            request.suggestions = suggestions;
          },
          onDone() {
            if (request.settled || streamFailed) return;
            const answer = cleanAnswer(request.content);
            if (answer) settle(request, answer);
            else fallBack();
          },
          onError(error) {
            console.error("Stream error:", error);
            fallBack();
          },
        },
        provider
      );
    },
    [sessionId, onSessionCreated, category, provider, language, t, settle]
  );

  /** Ask the last question again after a failed answer. */
  const retry = useCallback(() => {
    const current = messagesRef.current;
    const failed = current[current.length - 1];
    const question = current[current.length - 2];
    if (!failed?.failed || question?.role !== "user") return;
    const kept = current.slice(0, -2);
    messagesRef.current = kept;
    setMessages(kept);
    send(question.content);
  }, [send]);

  return { messages, send, stop, retry, busy, pending, sourcesReady };
}
