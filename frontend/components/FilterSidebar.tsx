"use client";

import { useState, useEffect } from "react";
import { getCategories, Category } from "@/lib/api";

const CATEGORY_ICONS: Record<string, string> = {
  "Getting Started": "\u{1F680}",
  "Data Engineering": "\u{2699}\uFE0F",
  "Data Factory": "\u{1F3ED}",
  "Data Warehouse": "\u{1F4E6}",
  "Data Science": "\u{1F9EA}",
  "Real-Time Intelligence": "\u26A1",
  "OneLake": "\u{1F30A}",
  "Administration": "\u{1F6E0}\uFE0F",
  "Governance": "\u{1F4CB}",
  "Security": "\u{1F512}",
  "General": "\u{1F4C4}",
};

interface Props {
  selectedCategory: string | null;
  onSelectCategory: (category: string | null) => void;
}

export function FilterSidebar({ selectedCategory, onSelectCategory }: Props) {
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    getCategories().then(setCategories);
  }, []);

  return (
    <div className="filter-section">
      <h3 className="section-title">Categories</h3>
      <button
        className={`filter-btn ${selectedCategory === null ? "active" : ""}`}
        onClick={() => onSelectCategory(null)}
      >
        <span className="filter-icon">{"\u{1F4DA}"}</span>
        <span className="filter-label">All Topics</span>
      </button>

      {categories.map((cat) => (
        <button
          key={cat.category}
          className={`filter-btn ${selectedCategory === cat.category ? "active" : ""}`}
          onClick={() =>
            onSelectCategory(
              selectedCategory === cat.category ? null : cat.category
            )
          }
        >
          <span className="filter-icon">
            {CATEGORY_ICONS[cat.category] || "\u{1F4C4}"}
          </span>
          <span className="filter-label">{cat.category}</span>
          <span className="filter-count">{cat.doc_count}</span>
        </button>
      ))}

      <style jsx>{`
        .filter-section {
          padding: 16px 20px;
          border-bottom: 1px solid var(--border);
        }
        .section-title {
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: var(--text-secondary);
          margin-bottom: 8px;
        }
        .filter-btn {
          display: flex;
          align-items: center;
          gap: 8px;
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
        .filter-btn:hover {
          background: var(--bg-tertiary);
        }
        .filter-btn.active {
          background: var(--accent-dim);
          color: var(--accent);
        }
        .filter-icon {
          font-size: 1rem;
          width: 20px;
          text-align: center;
        }
        .filter-label {
          flex: 1;
        }
        .filter-count {
          font-size: 0.75rem;
          color: var(--text-secondary);
          background: var(--bg-tertiary);
          padding: 2px 6px;
          border-radius: 4px;
        }
      `}</style>
    </div>
  );
}
