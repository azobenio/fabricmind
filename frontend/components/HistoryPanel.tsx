"use client";

import { useState, useEffect, useMemo } from "react";
import {
  getSessions,
  getMessages,
  deleteSession as deleteLocalSession,
  LocalSession,
} from "@/lib/storage";
import { MessageSquare, Trash2, Search, X, Tag } from "lucide-react";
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
            className={`session-btn ${currentSessionId === session.id ? "active" : ""}`}
            onClick={() => onSelectSession(session.id)}
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <span className="session-icon">
              <MessageSquare size={14} />
            </span>
            <span className="session-title">{session.title}</span>
            {session.tag && session.tag !== "general" && (
              <span className="session-tag">{session.tag}</span>
            )}
            <button
              className="delete-btn"
              onClick={(e) => handleDelete(e, session.id)}
              title="Delete"
            >
              <Trash2 size={14} />
            </button>
          </button>
        ))
      )}

      <style jsx>{`
        .history-section {
          padding: 16px 20px;
          flex: 1;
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
          border-radius: 8px;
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
          border-radius: 12px;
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
          border-radius: 4px;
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
          border-radius: 8px;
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
        .delete-btn {
          background: none;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          padding: 4px;
          border-radius: 4px;
          display: flex;
          align-items: center;
          opacity: 0;
          transition: opacity 0.15s, color 0.15s, background 0.15s;
        }
        .session-btn:hover .delete-btn {
          opacity: 1;
        }
        .delete-btn:hover {
          color: var(--error);
          background: rgba(239, 68, 68, 0.1);
        }
      `}</style>
    </div>
  );
}
