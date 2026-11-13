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

let wakePromise: Promise<boolean> | null = null;

/**
 * Wake the server once per page load, whichever page asks first, and count the visit.
 * `retry` forces a new attempt after a failure.
 */
export function ensureServerAwake(retry = false): Promise<boolean> {
  if (!wakePromise || retry) {
    wakePromise = warmUpServer().then((ok) => {
      if (ok && !retry) trackEvent("visit");
      return ok;
    });
  }
  return wakePromise;
}

export interface Source {
  title: string;
  url: string;
  category: string;
  heading: string;
  score: number;
  snippet?: string;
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
  history: { role: string; content: string }[] = [],
  provider: string | null = null
): Promise<ChatResponse> {
  const resp = await fetch(`${API_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      category,
      history,
      ...(provider && { provider }),
    }),
  });
  if (!resp.ok) {
    const error = await resp.text();
    throw new Error(`Chat request failed: ${error}`);
  }
  return resp.json();
}

/**
 * Stream a message response using Server-Sent Events.
 * Returns an EventSource-like interface with callbacks.
 */
export function sendMessageStream(
  message: string,
  category: string | null,
  history: { role: string; content: string }[] = [],
  callbacks: {
    onToken: (token: string) => void;
    onSources: (sources: Source[]) => void;
    onSuggestions: (suggestions: string[]) => void;
    onDone: () => void;
    onError: (error: string) => void;
  },
  provider: string | null = null
): AbortController {
  const controller = new AbortController();

  fetch(`${API_URL}/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, category, history, ...(provider && { provider }) }),
    signal: controller.signal,
  })
    .then(async (resp) => {
      if (!resp.ok) {
        callbacks.onError(`Stream request failed: ${resp.status}`);
        return;
      }

      const reader = resp.body?.getReader();
      if (!reader) {
        callbacks.onError("No response body");
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";
      // Kept across reads: an "event:" line and its "data:" line can arrive in different chunks.
      let eventType = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // Parse SSE events from buffer
        const lines = buffer.split("\n");
        buffer = lines.pop() || ""; // Keep incomplete last line

        for (const line of lines) {
          if (line.startsWith("event: ")) {
            eventType = line.slice(7).trim();
          } else if (line.startsWith("data: ")) {
            const data = line.slice(6);
            try {
              const parsed = JSON.parse(data);
              switch (eventType) {
                case "token":
                  callbacks.onToken(parsed.token);
                  break;
                case "sources":
                  callbacks.onSources(parsed.sources || []);
                  break;
                case "suggestions":
                  callbacks.onSuggestions(parsed.suggestions || []);
                  break;
                case "done":
                  callbacks.onDone();
                  break;
                case "error":
                  callbacks.onError(parsed.message || "Unknown error");
                  break;
              }
            } catch {
              // Skip malformed JSON
            }
            eventType = "";
          }
        }
      }

      // Ensure done is called even if the stream ends without explicit done event
      callbacks.onDone();
    })
    .catch((err) => {
      if (err.name !== "AbortError") {
        callbacks.onError(err.message || "Stream connection failed");
      }
    });

  return controller;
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

let categoriesPromise: Promise<Category[]> | null = null;

/** Documentation categories, fetched once per page load (a failed fetch is retried on the next call). */
export function getCategories(): Promise<Category[]> {
  if (!categoriesPromise) {
    categoriesPromise = fetch(`${API_URL}/categories`)
      .then((resp) => (resp.ok ? (resp.json() as Promise<Category[]>) : []))
      .catch(() => [])
      .then((categories) => {
        if (categories.length === 0) categoriesPromise = null;
        return categories;
      });
  }
  return categoriesPromise;
}

// ---------- Quiz (DP-600 / DP-700) ----------

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correct_index: number | number[];
  explanation: string;
  source_hint: string;
  difficulty: string;
  source_url?: string;
}

export async function generateQuiz(
  topic: string,
  options?: {
    category?: string | null;
    count?: number;
    difficulty?: string;
    language?: string;
    certification?: string;
  }
): Promise<QuizQuestion[]> {
  const resp = await fetch(`${API_URL}/quiz/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      topic,
      category: options?.category || null,
      count: options?.count || 5,
      difficulty: options?.difficulty || "intermediate",
      language: options?.language || "en",
      certification: options?.certification || "DP-600",
    }),
  });
  if (!resp.ok) {
    throw new Error(`Quiz generation failed: ${resp.status}`);
  }
  return resp.json();
}

// ---------- Anonymous analytics tracking ----------

/**
 * Send an anonymous usage event to the backend.
 * Fire-and-forget — never blocks the UI or throws errors.
 * No PII is sent — only event type, category, language, and country code.
 */
export function trackEvent(
  event: string,
  options?: { category?: string | null; language?: string; metadata?: Record<string, unknown> }
): void {
  if (process.env.NEXT_PUBLIC_ANALYTICS === "off") return;
  getVisitorCountry()
    .then((country) =>
      fetch(`${API_URL}/analytics/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event,
          category: options?.category || null,
          language: options?.language || "en",
          country,
          metadata: options?.metadata || {},
        }),
      })
    )
    .catch(() => {}); // Analytics is non-critical
}

let countryPromise: Promise<string | null> | null = null;

/** Country code from Vercel geolocation, fetched once per page load. */
function getVisitorCountry(): Promise<string | null> {
  if (!countryPromise) {
    countryPromise = fetch("/api/geo")
      .then((r) => (r.ok ? r.json() : { country: null }))
      .then((d: { country: string | null }) => d.country)
      .catch(() => null);
  }
  return countryPromise;
}

// ---------- Provider info ----------

export interface ProviderInfo {
  active_provider: string | null;
  active_model: string | null;
  available_providers: { name: string; model: string }[];
  message: string;
}

let providerInfoPromise: Promise<ProviderInfo | null> | null = null;

/** Available LLM providers, fetched once per page load (a failed fetch is retried on the next call). */
export function fetchProviderInfo(): Promise<ProviderInfo | null> {
  if (!providerInfoPromise) {
    providerInfoPromise = fetch(`${API_URL}/providers/info`)
      .then((resp) => (resp.ok ? (resp.json() as Promise<ProviderInfo>) : null))
      .catch(() => null)
      .then((info) => {
        if (!info) providerInfoPromise = null;
        return info;
      });
  }
  return providerInfoPromise;
}

export interface GlobalAnalytics {
  total_questions: number;
  total_users: number;
  visitors_today: number;
  total_feedback_up: number;
  total_feedback_down: number;
  questions_per_day: { date: string; count: number }[];
  top_categories: { category: string; count: number }[];
  top_languages: { language: string; count: number }[];
  top_countries?: { country: string; count: number }[];
}

/**
 * Fetch global analytics from the backend (admin use).
 */
export async function getGlobalAnalytics(): Promise<GlobalAnalytics | null> {
  try {
    const resp = await fetch("/api/analytics/global");
    if (!resp.ok) return null;
    return resp.json();
  } catch {
    return null;
  }
}
