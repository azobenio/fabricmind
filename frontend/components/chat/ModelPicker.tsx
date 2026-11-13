"use client";

import { useEffect, useState } from "react";
import { Check, ChevronDown, Sparkles } from "lucide-react";
import { fetchProviderInfo, type ProviderInfo } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/lib/i18n";
import { MenuItem, Popover } from "@/components/ui/Popover";

const PROVIDER_LABELS: Record<string, string> = {
  google: "Gemini",
  openai: "GPT",
  anthropic: "Claude",
};

interface ModelPickerProps {
  value: string | null;
  onChange: (provider: string | null) => void;
}

/** Choose which configured LLM answers; "Auto" lets the server pick, with fallback. */
export function ModelPicker({ value, onChange }: ModelPickerProps) {
  const [info, setInfo] = useState<ProviderInfo | null>(null);
  const { t } = useLanguage();

  useEffect(() => {
    fetchProviderInfo().then(setInfo);
  }, []);

  const providers = info?.available_providers ?? [];
  // Nothing to choose with a single provider.
  if (providers.length < 2) return null;

  const label = value ? PROVIDER_LABELS[value] ?? value : t("model.auto");

  return (
    <Popover
      side="top"
      className="w-60"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          title={t("model.choose")}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-line-soft px-2.5 text-[12.5px] font-medium text-muted transition-colors hover:bg-raised hover:text-fg"
        >
          <Sparkles size={13} className="text-brand" />
          {label}
          <ChevronDown size={13} className={cn("opacity-60 transition-transform", open && "rotate-180")} />
        </button>
      )}
    >
      {(close) => (
        <>
          {[{ name: null as string | null, model: t("model.autoDesc") }, ...providers].map((provider) => {
            const selected = provider.name === value;
            return (
              <MenuItem
                key={provider.name ?? "auto"}
                active={selected}
                onClick={() => {
                  onChange(provider.name);
                  close();
                }}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">
                    {provider.name ? PROVIDER_LABELS[provider.name] ?? provider.name : t("model.auto")}
                  </span>
                  <span className="block truncate text-[11.5px] text-faint">{provider.model}</span>
                </span>
                {selected && <Check size={14} className="shrink-0 text-brand" />}
              </MenuItem>
            );
          })}
        </>
      )}
    </Popover>
  );
}
