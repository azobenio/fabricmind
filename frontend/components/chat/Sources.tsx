"use client";

import { useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import type { Source } from "@/lib/api";
import { getCategoryLabel } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { useLanguage, type TranslationKey } from "@/lib/i18n";

function relevance(score: number): { percent: number; label: TranslationKey; color: string } {
  const percent = Math.round(score * 100);
  if (percent >= 80) return { percent, label: "chat.sources.high", color: "bg-brand" };
  if (percent >= 60) return { percent, label: "chat.sources.medium", color: "bg-warning" };
  return { percent, label: "chat.sources.low", color: "bg-danger" };
}

/** The documentation pages an answer relies on, numbered like the citations in the text. */
export function Sources({ sources }: { sources: Source[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const { t, language } = useLanguage();
  const opened = openIndex === null ? null : sources[openIndex];

  return (
    <section className="mt-5">
      <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-faint uppercase">{t("chat.sources")}</h3>
      <ul className="grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
        {sources.map((source, i) => {
          const rel = source.score > 0 ? relevance(source.score) : null;
          const expanded = openIndex === i;
          return (
            <li
              key={i}
              className={cn(
                "flex flex-col rounded-lg border bg-surface transition-colors",
                expanded ? "border-brand/60" : "border-line-soft hover:border-line-strong"
              )}
            >
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-1 gap-2.5 px-3 pt-2.5 pb-2"
              >
                <span className="mt-px grid size-[18px] shrink-0 place-items-center rounded-full bg-brand/15 text-[11px] font-semibold text-brand">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-[13px] leading-snug font-semibold group-hover:text-brand">
                    {source.title}
                  </span>
                  {source.heading && (
                    <span className="mt-0.5 line-clamp-1 text-xs text-muted">{source.heading}</span>
                  )}
                </span>
                <ArrowUpRight size={14} className="mt-0.5 shrink-0 text-faint group-hover:text-brand" />
              </a>
              <div className="flex items-center gap-2 border-t border-line-soft py-1 pr-1 pl-3 text-[11px] text-faint">
                <span className="min-w-0 truncate">{getCategoryLabel(source.category, language)}</span>
                {rel && (
                  <span className="flex shrink-0 items-center gap-1.5" title={t(rel.label)}>
                    <span className="h-1 w-8 overflow-hidden rounded-full bg-line">
                      <span className={cn("block h-full rounded-full", rel.color)} style={{ width: `${rel.percent}%` }} />
                    </span>
                    {rel.percent}%
                  </span>
                )}
                {source.snippet ? (
                  <button
                    onClick={() => setOpenIndex(expanded ? null : i)}
                    aria-expanded={expanded}
                    aria-label={t(expanded ? "chat.sources.hideExcerpt" : "chat.sources.showExcerpt")}
                    title={t(expanded ? "chat.sources.hideExcerpt" : "chat.sources.showExcerpt")}
                    className="ml-auto grid size-6 shrink-0 place-items-center rounded hover:bg-raised hover:text-fg"
                  >
                    <ChevronDown size={14} className={cn("transition-transform", expanded && "rotate-180")} />
                  </button>
                ) : (
                  <span className="ml-auto h-6" />
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {opened?.snippet && (
        <div className="mt-2 animate-fade-in rounded-lg border border-line-soft bg-surface px-3.5 py-3">
          <p className="text-[13px] leading-relaxed text-fg-soft">{opened.snippet}</p>
          <a
            href={opened.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
          >
            {t("chat.sources.readMore")}
            <ArrowUpRight size={12} />
          </a>
        </div>
      )}
    </section>
  );
}
