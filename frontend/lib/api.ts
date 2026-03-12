/**
 * FabricMind — Typed API client for the FastAPI backend.
 * History is now stored locally (see storage.ts).
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

/**
 * Warm up the API server (Render free tier sleeps after inactivity).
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
  suggestions: string[];
}

export interface Category {
  category: string;
  doc_count: number;
}

/**
 * Send a message to the RAG backend.
 * `history` provides conversation context (last few messages).
 */
export async function sendMessage(
  message: string,
  category: string | null,
  history: { role: string; content: string }[] = []
): Promise<ChatResponse> {
  const resp = await fetch(`${API_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      category,
      history,
    }),
  });
  if (!resp.ok) {
    const error = await resp.text();
    throw new Error(`Chat request failed: ${error}`);
  }
  return resp.json();
}

export async function submitFeedback(
  question: string,
  answer: string,
  feedback: "up" | "down"
): Promise<void> {
  try {
    await fetch(`${API_URL}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, answer, feedback }),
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
