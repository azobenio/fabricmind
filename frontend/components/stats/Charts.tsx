import { cn } from "@/lib/cn";
import type { Language } from "@/lib/i18n";

export function Panel({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-lg border border-line-soft bg-surface p-4", className)}>
      <h2 className="mb-4 text-[11px] font-semibold tracking-wide text-faint uppercase">{title}</h2>
      {children}
    </section>
  );
}

/** Daily counts as vertical bars, oldest day on the left. */
export function ActivityChart({ days, language }: { days: { date: string; count: number }[]; language: Language }) {
  const max = Math.max(...days.map((day) => day.count), 1);
  return (
    <div className="flex h-32 items-end gap-1 sm:gap-1.5">
      {days.map((day) => {
        const date = new Date(`${day.date}T12:00:00`);
        return (
          <div
            key={day.date}
            className="group flex h-full min-w-0 flex-1 flex-col items-center gap-1.5"
            title={`${date.toLocaleDateString(language, { day: "numeric", month: "long" })} — ${day.count}`}
          >
            <span className="text-[10px] text-muted tabular-nums opacity-0 transition-opacity group-hover:opacity-100">
              {day.count}
            </span>
            {/* The bar gets its own track so its height is a share of the space left by the labels. */}
            <div className="flex min-h-0 w-full flex-1 items-end justify-center">
              <div
                className={cn(
                  "w-full max-w-7 rounded-t-[3px] transition-colors",
                  day.count > 0 ? "bg-brand group-hover:bg-brand-soft" : "bg-line"
                )}
                style={{ height: day.count > 0 ? `${Math.max((day.count / max) * 100, 6)}%` : 2 }}
              />
            </div>
            <span className="text-[10px] text-faint">{date.toLocaleDateString(language, { weekday: "narrow" })}</span>
          </div>
        );
      })}
    </div>
  );
}

interface RankItem {
  key: string;
  label: string;
  count: number;
  /** Flag or small glyph shown before the label. */
  prefix?: React.ReactNode;
}

/** Ranked horizontal bars; the first item sets the scale. */
export function RankList({ items, barClass = "bg-brand" }: { items: RankItem[]; barClass?: string }) {
  const max = Math.max(items[0]?.count ?? 1, 1);
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.key}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
            <span className="min-w-0 truncate">
              {item.prefix && <span className="mr-2">{item.prefix}</span>}
              {item.label}
            </span>
            <span className="shrink-0 font-semibold text-muted tabular-nums">{item.count}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-line">
            <div className={cn("h-full rounded-full", barClass)} style={{ width: `${(item.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
