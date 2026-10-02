"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { sendMessage, sendMessageStream, submitFeedback, trackEvent, Source } from "@/lib/api";
import {
  getMessages,
  saveMessages,
  createSession,
  updateSessionTitle,
  autoTagSession,
  addBookmark,
  removeBookmark,
  isBookmarked,
  LocalMessage,
} from "@/lib/storage";
import { MessageBubble } from "./MessageBubble";
import { VoiceInput } from "./VoiceInput";
import { Send, ArrowRight, Sparkles, Database, BookOpen, Workflow, ChevronDown } from "lucide-react";
import { FabricMindLogo } from "./FabricMindLogo";
import { ProviderBadge } from "./ProviderBadge";
import { ProviderSelector } from "./ProviderSelector";
import { useLanguage } from "@/lib/i18n";
import { getCategoryLabel } from "@/lib/categories";

function SuggestionIcon({ type, size = 16 }: { type: string; size?: number }) {
  switch (type) {
    case "database": return <Database size={size} />;
    case "workflow": return <Workflow size={size} />;
    case "sparkles": return <Sparkles size={size} />;
    case "book": return <BookOpen size={size} />;
    default: return <Sparkles size={size} />;
  }
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  suggestions?: string[];
  userQuestion?: string;
  isStreaming?: boolean;
}

interface Props {
  sessionId: string | null;
  onSessionCreated: (id: string) => void;
  category: string | null;
}

export function ChatWindow({ sessionId, onSessionCreated, category }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(sessionId);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesAreaRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // Track sessions we just created to avoid clearing in-flight messages
  const justCreatedRef = useRef<string | null>(null);
  const { t, language } = useLanguage();

  // Build localized suggestions
  const SUGGESTIONS = [
    { text: t("suggestion.1"), icon: "database" },
    { text: t("suggestion.2"), icon: "workflow" },
    { text: t("suggestion.3"), icon: "sparkles" },
    { text: t("suggestion.4"), icon: "book" },
  ];

  // Sync session from parent & load messages from localStorage
  useEffect(() => {
    setCurrentSessionId(sessionId);
    if (!sessionId) {
      setMessages([]);
    } else if (justCreatedRef.current === sessionId) {
      // Session was just created by us in handleSend — keep in-flight messages
      justCreatedRef.current = null;
    } else {
      const stored = getMessages(sessionId);
      if (stored.length > 0) {
        setMessages(
          stored.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            sources: m.sources,
            suggestions: m.suggestions,
          }))
        );
      } else {
        setMessages([]);
      }
    }
  }, [sessionId]);

  // Auto-scroll to bottom (only when near bottom or new message added)
  useEffect(() => {
    const area = messagesAreaRef.current;
    if (!area) return;
    const distanceFromBottom = area.scrollHeight - area.scrollTop - area.clientHeight;
    if (distanceFromBottom < 200) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Show scroll-to-bottom button when user scrolls up
  useEffect(() => {
    const area = messagesAreaRef.current;
    if (!area) return;
    function onScroll() {
      const distanceFromBottom = area!.scrollHeight - area!.scrollTop - area!.clientHeight;
      setShowScrollBtn(distanceFromBottom > 150);
    }
    area.addEventListener("scroll", onScroll, { passive: true });
    return () => area.removeEventListener("scroll", onScroll);
  }, []);

  // Auto-resize textarea
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
      inputRef.current.style.height =
        Math.min(inputRef.current.scrollHeight, 150) + "px";
    }
  }, [input]);

  const streamAbortRef = useRef<AbortController | null>(null);

  // Cleanup stream on unmount
  useEffect(() => {
    return () => {
      streamAbortRef.current?.abort();
    };
  }, []);

  async function handleSend(text?: string) {
    const message = text || input.trim();
    if (!message || loading) return;

    setInput("");

    // Create session if needed
    let activeSessionId = currentSessionId;
    const isNewSession = !activeSessionId;
    if (!activeSessionId) {
      const title = message.length > 80 ? message.slice(0, 80) + "\u2026" : message;
      const session = createSession(title);
      activeSessionId = session.id;
      justCreatedRef.current = activeSessionId; // prevent useEffect from clearing messages
      setCurrentSessionId(activeSessionId);
      onSessionCreated(activeSessionId);
    }

    // Auto-tag on first message
    if (isNewSession) {
      autoTagSession(activeSessionId, message);
    }

    // Track question event (anonymous)
    trackEvent("question", { category, language });

    // Add user message
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: message,
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    // Build conversation history for context (last 10 messages)
    // Filter out empty messages to avoid backend validation errors
    const history = messages
      .filter((m) => m.content && m.content.trim().length > 0)
      .slice(-10)
      .map((m) => ({
        role: m.role,
        content: m.content.slice(0, 5000),
      }));

    const assistantId = crypto.randomUUID();
    let accumulatedContent = "";
    let accumulatedSources: Source[] = [];
    let accumulatedSuggestions: string[] = [];
    let doneReceived = false;
    let firstTokenReceived = false;

    // Keep loading=true — show the bouncing dots until first token arrives
    // Don't add the streaming message yet

    // Real SSE streaming
    streamAbortRef.current = sendMessageStream(
      message,
      category,
      history,
      {
        onToken(token: string) {
          accumulatedContent += token;

          if (!firstTokenReceived) {
            // First token! Switch from loading dots to streaming message
            firstTokenReceived = true;
            setLoading(false);
            setMessages((prev) => [
              ...prev,
              {
                id: assistantId,
                role: "assistant",
                content: accumulatedContent,
                sources: [],
                suggestions: [],
                userQuestion: message,
                isStreaming: true,
              },
            ]);
          } else {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: accumulatedContent, isStreaming: true }
                  : m
              )
            );
          }
        },

        onSources(sources: Source[]) {
          accumulatedSources = sources;
          // Sources may arrive before first token — only update if message exists
          if (firstTokenReceived) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, sources }
                  : m
              )
            );
          }
        },

        onSuggestions(suggestions: string[]) {
          accumulatedSuggestions = suggestions;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, suggestions }
                : m
            )
          );
        },

        onDone() {
          if (doneReceived) return; // Prevent double-fire
          doneReceived = true;
          setLoading(false);

          if (!firstTokenReceived) {
            // No tokens received — add the final message directly
            firstTokenReceived = true;
            setMessages((prev) => [
              ...prev,
              {
                id: assistantId,
                role: "assistant",
                content: accumulatedContent || t("error.chat"),
                sources: accumulatedSources,
                suggestions: accumulatedSuggestions,
                userQuestion: message,
                isStreaming: false,
              },
            ]);
          } else {
            // Finalize the streamed message
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      content: accumulatedContent,
                      sources: accumulatedSources,
                      suggestions: accumulatedSuggestions,
                      isStreaming: false,
                    }
                  : m
              )
            );
          }

          // Persist to localStorage
          const userLocal: LocalMessage = {
            id: userMsg.id,
            role: "user",
            content: message,
            sources: [],
            createdAt: new Date().toISOString(),
          };
          const assistantLocal: LocalMessage = {
            id: assistantId,
            role: "assistant",
            content: accumulatedContent,
            sources: accumulatedSources,
            suggestions: accumulatedSuggestions,
            createdAt: new Date().toISOString(),
          };
          saveMessages(activeSessionId!, [userLocal, assistantLocal]);
        },

        onError(error: string) {
          console.error("Stream error:", error);
          setLoading(false);

          // If no message was added yet, add one for the fallback
          if (!firstTokenReceived) {
            firstTokenReceived = true;
            setMessages((prev) => [
              ...prev,
              {
                id: assistantId,
                role: "assistant",
                content: "",
                sources: [],
                suggestions: [],
                userQuestion: message,
                isStreaming: true,
              },
            ]);
          }

          // Fallback: try non-streaming endpoint
          sendMessage(message, category, history, selectedProvider)
            .then((response) => {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        content: response.answer,
                        sources: response.sources,
                        suggestions: response.suggestions || [],
                        isStreaming: false,
                      }
                    : m
                )
              );
              // Persist to localStorage
              const userLocal: LocalMessage = {
                id: userMsg.id,
                role: "user",
                content: message,
                sources: [],
                createdAt: new Date().toISOString(),
              };
              const assistantLocal: LocalMessage = {
                id: assistantId,
                role: "assistant",
                content: response.answer,
                sources: response.sources,
                suggestions: response.suggestions || [],
                createdAt: new Date().toISOString(),
              };
              saveMessages(activeSessionId!, [userLocal, assistantLocal]);
            })
            .catch(() => {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? { ...m, content: t("error.chat"), isStreaming: false }
                    : m
                )
              );
            });
        },
      },
      selectedProvider
    );
  }

  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());

  // Load bookmarked IDs on session change
  useEffect(() => {
    if (!sessionId) {
      setBookmarkedIds(new Set());
      return;
    }
    const stored = getMessages(sessionId);
    const ids = new Set<string>();
    stored.forEach((m) => {
      if (isBookmarked(m.id)) ids.add(m.id);
    });
    setBookmarkedIds(ids);
  }, [sessionId]);

  function handleBookmark(messageId: string, content: string) {
    if (bookmarkedIds.has(messageId)) {
      removeBookmark(messageId);
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        next.delete(messageId);
        return next;
      });
    } else {
      addBookmark(currentSessionId || "", messageId, content);
      setBookmarkedIds((prev) => new Set(prev).add(messageId));
    }
  }

  function handleFeedback(msg: ChatMessage, feedback: "up" | "down") {
    if (msg.userQuestion) {
      submitFeedback(msg.userQuestion, msg.content, feedback);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  const handleVoiceTranscript = useCallback((text: string) => {
    setInput((prev) => (prev ? prev + " " + text : text));
    // Focus the textarea so the user can review before sending
    inputRef.current?.focus();
  }, []);

  const lastMessage = messages[messages.length - 1];
  const showSuggestions =
    !loading &&
    lastMessage?.role === "assistant" &&
    lastMessage.suggestions &&
    lastMessage.suggestions.length > 0;

  return (
    <div className="chat-window">
      <div className="messages-area" ref={messagesAreaRef}>
        {messages.length === 0 ? (
          <div className="welcome">
            <div className="welcome-glow" />
            <div className="welcome-icon">
              <FabricMindLogo size={180} />
            </div>
            <h2>{t("welcome.title")}</h2>
            <p className="welcome-sub">
              {t("welcome.subtitle")}
            </p>
            <div className="suggestions-grid">
              {SUGGESTIONS.map((s, i) => (
                <button
                  key={s.text}
                  className="suggestion-card"
                  onClick={() => handleSend(s.text)}
                  style={{ animationDelay: `${400 + i * 100}ms` }}
                >
                  <span className="suggestion-icon">
                    <SuggestionIcon type={s.icon} size={18} />
                  </span>
                  <span className="suggestion-text">{s.text}</span>
                  <span className="suggestion-arrow">
                    <ArrowRight size={14} />
                  </span>
                </button>
              ))}
            </div>
            <p className="welcome-hint">
              {t("welcome.hint.enter")} <kbd>Enter</kbd> {t("welcome.hint.text")} <kbd>Shift+Enter</kbd> {t("welcome.hint.newline")}
            </p>
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                role={msg.role}
                content={msg.content}
                sources={msg.sources}
                isStreaming={msg.isStreaming}
                messageId={msg.id}
                isBookmarked={bookmarkedIds.has(msg.id)}
                onBookmark={
                  msg.role === "assistant" && msg.content && !msg.isStreaming
                    ? handleBookmark
                    : undefined
                }
                onFeedback={
                  msg.role === "assistant" && msg.content && !msg.isStreaming
                    ? (fb) => handleFeedback(msg, fb)
                    : undefined
                }
              />
            ))}
            {loading && (
              <MessageBubble
                role="assistant"
                content=""
                isLoading
              />
            )}

            {showSuggestions && (
              <div className="followup-suggestions">
                <p className="followup-label">{t("followup.label")}</p>
                <div className="followup-list">
                  {lastMessage.suggestions!.map((s, i) => (
                    <button
                      key={i}
                      className="followup-btn"
                      onClick={() => handleSend(s)}
                      style={{ animationDelay: `${i * 80}ms` }}
                    >
                      <span className="followup-icon">
                        <ArrowRight size={14} />
                      </span>
                      <span>{s}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Scroll to bottom button */}
      {showScrollBtn && (
        <button
          className="scroll-btn"
          onClick={() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })}
          aria-label="Scroll to bottom"
        >
          <ChevronDown size={18} />
        </button>
      )}

      <div className="input-bar">
        <div className="input-wrapper">
          {category && (
            <span className="category-badge">
              {getCategoryLabel(category, language)}
            </span>
          )}
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t("input.placeholder")}
            rows={1}
            disabled={loading}
          />
          <ProviderSelector value={selectedProvider} onChange={setSelectedProvider} />
          <VoiceInput onTranscript={handleVoiceTranscript} disabled={loading} />
          <button
            className="send-btn"
            onClick={() => handleSend()}
            disabled={!input.trim() || loading}
          >
            <Send size={18} />
          </button>
        </div>
        <p className="input-footer">
          {t("input.footer")} · <ProviderBadge variant="footer" />
        </p>
      </div>

      <style jsx>{`
        .chat-window {
          display: flex;
          flex-direction: column;
          height: 100%;
          position: relative;
        }
        .messages-area {
          flex: 1;
          overflow-y: auto;
          overflow-x: hidden;
          padding: 16px 0 8px;
          scroll-behavior: smooth;
        }
        .scroll-btn {
          position: absolute;
          bottom: 100px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 10;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          border: 1px solid var(--border);
          background: var(--bg-secondary);
          color: var(--text-primary);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: var(--shadow-md);
          transition: background 0.2s, border-color 0.2s, transform 0.2s var(--ease-spring), box-shadow 0.2s;
          animation: fadeIn 0.2s var(--ease-out-expo) both;
        }
        .scroll-btn:hover {
          background: var(--accent-dim);
          border-color: var(--accent);
          color: var(--accent);
          box-shadow: var(--accent-glow);
          transform: translateX(-50%) scale(1.1);
        }
        /* ── Welcome screen ── */
        .welcome {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          text-align: center;
          padding: 40px 20px;
          animation: fadeInScale 0.6s var(--ease-out-expo) both;
          position: relative;
          overflow: hidden;
        }
        .welcome-glow {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -60%);
          width: min(400px, 100%);
          aspect-ratio: 1;
          background: radial-gradient(circle, rgba(var(--accent-rgb), 0.08) 0%, rgba(var(--accent-rgb), 0.03) 40%, transparent 70%);
          opacity: 1;
          pointer-events: none;
          animation: fadeIn 1.2s ease both;
        }
        .welcome-icon {
          margin-bottom: 24px;
          color: var(--accent);
          animation: pulseGlow 3s ease-in-out infinite;
          position: relative;
          z-index: 1;
        }
        .welcome h2 {
          font-size: 1.6rem;
          font-weight: 700;
          margin-bottom: 10px;
          background: var(--accent-text-gradient);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          position: relative;
          z-index: 1;
        }
        .welcome-sub {
          color: var(--text-secondary);
          font-size: 0.95rem;
          margin-bottom: 36px;
          position: relative;
          z-index: 1;
        }
        .suggestions-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          max-width: 560px;
          width: 100%;
          position: relative;
          z-index: 1;
        }
        .suggestion-card {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 16px;
          background: var(--glass-bg);
          border: 1px solid var(--border);
          border-radius: 8px;
          color: var(--text-primary);
          font-size: 0.85rem;
          cursor: pointer;
          text-align: left;
          transition: border-color 0.25s var(--ease-out-expo),
                      background 0.25s,
                      transform 0.25s var(--ease-spring),
                      box-shadow 0.25s;
          animation: slideInUp 0.45s var(--ease-out-expo) both;
        }
        .suggestion-card:hover {
          border-color: var(--accent);
          background: var(--accent-dim);
          transform: translateY(-3px);
          box-shadow: var(--accent-glow);
        }
        .suggestion-card:active {
          transform: translateY(0) scale(0.98);
        }
        .suggestion-icon {
          width: 36px;
          height: 36px;
          min-width: 36px;
          border-radius: 4px;
          background: var(--accent-dim);
          color: var(--accent);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.25s, color 0.25s;
        }
        .suggestion-card:hover .suggestion-icon {
          background: var(--accent);
          color: white;
        }
        .suggestion-text {
          flex: 1;
          line-height: 1.35;
        }
        .suggestion-arrow {
          color: var(--text-secondary);
          opacity: 0;
          transform: translateX(-4px);
          transition: opacity 0.25s, transform 0.25s var(--ease-out-expo), color 0.25s;
          flex-shrink: 0;
        }
        .suggestion-card:hover .suggestion-arrow {
          opacity: 1;
          transform: translateX(0);
          color: var(--accent);
        }
        .welcome-hint {
          margin-top: 28px;
          font-size: 0.75rem;
          color: var(--text-secondary);
          opacity: 0.5;
          position: relative;
          z-index: 1;
          animation: fadeIn 1s ease 1s both;
        }
        .welcome-hint :global(kbd) {
          display: inline-block;
          padding: 2px 6px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 4px;
          font-size: 0.7rem;
          font-family: inherit;
        }
        @media (max-width: 560px) {
          .suggestions-grid {
            grid-template-columns: 1fr;
          }
          .welcome {
            padding: 24px 16px;
          }
          .welcome h2 {
            font-size: 1.3rem;
          }
          .welcome-icon {
            margin-bottom: 12px;
          }
          .welcome-icon :global(svg) {
            width: 96px;
            height: 96px;
          }
          .welcome-sub {
            margin-bottom: 24px;
          }
        }
        @media (hover: none), (max-width: 768px) {
          .welcome-hint {
            display: none;
          }
        }
        /* ── Follow-up suggestions ── */
        .followup-suggestions {
          max-width: 900px;
          margin: 8px auto 0;
          padding: 0 24px;
          width: 100%;
          animation: fadeIn 0.4s var(--ease-out-expo) both;
        }
        .followup-label {
          font-size: 0.7rem;
          font-weight: 600;
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.8px;
          margin-bottom: 8px;
        }
        .followup-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .followup-btn {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 11px 14px;
          background: var(--bg-secondary);
          border: 1px solid var(--border);
          border-radius: 6px;
          color: var(--text-primary);
          font-size: 0.85rem;
          cursor: pointer;
          text-align: left;
          transition: border-color 0.2s, background 0.2s, transform 0.2s var(--ease-spring);
          animation: slideInUp 0.35s var(--ease-out-expo) both;
        }
        .followup-btn:hover {
          border-color: var(--accent);
          background: var(--accent-dim);
          transform: translateX(6px);
        }
        .followup-btn:active {
          transform: translateX(3px) scale(0.98);
        }
        .followup-icon {
          width: 28px;
          height: 28px;
          min-width: 28px;
          border-radius: 4px;
          background: var(--accent-dim);
          color: var(--accent);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.2s, color 0.2s;
        }
        .followup-btn:hover .followup-icon {
          background: var(--accent);
          color: white;
        }
        .followup-btn span {
          flex: 1;
        }
        .input-bar {
          padding: 12px 24px 8px;
          border-top: 1px solid var(--glass-border);
          background: var(--glass-bg);
          backdrop-filter: blur(var(--glass-blur));
          -webkit-backdrop-filter: blur(var(--glass-blur));
        }
        .input-wrapper {
          max-width: 900px;
          margin: 0 auto;
          display: flex;
          align-items: flex-end;
          gap: 8px;
          background: var(--glass-bg);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1.5px solid var(--border);
          border-radius: 8px;
          padding: 8px 12px;
          transition: border-color 0.3s, box-shadow 0.3s;
        }
        .input-wrapper:focus-within {
          border-color: var(--accent);
          box-shadow: var(--accent-glow);
        }
        .category-badge {
          font-size: 0.7rem;
          padding: 4px 8px;
          background: var(--accent-dim);
          color: var(--accent);
          border-radius: 4px;
          white-space: nowrap;
          align-self: center;
          font-weight: 500;
        }
        .input-wrapper textarea {
          flex: 1;
          background: none;
          border: none;
          color: var(--text-primary);
          font-size: 0.95rem;
          font-family: inherit;
          resize: none;
          outline: none;
          line-height: 1.5;
          max-height: 150px;
        }
        .input-wrapper textarea::placeholder {
          color: var(--text-secondary);
        }
        .send-btn {
          width: 38px;
          height: 38px;
          border-radius: 4px;
          border: none;
          background: var(--accent-gradient);
          color: white;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.2s var(--ease-spring),
                      box-shadow 0.2s,
                      opacity 0.2s;
          flex-shrink: 0;
        }
        .send-btn:hover:not(:disabled) {
          transform: scale(1.05);
          box-shadow: var(--accent-glow);
        }
        .send-btn:active:not(:disabled) {
          transform: scale(0.95);
        }
        .send-btn:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }
        @media (max-width: 560px) {
          .input-bar {
            padding: 10px 12px 6px;
          }
          .input-wrapper {
            flex-wrap: wrap;
            align-items: center;
            row-gap: 6px;
            padding: 8px 10px;
          }
          .input-wrapper textarea {
            order: -1;
            flex-basis: 100%;
            padding: 2px 2px 0;
          }
          .input-wrapper :global(.provider-selector) {
            margin-right: auto;
          }
          .category-badge {
            max-width: 40%;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .scroll-btn {
            bottom: 130px;
          }
        }
        .input-footer {
          text-align: center;
          font-size: 0.68rem;
          color: var(--text-secondary);
          opacity: 0.5;
          margin-top: 6px;
          max-width: 900px;
          margin-left: auto;
          margin-right: auto;
        }
      `}</style>
    </div>
  );
}
