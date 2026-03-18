"use client";

import { useState, useEffect } from "react";
import { ChatWindow } from "@/components/ChatWindow";
import { FilterSidebar } from "@/components/FilterSidebar";
import { HistoryPanel } from "@/components/HistoryPanel";
import { InstallButton } from "@/components/InstallButton";
import { warmUpServer } from "@/lib/api";
import { Plus, PanelLeftOpen, PanelLeftClose, FlaskConical, MessageSquareHeart, X, Settings } from "lucide-react";
import { FabricMindLogo } from "@/components/FabricMindLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanguageToggle } from "@/components/LanguageToggle";
import { SettingsPanel } from "@/components/SettingsPanel";
import { useLanguage } from "@/lib/i18n";

type ServerStatus = "waking" | "ready" | "error";

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [serverStatus, setServerStatus] = useState<ServerStatus>("waking");
  const [showBetaBanner, setShowBetaBanner] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const { t } = useLanguage();

  // Warm up the API on first load
  useEffect(() => {
    warmUpServer().then((ok) => setServerStatus(ok ? "ready" : "error"));
  }, []);

  // Open sidebar by default on desktop
  useEffect(() => {
    if (window.innerWidth > 768) setSidebarOpen(true);
  }, []);

  // Register Service Worker
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return (
    <div className="app-layout">
      {/* Server status banner */}
      {serverStatus === "waking" && (
        <div className="status-banner waking">
          <span className="status-spinner" />
          <span className="banner-text">
            {t("banner.waking")}
          </span>
        </div>
      )}
      {serverStatus === "error" && (
        <div className="status-banner error">
          {t("banner.error")}
        </div>
      )}

      {/* Beta feedback banner */}
      {showBetaBanner && serverStatus === "ready" && (
        <div className="beta-banner">
          <div className="beta-content">
            <FlaskConical size={14} />
            <span className="beta-tag">BETA</span>
            <span className="beta-text">
              {t("banner.beta")}
            </span>
            <a
              href="https://tally.so/r/Gx1Oej"
              target="_blank"
              rel="noopener noreferrer"
              className="beta-link"
            >
              <MessageSquareHeart size={14} />
              {t("banner.feedback")}
            </a>
          </div>
          <button className="beta-close" onClick={() => setShowBetaBanner(false)}>
            <X size={14} />
          </button>
        </div>
      )}

      {/* App body: sidebar + main */}
      <div className="app-body">
        {/* Mobile overlay */}
        {sidebarOpen && (
          <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
        )}

        {/* Left sidebar: filters + history */}
        <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
          <div className="sidebar-header">
            <div className="logo-row">
              <h1 className="logo">
                <span className="logo-icon">
                  <FabricMindLogo size={28} />
                </span>
                FabricMind
              </h1>
              <div className="header-actions">
                <LanguageToggle />
                <ThemeToggle />
                <button
                  className="settings-btn"
                  onClick={() => setShowSettings(true)}
                  title="Settings"
                >
                  <Settings size={16} />
                </button>
              </div>
            </div>
            <button
              className="new-chat-btn"
              onClick={() => setCurrentSessionId(null)}
            >
              <Plus size={16} />
              {t("sidebar.newChat")}
            </button>
            <InstallButton />
          </div>

          <FilterSidebar
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
          />

          <HistoryPanel
            currentSessionId={currentSessionId}
            onSelectSession={setCurrentSessionId}
          />
        </aside>

        {/* Main chat area */}
        <main className="chat-main">
          {/* Mobile toggle */}
          <button
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
          </button>

          <ChatWindow
            sessionId={currentSessionId}
            onSessionCreated={setCurrentSessionId}
            category={selectedCategory}
          />
        </main>
      </div>

      {/* Settings panel */}
      <SettingsPanel open={showSettings} onClose={() => setShowSettings(false)} />

      <style jsx>{`
        .app-layout {
          display: flex;
          flex-direction: column;
          height: 100vh;
          overflow: hidden;
        }

        /* ── Status banner ── */
        .status-banner {
          width: 100%;
          padding: 10px 20px;
          font-size: 0.85rem;
          font-weight: 500;
          display: flex;
          align-items: center;
          gap: 10px;
          z-index: 50;
          flex-shrink: 0;
          animation: fadeIn 0.4s var(--ease-out-expo) both;
        }
        .status-banner.waking {
          background: linear-gradient(
            90deg,
            rgba(0, 190, 140, 0.15),
            rgba(50, 230, 156, 0.15),
            rgba(0, 190, 140, 0.15)
          );
          background-size: 200% 100%;
          animation: shimmer 3s ease infinite, fadeIn 0.4s var(--ease-out-expo) both;
          color: var(--accent-hover);
          border-bottom: 1px solid var(--glass-border);
        }
        .status-banner.error {
          background: rgba(239, 68, 68, 0.15);
          color: var(--error);
          border-bottom: 1px solid var(--error);
        }
        .banner-text {
          flex: 1;
        }
        .status-spinner {
          width: 14px;
          height: 14px;
          border: 2px solid var(--accent-hover);
          border-top-color: transparent;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          flex-shrink: 0;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        /* ── Beta banner ── */
        .beta-banner {
          width: 100%;
          padding: 8px 20px;
          background: linear-gradient(
            90deg,
            rgba(34, 197, 94, 0.1),
            rgba(99, 102, 241, 0.1)
          );
          border-bottom: 1px solid rgba(34, 197, 94, 0.2);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-shrink: 0;
          animation: fadeIn 0.4s var(--ease-out-expo) both;
        }
        .beta-content {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--text-secondary);
          font-size: 0.8rem;
        }
        .beta-tag {
          font-size: 0.65rem;
          font-weight: 700;
          padding: 2px 6px;
          background: var(--success);
          color: white;
          border-radius: 4px;
          letter-spacing: 0.5px;
        }
        .beta-text {
          color: var(--text-secondary);
        }
        .beta-link {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px 10px;
          background: var(--accent-dim);
          border: 1px solid var(--accent);
          border-radius: 6px;
          color: var(--accent);
          font-size: 0.75rem;
          font-weight: 600;
          text-decoration: none;
          transition: background 0.2s, transform 0.15s var(--ease-spring);
          white-space: nowrap;
        }
        .beta-link:hover {
          background: rgba(0, 190, 140, 0.2);
          transform: scale(1.03);
        }
        .beta-close {
          background: none;
          border: none;
          color: var(--text-secondary);
          cursor: pointer;
          padding: 4px;
          border-radius: 4px;
          display: flex;
          align-items: center;
          transition: color 0.2s, background 0.2s;
          flex-shrink: 0;
        }
        .beta-close:hover {
          color: var(--text-primary);
          background: var(--bg-tertiary);
        }

        /* ── App body: sidebar + main row ── */
        .app-body {
          display: flex;
          flex: 1;
          overflow: hidden;
        }

        /* ── Sidebar ── */
        .sidebar {
          width: 300px;
          min-width: 300px;
          background: var(--bg-secondary);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          overflow-y: auto;
          flex-shrink: 0;
        }

        .sidebar-header {
          padding: 20px;
          border-bottom: 1px solid var(--border);
          background: linear-gradient(
            180deg,
            rgba(0, 190, 140, 0.05) 0%,
            transparent 100%
          );
        }

        .logo-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 16px;
        }

        .header-actions {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .logo {
          font-size: 1.3rem;
          font-weight: 700;
          margin-bottom: 0;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .logo-icon {
          display: flex;
          align-items: center;
          color: var(--accent);
          animation: pulseGlow 3s ease-in-out infinite;
        }

        .settings-btn {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          border: 1px solid var(--border);
          background: transparent;
          color: var(--text-secondary);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
        }
        .settings-btn:hover {
          border-color: var(--accent);
          color: var(--accent);
          background: var(--accent-dim);
          transform: rotate(45deg);
        }

        .new-chat-btn {
          width: 100%;
          padding: 10px;
          background: var(--accent-gradient);
          color: white;
          border: none;
          border-radius: 10px;
          font-size: 0.9rem;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          transition: transform 0.2s var(--ease-spring),
                      box-shadow 0.2s;
        }
        .new-chat-btn:hover {
          transform: scale(1.02);
          box-shadow: var(--accent-glow);
        }
        .new-chat-btn:active {
          transform: scale(0.98);
        }

        .chat-main {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          position: relative;
          overflow: hidden;
        }

        .sidebar-toggle {
          display: none;
          position: absolute;
          top: 16px;
          left: 16px;
          z-index: 20;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          color: var(--text-primary);
          width: 40px;
          height: 40px;
          border-radius: 10px;
          cursor: pointer;
          align-items: center;
          justify-content: center;
          transition: background 0.2s, border-color 0.2s;
        }
        .sidebar-toggle:hover {
          border-color: var(--accent);
          background: var(--accent-dim);
        }

        .sidebar-overlay {
          display: none;
        }

        @media (max-width: 768px) {
          .sidebar {
            position: fixed;
            top: 0;
            left: 0;
            height: 100vh;
            z-index: 30;
            transform: translateX(-100%);
            transition: transform 0.3s var(--ease-out-expo);
          }
          .sidebar.open {
            transform: translateX(0);
          }
          .sidebar-toggle {
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .sidebar-overlay {
            display: block;
            position: fixed;
            inset: 0;
            z-index: 25;
            background: rgba(0, 0, 0, 0.5);
            backdrop-filter: blur(4px);
            -webkit-backdrop-filter: blur(4px);
            animation: fadeIn 0.2s ease both;
          }
        }
      `}</style>
    </div>
  );
}
