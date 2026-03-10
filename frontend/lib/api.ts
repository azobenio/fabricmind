/**
 * FabricMind — Typed API client for the FastAPI backend.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

/**
 * Warm up the API server (Render free tier sleeps after inactivity).
 * Returns true once the server responds, false on timeout.
 */
export async function warmUpServer(timeoutMs = 60000): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    await fetch(`${API_URL}/health`, { signal: controller.signal });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export interface Source {
  title: string;
  url: string;
  category: string;
  heading: string;
  score: number;
}

export interface ChatResponse {
  answer: string;
  sources: Source[];
  session_id: string;
  suggestions: string[];
}

export interface Session {
  id: string;
  title: string;
  created_at: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources: Source[];
  created_at: string;
}

export interface Category {
  category: string;
  doc_count: number;
}

export async function sendMessage(
  message: string,
  sessionId: string | null,
  category: string | null
): Promise<ChatResponse> {
  const resp = await fetch(`${API_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      session_id: sessionId,
      category,
    }),
  });
  if (!resp.ok) {
    const error = await resp.text();
    throw new Error(`Chat request failed: ${error}`);
  }
  return resp.json();
}

export async function getSessions(): Promise<Session[]> {
  try {
    const resp = await fetch(`${API_URL}/sessions`);
    if (!resp.ok) return [];
    return resp.json();
  } catch {
    return [];
  }
}

export async function getSessionMessages(sessionId: string): Promise<Message[]> {
  try {
    const resp = await fetch(`${API_URL}/sessions/${sessionId}/messages`);
    if (!resp.ok) return [];
    return resp.json();
  } catch {
    return [];
  }
}

export async function deleteSession(sessionId: string): Promise<void> {
  await fetch(`${API_URL}/sessions/${sessionId}`, { method: "DELETE" });
}

export async function submitFeedback(
  sessionId: string,
  question: string,
  answer: string,
  feedback: "up" | "down"
): Promise<void> {
  try {
    await fetch(`${API_URL}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: sessionId,
        question,
        answer,
        feedback,
      }),
    });
  } catch {
    // Silent fail — feedback is non-critical
  }
}

export async function getCategories(): Promise<Category[]> {
  try {
    const resp = await fetch(`${API_URL}/categories`);
    if (!resp.ok) return [];
    return resp.json();
  } catch {
    return [];
  }
}
