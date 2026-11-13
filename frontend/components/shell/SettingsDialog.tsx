"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLanguage, type Language } from "@/lib/i18n";
import { isStreamingEnabled, setStreamingEnabled } from "@/lib/prefs";
import { clearAllData } from "@/lib/storage";
import { useTheme, type Theme } from "@/components/ThemeProvider";
import { Dialog } from "@/components/ui/Dialog";
import { Segmented, Switch } from "@/components/ui/Segmented";
import { cn } from "@/lib/cn";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-line-soft py-4 first:pt-0 last:border-b-0 last:pb-0">
      <h3 className="mb-3 text-[11px] font-semibold tracking-wide text-faint uppercase">{title}</h3>
      <div className="space-y-3.5">{children}</div>
    </section>
  );
}

function Row({ name, description, children }: { name: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium">{name}</p>
        {description && <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p>}
      </div>
      {children}
    </div>
  );
}

function Shortcut({ keys, label }: { keys: string; label: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-[13px]">
      <span className="text-fg-soft">{label}</span>
      <kbd className="rounded border border-line bg-canvas px-1.5 py-0.5 font-sans text-[11px] text-muted">{keys}</kbd>
    </div>
  );
}

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const router = useRouter();
  const [streaming, setStreaming] = useState(true);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStreaming(isStreamingEnabled());
    setConfirmClear(false);
  }, [open]);

  useEffect(() => {
    if (!confirmClear) return;
    const timer = setTimeout(() => setConfirmClear(false), 3000);
    return () => clearTimeout(timer);
  }, [confirmClear]);

  function handleClear() {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    clearAllData();
    onClose();
    router.push("/chat");
  }

  return (
    <Dialog open={open} onClose={onClose} title={t("nav.settings")}>
      <Section title={t("settings.appearance")}>
        <Row name={t("settings.theme")}>
          <Segmented<Theme>
            label={t("settings.theme")}
            value={theme}
            onChange={setTheme}
            options={[
              { value: "dark", label: t("settings.dark") },
              { value: "light", label: t("settings.light") },
            ]}
          />
        </Row>
        <Row name={t("settings.language")}>
          <Segmented<Language>
            label={t("settings.language")}
            value={language}
            onChange={setLanguage}
            options={[
              { value: "fr", label: "Français" },
              { value: "en", label: "English" },
            ]}
          />
        </Row>
      </Section>

      <Section title={t("settings.chat")}>
        <Row name={t("settings.streaming")} description={t("settings.streamingDesc")}>
          <Switch
            label={t("settings.streaming")}
            checked={streaming}
            onChange={(value) => {
              setStreaming(value);
              setStreamingEnabled(value);
            }}
          />
        </Row>
      </Section>

      <Section title={t("settings.shortcuts")}>
        <div className="space-y-2">
          <Shortcut keys="Ctrl K" label={t("nav.newChat")} />
          <Shortcut keys="Ctrl /" label={t("settings.shortcut.focus")} />
          <Shortcut keys="Ctrl ," label={t("nav.settings")} />
          <Shortcut keys="Ctrl Shift A" label={t("nav.stats")} />
        </div>
      </Section>

      <Section title={t("settings.data")}>
        <Row name={t("settings.clear")} description={t("settings.clearDesc")}>
          <button
            onClick={handleClear}
            className={cn(
              "h-8 shrink-0 rounded-md border px-3 text-[13px] font-semibold transition-colors",
              confirmClear
                ? "border-danger bg-danger text-white"
                : "border-line text-fg-soft hover:border-danger hover:text-danger"
            )}
          >
            {t(confirmClear ? "settings.clearConfirm" : "settings.clearBtn")}
          </button>
        </Row>
        <p className="text-xs leading-relaxed text-muted">{t("settings.privacy")}</p>
      </Section>

      <p className="pt-4 text-xs text-faint">{t("settings.about")}</p>
    </Dialog>
  );
}
