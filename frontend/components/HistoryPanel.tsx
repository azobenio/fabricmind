"use client";

import { useState, useEffect } from "react";
import { getSessions, deleteSession, Session } from "@/lib/api";

interface Props {
  currentSessionId: string | null;
  onSelectSession: (id: string | null) => void;
}

export function HistoryPanel({ currentSessionId, onSelectSession }: Props) {
  const [sessions, setSessions] = useState<Session[]>([]);

  useEffect(() => {
    getSessions().then(setSessions);
  }, [currentSessionId]);

  async function handleDelete(e: React.MouseEvent, sessionId: string) {
    e.stopPropagation();
    await deleteSession(sessionId);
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
        sessions.map((session) => (
          <button
            key={session.id}
            className={`session-btn ${currentSessionId === session.id ? "active" : ""}`}
            onClick={() => onSelectSession(session.id)}
          >
            <span className="session-title">{session.title}</span>
            <button
              className="delete-btn"
              onClick={(e) => handleDelete(e, session.id)}
              title="Delete"
            >
              &times;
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
          gap: 6px;
          width: 100%;
          padding: 8px 10px;
          background: none;
          border: none;
          border-radius: 6px;
          color: var(--text-primary);
          font-size: 0.85rem;
          cursor: pointer;
          text-align: left;
          transition: background 0.15s;
        }
        .session-btn:hover {
          background: var(--bg-tertiary);
        }
        .session-btn.active {
          background: var(--accent-dim);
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
          font-size: 1rem;
          cursor: pointer;
          padding: 0 4px;
          opacity: 0;
          transition: opacity 0.15s;
        }
        .session-btn:hover .delete-btn {
          opacity: 1;
        }
        .delete-btn:hover {
          color: var(--error);
        }
      `}</style>
    </div>
  );
}
