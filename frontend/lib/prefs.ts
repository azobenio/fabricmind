/** Small user preferences kept in localStorage. */

const STREAMING_KEY = "fabricmind-streaming";

/** Whether answers are shown as they are written (default) or all at once. */
export function isStreamingEnabled(): boolean {
  try {
    return localStorage.getItem(STREAMING_KEY) !== "false";
  } catch {
    return true;
  }
}

export function setStreamingEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(STREAMING_KEY, String(enabled));
  } catch {}
}
