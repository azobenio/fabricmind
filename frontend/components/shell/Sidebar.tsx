"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, GraduationCap, MessageSquareHeart, PanelLeftClose, Plus, Settings, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/lib/i18n";
import { FEEDBACK_URL } from "@/lib/links";
import { useChatNav } from "@/hooks/useChatNav";
import { LogoMark } from "@/components/brand/LogoMark";
import { IconButton } from "@/components/ui/Button";
import { ConversationList } from "./ConversationList";
import { SavedList } from "./SavedList";
import { InstallButton } from "./InstallButton";
import { LanguageToggle, ThemeToggle } from "./Toggles";
import { useShell } from "./ShellContext";

function NavLink({ href, icon: Icon, label }: { href: string; icon: LucideIcon; label: string }) {
  const active = usePathname() === href;
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13.5px] transition-colors",
        active ? "bg-brand/12 font-medium text-fg" : "text-fg-soft hover:bg-raised hover:text-fg"
      )}
    >
      <Icon size={16} className={active ? "text-brand" : "text-muted"} />
      {label}
    </Link>
  );
}

export function Sidebar() {
  const [tab, setTab] = useState<"chats" | "saved">("chats");
  const { t } = useLanguage();
  const { toggleSidebar, closeDrawer, openSettings } = useShell();
  const openChat = useChatNav();

  return (
    <>
      <div className="flex h-14 shrink-0 items-center justify-between pr-2 pl-3">
        <Link href="/" className="flex items-center gap-2.5 rounded-md px-1.5 py-1 text-[15px] font-semibold" title={t("nav.home")}>
          <LogoMark size={22} />
          FabricMind
        </Link>
        <IconButton label={t("nav.closeMenu")} onClick={toggleSidebar}>
          <PanelLeftClose size={18} />
        </IconButton>
      </div>

      <nav className="shrink-0 space-y-0.5 px-3 pb-3">
        <button
          onClick={() => {
            openChat(null);
            closeDrawer();
          }}
          className="mb-2 flex h-10 w-full items-center gap-2.5 rounded-md bg-brand-strong px-3 text-sm font-semibold text-white transition-colors hover:bg-brand-strong-hover"
        >
          <Plus size={17} />
          {t("nav.newChat")}
        </button>
        <NavLink href="/quiz" icon={GraduationCap} label={t("nav.quiz")} />
        <NavLink href="/stats" icon={BarChart3} label={t("nav.stats")} />
      </nav>

      <div role="tablist" className="mx-3 mb-2 flex shrink-0 gap-4 border-b border-line-soft">
        {(["chats", "saved"] as const).map((id) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              "-mb-px border-b-2 px-0.5 pb-2 text-[13px] font-semibold transition-colors",
              tab === id ? "border-brand text-fg" : "border-transparent text-faint hover:text-fg"
            )}
          >
            {t(id === "chats" ? "sidebar.conversations" : "sidebar.saved")}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        {tab === "chats" ? (
          // useSearchParams (current conversation) needs a Suspense boundary on prerendered pages.
          <Suspense fallback={null}>
            <ConversationList />
          </Suspense>
        ) : (
          <SavedList />
        )}
      </div>

      <div className="shrink-0 border-t border-line-soft px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <InstallButton />
        <div className="flex items-center gap-0.5">
          <LanguageToggle />
          <ThemeToggle />
          <IconButton label={`${t("nav.settings")} (Ctrl+,)`} onClick={openSettings}>
            <Settings size={17} />
          </IconButton>
          <a
            href={FEEDBACK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto flex h-9 items-center gap-1.5 rounded-md px-2 text-[12.5px] text-muted transition-colors hover:bg-raised hover:text-fg"
          >
            <MessageSquareHeart size={15} />
            {t("nav.feedback")}
          </a>
        </div>
      </div>
    </>
  );
}
