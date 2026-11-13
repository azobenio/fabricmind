"use client";

import { useEffect, useState } from "react";
import { Loader2, WifiOff } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { useShell } from "./ShellContext";

/** Delay before the "starting" notice shows, so a warm server never flashes it. */
const SLOW_AFTER_MS = 1500;

export function ServerBanner() {
  const { serverStatus, retryServer } = useShell();
  const { t } = useLanguage();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (serverStatus !== "waking") {
      setSlow(false);
      return;
    }
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [serverStatus]);

  if (serverStatus === "error") {
    return (
      <div role="alert" className="flex shrink-0 items-center justify-center gap-3 border-b border-danger/30 bg-danger/10 px-4 py-2 text-[13px] text-danger">
        <WifiOff size={14} className="shrink-0" />
        <span>{t("server.error")}</span>
        <button onClick={retryServer} className="font-semibold underline underline-offset-2">
          {t("common.retry")}
        </button>
      </div>
    );
  }

  if (serverStatus === "waking" && slow) {
    return (
      <div role="status" className="flex shrink-0 animate-fade-in items-center justify-center gap-2.5 border-b border-brand/20 bg-brand/10 px-4 py-2 text-[13px] text-brand">
        <Loader2 size={14} className="shrink-0 animate-spin" />
        <span>{t("server.waking")}</span>
      </div>
    );
  }

  return null;
}
