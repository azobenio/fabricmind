"use client";

import { useState, useRef, useEffect } from "react";
import { sendMessage, submitFeedback, Source } from "@/lib/api";
import {
  getMessages,
  saveMessages,
  createSession,
  updateSessionTitle,
  LocalMessage,
} from "@/lib/storage";
import { MessageBubble } from "./MessageBubble";
import { Send, ArrowRight } from "lucide-react";
import { FabricMindLogo } from "./FabricMindLogo";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  suggestions?: string[];
  userQuestion?: string;
}

interface Props {
  sessionId: string | null;
  onSessionCreated: (id: string) => void;
  category: string | null;
}

const SUGGESTIONS = [
  "What is a Lakehouse in Microsoft Fabric?",
  "How do Data Pipelines work in Fabric?",
  "Explain OneLake architecture",
  "What are Fabric notebooks?",
];

export function ChatWindow({ sessionId, onSessionCreated, category }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(sessionId);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Sync session from parent & load messages from localStorage
  useEffect(() => {
    setCurrentSessionId(sessionId);
    if (!sessionId) {
      setMessages([]);
    } else {
      // Load messages from localStorage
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

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
      inputRef.current.style.height =
        Math.min(inputRef.current.scrollHeight, 150) + "px";
    }
  }, [input]);

  async function handleSend(text?: string) {
    const message = text || input.trim();
    if (!message || loading) return;

    setInput("");

    // Create session if needed
    let activeSessionId = currentSessionId;
    if (!activeSessionId) {
      const title = message.length > 80 ? message.slice(0, 80) + "…" : message;
      const session = createSession(title);
      activeSessionId = session.id;
      setCurrentSessionId(activeSessionId);
      onSessionCreated(activeSessionId);
    }

    // Add user message
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: message,
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      // Build conversation history for context (last 10 messages)
      const history = messages.slice(-10).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await sendMessage(message, category, history);

      // Add assistant message
      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: response.answer,
        sources: response.sources,
        suggestions: response.suggestions || [],
        userQuestion: message,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      // Persist both messages to localStorage
      const userLocal: LocalMessage = {
        id: userMsg.id,
        role: "user",
        content: message,
        sources: [],
        createdAt: new Date().toISOString(),
      };
      const assistantLocal: LocalMessage = {
        id: assistantMsg.id,
        role: "assistant",
        content: response.answer,
        sources: response.sources,
        suggestions: response.suggestions || [],
        createdAt: new Date().toISOString(),
      };
      saveMessages(activeSessionId, [userLocal, assistantLocal]);
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content:
          "Sorry, an error occurred while processing your question. Please try again.",
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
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

  const lastMessage = messages[messages.length - 1];
  const showSuggestions =
    !loading &&
    lastMessage?.role === "assistant" &&
    lastMessage.suggestions &&
    lastMessage.suggestions.length > 0;

  return (
    <div className="chat-window">
      <div className="messages-area">
        {messages.length === 0 ? (
          <div className="welcome">
            <div className="welcome-icon">
              <FabricMindLogo size={64} />
            </div>
            <h2>Ask anything about Microsoft Fabric</h2>
            <p>
              Powered by RAG with cited sources from official documentation.
            </p>
            <div className="suggestions">
              {SUGGESTIONS.map((s, i) => (
                <button
                  key={s}
                  onClick={() => handleSend(s)}
                  style={{ animationDelay: `${300 + i * 80}ms` }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                role={msg.role}
                content={msg.content}
                sources={msg.sources}
                onFeedback={
                  msg.role === "assistant" && msg.content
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
                <p className="followup-label">Related questions</p>
                <div className="followup-list">
                  {lastMessage.suggestions!.map((s, i) => (
                    <button
                      key={i}
                      className="followup-btn"
                      onClick={() => handleSend(s)}
                      style={{ animationDelay: `${i * 80}ms` }}
                    >
                      <ArrowRight size={14} />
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

      <div className="input-bar">
        <div className="input-wrapper">
          {category && (
            <span className="category-badge">
              {category}
            </span>
          )}
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about Microsoft Fabric..."
            rows={1}
            disabled={loading}
          />
          <button
            className="send-btn"
            onClick={() => handleSend()}
            disabled={!input.trim() || loading}
          >
            <Send size={18} />
          </button>
        </div>
      </div>

      <style jsx>{`
        .chat-window {
          display: flex;
          flex-direction: column;
          height: 100%;
        }
        .messages-area {
          flex: 1;
          overflow-y: auto;
          padding: 20px 0;
        }
        .welcome {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          text-align: center;
          padding: 40px 20px;
          animation: fadeInScale 0.5s var(--ease-out-expo) both;
        }
        .welcome-icon {
          margin-bottom: 20px;
          color: var(--accent);
          animation: pulseGlow 3s ease-in-out infinite;
        }
        .welcome h2 {
          font-size: 1.5rem;
          font-weight: 700;
          margin-bottom: 8px;
          background: var(--accent-gradient);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .welcome p {
          color: var(--text-secondary);
          font-size: 0.95rem;
          margin-bottom: 32px;
        }
        .suggestions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: center;
          max-width: 600px;
        }
        .suggestions button {
          padding: 10px 16px;
          background: var(--bg-secondary);
          border: 1px solid var(--border);
          border-radius: 20px;
          color: var(--text-primary);
          font-size: 0.85rem;
          cursor: pointer;
          transition: border-color 0.25s var(--ease-out-expo),
                      background 0.25s,
                      transform 0.25s var(--ease-spring),
                      box-shadow 0.25s;
          animation: slideInUp 0.4s var(--ease-out-expo) both;
        }
        .suggestions button:hover {
          border-color: var(--accent);
          background: var(--accent-dim);
          transform: translateY(-2px);
          box-shadow: var(--accent-glow);
        }
        .followup-suggestions {
          max-width: 900px;
          margin: 8px auto 0;
          padding: 0 24px;
          width: 100%;
          animation: fadeIn 0.4s var(--ease-out-expo) both;
        }
        .followup-label {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.5px;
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
          gap: 8px;
          padding: 10px 14px;
          background: var(--bg-secondary);
          border: 1px solid var(--border);
          border-radius: 10px;
          color: var(--text-primary);
          font-size: 0.85rem;
          cursor: pointer;
          text-align: left;
          transition: border-color 0.2s, background 0.2s, transform 0.15s var(--ease-spring);
          animation: slideInUp 0.35s var(--ease-out-expo) both;
        }
        .followup-btn:hover {
          border-color: var(--accent);
          background: var(--accent-dim);
          transform: translateX(4px);
        }
        .followup-btn span {
          flex: 1;
        }
        .input-bar {
          padding: 16px 24px;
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
          background: var(--bg-secondary);
          border: 1px solid var(--border);
          border-radius: 14px;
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
          border-radius: 6px;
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
          border-radius: 10px;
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
          opacity: 0.35;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
}
