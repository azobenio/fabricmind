"use client";

import { useCallback, useEffect, useState } from "react";
import { ensureServerAwake } from "@/lib/api";

export type ServerStatus = "waking" | "ready" | "error";

/** Tracks whether the API (which sleeps when idle on its free hosting tier) is reachable. */
export function useServerStatus(): { status: ServerStatus; retry: () => void } {
  const [status, setStatus] = useState<ServerStatus>("waking");

  const check = useCallback((retry: boolean) => {
    setStatus("waking");
    ensureServerAwake(retry).then((ok) => setStatus(ok ? "ready" : "error"));
  }, []);

  useEffect(() => check(false), [check]);

  const retry = useCallback(() => check(true), [check]);
  return { status, retry };
}
