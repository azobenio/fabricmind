"use client";

import { useState } from "react";
import { ChatWindow } from "@/components/ChatWindow";
import { FilterSidebar } from "@/components/FilterSidebar";
import { HistoryPanel } from "@/components/HistoryPanel";

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="app-layout">
      {/* Left sidebar: filters + history */}
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <h1 className="logo">
            <span className="logo-icon">&#9889;</span> FabricMind
          </h1>
          <button
            className="new-chat-btn"
            onClick={() => setCurrentSessionId(null)}
          >
            + New Chat
          </button>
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
          {sidebarOpen ? "\u2715" : "\u2630"}
        </button>

        <ChatWindow
          sessionId={currentSessionId}
          onSessionCreated={setCurrentSessionId}
          category={selectedCategory}
        />
      </main>

      <style jsx>{`
        .app-layout {
          display: flex;
          height: 100vh;
          overflow: hidden;
        }

        .sidebar {
          width: 300px;
          min-width: 300px;
          background: var(--bg-secondary);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          overflow-y: auto;
        }

        .sidebar-header {
          padding: 20px;
          border-bottom: 1px solid var(--border);
        }

        .logo {
          font-size: 1.3rem;
          font-weight: 700;
          margin-bottom: 16px;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .logo-icon {
          font-size: 1.5rem;
        }

        .new-chat-btn {
          width: 100%;
          padding: 10px;
          background: var(--accent);
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 0.9rem;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.2s;
        }
        .new-chat-btn:hover {
          background: var(--accent-hover);
        }

        .chat-main {
          flex: 1;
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
          font-size: 1.2rem;
          width: 40px;
          height: 40px;
          border-radius: 8px;
          cursor: pointer;
        }

        @media (max-width: 768px) {
          .sidebar {
            position: fixed;
            top: 0;
            left: 0;
            height: 100vh;
            z-index: 30;
            transform: translateX(-100%);
            transition: transform 0.3s ease;
          }
          .sidebar.open {
            transform: translateX(0);
          }
          .sidebar-toggle {
            display: flex;
            align-items: center;
            justify-content: center;
          }
        }
      `}</style>
    </div>
  );
}
