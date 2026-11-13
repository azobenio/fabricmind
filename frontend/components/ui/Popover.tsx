"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

interface PopoverProps {
  /** Renders the element that opens the popover. */
  trigger: (state: { open: boolean; toggle: () => void }) => React.ReactNode;
  /** Renders the panel content; call `close` after an item is chosen. */
  children: (close: () => void) => React.ReactNode;
  side?: "top" | "bottom";
  align?: "start" | "end";
  className?: string;
}

const GAP = 6;
const MARGIN = 8;

/**
 * Small anchored menu. The panel is portaled to <body> with fixed positioning so that scroll
 * containers and transformed ancestors (the mobile drawer) cannot clip it.
 */
export function Popover({ trigger, children, side = "bottom", align = "start", className }: PopoverProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen((value) => !value), []);

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }
    const anchor = anchorRef.current?.getBoundingClientRect();
    const panel = panelRef.current;
    if (!anchor || !panel) return;

    const { offsetWidth: width, offsetHeight: height } = panel;
    const above = anchor.top - GAP - height;
    const below = anchor.bottom + GAP;
    let top = side === "top" ? above : below;
    if (side === "bottom" && below + height > window.innerHeight - MARGIN && above >= MARGIN) top = above;
    if (side === "top" && above < MARGIN) top = below;

    const left = align === "end" ? anchor.right - width : anchor.left;
    setPosition({
      top: Math.max(MARGIN, Math.min(top, window.innerHeight - MARGIN - height)),
      left: Math.max(MARGIN, Math.min(left, window.innerWidth - MARGIN - width)),
    });
  }, [open, side, align]);

  useEffect(() => {
    if (!open) return;
    const isInside = (target: EventTarget | null) =>
      target instanceof Node &&
      (anchorRef.current?.contains(target) || panelRef.current?.contains(target));
    const onPointerDown = (e: PointerEvent) => {
      if (!isInside(e.target)) close();
    };
    const onScroll = (e: Event) => {
      if (!isInside(e.target)) close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("scroll", onScroll, true);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("scroll", onScroll, true);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", close);
    };
  }, [open, close]);

  return (
    <>
      <span ref={anchorRef} className="inline-flex min-w-0">
        {trigger({ open, toggle })}
      </span>
      {open &&
        createPortal(
          <div
            ref={panelRef}
            role="menu"
            style={{ top: position?.top ?? 0, left: position?.left ?? 0, visibility: position ? "visible" : "hidden" }}
            className={cn(
              "fixed z-[60] max-h-[min(60dvh,420px)] min-w-52 overflow-y-auto rounded-lg border border-line bg-surface p-1 shadow-elevated",
              className
            )}
          >
            {children(close)}
          </div>,
          document.body
        )}
    </>
  );
}

interface MenuItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  danger?: boolean;
}

export function MenuItem({ active, danger, className, type = "button", ...props }: MenuItemProps) {
  return (
    <button
      type={type}
      role="menuitem"
      className={cn(
        "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13.5px] transition-colors",
        danger ? "text-danger hover:bg-danger/10" : active ? "bg-brand/12 text-fg" : "text-fg-soft hover:bg-raised hover:text-fg",
        className
      )}
      {...props}
    />
  );
}
