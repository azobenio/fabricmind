"use client";

import { useState, useRef, useEffect } from "react";
import { sendMessage, Source } from "@/lib/api";
import { MessageBubble } from "./MessageBubble";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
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
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Clear messages when switching to a new chat
  useEffect(() => {
    if (!sessionId) {
      setMessages([]);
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

    // Add user message
    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: message,
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const response = await sendMessage(message, sessionId, category);

      // Track session
      if (!sessionId) {
        onSessionCreated(response.session_id);
      }

      // Add assistant message
      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: response.answer,
        sources: response.sources,
      };
      setMessages((prev) => [...prev, assistantMsg]);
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

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="chat-window">
      <div className="messages-area">
        {messages.length === 0 ? (
          <div className="welcome">
            <div className="welcome-icon">&#9889;</div>
            <h2>Ask anything about Microsoft Fabric</h2>
            <p>
              Powered by RAG with cited sources from official documentation.
            </p>
            <div className="suggestions">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => handleSend(s)}>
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
              />
            ))}
            {loading && (
              <MessageBubble
                role="assistant"
                content=""
                isLoading
              />
            )}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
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
            &#10148;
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

        /* Welcome screen */
        .welcome {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          text-align: center;
          padding: 40px 20px;
        }
        .welcome-icon {
          font-size: 3rem;
          margin-bottom: 16px;
        }
        .welcome h2 {
          font-size: 1.5rem;
          font-weight: 700;
          margin-bottom: 8px;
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
          transition: border-color 0.2s, background 0.2s;
        }
        .suggestions button:hover {
          border-color: var(--accent);
          background: var(--accent-dim);
        }

        /* Input bar */
        .input-bar {
          padding: 16px 24px;
          border-top: 1px solid var(--border);
          background: var(--bg-primary);
        }
        .input-wrapper {
          max-width: 900px;
          margin: 0 auto;
          display: flex;
          align-items: flex-end;
          gap: 8px;
          background: var(--bg-secondary);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 8px 12px;
        }
        .input-wrapper:focus-within {
          border-color: var(--accent);
        }
        .category-badge {
          font-size: 0.7rem;
          padding: 4px 8px;
          background: var(--accent-dim);
          color: var(--accent);
          border-radius: 4px;
          white-space: nowrap;
          align-self: center;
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
          width: 36px;
          height: 36px;
          border-radius: 8px;
          border: none;
          background: var(--accent);
          color: white;
          font-size: 1rem;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.2s;
          flex-shrink: 0;
        }
        .send-btn:hover:not(:disabled) {
          background: var(--accent-hover);
        }
        .send-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
}
