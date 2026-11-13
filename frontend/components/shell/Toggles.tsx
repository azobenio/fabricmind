"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/lib/i18n";
import { useTheme } from "@/components/ThemeProvider";
import { IconButton } from "@/components/ui/Button";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  return (
    <IconButton label={t(theme === "dark" ? "theme.toLight" : "theme.toDark")} onClick={toggleTheme} className={className}>
      {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
    </IconButton>
  );
}

/** Shows the language you would switch to (FR while in English, EN while in French). */
export function LanguageToggle({ className }: { className?: string }) {
  const { toggleLanguage, t } = useLanguage();
  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label={t("lang.switch")}
      title={t("lang.switch")}
      className={cn(
        "grid h-9 min-w-9 shrink-0 place-items-center rounded-md px-2 text-[12.5px] font-semibold tracking-wide text-muted transition-colors hover:bg-raised hover:text-fg",
        className
      )}
    >
      {t("lang.other")}
    </button>
  );
}
