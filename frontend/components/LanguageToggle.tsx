"use client";

import { useLanguage } from "@/lib/i18n";
import { Globe } from "lucide-react";

export function LanguageToggle() {
  const { language, toggleLanguage, t } = useLanguage();

  return (
    <>
      <button
        className="lang-toggle"
        onClick={toggleLanguage}
        title={`Switch to ${language === "en" ? "French" : "English"}`}
        aria-label={`Switch to ${language === "en" ? "French" : "English"}`}
      >
        <Globe size={14} />
        <span className="lang-label">{t("lang.switch")}</span>
      </button>

      <style jsx>{`
        .lang-toggle {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 6px 10px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 8px;
          color: var(--text-secondary);
          font-size: 0.72rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s var(--ease-out-expo);
          letter-spacing: 0.3px;
        }
        .lang-toggle:hover {
          border-color: var(--accent);
          color: var(--accent);
          background: var(--accent-dim);
        }
        .lang-label {
          line-height: 1;
        }
      `}</style>
    </>
  );
}
