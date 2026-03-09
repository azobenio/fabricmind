"use client";

import { useState, useEffect } from "react";
import { Source } from "@/lib/api";
import { SourceCard } from "./SourceCard";
import ReactMarkdown from "react-markdown";
import { User, BrainCircuit } from "lucide-react";

interface Props {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  isLoading?: boolean;
}

export function MessageBubble({ role, content, sources, isLoading }: Props) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!isLoading) { setElapsed(0); return; }
    const interval = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(interval);
  }, [isLoading]);

  return (
    <div className={`message ${role}`}>
      <div className="message-avatar">
        {role === "user" ? <User size={16} /> : <BrainCircuit size={16} />}
      </div>
      <div className="message-body">
        {isLoading ? (
          <div className="loading-state">
            <div className="loading-dots">
              <span /><span /><span />
            </div>
            <p className="loading-text">
              {elapsed < 5
                ? "Searching documentation..."
                : elapsed < 15
                ? "Analyzing and ranking sources..."
                : "Server is waking up, hang tight..."}
            </p>
          </div>
        ) : (
          <>
            <div className="message-content">
              <ReactMarkdown>{content}</ReactMarkdown>
            </div>
            {sources && sources.length > 0 && (
              <div className="sources-list">
                <p className="sources-label">Sources:</p>
                {sources.map((source, i) => (
                  <SourceCard key={i} source={source} index={i + 1} />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <style jsx>{`
        .message {
          display: flex;
          gap: 12px;
          padding: 16px 24px;
          max-width: 900px;
          margin: 0 auto;
          width: 100%;
          animation: fadeIn 0.35s var(--ease-out-expo) both;
        }
        .message.assistant {
          background: var(--bg-secondary);
          border-radius: 12px;
          margin-top: 4px;
          margin-bottom: 4px;
        }
        .message-avatar {
          width: 36px;
          height: 36px;
          min-width: 36px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          flex-shrink: 0;
        }
        .message.user .message-avatar {
          background: var(--accent-gradient);
        }
        .message.assistant .message-avatar {
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          color: var(--accent);
        }
        .message-body {
          flex: 1;
          min-width: 0;
        }
        .message-content {
          line-height: 1.7;
          font-size: 0.95rem;
          color: var(--text-primary);
        }
        .message-content :global(code) {
          background: var(--bg-tertiary);
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 0.85rem;
        }
        .message-content :global(pre) {
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 12px;
          overflow-x: auto;
          margin: 8px 0;
        }
        .message-content :global(ul),
        .message-content :global(ol) {
          padding-left: 20px;
          margin: 8px 0;
        }
        .sources-list {
          margin-top: 12px;
          padding-top: 12px;
          border-top: 1px solid var(--border);
        }
        .sources-label {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--text-secondary);
          margin-bottom: 8px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .loading-state {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .loading-text {
          font-size: 0.8rem;
          color: var(--text-secondary);
          font-style: italic;
          animation: pulse 2s ease-in-out infinite;
        }
        .loading-dots {
          display: flex;
          gap: 4px;
          padding: 8px 0;
        }
        .loading-dots span {
          width: 8px;
          height: 8px;
          background: var(--accent);
          border-radius: 50%;
          animation: bounce 1.4s infinite ease-in-out both;
        }
        .loading-dots span:nth-child(1) { animation-delay: -0.32s; }
        .loading-dots span:nth-child(2) { animation-delay: -0.16s; }
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0); }
          40% { transform: scale(1); }
        }
      `}</style>
    </div>
  );
}
