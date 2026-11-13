"use client";

import { ArrowUpRight, BookOpen, Database, Layers, Workflow, type LucideIcon } from "lucide-react";
import { useLanguage, type TranslationKey } from "@/lib/i18n";
import { Constellation } from "@/components/brand/Constellation";
import { LogoAnimated } from "@/components/brand/LogoAnimated";

export const SUGGESTIONS: { key: TranslationKey; icon: LucideIcon }[] = [
  { key: "suggestion.1", icon: Database },
  { key: "suggestion.2", icon: Workflow },
  { key: "suggestion.3", icon: Layers },
  { key: "suggestion.4", icon: BookOpen },
];

/** Empty state of a new chat: what FabricMind does, and four questions to start from. */
export function Welcome({ onAsk }: { onAsk: (question: string) => void }) {
  const { t } = useLanguage();

  return (
    <div className="relative flex min-h-full flex-col items-center justify-center px-4 py-10 text-center">
      <Constellation className="[mask-image:radial-gradient(ellipse_62%_58%_at_50%_42%,black_15%,transparent_78%)] opacity-70" />
      <div className="relative flex w-full flex-col items-center">
        <LogoAnimated size={104} />
        <h2 className="mt-5 max-w-xl text-2xl font-semibold tracking-tight text-balance sm:text-[28px]">
          {t("chat.welcome.title")}
        </h2>
        <p className="mt-2.5 max-w-md text-[15px] text-pretty text-muted">{t("chat.welcome.subtitle")}</p>

        <div className="mt-8 grid w-full max-w-2xl gap-2.5 text-left sm:grid-cols-2">
          {SUGGESTIONS.map(({ key, icon: Icon }, i) => (
            <button
              key={key}
              onClick={() => onAsk(t(key))}
              style={{ animationDelay: `${120 + i * 60}ms` }}
              className="group flex animate-rise items-center gap-3 rounded-lg border border-line-soft bg-surface/85 px-3.5 py-3 text-left backdrop-blur-sm transition-colors hover:border-brand/60"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-md bg-brand/12 text-brand">
                <Icon size={16} />
              </span>
              <span className="min-w-0 flex-1 text-sm leading-snug text-fg-soft group-hover:text-fg">{t(key)}</span>
              <ArrowUpRight size={15} className="shrink-0 text-faint opacity-0 transition-opacity group-hover:opacity-100" />
            </button>
          ))}
        </div>

        <p className="mt-7 hidden text-xs text-faint [@media(hover:hover)]:block">{t("chat.hint")}</p>
      </div>
    </div>
  );
}
