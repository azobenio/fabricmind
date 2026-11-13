"use client";

import { useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Copy, MoreHorizontal, Pin, PinOff, Search, Trash2, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { copyText } from "@/lib/clipboard";
import { useLanguage, type TranslationKey } from "@/lib/i18n";
import {
  deleteSession,
  exportConversationAsMarkdown,
  getMessages,
  togglePin,
  type LocalSession,
} from "@/lib/storage";
import { useSessions } from "@/hooks/useStore";
import { useChatNav } from "@/hooks/useChatNav";
import { MenuItem, Popover } from "@/components/ui/Popover";
import { useShell } from "./ShellContext";

type Group = "pinned" | "today" | "yesterday" | "week" | "older";

const GROUP_LABELS: Record<Group, TranslationKey> = {
  pinned: "sidebar.pinned",
  today: "sidebar.today",
  yesterday: "sidebar.yesterday",
  week: "sidebar.week",
  older: "sidebar.older",
};
const GROUP_ORDER: Group[] = ["pinned", "today", "yesterday", "week", "older"];
const DAY_MS = 24 * 60 * 60 * 1000;

function groupOf(session: LocalSession, startOfToday: number): Group {
  if (session.pinned) return "pinned";
  const updated = new Date(session.updatedAt).getTime();
  if (updated >= startOfToday) return "today";
  if (updated >= startOfToday - DAY_MS) return "yesterday";
  if (updated >= startOfToday - 7 * DAY_MS) return "week";
  return "older";
}

export function ConversationList() {
  const sessions = useSessions();
  const [query, setQuery] = useState("");
  const { t } = useLanguage();
  const openChat = useChatNav();
  const { closeDrawer } = useShell();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentId = pathname === "/chat" ? searchParams.get("s") : null;

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matching = q
      ? sessions.filter(
          (session) =>
            session.title.toLowerCase().includes(q) ||
            getMessages(session.id).some((message) => message.content.toLowerCase().includes(q))
        )
      : sessions;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const byGroup = new Map<Group, LocalSession[]>();
    for (const session of matching) {
      const group = groupOf(session, startOfToday);
      byGroup.set(group, [...(byGroup.get(group) ?? []), session]);
    }
    return GROUP_ORDER.filter((group) => byGroup.has(group)).map((group) => ({
      group,
      sessions: byGroup.get(group)!,
    }));
  }, [sessions, query]);

  function open(id: string | null) {
    openChat(id);
    closeDrawer();
  }

  function remove(id: string) {
    deleteSession(id);
    if (id === currentId) openChat(null);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {sessions.length > 0 && (
        <label className="mx-3 mb-2 flex h-9 shrink-0 items-center gap-2 rounded-md border border-line-soft bg-canvas px-2.5 text-faint focus-within:border-brand/60">
          <Search size={14} className="shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("sidebar.search")}
            className="min-w-0 flex-1 bg-transparent text-[13px] text-fg outline-none placeholder:text-faint [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button onClick={() => setQuery("")} aria-label={t("common.close")} className="rounded p-0.5 hover:text-fg">
              <X size={13} />
            </button>
          )}
        </label>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {sessions.length === 0 ? (
          <p className="px-1 py-2 text-[13px] text-faint">{t("sidebar.empty")}</p>
        ) : groups.length === 0 ? (
          <p className="px-1 py-2 text-[13px] text-faint">{t("sidebar.noResults")}</p>
        ) : (
          groups.map(({ group, sessions: items }) => (
            <section key={group} className="mb-3 last:mb-0">
              <h3 className="px-2 pt-1 pb-1.5 text-[11px] font-semibold tracking-wide text-faint uppercase">
                {t(GROUP_LABELS[group])}
              </h3>
              <ul>
                {items.map((session) => {
                  const active = session.id === currentId;
                  return (
                    <li
                      key={session.id}
                      className={cn(
                        "group flex items-center rounded-md transition-colors",
                        active ? "bg-brand/12" : "hover:bg-raised"
                      )}
                    >
                      <button
                        onClick={() => open(session.id)}
                        aria-current={active ? "page" : undefined}
                        title={session.title}
                        className={cn(
                          "min-w-0 flex-1 truncate py-2 pr-1 pl-2 text-left text-[13.5px]",
                          active ? "font-medium text-fg" : "text-fg-soft"
                        )}
                      >
                        {session.title}
                      </button>
                      <Popover
                        align="end"
                        trigger={({ open: menuOpen, toggle }) => (
                          <button
                            onClick={toggle}
                            aria-label={t("session.actions")}
                            aria-expanded={menuOpen}
                            className={cn(
                              "mr-1 grid size-7 shrink-0 place-items-center rounded text-muted transition-opacity hover:bg-line hover:text-fg",
                              "focus-visible:opacity-100 [@media(hover:none)]:opacity-100",
                              menuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                            )}
                          >
                            <MoreHorizontal size={15} />
                          </button>
                        )}
                      >
                        {(close) => (
                          <>
                            <MenuItem onClick={() => { togglePin(session.id); close(); }}>
                              {session.pinned ? <PinOff size={15} /> : <Pin size={15} />}
                              {t(session.pinned ? "session.unpin" : "session.pin")}
                            </MenuItem>
                            <MenuItem onClick={() => { copyText(exportConversationAsMarkdown(session.id)); close(); }}>
                              <Copy size={15} />
                              {t("session.copyMarkdown")}
                            </MenuItem>
                            <MenuItem danger onClick={() => { remove(session.id); close(); }}>
                              <Trash2 size={15} />
                              {t("session.delete")}
                            </MenuItem>
                          </>
                        )}
                      </Popover>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
