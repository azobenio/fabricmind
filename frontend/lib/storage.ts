/**
 * Local-first conversation storage for FabricMind.
 * All data stays in the browser — no server-side history.
 */

export interface LocalSession {
  id: string;
  title: string;
  tag?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LocalMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources: { title: string; url: string; category: string; heading: string; score: number }[];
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
}

// ---------- sessions ----------

export function getSessions(): LocalSession[] {
  return readJSON<LocalSession[]>(SESSIONS_KEY, []).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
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
  } else if (msg.includes("copilot") || msg.includes("ai") || msg.includes("machine learning") || msg.includes("ml model")) {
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
  writeJSON(SESSIONS_KEY, sessions);
  localStorage.removeItem(`${MESSAGES_PREFIX}${id}`);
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

// ---------- utility ----------

export function clearAllData(): void {
  if (typeof window === "undefined") return;
  const keys = Object.keys(localStorage).filter(
    (k) => k === SESSIONS_KEY || k.startsWith(MESSAGES_PREFIX)
  );
  keys.forEach((k) => localStorage.removeItem(k));
}
