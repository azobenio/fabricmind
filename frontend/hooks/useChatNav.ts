"use client";

import { useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";

/**
 * Open a conversation (or a new chat with `null`). On the chat page this only rewrites the
 * URL — the page reads the session from `?s=` — so switching conversations is instant.
 */
export function useChatNav(): (sessionId: string | null, messageId?: string) => void {
  const router = useRouter();
  const pathname = usePathname();

  return useCallback(
    (sessionId, messageId) => {
      let url = "/chat";
      if (sessionId) {
        url += `?s=${encodeURIComponent(sessionId)}`;
        // `m` asks the chat page to scroll to that message (saved answers).
        if (messageId) url += `&m=${encodeURIComponent(messageId)}`;
      }
      if (pathname === "/chat") {
        window.history.pushState(null, "", url);
      } else {
        router.push(url);
      }
    },
    [pathname, router]
  );
}
