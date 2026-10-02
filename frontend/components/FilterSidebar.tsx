"use client";

import { useState, useEffect } from "react";
import { getCategories, Category } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { getCategoryLabel, SMALL_CATEGORY_THRESHOLD } from "@/lib/categories";
import {
  ChevronDown,
  LayoutGrid,
  MoreHorizontal,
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

const OPEN_KEY = "fabricmind-categories-open";

export function FilterSidebar({ selectedCategory, onSelectCategory }: Props) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [open, setOpen] = useState(false);
  const [othersOpen, setOthersOpen] = useState(false);
  const { t, language } = useLanguage();

  const mainCategories = categories.filter((c) => c.doc_count >= SMALL_CATEGORY_THRESHOLD);
  const smallCategories = categories.filter((c) => c.doc_count < SMALL_CATEGORY_THRESHOLD);
  const smallSelected = smallCategories.some((c) => c.category === selectedCategory);
  const showOthers = othersOpen || smallSelected;

  useEffect(() => {
    getCategories().then(setCategories);
    try {
      setOpen(localStorage.getItem(OPEN_KEY) === "1");
    } catch {}
  }, []);

  function toggleOpen() {
    setOpen((prev) => {
      try {
        localStorage.setItem(OPEN_KEY, prev ? "0" : "1");
      } catch {}
      return !prev;
    });
  }

  // Flattened so every button is rendered inline (styled-jsx only scopes JSX in the render tree).
  const items: ({ kind: "category"; cat: Category; nested: boolean } | { kind: "others" })[] = [
    ...mainCategories.map((cat) => ({ kind: "category" as const, cat, nested: false })),
    ...(smallCategories.length > 0 ? [{ kind: "others" as const }] : []),
    ...(showOthers ? smallCategories.map((cat) => ({ kind: "category" as const, cat, nested: true })) : []),
  ];

  const AllIcon = LayoutGrid;
  const ActiveIcon = selectedCategory ? CATEGORY_ICONS[selectedCategory] || FileText : AllIcon;

  return (
    <div className="filter-section">
      <button className="section-toggle" onClick={toggleOpen} aria-expanded={open}>
        <span className="section-title">{t("sidebar.categories")}</span>
        {!open && (
          <span className="current-filter">
            <ActiveIcon size={13} />
            <span>{selectedCategory ? getCategoryLabel(selectedCategory, language) : t("sidebar.allTopics")}</span>
          </span>
        )}
        <ChevronDown size={14} className={`toggle-chevron ${open ? "open" : ""}`} />
      </button>

      {open && (
        <div className="filter-list">
          <button
            className={`filter-btn ${selectedCategory === null ? "active" : ""}`}
            onClick={() => onSelectCategory(null)}
            style={{ animationDelay: "0ms" }}
          >
            <span className="filter-icon">
              <AllIcon size={16} />
            </span>
            <span className="filter-label">{t("sidebar.allTopics")}</span>
          </button>
    
          {items.map((item, i) => {
            if (item.kind === "others") {
              return (
                <button
                  key="others"
                  className={`filter-btn others-toggle ${smallSelected ? "has-active" : ""}`}
                  onClick={() => setOthersOpen((prev) => !prev)}
                  aria-expanded={showOthers}
                  style={{ animationDelay: `${(i + 1) * 40}ms` }}
                >
                  <span className="filter-icon">
                    <MoreHorizontal size={16} />
                  </span>
                  <span className="filter-label">{t("sidebar.others")}</span>
                  <span className="filter-count">
                    {smallCategories.reduce((sum, c) => sum + c.doc_count, 0)}
                  </span>
                  <ChevronDown size={13} className={`others-chevron ${showOthers ? "open" : ""}`} />
                </button>
              );
            }
            const { cat, nested } = item;
            const Icon = CATEGORY_ICONS[cat.category] || FileText;
            return (
              <button
                key={cat.category}
                className={`filter-btn ${nested ? "nested" : ""} ${selectedCategory === cat.category ? "active" : ""}`}
                onClick={() => onSelectCategory(selectedCategory === cat.category ? null : cat.category)}
                style={{ animationDelay: `${(nested ? 0 : i + 1) * 40}ms` }}
              >
                <span className="filter-icon">
                  <Icon size={16} />
                </span>
                <span className="filter-label">{getCategoryLabel(cat.category, language)}</span>
                <span className="filter-count">{cat.doc_count}</span>
              </button>
            );
          })}
        </div>
      )}

      <style jsx>{`
        .filter-section {
          padding: 6px 12px;
          border-bottom: 1px solid var(--border);
          flex-shrink: 0;
        }
        .section-toggle {
          display: flex;
          align-items: center;
          gap: 8px;
          width: 100%;
          padding: 8px;
          background: none;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          color: var(--text-secondary);
          text-align: left;
          transition: background 0.2s;
        }
        .section-toggle:hover {
          background: var(--bg-tertiary);
        }
        .section-title {
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: var(--text-secondary);
        }
        .current-filter {
          flex: 1;
          min-width: 0;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 5px;
          font-size: 0.78rem;
          color: var(--accent);
        }
        .current-filter span {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .section-toggle :global(.toggle-chevron) {
          margin-left: auto;
          flex-shrink: 0;
          transition: transform 0.2s var(--ease-out-expo);
        }
        .current-filter + :global(.toggle-chevron) {
          margin-left: 0;
        }
        .section-toggle :global(.toggle-chevron.open) {
          transform: rotate(180deg);
        }
        .filter-list {
          padding: 2px 0 6px;
          max-height: 40vh;
          overflow-y: auto;
        }
        .filter-btn {
          display: flex;
          align-items: center;
          gap: 10px;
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
          border-radius: 999px;
          font-weight: 500;
        }
        .others-toggle.has-active .filter-label,
        .others-toggle.has-active .filter-icon {
          color: var(--accent);
        }
        .others-toggle :global(.others-chevron) {
          color: var(--text-secondary);
          flex-shrink: 0;
          transition: transform 0.2s var(--ease-out-expo);
        }
        .others-toggle :global(.others-chevron.open) {
          transform: rotate(180deg);
        }
        .filter-btn.nested {
          padding-left: 26px;
        }
      `}</style>
    </div>
  );
}
