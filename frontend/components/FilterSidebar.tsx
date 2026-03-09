"use client";

import { useState, useEffect } from "react";
import { getCategories, Category } from "@/lib/api";
import {
  LayoutGrid,
  Rocket,
  Cog,
  Factory,
  Database,
  FlaskConical,
  Zap,
  Layers,
  Shield,
  ClipboardList,
  Lock,
  FileText,
  GitBranch,
  type LucideIcon,
} from "lucide-react";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "Getting Started": Rocket,
  "Data Engineering": Cog,
  "Data Factory": Factory,
  "Data Warehouse": Database,
  "Data Science": FlaskConical,
  "Real-Time Intelligence": Zap,
  "OneLake": Layers,
  "Administration": Shield,
  "Governance": ClipboardList,
  "Security": Lock,
  "General": FileText,
  "CI/CD": GitBranch,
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

  const AllIcon = LayoutGrid;

  return (
    <div className="filter-section">
      <h3 className="section-title">Categories</h3>
      <button
        className={`filter-btn ${selectedCategory === null ? "active" : ""}`}
        onClick={() => onSelectCategory(null)}
        style={{ animationDelay: "0ms" }}
      >
        <span className="filter-icon">
          <AllIcon size={16} />
        </span>
        <span className="filter-label">All Topics</span>
      </button>

      {categories.map((cat, i) => {
        const Icon = CATEGORY_ICONS[cat.category] || FileText;
        return (
          <button
            key={cat.category}
            className={`filter-btn ${selectedCategory === cat.category ? "active" : ""}`}
            onClick={() =>
              onSelectCategory(
                selectedCategory === cat.category ? null : cat.category
              )
            }
            style={{ animationDelay: `${(i + 1) * 40}ms` }}
          >
            <span className="filter-icon">
              <Icon size={16} />
            </span>
            <span className="filter-label">{cat.category}</span>
            <span className="filter-count">{cat.doc_count}</span>
          </button>
        );
      })}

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
          gap: 10px;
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
                      transform 0.2s var(--ease-out-expo),
                      color 0.2s;
          animation: slideInLeft 0.35s var(--ease-out-expo) both;
        }
        .filter-btn:hover {
          background: var(--bg-tertiary);
          transform: translateX(3px);
        }
        .filter-btn.active {
          background: var(--accent-dim);
          color: var(--accent);
        }
        .filter-btn.active .filter-icon {
          color: var(--accent);
        }
        .filter-icon {
          width: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-secondary);
          transition: color 0.2s;
        }
        .filter-btn:hover .filter-icon {
          color: var(--accent);
        }
        .filter-label {
          flex: 1;
        }
        .filter-count {
          font-size: 0.7rem;
          color: var(--text-secondary);
          background: var(--bg-tertiary);
          padding: 2px 8px;
          border-radius: 10px;
          font-weight: 500;
        }
      `}</style>
    </div>
  );
}
