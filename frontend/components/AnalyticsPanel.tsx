"use client";

import { useMemo, useState, useEffect } from "react";
import { X, MessageSquare, FolderOpen, Flame, Tag, BarChart3, Globe, Users, ThumbsUp, ThumbsDown, Eye } from "lucide-react";
import { getAnalytics } from "@/lib/storage";
import { getGlobalAnalytics, GlobalAnalytics } from "@/lib/api";

function countryFlag(code: string): string {
  return String.fromCodePoint(...code.toUpperCase().split("").map((c) => 0x1f1a5 + c.charCodeAt(0)));
}

function countryName(code: string): string {
  try {
    return new Intl.DisplayNames([navigator.language, "en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

interface Props {
  open: boolean;
  onClose: () => void;
}

type Tab = "personal" | "global";

export function AnalyticsPanel({ open, onClose }: Props) {
  const [tab, setTab] = useState<Tab>("personal");
  const [globalData, setGlobalData] = useState<GlobalAnalytics | null>(null);
  const [globalLoading, setGlobalLoading] = useState(false);

  const data = useMemo(() => {
    if (!open) return null;
    return getAnalytics();
  }, [open]);

  // Fetch global analytics when tab switches
  useEffect(() => {
    if (open && tab === "global" && !globalData) {
      setGlobalLoading(true);
      getGlobalAnalytics().then((d) => {
        setGlobalData(d);
        setGlobalLoading(false);
      });
    }
  }, [open, tab, globalData]);

  // Reset global data when panel closes
  useEffect(() => {
    if (!open) {
      setGlobalData(null);
      setTab("personal");
    }
  }, [open]);

  if (!open || !data) return null;

  const maxDayCount = Math.max(...data.questionsPerDay.map((d) => d.count), 1);
  const globalMaxDay = globalData
    ? Math.max(...globalData.questions_per_day.map((d) => d.count), 1)
    : 1;

  return (
    <>
      <div className="analytics-overlay" onClick={onClose} />
      <div className="analytics-panel">
        <div className="analytics-header">
          <div className="header-left">
            <BarChart3 size={18} />
            <h2>Analytics</h2>
          </div>
          <div className="tab-switcher">
            <button className={`tab-btn ${tab === "personal" ? "active" : ""}`} onClick={() => setTab("personal")}>
              My Stats
            </button>
            <button className={`tab-btn ${tab === "global" ? "active" : ""}`} onClick={() => setTab("global")}>
              <Globe size={12} /> Global
            </button>
          </div>
          <button className="close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="analytics-body">
          {tab === "personal" ? (
            <>
              {/* ── Personal stat cards ── */}
              <div className="stat-grid">
                <div className="stat-card">
                  <div className="stat-icon questions">
                    <MessageSquare size={18} />
                  </div>
                  <div className="stat-value">{data.totalQuestions}</div>
                  <div className="stat-label">Questions</div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon sessions">
                    <FolderOpen size={18} />
                  </div>
                  <div className="stat-value">{data.totalSessions}</div>
                  <div className="stat-label">Conversations</div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon streak">
                    <Flame size={18} />
                  </div>
                  <div className="stat-value">{data.streak}</div>
                  <div className="stat-label">{data.streak === 1 ? "Day streak" : "Days streak"}</div>
                </div>
              </div>

              {/* ── Activity chart ── */}
              <section className="chart-section">
                <h3 className="section-label">Activity — Last 14 days</h3>
                <div className="chart">
                  {data.questionsPerDay.map((day) => (
                    <div key={day.date} className="chart-bar-wrapper" title={`${day.date}: ${day.count} questions`}>
                      <div
                        className="chart-bar"
                        style={{
                          height: `${Math.max((day.count / maxDayCount) * 100, day.count > 0 ? 8 : 2)}%`,
                        }}
                        data-active={day.count > 0}
                      />
                      <span className="chart-label">
                        {new Date(day.date + "T12:00:00").toLocaleDateString(undefined, { weekday: "narrow" })}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* ── Top topics ── */}
              {data.topTags.length > 0 && (
                <section className="topics-section">
                  <h3 className="section-label">Top Topics</h3>
                  <div className="topics-list">
                    {data.topTags.map((t) => (
                      <div key={t.tag} className="topic-row">
                        <Tag size={12} />
                        <span className="topic-name">{t.tag}</span>
                        <div className="topic-bar-track">
                          <div
                            className="topic-bar-fill"
                            style={{ width: `${(t.count / data.topTags[0].count) * 100}%` }}
                          />
                        </div>
                        <span className="topic-count">{t.count}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          ) : (
            <>
              {/* ── Global analytics ── */}
              {globalLoading ? (
                <div className="global-loading">
                  <span className="loading-spinner" />
                  <p>Loading global analytics...</p>
                </div>
              ) : globalData ? (
                <>
                  <div className="stat-grid five">
                    <div className="stat-card">
                      <div className="stat-icon questions">
                        <MessageSquare size={18} />
                      </div>
                      <div className="stat-value">{globalData.total_questions}</div>
                      <div className="stat-label">Total Questions</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon sessions">
                        <Users size={18} />
                      </div>
                      <div className="stat-value">{globalData.total_users}</div>
                      <div className="stat-label">Unique Users</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon visitors-today">
                        <Eye size={18} />
                      </div>
                      <div className="stat-value">{globalData.visitors_today}</div>
                      <div className="stat-label">Today</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon feedback-up">
                        <ThumbsUp size={18} />
                      </div>
                      <div className="stat-value">{globalData.total_feedback_up}</div>
                      <div className="stat-label">Helpful</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon feedback-down">
                        <ThumbsDown size={18} />
                      </div>
                      <div className="stat-value">{globalData.total_feedback_down}</div>
                      <div className="stat-label">Not Helpful</div>
                    </div>
                  </div>

                  {/* ── Global activity chart ── */}
                  <section className="chart-section">
                    <h3 className="section-label">Global Activity — Last 14 days</h3>
                    <div className="chart">
                      {globalData.questions_per_day.map((day) => (
                        <div key={day.date} className="chart-bar-wrapper" title={`${day.date}: ${day.count}`}>
                          <div
                            className="chart-bar"
                            style={{
                              height: `${Math.max((day.count / globalMaxDay) * 100, day.count > 0 ? 8 : 2)}%`,
                            }}
                            data-active={day.count > 0}
                          />
                          <span className="chart-label">
                            {new Date(day.date + "T12:00:00").toLocaleDateString(undefined, { weekday: "narrow" })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* ── Top categories ── */}
                  {globalData.top_categories.length > 0 && (
                    <section className="topics-section">
                      <h3 className="section-label">Popular Categories</h3>
                      <div className="topics-list">
                        {globalData.top_categories.map((c) => (
                          <div key={c.category} className="topic-row">
                            <Tag size={12} />
                            <span className="topic-name">{c.category}</span>
                            <div className="topic-bar-track">
                              <div
                                className="topic-bar-fill"
                                style={{ width: `${(c.count / globalData.top_categories[0].count) * 100}%` }}
                              />
                            </div>
                            <span className="topic-count">{c.count}</span>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* ── Languages ── */}
                  {globalData.top_languages.length > 0 && (
                    <section className="topics-section">
                      <h3 className="section-label">Languages</h3>
                      <div className="topics-list">
                        {globalData.top_languages.map((l) => (
                          <div key={l.language} className="topic-row">
                            <Globe size={12} />
                            <span className="topic-name">{l.language.toUpperCase()}</span>
                            <div className="topic-bar-track">
                              <div
                                className="topic-bar-fill lang"
                                style={{ width: `${(l.count / globalData.top_languages[0].count) * 100}%` }}
                              />
                            </div>
                            <span className="topic-count">{l.count}</span>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* ── Countries (unique visitors) ── */}
                  {globalData.top_countries && globalData.top_countries.length > 0 && (
                    <section className="topics-section">
                      <h3 className="section-label">Countries</h3>
                      <div className="topics-list">
                        {globalData.top_countries.map((c) => (
                          <div key={c.country} className="topic-row" title={`${c.count} unique visitors`}>
                            <span className="country-flag">{countryFlag(c.country)}</span>
                            <span className="topic-name">{countryName(c.country)}</span>
                            <div className="topic-bar-track">
                              <div
                                className="topic-bar-fill country"
                                style={{ width: `${(c.count / globalData.top_countries![0].count) * 100}%` }}
                              />
                            </div>
                            <span className="topic-count">{c.count}</span>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </>
              ) : (
                <div className="global-loading">
                  <p>Global analytics unavailable — run the SQL migration first.</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <style jsx>{`
        .analytics-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          z-index: 100;
          animation: analyticsFadeIn 0.2s ease both;
        }
        @keyframes analyticsFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .analytics-panel {
          position: fixed;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 540px;
          max-width: 92vw;
          max-height: 85vh;
          background: var(--bg-primary);
          border: 1px solid var(--border);
          border-radius: 8px;
          z-index: 101;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          animation: analyticsSlideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
          box-shadow: 0 24px 80px rgba(0, 0, 0, 0.4);
        }
        @keyframes analyticsSlideIn {
          from { opacity: 0; transform: translate(-50%, -46%); }
          to { opacity: 1; transform: translate(-50%, -50%); }
        }
        .analytics-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 24px;
          border-bottom: 1px solid var(--border);
        }
        .header-left {
          display: flex;
          align-items: center;
          gap: 10px;
          color: var(--accent);
        }
        .analytics-header h2 {
          font-size: 1.15rem;
          font-weight: 700;
          margin: 0;
          color: var(--text-primary);
        }
        .close-btn {
          width: 34px;
          height: 34px;
          border-radius: 4px;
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
        .tab-switcher {
          display: flex;
          gap: 2px;
          background: var(--bg-tertiary);
          border-radius: 4px;
          padding: 2px;
        }
        .tab-btn {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 5px 14px;
          border: none;
          border-radius: 4px;
          background: transparent;
          color: var(--text-secondary);
          font-size: 0.75rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }
        .tab-btn.active {
          background: var(--accent);
          color: white;
          box-shadow: 0 1px 4px rgba(var(--accent-rgb), 0.3);
        }
        .tab-btn:not(.active):hover {
          color: var(--text-primary);
        }
        .analytics-body {
          flex: 1;
          overflow-y: auto;
          padding: 20px 24px 24px;
        }

        /* ── Stat cards ── */
        .stat-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-bottom: 24px;
        }
        .stat-card {
          background: var(--bg-secondary);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 16px;
          text-align: center;
          transition: border-color 0.2s, transform 0.2s;
        }
        .stat-card:hover {
          border-color: var(--accent);
          transform: translateY(-2px);
        }
        .stat-icon {
          width: 40px;
          height: 40px;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 10px;
        }
        .stat-icon.questions {
          background: rgba(var(--accent-rgb), 0.15);
          color: var(--accent);
        }
        .stat-icon.sessions {
          background: rgba(var(--info-rgb), 0.15);
          color: var(--info);
        }
        .stat-icon.streak {
          background: color-mix(in srgb, var(--warning) 15%, transparent);
          color: var(--warning);
        }
        .stat-value {
          font-size: 1.8rem;
          font-weight: 800;
          color: var(--text-primary);
          line-height: 1;
          margin-bottom: 4px;
        }
        .stat-label {
          font-size: 0.72rem;
          color: var(--text-secondary);
          font-weight: 500;
        }

        /* ── Chart ── */
        .chart-section {
          margin-bottom: 24px;
        }
        .section-label {
          font-size: 0.7rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.8px;
          color: var(--text-secondary);
          margin-bottom: 12px;
        }
        .chart {
          display: flex;
          align-items: flex-end;
          gap: 4px;
          height: 100px;
          padding: 8px 0;
        }
        .chart-bar-wrapper {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          height: 100%;
          justify-content: flex-end;
          gap: 4px;
        }
        .chart-bar {
          width: 100%;
          max-width: 28px;
          border-radius: 4px 4px 2px 2px;
          background: var(--bg-tertiary);
          transition: height 0.6s cubic-bezier(0.16, 1, 0.3, 1),
                      background 0.3s;
          min-height: 2px;
        }
        .chart-bar[data-active="true"] {
          background: var(--accent);
          box-shadow: 0 0 8px rgba(var(--accent-rgb), 0.3);
        }
        .chart-bar-wrapper:hover .chart-bar[data-active="true"] {
          background: var(--accent-hover);
        }
        .chart-label {
          font-size: 0.58rem;
          color: var(--text-secondary);
          opacity: 0.6;
        }

        /* ── Topics ── */
        .topics-section {
          margin-bottom: 8px;
        }
        .topics-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .topic-row {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--text-secondary);
        }
        .topic-name {
          font-size: 0.82rem;
          color: var(--text-primary);
          text-transform: capitalize;
          min-width: 80px;
          font-weight: 500;
        }
        .topic-bar-track {
          flex: 1;
          height: 6px;
          background: var(--bg-tertiary);
          border-radius: 4px;
          overflow: hidden;
        }
        .topic-bar-fill {
          height: 100%;
          background: var(--accent);
          border-radius: 4px;
          transition: width 0.8s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .topic-count {
          font-size: 0.75rem;
          color: var(--text-secondary);
          font-weight: 600;
          min-width: 20px;
          text-align: right;
        }
        .topic-bar-fill.lang {
          background: var(--info);
        }
        .topic-bar-fill.country {
          background: var(--accent-strong);
        }
        .country-flag {
          font-size: 0.9rem;
          line-height: 1;
        }

        /* ── 5-column grid for global ── */
        .stat-grid.five {
          grid-template-columns: repeat(5, 1fr);
        }
        .stat-icon.visitors-today {
          background: rgba(var(--info-rgb), 0.15);
          color: var(--info);
        }
        .stat-icon.feedback-up {
          background: color-mix(in srgb, var(--success) 15%, transparent);
          color: var(--success);
        }
        .stat-icon.feedback-down {
          background: color-mix(in srgb, var(--error) 15%, transparent);
          color: var(--error);
        }

        /* ── Loading ── */
        .global-loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          padding: 40px 20px;
          color: var(--text-secondary);
          font-size: 0.85rem;
        }
        .loading-spinner {
          width: 24px;
          height: 24px;
          border: 2px solid var(--border);
          border-top-color: var(--accent);
          border-radius: 50%;
          animation: spinAnim 0.8s linear infinite;
        }
        @keyframes spinAnim {
          to { transform: rotate(360deg); }
        }

        @media (max-width: 600px) {
          .stat-grid.five {
            grid-template-columns: repeat(3, 1fr);
          }
        }
        @media (max-width: 400px) {
          .stat-grid.five {
            grid-template-columns: repeat(2, 1fr);
          }
        }
      `}</style>
    </>
  );
}
