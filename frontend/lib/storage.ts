/**
 * Local-first conversation storage for FabricMind.
 * All data stays in the browser — no server-side history.
 */

import type { Source } from "./api";

export interface LocalSession {
  id: string;
  title: string;
  tag?: string;
  pinned?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LocalMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources: Source[];
  suggestions?: string[];
  createdAt: string;
}

const SESSIONS_KEY = "fm_sessions";
const MESSAGES_PREFIX = "fm_messages_";

// ---------- helpers ----------

function uuid(): string {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
  emitChange();
}

// ---------- change notifications ----------

// Starts at 1 in the browser; 0 is the server snapshot, where nothing is stored (see hooks/useStore.ts).
let version = 1;
const listeners = new Set<() => void>();

function emitChange(): void {
  version++;
  listeners.forEach((listener) => listener());
}

function onStorageEvent(e: StorageEvent): void {
  if (e.key === null || e.key.startsWith("fm_")) emitChange();
}

/** Subscribe to any change in the stored data, including changes made in another tab. */
export function subscribeToStorage(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener("storage", onStorageEvent);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorageEvent);
  };
}

export function getStorageVersion(): number {
  return version;
}

// ---------- sessions ----------

export function getSessions(): LocalSession[] {
  return readJSON<LocalSession[]>(SESSIONS_KEY, []).sort((a, b) => {
    // Pinned sessions always first
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

export function getSession(id: string): LocalSession | null {
  return getSessions().find((s) => s.id === id) ?? null;
}

export function createSession(title = "New Chat"): LocalSession {
  const session: LocalSession = {
    id: uuid(),
    title,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const sessions = getSessions();
  sessions.unshift(session);
  writeJSON(SESSIONS_KEY, sessions);
  return session;
}

export function updateSessionTitle(id: string, title: string): void {
  const sessions = getSessions();
  const session = sessions.find((s) => s.id === id);
  if (session) {
    session.title = title;
    session.updatedAt = new Date().toISOString();
    writeJSON(SESSIONS_KEY, sessions);
  }
}

export function updateSessionTag(id: string, tag: string): void {
  const sessions = getSessions();
  const session = sessions.find((s) => s.id === id);
  if (session) {
    session.tag = tag;
    session.updatedAt = new Date().toISOString();
    writeJSON(SESSIONS_KEY, sessions);
  }
}

/** Auto-detect a tag from the first user message */
export function autoTagSession(id: string, firstMessage: string): void {
  const msg = firstMessage.toLowerCase();
  let tag = "general";
  if (msg.includes("lakehouse") || msg.includes("lake house") || msg.includes("delta")) {
    tag = "lakehouse";
  } else if (msg.includes("pipeline") || msg.includes("dataflow") || msg.includes("data flow")) {
    tag = "pipelines";
  } else if (msg.includes("notebook") || msg.includes("spark") || msg.includes("pyspark")) {
    tag = "notebooks";
  } else if (msg.includes("warehouse") || msg.includes("sql") || msg.includes("t-sql")) {
    tag = "warehouse";
  } else if (msg.includes("onelake") || msg.includes("one lake") || msg.includes("storage")) {
    tag = "onelake";
  } else if (msg.includes("power bi") || msg.includes("powerbi") || msg.includes("report") || msg.includes("dashboard")) {
    tag = "power-bi";
  } else if (msg.includes("real-time") || msg.includes("realtime") || msg.includes("eventstream") || msg.includes("kql")) {
    tag = "real-time";
  } else if (msg.includes("admin") || msg.includes("capacity") || msg.includes("governance") || msg.includes("security")) {
    tag = "admin";
  } else if (
    msg.includes("copilot") ||
    msg.includes("machine learning") ||
    msg.includes("ml model") ||
    // "ai" / "ia" as a word of their own: a bare includes("ai") matches most French sentences.
    /(^|[\s(])(ai|ia)([\s?.,!)]|$)/.test(msg)
  ) {
    tag = "ai";
  }
  updateSessionTag(id, tag);
}

export function touchSession(id: string): void {
  const sessions = getSessions();
  const session = sessions.find((s) => s.id === id);
  if (session) {
    session.updatedAt = new Date().toISOString();
    writeJSON(SESSIONS_KEY, sessions);
  }
}

export function deleteSession(id: string): void {
  const sessions = getSessions().filter((s) => s.id !== id);
  localStorage.removeItem(`${MESSAGES_PREFIX}${id}`);
  writeJSON(SESSIONS_KEY, sessions);
}

// ---------- messages ----------

export function getMessages(sessionId: string): LocalMessage[] {
  return readJSON<LocalMessage[]>(`${MESSAGES_PREFIX}${sessionId}`, []);
}

export function saveMessage(sessionId: string, message: LocalMessage): void {
  const messages = getMessages(sessionId);
  messages.push(message);
  writeJSON(`${MESSAGES_PREFIX}${sessionId}`, messages);
  touchSession(sessionId);
}

export function saveMessages(sessionId: string, msgs: LocalMessage[]): void {
  const messages = getMessages(sessionId);
  messages.push(...msgs);
  writeJSON(`${MESSAGES_PREFIX}${sessionId}`, messages);
  touchSession(sessionId);
}

// ---------- pin ----------

export function togglePin(id: string): void {
  const sessions = getSessions();
  const session = sessions.find((s) => s.id === id);
  if (session) {
    session.pinned = !session.pinned;
    writeJSON(SESSIONS_KEY, sessions);
  }
}

// ---------- share ----------

export function exportConversationAsMarkdown(sessionId: string): string {
  const session = getSession(sessionId);
  const msgs = getMessages(sessionId);
  let md = `# ${session?.title || "Conversation"}\n\n`;
  md += `> Exported from FabricMind on ${new Date().toLocaleDateString()}\n\n---\n\n`;
  for (const m of msgs) {
    if (m.role === "user") {
      md += `## You\n\n${m.content}\n\n`;
    } else {
      md += `## FabricMind\n\n${m.content}\n\n`;
      if (m.sources && m.sources.length > 0) {
        md += `**Sources:**\n`;
        m.sources.forEach((s, i) => {
          md += `${i + 1}. [${s.title}](${s.url}) — ${s.heading} (${Math.round(s.score * 100)}% match)\n`;
        });
        md += `\n`;
      }
    }
    md += `---\n\n`;
  }
  return md;
}

// ---------- analytics ----------

export interface AnalyticsData {
  totalQuestions: number;
  totalSessions: number;
  topTags: { tag: string; count: number }[];
  questionsPerDay: { date: string; count: number }[];
  streak: number;
  lastActiveDate: string;
}

export function getAnalytics(): AnalyticsData {
  const sessions = getSessions();
  const totalSessions = sessions.length;

  // Count questions across all sessions
  let totalQuestions = 0;
  const dayMap: Record<string, number> = {};
  const tagMap: Record<string, number> = {};

  for (const session of sessions) {
    const msgs = getMessages(session.id);
    const userMsgs = msgs.filter((m) => m.role === "user");
    totalQuestions += userMsgs.length;

    // Tag counts
    if (session.tag) {
      tagMap[session.tag] = (tagMap[session.tag] || 0) + 1;
    }

    // Questions per day
    for (const m of userMsgs) {
      const date = m.createdAt.slice(0, 10); // YYYY-MM-DD
      dayMap[date] = (dayMap[date] || 0) + 1;
    }
  }

  // Top tags sorted by count
  const topTags = Object.entries(tagMap)
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Last 14 days activity
  const today = new Date();
  const questionsPerDay: { date: string; count: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    questionsPerDay.push({ date: dateStr, count: dayMap[dateStr] || 0 });
  }

  // Streak calculation
  let streak = 0;
  const todayStr = today.toISOString().slice(0, 10);
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    if (dayMap[dateStr]) {
      streak++;
    } else if (i > 0) {
      break;
    }
  }

  return {
    totalQuestions,
    totalSessions,
    topTags,
    questionsPerDay,
    streak,
    lastActiveDate: todayStr,
  };
}

// ---------- quiz scores ----------

const QUIZ_KEY = "fm_quiz_scores";

export interface QuizScore {
  id: string;
  topic: string;
  difficulty: string;
  score: number;
  total: number;
  percent: number;
  passed: boolean;
  date: string;
  certification?: string;
  /** "exam" = practice bank, "ai" = generated. Absent on scores saved before v3. */
  source?: "exam" | "ai";
}

export interface QuizStats {
  totalQuizzes: number;
  totalCorrect: number;
  totalQuestions: number;
  averagePercent: number;
  bestStreak: number;
  byTopic: Record<string, { attempts: number; bestScore: number; avgPercent: number }>;
  recentScores: QuizScore[];
}

export function saveQuizScore(score: Omit<QuizScore, "id" | "date">): QuizScore {
  const entry: QuizScore = {
    ...score,
    id: uuid(),
    date: new Date().toISOString(),
  };
  const scores = getQuizScores();
  scores.unshift(entry);
  // Keep last 100 scores
  writeJSON(QUIZ_KEY, scores.slice(0, 100));
  return entry;
}

export function getQuizScores(): QuizScore[] {
  return readJSON<QuizScore[]>(QUIZ_KEY, []);
}

export function getQuizStats(): QuizStats {
  const scores = getQuizScores();

  const totalQuizzes = scores.length;
  let totalCorrect = 0;
  let totalQuestions = 0;
  const byTopic: Record<string, { attempts: number; bestScore: number; totalPercent: number }> = {};

  for (const s of scores) {
    totalCorrect += s.score;
    totalQuestions += s.total;

    if (!byTopic[s.topic]) {
      byTopic[s.topic] = { attempts: 0, bestScore: 0, totalPercent: 0 };
    }
    byTopic[s.topic].attempts++;
    byTopic[s.topic].bestScore = Math.max(byTopic[s.topic].bestScore, s.percent);
    byTopic[s.topic].totalPercent += s.percent;
  }

  const topicStats: Record<string, { attempts: number; bestScore: number; avgPercent: number }> = {};
  for (const [topic, data] of Object.entries(byTopic)) {
    topicStats[topic] = {
      attempts: data.attempts,
      bestScore: data.bestScore,
      avgPercent: Math.round(data.totalPercent / data.attempts),
    };
  }

  // Best consecutive passing streak
  let bestStreak = 0;
  let currentStreak = 0;
  for (const s of scores) {
    if (s.passed) {
      currentStreak++;
      bestStreak = Math.max(bestStreak, currentStreak);
    } else {
      currentStreak = 0;
    }
  }

  return {
    totalQuizzes,
    totalCorrect,
    totalQuestions,
    averagePercent: totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0,
    bestStreak,
    byTopic: topicStats,
    recentScores: scores.slice(0, 10),
  };
}

// ---------- bookmarks ----------

const BOOKMARKS_KEY = "fm_bookmarks";

export interface Bookmark {
  id: string;
  sessionId: string;
  messageId: string;
  content: string;
  preview: string;
  tag?: string;
  createdAt: string;
}

export function getBookmarks(): Bookmark[] {
  return readJSON<Bookmark[]>(BOOKMARKS_KEY, []).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function addBookmark(sessionId: string, messageId: string, content: string, tag?: string): Bookmark {
  const bookmark: Bookmark = {
    id: uuid(),
    sessionId,
    messageId,
    content,
    preview: content.slice(0, 150).replace(/[#*`_]/g, "").trim() + (content.length > 150 ? "…" : ""),
    tag,
    createdAt: new Date().toISOString(),
  };
  const bookmarks = getBookmarks();
  bookmarks.unshift(bookmark);
  writeJSON(BOOKMARKS_KEY, bookmarks.slice(0, 50));
  return bookmark;
}

export function removeBookmark(messageId: string): void {
  const bookmarks = getBookmarks().filter((b) => b.messageId !== messageId);
  writeJSON(BOOKMARKS_KEY, bookmarks);
}

export function isBookmarked(messageId: string): boolean {
  return getBookmarks().some((b) => b.messageId === messageId);
}

// ---------- utility ----------

/** Delete every conversation and saved answer. Quiz scores are kept. */
export function clearAllData(): void {
  if (typeof window === "undefined") return;
  const keys = Object.keys(localStorage).filter(
    (k) => k === SESSIONS_KEY || k === BOOKMARKS_KEY || k.startsWith(MESSAGES_PREFIX)
  );
  keys.forEach((k) => localStorage.removeItem(k));
  emitChange();
}
