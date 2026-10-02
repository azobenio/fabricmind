"use client";

import { useState, useEffect, useCallback } from "react";
import { ChatWindow } from "@/components/ChatWindow";
import { FilterSidebar } from "@/components/FilterSidebar";
import { HistoryPanel } from "@/components/HistoryPanel";
import { InstallButton } from "@/components/InstallButton";
import { warmUpServer, trackEvent } from "@/lib/api";
import { Plus, PanelLeftOpen, FlaskConical, MessageSquareHeart, X, Settings, BarChart3, GraduationCap } from "lucide-react";
import { FabricMindLogo } from "@/components/FabricMindLogo";
import { ConstellationBackground } from "@/components/ConstellationBackground";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanguageToggle } from "@/components/LanguageToggle";
import { SettingsPanel } from "@/components/SettingsPanel";
import { AnalyticsPanel } from "@/components/AnalyticsPanel";
import { QuizMode } from "@/components/QuizMode";
import { useLanguage } from "@/lib/i18n";

type ServerStatus = "waking" | "ready" | "error";

const BETA_DISMISSED_KEY = "fabricmind-beta-dismissed";

function isMobileViewport() {
  return typeof window !== "undefined" && window.innerWidth <= 768;
}

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [serverStatus, setServerStatus] = useState<ServerStatus>("waking");
  const [showBetaBanner, setShowBetaBanner] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    try {
      setShowBetaBanner(localStorage.getItem(BETA_DISMISSED_KEY) !== "1");
    } catch {
      setShowBetaBanner(true);
    }
  }, []);

  function dismissBetaBanner() {
    setShowBetaBanner(false);
    try {
      localStorage.setItem(BETA_DISMISSED_KEY, "1");
    } catch {}
  }

  function closeSidebarOnMobile() {
    if (isMobileViewport()) setSidebarOpen(false);
  }

  function startNewChat() {
    setCurrentSessionId(null);
    closeSidebarOnMobile();
  }

  function selectSession(id: string | null) {
    setCurrentSessionId(id);
    closeSidebarOnMobile();
  }

  function selectCategory(category: string | null) {
    setSelectedCategory(category);
    closeSidebarOnMobile();
  }

  // Warm up the API on first load + track visit
  useEffect(() => {
    warmUpServer().then((ok) => {
      setServerStatus(ok ? "ready" : "error");
      if (ok) trackEvent("visit");
    });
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

  // Global keyboard shortcuts
  useEffect(() => {
    function handleKeyboard(e: KeyboardEvent) {
      const isCtrlOrCmd = e.ctrlKey || e.metaKey;

      // Ctrl+K → New Chat
      if (isCtrlOrCmd && e.key === "k") {
        e.preventDefault();
        setCurrentSessionId(null);
        setShowSettings(false);
        setShowAnalytics(false);
      }

      // Ctrl+/ → Focus input
      if (isCtrlOrCmd && e.key === "/") {
        e.preventDefault();
        const textarea = document.querySelector<HTMLTextAreaElement>(".input-wrapper textarea");
        textarea?.focus();
      }

      // Ctrl+, → Toggle Settings
      if (isCtrlOrCmd && e.key === ",") {
        e.preventDefault();
        setShowSettings((prev) => !prev);
        setShowAnalytics(false);
      }

      // Ctrl+Shift+A → Toggle Analytics
      if (isCtrlOrCmd && e.shiftKey && (e.key === "A" || e.key === "a")) {
        e.preventDefault();
        setShowAnalytics((prev) => !prev);
        setShowSettings(false);
      }

      // Escape → Close modals
      if (e.key === "Escape") {
        setShowSettings(false);
        setShowAnalytics(false);
      }
    }

    window.addEventListener("keydown", handleKeyboard);
    return () => window.removeEventListener("keydown", handleKeyboard);
  }, []);

  return (
    <div className="app-layout">
      {/* Constellation animated background */}
      <ConstellationBackground />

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
          <button className="beta-close" onClick={dismissBetaBanner} aria-label="Close">
            <X size={14} />
          </button>
        </div>
      )}

      {/* App body: sidebar + main */}
      <div className={`app-body ${sidebarOpen ? "menu-open" : ""}`}>
        {/* Mobile overlay */}
        {sidebarOpen && (
          <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
        )}

        <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
          <div className="sidebar-header">
            <div className="logo-row">
              <h1 className="logo">
                <span className="logo-icon">
                  <FabricMindLogo size={28} />
                </span>
                FabricMind
              </h1>
              <button
                className="header-icon-btn sidebar-close"
                onClick={() => setSidebarOpen(false)}
                aria-label={t("sidebar.closeMenu")}
              >
                <X size={18} />
              </button>
            </div>
            <button className="new-chat-btn" onClick={startNewChat}>
              <Plus size={16} />
              {t("sidebar.newChat")}
            </button>
            <button
              className="quiz-launch-btn"
              onClick={() => { setShowQuiz(true); closeSidebarOnMobile(); }}
            >
              <GraduationCap size={16} />
              <span>{t("quiz.launch")}</span>
            </button>
          </div>

          <FilterSidebar
            selectedCategory={selectedCategory}
            onSelectCategory={selectCategory}
          />

          <HistoryPanel
            currentSessionId={currentSessionId}
            onSelectSession={selectSession}
          />

          <div className="sidebar-footer">
            <InstallButton />
            <div className="toolbar-row">
              <LanguageToggle />
              <ThemeToggle />
              <button
                className="header-icon-btn"
                onClick={() => setShowAnalytics(true)}
                title="Analytics (Ctrl+Shift+A)"
              >
                <BarChart3 size={15} />
              </button>
              <button
                className="header-icon-btn settings-icon"
                onClick={() => setShowSettings(true)}
                title="Settings (Ctrl+,)"
              >
                <Settings size={15} />
              </button>
            </div>
          </div>
        </aside>

        <main className="chat-main">
          <header className="mobile-header">
            <button
              className="header-icon-btn mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label={t("sidebar.openMenu")}
            >
              <PanelLeftOpen size={20} />
            </button>
            <span className="mobile-title">
              <FabricMindLogo size={22} />
              FabricMind
            </span>
            <button
              className="header-icon-btn mobile-menu-btn"
              onClick={startNewChat}
              aria-label={t("sidebar.newChat")}
            >
              <Plus size={20} />
            </button>
          </header>

          <ChatWindow
            sessionId={currentSessionId}
            onSessionCreated={setCurrentSessionId}
            category={selectedCategory}
          />
        </main>
      </div>

      {/* Modals */}
      <SettingsPanel open={showSettings} onClose={() => setShowSettings(false)} />
      <AnalyticsPanel open={showAnalytics} onClose={() => setShowAnalytics(false)} />
      <QuizMode open={showQuiz} onClose={() => setShowQuiz(false)} initialCertification="DP-600" />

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
            rgba(var(--accent-rgb), 0.15),
            rgba(var(--accent-rgb), 0.15),
            rgba(var(--accent-rgb), 0.15)
          );
          background-size: 200% 100%;
          animation: shimmer 3s ease infinite, fadeIn 0.4s var(--ease-out-expo) both;
          color: var(--accent-hover);
          border-bottom: 1px solid var(--glass-border);
        }
        .status-banner.error {
          background: color-mix(in srgb, var(--error) 15%, transparent);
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
            rgba(var(--accent-rgb), 0.1),
            rgba(var(--info-rgb), 0.08)
          );
          border-bottom: 1px solid var(--glass-border);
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
          background: var(--accent-strong);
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
          background: rgba(var(--accent-rgb), 0.2);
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
          position: relative;
          z-index: 1;
        }

        /* ── Sidebar ── */
        .sidebar {
          width: 300px;
          min-width: 300px;
          background: var(--sidebar-bg);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          flex-shrink: 0;
        }

        .sidebar-header {
          padding: 16px;
          border-bottom: 1px solid var(--border);
          background: transparent;
          flex-shrink: 0;
        }

        .logo-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 14px;
        }

        .header-icon-btn.sidebar-close {
          display: none;
        }

        .sidebar-footer {
          flex-shrink: 0;
          padding: 2px 16px 12px;
          border-top: 1px solid var(--border);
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

        .header-actions {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .header-icon-btn {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          border: 1px solid transparent;
          background: transparent;
          color: var(--text-secondary);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.25s var(--ease-out-expo);
        }
        .header-icon-btn:hover {
          border-color: var(--border);
          color: var(--accent);
          background: var(--accent-dim);
        }
        .header-icon-btn.settings-icon:hover {
          transform: rotate(45deg);
        }
        .quiz-launch-btn {
          width: 100%;
          padding: 10px;
          background: var(--bg-tertiary);
          border: 1.5px dashed var(--accent);
          border-radius: 10px;
          font-size: 0.85rem;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          color: var(--accent);
          margin-top: 8px;
          transition: background 0.2s var(--ease-out-expo),
                      transform 0.2s var(--ease-spring),
                      border-color 0.2s;
        }
        .quiz-launch-btn:hover {
          background: var(--accent-dim);
          transform: scale(1.02);
          border-style: solid;
        }
        .quiz-launch-btn:active {
          transform: scale(0.98);
        }

        .toolbar-row {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 10px;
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
          background: var(--chat-bg);
        }

        .mobile-header {
          display: none;
        }

        .sidebar-overlay {
          display: none;
        }

        @media (max-width: 768px) {
          .sidebar {
            position: fixed;
            top: 0;
            left: 0;
            height: 100dvh;
            width: min(320px, 86vw);
            min-width: 0;
            z-index: 30;
            background: var(--bg-secondary);
            transform: translateX(-100%);
            transition: transform 0.3s var(--ease-out-expo);
          }
          .sidebar.open {
            transform: translateX(0);
          }
          .header-icon-btn.sidebar-close {
            display: flex;
          }
          .app-body.menu-open {
            z-index: 100;
          }
          .mobile-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 6px 10px;
            border-bottom: 1px solid var(--glass-border);
            background: var(--glass-bg);
            backdrop-filter: blur(var(--glass-blur));
            -webkit-backdrop-filter: blur(var(--glass-blur));
            flex-shrink: 0;
            z-index: 5;
          }
          .mobile-menu-btn {
            width: 40px;
            height: 40px;
          }
          .mobile-title {
            display: flex;
            align-items: center;
            gap: 8px;
            font-weight: 700;
            font-size: 1rem;
            color: var(--text-primary);
          }
          .beta-banner {
            padding: 6px 12px;
          }
          .beta-text {
            display: none;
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
