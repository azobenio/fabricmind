"use client";

import { createContext, useContext } from "react";
import type { ServerStatus } from "@/hooks/useServerStatus";

export interface ShellContextValue {
  /** Desktop: collapse or expand the sidebar. Phone and tablet: open or close the drawer. */
  toggleSidebar: () => void;
  closeDrawer: () => void;
  /** True when the desktop sidebar is hidden, so pages show their own toggle. */
  sidebarCollapsed: boolean;
  openSettings: () => void;
  serverStatus: ServerStatus;
  retryServer: () => void;
}

export const ShellContext = createContext<ShellContextValue>({
  toggleSidebar: () => {},
  closeDrawer: () => {},
  sidebarCollapsed: false,
  openSettings: () => {},
  serverStatus: "waking",
  retryServer: () => {},
});

export function useShell() {
  return useContext(ShellContext);
}
