"use client";

import { useMemo } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { useStorageVersion } from "@/hooks/useStore";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/lib/i18n";
import { topicLabel } from "@/lib/quiz";
import { getQuizStats } from "@/lib/storage";
import { StatCard } from "@/components/stats/StatCard";

function barColor(percent: number): string {
  if (percent >= 70) return "bg-success";
  if (percent >= 50) return "bg-warning";
  return "bg-danger";
}

/** Past quiz results kept in this browser: totals, average per domain and the latest scores. */
export function QuizProgress() {
  const { t, language } = useLanguage();
  const version = useStorageVersion();
  const stats = useMemo(() => (version === 0 ? null : getQuizStats()), [version]);

  if (!stats) return null;

  if (stats.totalQuizzes === 0) {
    return <p className="px-4 py-16 text-center text-sm text-muted">{t("quiz.stats.empty")}</p>;
  }

  const label = (topic: string) => topicLabel(topic, language, t("quiz.allTopics"));

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 pt-5 pb-10">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <StatCard value={stats.totalQuizzes} label={t("quiz.stats.taken")} />
        <StatCard value={`${stats.averagePercent}%`} label={t("quiz.stats.average")} />
        <StatCard value={stats.bestStreak} label={t("quiz.stats.streak")} />
        <StatCard value={`${stats.totalCorrect}/${stats.totalQuestions}`} label={t("quiz.stats.correct")} />
      </div>

      <section>
        <h2 className="mb-3 text-[11px] font-semibold tracking-wide text-faint uppercase">{t("quiz.stats.byDomain")}</h2>
        <ul className="space-y-3">
          {Object.entries(stats.byTopic).map(([topic, data]) => (
            <li key={topic}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
                <span className="min-w-0 truncate">{label(topic)}</span>
                <span className="shrink-0 text-faint">
                  <span className="font-semibold text-fg tabular-nums">{data.avgPercent}%</span>
                  {" · "}
                  {t("quiz.stats.best")} {data.bestScore}%
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-line">
                <div className={cn("h-full rounded-full", barColor(data.avgPercent))} style={{ width: `${data.avgPercent}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-[11px] font-semibold tracking-wide text-faint uppercase">{t("quiz.stats.recent")}</h2>
        <ul className="divide-y divide-line-soft rounded-lg border border-line-soft bg-surface">
          {stats.recentScores.map((result) => (
            <li key={result.id} className="flex items-center gap-3 px-3.5 py-2.5 text-[13px]">
              {result.passed ? (
                <CheckCircle2 size={16} className="shrink-0 text-success" />
              ) : (
                <XCircle size={16} className="shrink-0 text-danger" />
              )}
              <span className="min-w-0 flex-1 truncate">
                {result.certification && <span className="mr-1.5 font-semibold">{result.certification}</span>}
                <span className="text-fg-soft">{label(result.topic)}</span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums">{result.percent}%</span>
              <span className="w-20 shrink-0 text-right text-xs text-faint max-sm:hidden">
                {new Date(result.date).toLocaleDateString(language)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
