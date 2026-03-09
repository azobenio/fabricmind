"use client";

import { useState, useEffect } from "react";
import { ChatWindow } from "@/components/ChatWindow";
import { FilterSidebar } from "@/components/FilterSidebar";
import { HistoryPanel } from "@/components/HistoryPanel";
import { InstallButton } from "@/components/InstallButton";
import { warmUpServer } from "@/lib/api";
import { BrainCircuit, Plus, PanelLeftOpen, PanelLeftClose } from "lucide-react";

type ServerStatus = "waking" | "ready" | "error";

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [serverStatus, setServerStatus] = useState<ServerStatus>("waking");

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
            Waking up the server... This may take up to 50 seconds on first visit.
          </span>
        </div>
      )}
      {serverStatus === "error" && (
        <div className="status-banner error">
          Server is unreachable. Please refresh the page or try again later.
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
            <h1 className="logo">
              <span className="logo-icon">
                <BrainCircuit size={24} />
              </span>
              FabricMind
            </h1>
            <button
              className="new-chat-btn"
              onClick={() => setCurrentSessionId(null)}
            >
              <Plus size={16} />
              New Chat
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
            rgba(99, 102, 241, 0.15),
            rgba(168, 85, 247, 0.15),
            rgba(99, 102, 241, 0.15)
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
            rgba(99, 102, 241, 0.05) 0%,
            transparent 100%
          );
        }

        .logo {
          font-size: 1.3rem;
          font-weight: 700;
          margin-bottom: 16px;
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
