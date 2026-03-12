"use client";

import { useState, useEffect } from "react";
import {
  getSessions,
  deleteSession as deleteLocalSession,
  LocalSession,
} from "@/lib/storage";
import { MessageSquare, Trash2 } from "lucide-react";

interface Props {
  currentSessionId: string | null;
  onSelectSession: (id: string | null) => void;
}

export function HistoryPanel({ currentSessionId, onSelectSession }: Props) {
  const [sessions, setSessions] = useState<LocalSession[]>([]);

  // Reload sessions whenever the active session changes
  useEffect(() => {
    setSessions(getSessions());
  }, [currentSessionId]);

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
      <h3 className="section-title">History</h3>

      {sessions.length === 0 ? (
        <p className="empty-text">No conversations yet</p>
      ) : (
        sessions.map((session, i) => (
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
          margin-bottom: 8px;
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
