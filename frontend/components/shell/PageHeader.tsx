"use client";

import { PanelLeft } from "lucide-react";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/lib/i18n";
import { IconButton } from "@/components/ui/Button";
import { useShell } from "./ShellContext";

interface PageHeaderProps {
  title: string;
  /** Actions shown on the right. */
  children?: React.ReactNode;
}

/** Top bar of an app page. Holds the sidebar toggle whenever the sidebar itself is not visible. */
export function PageHeader({ title, children }: PageHeaderProps) {
  const { toggleSidebar, sidebarCollapsed } = useShell();
  const { t } = useLanguage();

  return (
    <header className="flex h-14 shrink-0 items-center gap-1.5 border-b border-line-soft px-2 sm:px-3">
      <IconButton
        label={t("nav.toggleSidebar")}
        onClick={toggleSidebar}
        className={cn(!sidebarCollapsed && "lg:hidden")}
      >
        <PanelLeft size={18} />
      </IconButton>
      <h1 className="min-w-0 flex-1 truncate px-1.5 text-[15px] font-semibold">{title}</h1>
      {children && <div className="flex shrink-0 items-center gap-1">{children}</div>}
    </header>
  );
}
