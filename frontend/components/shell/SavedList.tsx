"use client";

import { BookmarkX } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { removeBookmark } from "@/lib/storage";
import { useBookmarks } from "@/hooks/useStore";
import { useChatNav } from "@/hooks/useChatNav";
import { useShell } from "./ShellContext";

/** Answers the user bookmarked; opening one jumps to that message in its conversation. */
export function SavedList() {
  const bookmarks = useBookmarks();
  const { t, language } = useLanguage();
  const openChat = useChatNav();
  const { closeDrawer } = useShell();

  if (bookmarks.length === 0) {
    return <p className="px-4 py-2 text-[13px] leading-relaxed text-faint">{t("sidebar.savedEmpty")}</p>;
  }

  return (
    <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 pb-3">
      {bookmarks.map((bookmark) => (
        <li key={bookmark.id} className="group relative rounded-md border border-line-soft bg-canvas transition-colors hover:border-line">
          <button
            onClick={() => {
              openChat(bookmark.sessionId || null, bookmark.messageId);
              closeDrawer();
            }}
            className="block w-full px-3 py-2.5 text-left"
          >
            <span className="line-clamp-3 text-[13px] leading-snug text-fg-soft">{bookmark.preview}</span>
            <span className="mt-1.5 block text-[11px] text-faint">
              {new Date(bookmark.createdAt).toLocaleDateString(language, { day: "numeric", month: "short", year: "numeric" })}
            </span>
          </button>
          <button
            onClick={() => removeBookmark(bookmark.messageId)}
            aria-label={t("bookmark.remove")}
            title={t("bookmark.remove")}
            className="absolute right-1.5 bottom-1.5 grid size-7 place-items-center rounded text-faint opacity-0 transition-opacity group-hover:opacity-100 hover:bg-raised hover:text-danger focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
          >
            <BookmarkX size={14} />
          </button>
        </li>
      ))}
    </ul>
  );
}
