"use client";

import { useState, useEffect, useCallback } from "react";
import { Source } from "@/lib/api";
import { SourceCard } from "./SourceCard";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { User, ThumbsUp, ThumbsDown, Copy, Check, Download, Bookmark, BookmarkCheck } from "lucide-react";
import { FabricMindLogo } from "./FabricMindLogo";
import { ProviderBadge } from "./ProviderBadge";
import { MermaidDiagram } from "./MermaidDiagram";
import { CodeBlock } from "./CodeBlock";
import { useLanguage } from "@/lib/i18n";

interface Props {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  isLoading?: boolean;
  isStreaming?: boolean;
  messageId?: string;
  onFeedback?: (feedback: "up" | "down") => void;
  onBookmark?: (messageId: string, content: string) => void;
  isBookmarked?: boolean;
}

export function MessageBubble({ role, content, sources, isLoading, isStreaming, messageId, onFeedback, onBookmark, isBookmarked }: Props) {
  const [elapsed, setElapsed] = useState(0);
  const [feedbackGiven, setFeedbackGiven] = useState<"up" | "down" | null>(null);
  const [copied, setCopied] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    if (!isLoading) { setElapsed(0); return; }
    const interval = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(interval);
  }, [isLoading]);

  function handleFeedback(type: "up" | "down") {
    if (feedbackGiven) return;
    setFeedbackGiven(type);
    onFeedback?.(type);
  }

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement("textarea");
      textarea.value = content;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [content]);

  const handleDownload = useCallback(() => {
    // Build markdown content with sources
    let md = content;
    if (sources && sources.length > 0) {
      md += "\n\n---\n\n**Sources:**\n";
      sources.forEach((s, i) => {
        md += `${i + 1}. [${s.title}](${s.url}) — ${s.heading} (${Math.round(s.score * 100)}% match)\n`;
      });
    }

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fabricmind-response-${Date.now()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [content, sources]);

  return (
    <div className={`message ${role}`}>
      <div className="message-avatar">
        {role === "user" ? <User size={16} /> : <FabricMindLogo size={20} />}
      </div>
      <div className="message-body">
        {role === "assistant" && !isLoading && (
          <div className="provider-row">
            <ProviderBadge variant="inline" />
          </div>
        )}
        {isLoading ? (
          <div className="loading-state">
            <div className="loading-dots">
              <span /><span /><span />
            </div>
            <p className="loading-text">
              {elapsed < 5
                ? t("loading.searching")
                : elapsed < 15
                ? t("loading.analyzing")
                : t("loading.waking")}
            </p>
          </div>
        ) : (
          <>
            <div className="message-content">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ node, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || "");
                    const codeString = String(children).replace(/\n$/, "");

                    // Mermaid diagrams
                    if (match && match[1] === "mermaid") {
                      return <MermaidDiagram chart={codeString} />;
                    }

                    // Multi-line code blocks with syntax highlighting
                    if (match) {
                      return <CodeBlock language={match[1]}>{codeString}</CodeBlock>;
                    }

                    // Inline code
                    return (
                      <code className={className} {...props}>
                        {children}
                      </code>
                    );
                  },
                  // Better table rendering
                  table({ children }) {
                    return (
                      <div style={{ overflowX: "auto", margin: "8px 0" }}>
                        <table style={{
                          width: "100%",
                          borderCollapse: "collapse",
                          fontSize: "0.85rem",
                        }}>
                          {children}
                        </table>
                      </div>
                    );
                  },
                  th({ children }) {
                    return (
                      <th style={{
                        padding: "8px 12px",
                        borderBottom: "2px solid var(--accent)",
                        textAlign: "left",
                        fontWeight: 600,
                        color: "var(--accent)",
                        fontSize: "0.8rem",
                        textTransform: "uppercase",
                        letterSpacing: "0.3px",
                      }}>
                        {children}
                      </th>
                    );
                  },
                  td({ children }) {
                    return (
                      <td style={{
                        padding: "8px 12px",
                        borderBottom: "1px solid var(--border)",
                        color: "var(--text-primary)",
                      }}>
                        {children}
                      </td>
                    );
                  },
                }}
              >
                {content}
              </ReactMarkdown>
              {isStreaming && <span className="streaming-cursor" />}
            </div>

            {/* Export actions for assistant messages */}
            {role === "assistant" && content && (
              <div className="export-row">
                <button
                  className={`export-btn ${copied ? "copied" : ""}`}
                  onClick={handleCopy}
                  title={copied ? t("export.copied") : t("export.copy")}
                >
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copied ? t("export.copied") : t("export.copy")}</span>
                </button>
                <button
                  className="export-btn"
                  onClick={handleDownload}
                  title={t("export.download")}
                >
                  <Download size={13} />
                  <span>{t("export.download")}</span>
                </button>
                {onBookmark && messageId && (
                  <button
                    className={`export-btn ${isBookmarked ? "bookmarked" : ""}`}
                    onClick={() => onBookmark(messageId, content)}
                    title={isBookmarked ? "Bookmarked" : "Bookmark"}
                  >
                    {isBookmarked ? <BookmarkCheck size={13} /> : <Bookmark size={13} />}
                    <span>{isBookmarked ? "Saved" : "Save"}</span>
                  </button>
                )}
              </div>
            )}

            {sources && sources.length > 0 && (
              <div className="sources-list">
                <p className="sources-label">{t("sources.label")}</p>
                {sources.map((source, i) => (
                  <SourceCard key={i} source={source} index={i + 1} />
                ))}
              </div>
            )}
            {role === "assistant" && content && onFeedback && (
              <div className="feedback-row">
                <span className="feedback-label">
                  {feedbackGiven ? t("feedback.thanks") : t("feedback.ask")}
                </span>
                <div className="feedback-buttons">
                  <button
                    className={`feedback-btn ${feedbackGiven === "up" ? "active up" : ""} ${feedbackGiven && feedbackGiven !== "up" ? "faded" : ""}`}
                    onClick={() => handleFeedback("up")}
                    disabled={!!feedbackGiven}
                    aria-label="Helpful"
                  >
                    <ThumbsUp size={14} />
                  </button>
                  <button
                    className={`feedback-btn ${feedbackGiven === "down" ? "active down" : ""} ${feedbackGiven && feedbackGiven !== "down" ? "faded" : ""}`}
                    onClick={() => handleFeedback("down")}
                    disabled={!!feedbackGiven}
                    aria-label="Not helpful"
                  >
                    <ThumbsDown size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <style jsx>{`
        .message {
          display: flex;
          gap: 12px;
          padding: 6px 24px;
          max-width: 900px;
          margin: 0 auto;
          width: 100%;
        }

        /* ── User message: right-aligned bubble ── */
        .message.user {
          justify-content: flex-end;
          animation: slideInRight 0.3s var(--ease-out-expo) both;
          padding-top: 10px;
          padding-bottom: 2px;
        }
        .message.user .message-avatar {
          display: none;
        }
        .message.user .message-body {
          flex: 0 1 auto;
          max-width: 72%;
          background: var(--accent-gradient);
          border-radius: 18px 18px 4px 18px;
          padding: 11px 16px;
          box-shadow: 0 2px 12px rgba(var(--accent-rgb), 0.2);
        }
        .message.user .message-content {
          color: white;
          font-size: 0.93rem;
        }
        .message.user .message-content :global(code) {
          background: rgba(255, 255, 255, 0.2);
          color: white;
        }
        .message.user .message-content :global(p) {
          margin: 0;
        }

        /* ── Assistant message: left-aligned card ── */
        .message.assistant {
          background: var(--bg-secondary);
          border: 1px solid transparent;
          border-radius: 16px;
          margin-top: 4px;
          margin-bottom: 4px;
          padding: 16px 20px;
          transition: border-color 0.3s;
          animation: slideInLeft 0.3s var(--ease-out-expo) both;
        }
        .message.assistant:hover {
          border-color: var(--border);
        }
        @media (max-width: 560px) {
          .message {
            padding-left: 12px;
            padding-right: 12px;
          }
          .message.assistant {
            width: auto;
            margin: 4px 8px;
            padding: 14px;
            border-radius: 14px;
          }
          .message.assistant .message-avatar {
            display: none;
          }
          .message.user .message-body {
            max-width: 85%;
          }
        }
        @media (hover: none), (max-width: 560px) {
          .message.assistant .export-row {
            opacity: 1;
          }
        }
        .message-avatar {
          width: 34px;
          height: 34px;
          min-width: 34px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          flex-shrink: 0;
          margin-top: 2px;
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
        .provider-row {
          margin-bottom: 6px;
        }
        .message-content {
          line-height: 1.7;
          font-size: 0.93rem;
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
        .streaming-cursor {
          display: inline-block;
          width: 2px;
          height: 1em;
          background: var(--accent);
          margin-left: 2px;
          vertical-align: text-bottom;
          animation: cursorBlink 0.8s step-end infinite;
        }
        @keyframes cursorBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }

        /* ── Export row ── */
        .export-row {
          display: flex;
          gap: 4px;
          margin-top: 10px;
          opacity: 0;
          transition: opacity 0.2s;
        }
        .message.assistant:hover .export-row {
          opacity: 1;
        }
        .export-btn {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px 10px;
          background: transparent;
          border: 1px solid var(--border);
          border-radius: 6px;
          color: var(--text-secondary);
          font-size: 0.7rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s var(--ease-out-expo);
        }
        .export-btn:hover {
          border-color: var(--accent);
          color: var(--accent);
          background: var(--accent-dim);
        }
        .export-btn.copied {
          border-color: var(--success);
          color: var(--success);
          background: color-mix(in srgb, var(--success) 10%, transparent);
        }
        .export-btn.bookmarked {
          border-color: var(--warning);
          color: var(--warning);
          background: color-mix(in srgb, var(--warning) 10%, transparent);
        }

        .sources-list {
          margin-top: 14px;
          padding-top: 14px;
          border-top: 1px solid var(--border);
        }
        .sources-label {
          font-size: 0.7rem;
          font-weight: 600;
          color: var(--text-secondary);
          margin-bottom: 8px;
          text-transform: uppercase;
          letter-spacing: 0.8px;
        }

        /* Feedback */
        .feedback-row {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 12px;
          padding-top: 10px;
          border-top: 1px solid var(--border);
        }
        .feedback-label {
          font-size: 0.75rem;
          color: var(--text-secondary);
        }
        .feedback-buttons {
          display: flex;
          gap: 4px;
        }
        .feedback-btn {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          border: 1px solid var(--border);
          background: transparent;
          color: var(--text-secondary);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s var(--ease-out-expo);
        }
        .feedback-btn:hover:not(:disabled) {
          border-color: var(--accent);
          color: var(--accent);
          background: var(--accent-dim);
        }
        .feedback-btn.active.up {
          border-color: var(--success);
          color: var(--success);
          background: color-mix(in srgb, var(--success) 10%, transparent);
        }
        .feedback-btn.active.down {
          border-color: var(--error);
          color: var(--error);
          background: color-mix(in srgb, var(--error) 10%, transparent);
        }
        .feedback-btn.faded {
          opacity: 0.3;
        }
        .feedback-btn:disabled {
          cursor: default;
        }

        /* Loading */
        .loading-state {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 4px 0;
        }
        .loading-text {
          font-size: 0.82rem;
          color: var(--text-secondary);
          animation: pulse 2s ease-in-out infinite;
        }
        .loading-dots {
          display: flex;
          gap: 5px;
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
          0%, 80%, 100% { transform: scale(0); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
