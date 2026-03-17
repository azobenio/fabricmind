"use client";

import { Source } from "@/lib/api";
import { ExternalLink, FileText } from "lucide-react";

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
      <span className="source-index">
        <FileText size={12} />
        <span>{index}</span>
      </span>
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
      <span className="source-link-icon">
        <ExternalLink size={14} />
      </span>

      <style jsx>{`
        .source-card {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 12px 14px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 12px;
          margin-bottom: 6px;
          text-decoration: none;
          color: var(--text-primary);
          transition: border-color 0.25s var(--ease-out-expo),
                      background 0.25s,
                      transform 0.25s var(--ease-spring),
                      box-shadow 0.25s;
          animation: fadeIn 0.3s var(--ease-out-expo) both;
        }
        .source-card:hover {
          border-color: var(--accent);
          background: var(--accent-dim);
          transform: translateY(-2px);
          box-shadow: var(--accent-glow);
        }
        .source-card:active {
          transform: translateY(0) scale(0.99);
        }
        .source-index {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          font-size: 0.7rem;
          font-weight: 700;
          color: var(--accent);
          background: var(--accent-dim);
          min-width: 40px;
          padding: 6px 8px;
          border-radius: 8px;
          margin-top: 2px;
          transition: background 0.25s, color 0.25s;
        }
        .source-card:hover .source-index {
          background: var(--accent);
          color: white;
        }
        .source-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
          flex: 1;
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
          border-radius: 6px;
          font-weight: 500;
        }
        .source-score {
          font-size: 0.7rem;
          color: var(--text-secondary);
        }
        .source-link-icon {
          color: var(--text-secondary);
          opacity: 0;
          transition: opacity 0.2s, color 0.2s;
          margin-top: 2px;
          flex-shrink: 0;
        }
        .source-card:hover .source-link-icon {
          opacity: 1;
          color: var(--accent);
        }
      `}</style>
    </a>
  );
}
