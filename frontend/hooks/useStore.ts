"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  getBookmarks,
  getSessions,
  getStorageVersion,
  subscribeToStorage,
  type Bookmark,
  type LocalSession,
} from "@/lib/storage";

/**
 * Version of the locally stored data: 0 on the server and during hydration (nothing is
 * readable yet), then a counter that changes on every write.
 */
export function useStorageVersion(): number {
  return useSyncExternalStore(subscribeToStorage, getStorageVersion, () => 0);
}

/** Conversations, pinned first then most recent. Empty until hydrated. */
export function useSessions(): LocalSession[] {
  const version = useStorageVersion();
  return useMemo(() => (version === 0 ? [] : getSessions()), [version]);
}

/** Saved answers, most recent first. Empty until hydrated. */
export function useBookmarks(): Bookmark[] {
  const version = useStorageVersion();
  return useMemo(() => (version === 0 ? [] : getBookmarks()), [version]);
}
