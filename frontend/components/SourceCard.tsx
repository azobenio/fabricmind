"use client";

import { useState } from "react";
import { Source } from "@/lib/api";
import { ExternalLink, FileText, ChevronDown, ChevronUp } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { getCategoryLabel } from "@/lib/categories";

interface Props {
  source: Source;
  index: number;
}

function ConfidenceBar({ score }: { score: number }) {
  const pct = Math.round(score * 100);
  const color = pct >= 80 ? "var(--accent)" : pct >= 60 ? "var(--warning)" : "var(--error)";
  const label = pct >= 80 ? "Élevé" : pct >= 60 ? "Moyen" : "Faible";
  return (
    <div className="confidence">
      <div className="confidence-bar-bg">
        <div className="confidence-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="confidence-label" style={{ color }}>{pct}% · {label}</span>
      <style jsx>{`
        .confidence { display: flex; align-items: center; gap: 8px; margin-top: 6px; }
        .confidence-bar-bg {
          flex: 1; height: 4px; background: rgba(255,255,255,0.08);
          border-radius: 4px; overflow: hidden;
        }
        .confidence-bar-fill { height: 100%; border-radius: 4px; transition: width 0.4s ease; }
        .confidence-label { font-size: 0.65rem; font-weight: 600; white-space: nowrap; }
      `}</style>
    </div>
  );
}

export function SourceCard({ source, index }: Props) {
  const [expanded, setExpanded] = useState(false);
  const { language } = useLanguage();
  const hasSnippet = Boolean(source.snippet);

  return (
    <div className="source-card">
      <div className="source-main" onClick={() => hasSnippet && setExpanded((v) => !v)}>
        <span className="source-index">
          <FileText size={12} />
          <span>{index}</span>
        </span>
        <div className="source-info">
          <span className="source-title">{source.title}</span>
          {source.heading && (
            <span className="source-heading">&rsaquo; {source.heading}</span>
          )}
          <div className="source-meta">
            <span className="source-category">{getCategoryLabel(source.category, language)}</span>
          </div>
          {source.score > 0 && <ConfidenceBar score={source.score} />}
        </div>
        <div className="source-actions">
          {hasSnippet && (
            <button className="source-expand-btn" aria-label="Aperçu">
              {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          )}
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="source-link-btn"
            aria-label="Ouvrir la source"
            onClick={(e) => e.stopPropagation()}
          >
            <ExternalLink size={14} />
          </a>
        </div>
      </div>

      {expanded && hasSnippet && (
        <div className="source-snippet">
          <p className="snippet-text">{source.snippet}</p>
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="snippet-link"
          >
            Lire la documentation complète →
          </a>
        </div>
      )}

      <style jsx>{`
        .source-card {
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 6px;
          margin-bottom: 6px;
          overflow: hidden;
          transition: border-color 0.25s, box-shadow 0.25s;
          animation: fadeIn 0.3s var(--ease-out-expo) both;
        }
        .source-card:hover {
          border-color: var(--accent);
          box-shadow: var(--accent-glow);
        }
        .source-main {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 12px 14px;
          cursor: ${hasSnippet ? "pointer" : "default"};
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
          border-radius: 4px;
          margin-top: 2px;
          flex-shrink: 0;
          transition: background 0.2s, color 0.2s;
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
          color: var(--text-primary);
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
        .source-actions {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
          margin-top: 2px;
        }
        .source-expand-btn, .source-link-btn {
          background: none;
          border: 1px solid var(--border);
          color: var(--text-secondary);
          cursor: pointer;
          padding: 4px 6px;
          border-radius: 4px;
          display: flex;
          align-items: center;
          text-decoration: none;
          transition: color 0.15s, border-color 0.15s, background 0.15s;
        }
        .source-expand-btn:hover, .source-link-btn:hover {
          color: var(--accent);
          border-color: var(--accent);
          background: var(--accent-dim);
        }
        .source-snippet {
          border-top: 1px solid var(--border);
          padding: 12px 14px 14px;
          background: rgba(0, 0, 0, 0.2);
          animation: slideDown 0.2s ease;
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .snippet-text {
          font-size: 0.82rem;
          line-height: 1.6;
          color: var(--text-secondary);
          margin: 0 0 10px 0;
        }
        .snippet-link {
          font-size: 0.78rem;
          color: var(--accent);
          text-decoration: none;
          font-weight: 500;
        }
        .snippet-link:hover {
          text-decoration: underline;
        }
      `}</style>
    </div>
  );
}
