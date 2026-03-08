"use client";

import { Source } from "@/lib/api";

interface Props {
  source: Source;
  index: number;
}

export function SourceCard({ source, index }: Props) {
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      className="source-card"
    >
      <span className="source-index">[{index}]</span>
      <div className="source-info">
        <span className="source-title">{source.title}</span>
        {source.heading && (
          <span className="source-heading">&rsaquo; {source.heading}</span>
        )}
        <span className="source-meta">
          <span className="source-category">{source.category}</span>
          {source.score > 0 && (
            <span className="source-score">
              {(source.score * 100).toFixed(0)}% match
            </span>
          )}
        </span>
      </div>

      <style jsx>{`
        .source-card {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 10px 12px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 8px;
          margin-bottom: 6px;
          text-decoration: none;
          color: var(--text-primary);
          transition: border-color 0.2s, background 0.2s;
        }
        .source-card:hover {
          border-color: var(--accent);
          background: var(--accent-dim);
        }
        .source-index {
          font-size: 0.75rem;
          font-weight: 700;
          color: var(--accent);
          min-width: 24px;
          margin-top: 2px;
        }
        .source-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }
        .source-title {
          font-size: 0.85rem;
          font-weight: 600;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .source-heading {
          font-size: 0.8rem;
          color: var(--text-secondary);
        }
        .source-meta {
          display: flex;
          gap: 8px;
          margin-top: 4px;
        }
        .source-category {
          font-size: 0.7rem;
          padding: 2px 8px;
          background: var(--accent-dim);
          color: var(--accent);
          border-radius: 4px;
          font-weight: 500;
        }
        .source-score {
          font-size: 0.7rem;
          color: var(--text-secondary);
        }
      `}</style>
    </a>
  );
}
