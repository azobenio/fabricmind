"use client";

import { useState, useEffect, useMemo } from "react";
import {
  getSessions,
  getMessages,
  deleteSession as deleteLocalSession,
  togglePin,
  exportConversationAsMarkdown,
  LocalSession,
} from "@/lib/storage";
import { MessageSquare, Trash2, Search, X, Tag, Pin, Share2 } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

interface Props {
  currentSessionId: string | null;
  onSelectSession: (id: string | null) => void;
}

export function HistoryPanel({ currentSessionId, onSelectSession }: Props) {
  const [sessions, setSessions] = useState<LocalSession[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const { t } = useLanguage();

  // Reload sessions whenever the active session changes
  useEffect(() => {
    setSessions(getSessions());
  }, [currentSessionId]);

  // Collect unique tags from sessions
  const tags = useMemo(() => {
    const tagSet = new Set<string>();
    sessions.forEach((s) => { if (s.tag) tagSet.add(s.tag); });
    return Array.from(tagSet).sort();
  }, [sessions]);

  // Filter sessions by search query and active tag
  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => {
      // Filter by tag
      if (activeTag && session.tag !== activeTag) return false;
      // Filter by search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (session.title.toLowerCase().includes(q)) return true;
        const msgs = getMessages(session.id);
        return msgs.some((m) => m.content.toLowerCase().includes(q));
      }
      return true;
    });
  }, [sessions, searchQuery, activeTag]);

  function handleDelete(e: React.MouseEvent, sessionId: string) {
    e.stopPropagation();
    deleteLocalSession(sessionId);
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (currentSessionId === sessionId) {
      onSelectSession(null);
    }
  }

  function handlePin(e: React.MouseEvent, sessionId: string) {
    e.stopPropagation();
    togglePin(sessionId);
    setSessions(getSessions());
  }

  async function handleShare(e: React.MouseEvent, sessionId: string) {
    e.stopPropagation();
    const md = exportConversationAsMarkdown(sessionId);
    try {
      await navigator.clipboard.writeText(md);
    } catch {
      // Fallback
      const textarea = document.createElement("textarea");
      textarea.value = md;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
  }

  return (
    <div className="history-section">
      <h3 className="section-title">{t("history.title")}</h3>

      {/* Search bar */}
      <div className="search-bar">
        <Search size={14} className="search-icon" />
        <input
          type="text"
          placeholder={t("history.search")}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="search-input"
        />
        {searchQuery && (
          <button className="search-clear" onClick={() => setSearchQuery("")}>
            <X size={12} />
          </button>
        )}
      </div>

      {/* Tag filter pills */}
      {tags.length > 0 && (
        <div className="tag-filters">
          <button
            className={`tag-pill ${activeTag === null ? "active" : ""}`}
            onClick={() => setActiveTag(null)}
          >
            All
          </button>
          {tags.map((tag) => (
            <button
              key={tag}
              className={`tag-pill ${activeTag === tag ? "active" : ""}`}
              onClick={() => setActiveTag(activeTag === tag ? null : tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {sessions.length === 0 ? (
        <p className="empty-text">{t("history.empty")}</p>
      ) : filteredSessions.length === 0 ? (
        <p className="empty-text">{t("history.noResults")}</p>
      ) : (
        filteredSessions.map((session, i) => (
          <button
            key={session.id}
            className={`session-btn ${currentSessionId === session.id ? "active" : ""} ${session.pinned ? "pinned" : ""}`}
            onClick={() => onSelectSession(session.id)}
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <span className="session-icon">
              {session.pinned ? <Pin size={14} /> : <MessageSquare size={14} />}
            </span>
            <span className="session-title">{session.title}</span>
            {session.tag && session.tag !== "general" && (
              <span className="session-tag">{session.tag}</span>
            )}
            <div className="session-actions">
              <button
                className={`action-btn pin-btn ${session.pinned ? "is-pinned" : ""}`}
                onClick={(e) => handlePin(e, session.id)}
                title={session.pinned ? "Unpin" : "Pin"}
              >
                <Pin size={12} />
              </button>
              <button
                className="action-btn share-btn"
                onClick={(e) => handleShare(e, session.id)}
                title="Copy as Markdown"
              >
                <Share2 size={12} />
              </button>
              <button
                className="action-btn delete-btn"
                onClick={(e) => handleDelete(e, session.id)}
                title="Delete"
              >
                <Trash2 size={12} />
              </button>
            </div>
          </button>
        ))
      )}

      <style jsx>{`
        .history-section {
          padding: 12px 16px;
          flex: 1;
          min-height: 0;
          overflow-y: auto;
        }
        .section-title {
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: var(--text-secondary);
          margin-bottom: 10px;
        }

        /* ── Search bar ── */
        .search-bar {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 7px 10px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 4px;
          margin-bottom: 10px;
          transition: border-color 0.25s, box-shadow 0.25s;
        }
        .search-bar:focus-within {
          border-color: var(--accent);
          box-shadow: 0 0 0 2px var(--accent-dim);
        }
        .search-bar :global(.search-icon) {
          color: var(--text-secondary);
          flex-shrink: 0;
        }
        .search-input {
          flex: 1;
          background: none;
          border: none;
          outline: none;
          color: var(--text-primary);
          font-size: 0.8rem;
          font-family: inherit;
          min-width: 0;
        }
        .search-input::placeholder {
          color: var(--text-secondary);
          opacity: 0.6;
        }
        .search-clear {
          background: none;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          padding: 2px;
          border-radius: 4px;
          display: flex;
          align-items: center;
          transition: color 0.15s, background 0.15s;
        }
        .search-clear:hover {
          color: var(--text-primary);
          background: var(--border);
        }

        /* ── Tag filters ── */
        .tag-filters {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          margin-bottom: 10px;
          padding-bottom: 10px;
          border-bottom: 1px solid var(--border);
        }
        .tag-pill {
          padding: 3px 10px;
          border: 1px solid var(--border);
          border-radius: 999px;
          background: transparent;
          color: var(--text-secondary);
          font-size: 0.68rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
          text-transform: capitalize;
          white-space: nowrap;
        }
        .tag-pill:hover {
          border-color: var(--accent);
          color: var(--accent);
        }
        .tag-pill.active {
          background: var(--accent);
          border-color: var(--accent);
          color: white;
        }

        .session-tag {
          font-size: 0.6rem;
          padding: 1px 6px;
          background: var(--accent-dim);
          color: var(--accent);
          border-radius: 999px;
          text-transform: capitalize;
          flex-shrink: 0;
          font-weight: 500;
        }

        .empty-text {
          font-size: 0.85rem;
          color: var(--text-secondary);
          padding: 8px 0;
        }
        .session-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          width: 100%;
          padding: 8px 10px;
          background: none;
          border: none;
          border-radius: 4px;
          color: var(--text-primary);
          font-size: 0.85rem;
          cursor: pointer;
          text-align: left;
          transition: background 0.2s var(--ease-out-expo),
                      transform 0.2s var(--ease-out-expo);
          animation: fadeIn 0.3s var(--ease-out-expo) both;
        }
        .session-btn:hover {
          background: var(--bg-tertiary);
          transform: translateX(2px);
        }
        .session-btn.active {
          background: var(--accent-dim);
          color: var(--accent);
        }
        .session-icon {
          color: var(--text-secondary);
          display: flex;
          align-items: center;
          flex-shrink: 0;
        }
        .session-btn.active .session-icon {
          color: var(--accent);
        }
        .session-title {
          flex: 1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .session-btn.pinned {
          border-left: 2px solid var(--accent);
          padding-left: 8px;
        }
        .session-btn.pinned .session-icon {
          color: var(--accent);
        }
        .session-actions {
          display: flex;
          gap: 1px;
          opacity: 0;
          transition: opacity 0.15s;
          flex-shrink: 0;
        }
        .session-btn:hover .session-actions {
          opacity: 1;
        }
        @media (hover: none) {
          .session-actions {
            opacity: 1;
          }
        }
        .action-btn {
          background: none;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          padding: 4px;
          border-radius: 4px;
          display: flex;
          align-items: center;
          transition: color 0.15s, background 0.15s;
        }
        .pin-btn:hover,
        .pin-btn.is-pinned {
          color: var(--accent);
          background: var(--accent-dim);
        }
        .share-btn:hover {
          color: var(--info);
          background: rgba(var(--info-rgb), 0.1);
        }
        .delete-btn:hover {
          color: var(--error);
          background: color-mix(in srgb, var(--error) 10%, transparent);
        }
      `}</style>
    </div>
  );
}
