"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { useServerStatus } from "@/hooks/useServerStatus";
import { ShellContext } from "./ShellContext";
import { Sidebar } from "./Sidebar";
import { ServerBanner } from "./ServerBanner";
import { SettingsDialog } from "./SettingsDialog";

const COLLAPSED_KEY = "fabricmind-sidebar-collapsed";
const DESKTOP_QUERY = "(min-width: 1024px)";

/** Frame shared by the chat, quiz and statistics pages: sidebar, server status and settings. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { status, retry } = useServerStatus();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSED_KEY) === "1");
    } catch {}
  }, []);

  // A page change from the drawer closes it.
  useEffect(() => setDrawerOpen(false), [pathname]);

  const toggleSidebar = useCallback(() => {
    if (window.matchMedia(DESKTOP_QUERY).matches) {
      setCollapsed((value) => {
        try {
          localStorage.setItem(COLLAPSED_KEY, value ? "0" : "1");
        } catch {}
        return !value;
      });
    } else {
      setDrawerOpen((value) => !value);
    }
  }, []);

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === "k") {
        e.preventDefault();
        if (window.location.pathname === "/chat") window.history.pushState(null, "", "/chat");
        else router.push("/chat");
      } else if (key === "/") {
        e.preventDefault();
        document.getElementById("composer-input")?.focus();
      } else if (key === ",") {
        e.preventDefault();
        setSettingsOpen((value) => !value);
      } else if (key === "a" && e.shiftKey) {
        e.preventDefault();
        router.push("/stats");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  const context = useMemo(
    () => ({
      toggleSidebar,
      closeDrawer,
      sidebarCollapsed: collapsed,
      openSettings,
      serverStatus: status,
      retryServer: retry,
    }),
    [toggleSidebar, closeDrawer, collapsed, openSettings, status, retry]
  );

  return (
    <ShellContext.Provider value={context}>
      <div className="flex h-dvh overflow-hidden bg-canvas">
        {drawerOpen && (
          <div className="fixed inset-0 z-30 animate-fade-in bg-overlay lg:hidden" onClick={closeDrawer} aria-hidden="true" />
        )}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-40 flex w-[280px] max-w-[86vw] flex-col border-r border-line-soft bg-sidebar transition-transform duration-200 ease-out",
            "lg:static lg:z-auto lg:max-w-none lg:translate-x-0 lg:transition-none",
            drawerOpen ? "translate-x-0" : "-translate-x-full",
            collapsed && "lg:hidden"
          )}
        >
          <Sidebar />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <ServerBanner />
          <main className="flex min-h-0 flex-1 flex-col">{children}</main>
        </div>
      </div>
      <SettingsDialog open={settingsOpen} onClose={closeSettings} />
    </ShellContext.Provider>
  );
}
