"use client";

import { useState } from "react";
import { X, Globe, Sun, Moon, Zap, Trash2, Info } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { useLanguage, Language } from "@/lib/i18n";
import { clearAllData } from "@/lib/storage";

interface Props {
  open: boolean;
  onClose: () => void;
}

export function SettingsPanel({ open, onClose }: Props) {
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const [streaming, setStreaming] = useState(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem("fabricmind-streaming") !== "false";
  });
  const [confirmClear, setConfirmClear] = useState(false);

  function handleStreamingToggle() {
    const next = !streaming;
    setStreaming(next);
    localStorage.setItem("fabricmind-streaming", String(next));
  }

  function handleClearData() {
    if (!confirmClear) {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3000);
      return;
    }
    clearAllData();
    setConfirmClear(false);
    window.location.reload();
  }

  if (!open) return null;

  return (
    <>
      <div className="settings-overlay" onClick={onClose} />
      <div className="settings-panel">
        <div className="settings-header">
          <h2>Settings</h2>
          <button className="close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="settings-body">
          {/* ── Appearance ── */}
          <section className="settings-section">
            <h3 className="section-label">Appearance</h3>

            <div className="setting-row">
              <div className="setting-info">
                {theme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
                <div>
                  <p className="setting-name">Theme</p>
                  <p className="setting-desc">{theme === "dark" ? "Dark mode" : "Light mode"}</p>
                </div>
              </div>
              <button className="toggle-switch" data-active={theme === "light"} onClick={toggleTheme}>
                <span className="toggle-knob" />
              </button>
            </div>
          </section>

          {/* ── Language ── */}
          <section className="settings-section">
            <h3 className="section-label">Language</h3>

            <div className="setting-row">
              <div className="setting-info">
                <Globe size={16} />
                <div>
                  <p className="setting-name">Interface language</p>
                  <p className="setting-desc">Choose your preferred language</p>
                </div>
              </div>
              <div className="lang-selector">
                <button
                  className={`lang-opt ${language === "en" ? "active" : ""}`}
                  onClick={() => setLanguage("en")}
                >
                  EN
                </button>
                <button
                  className={`lang-opt ${language === "fr" ? "active" : ""}`}
                  onClick={() => setLanguage("fr")}
                >
                  FR
                </button>
              </div>
            </div>
          </section>

          {/* ── Streaming ── */}
          <section className="settings-section">
            <h3 className="section-label">Chat</h3>

            <div className="setting-row">
              <div className="setting-info">
                <Zap size={16} />
                <div>
                  <p className="setting-name">Streaming responses</p>
                  <p className="setting-desc">Typewriter effect for assistant messages</p>
                </div>
              </div>
              <button className="toggle-switch" data-active={streaming} onClick={handleStreamingToggle}>
                <span className="toggle-knob" />
              </button>
            </div>
          </section>

          {/* ── Data ── */}
          <section className="settings-section">
            <h3 className="section-label">Data</h3>

            <div className="setting-row danger">
              <div className="setting-info">
                <Trash2 size={16} />
                <div>
                  <p className="setting-name">Clear all conversations</p>
                  <p className="setting-desc">Permanently delete all local data</p>
                </div>
              </div>
              <button
                className={`clear-btn ${confirmClear ? "confirm" : ""}`}
                onClick={handleClearData}
              >
                {confirmClear ? "Confirm?" : "Clear"}
              </button>
            </div>
          </section>

          {/* ── About ── */}
          <section className="settings-section about">
            <div className="about-row">
              <Info size={14} />
              <span>FabricMind v2.0 — RAG-powered Q&A for Microsoft Fabric</span>
            </div>
          </section>
        </div>
      </div>

      <style jsx>{`
        .settings-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          z-index: 100;
          animation: settingsFadeIn 0.2s ease both;
        }
        @keyframes settingsFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .settings-panel {
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 480px;
          max-width: 92vw;
          max-height: 85vh;
          background: var(--bg-primary);
          border: 1px solid var(--border);
          border-radius: 20px;
          z-index: 101;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          animation: settingsSlideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
          box-shadow: 0 24px 80px rgba(0, 0, 0, 0.4);
        }
        @keyframes settingsSlideIn {
          from {
            opacity: 0;
            transform: translate(-50%, -46%);
          }
          to {
            opacity: 1;
            transform: translate(-50%, -50%);
          }
        }
        .settings-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 24px;
          border-bottom: 1px solid var(--border);
        }
        .settings-header h2 {
          font-size: 1.15rem;
          font-weight: 700;
          margin: 0;
        }
        .close-btn {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          border: 1px solid var(--border);
          background: transparent;
          color: var(--text-secondary);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
        }
        .close-btn:hover {
          border-color: var(--accent);
          color: var(--accent);
          background: var(--accent-dim);
        }
        .settings-body {
          flex: 1;
          overflow-y: auto;
          padding: 8px 24px 24px;
        }
        .settings-section {
          padding: 16px 0;
          border-bottom: 1px solid var(--border);
        }
        .settings-section:last-child {
          border-bottom: none;
        }
        .section-label {
          font-size: 0.7rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.8px;
          color: var(--text-secondary);
          margin-bottom: 12px;
        }
        .setting-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 8px 0;
        }
        .setting-info {
          display: flex;
          align-items: center;
          gap: 12px;
          color: var(--text-secondary);
          flex: 1;
          min-width: 0;
        }
        .setting-name {
          font-size: 0.9rem;
          font-weight: 500;
          color: var(--text-primary);
          margin: 0;
        }
        .setting-desc {
          font-size: 0.75rem;
          color: var(--text-secondary);
          margin: 2px 0 0;
        }

        /* Toggle switch */
        .toggle-switch {
          width: 44px;
          height: 24px;
          border-radius: 12px;
          border: none;
          background: var(--bg-tertiary);
          cursor: pointer;
          position: relative;
          transition: background 0.25s;
          flex-shrink: 0;
        }
        .toggle-switch[data-active="true"] {
          background: var(--accent);
        }
        .toggle-knob {
          position: absolute;
          top: 3px;
          left: 3px;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: white;
          transition: transform 0.25s var(--ease-out-expo);
          box-shadow: 0 1px 3px rgba(0,0,0,0.2);
        }
        .toggle-switch[data-active="true"] .toggle-knob {
          transform: translateX(20px);
        }

        /* Language selector */
        .lang-selector {
          display: flex;
          gap: 2px;
          background: var(--bg-tertiary);
          border-radius: 8px;
          padding: 2px;
          flex-shrink: 0;
        }
        .lang-opt {
          padding: 5px 14px;
          border: none;
          border-radius: 6px;
          background: transparent;
          color: var(--text-secondary);
          font-size: 0.78rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }
        .lang-opt.active {
          background: var(--accent);
          color: white;
          box-shadow: 0 1px 4px rgba(var(--accent-rgb), 0.3);
        }
        .lang-opt:not(.active):hover {
          color: var(--text-primary);
        }

        /* Clear button */
        .clear-btn {
          padding: 6px 16px;
          border: 1px solid var(--border);
          border-radius: 8px;
          background: transparent;
          color: var(--text-secondary);
          font-size: 0.8rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
          flex-shrink: 0;
        }
        .clear-btn:hover {
          border-color: var(--error);
          color: var(--error);
          background: color-mix(in srgb, var(--error) 10%, transparent);
        }
        .clear-btn.confirm {
          border-color: var(--error);
          color: white;
          background: var(--error);
          animation: pulse 0.5s ease;
        }

        .setting-row.danger .setting-info {
          color: var(--error);
        }

        /* About */
        .about {
          padding-top: 12px;
        }
        .about-row {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.78rem;
          color: var(--text-secondary);
          opacity: 0.6;
        }
      `}</style>
    </>
  );
}
