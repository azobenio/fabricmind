"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye, Flame, FolderOpen, Loader2, MessageSquare, ThumbsDown, ThumbsUp, Users } from "lucide-react";
import { useStorageVersion } from "@/hooks/useStore";
import { getGlobalAnalytics, type GlobalAnalytics } from "@/lib/api";
import { getCategoryLabel } from "@/lib/categories";
import { useLanguage, type Language } from "@/lib/i18n";
import { getAnalytics } from "@/lib/storage";
import { PageHeader } from "@/components/shell/PageHeader";
import { Segmented } from "@/components/ui/Segmented";
import { ActivityChart, Panel, RankList } from "./Charts";
import { StatCard } from "./StatCard";

type Tab = "personal" | "global";

/** Display names of the topics detected from the first question of a conversation. */
const TAG_LABELS: Record<string, string> = {
  general: "General",
  lakehouse: "Lakehouse",
  pipelines: "Pipelines",
  notebooks: "Notebooks",
  warehouse: "Warehouse",
  onelake: "OneLake",
  "power-bi": "Power BI",
  "real-time": "Real-Time Intelligence",
  admin: "Administration",
  ai: "AI & Copilot",
};

function countryFlag(code: string): string {
  return String.fromCodePoint(...code.toUpperCase().split("").map((c) => 0x1f1a5 + c.charCodeAt(0)));
}

function countryName(code: string, language: Language): string {
  try {
    return new Intl.DisplayNames([language], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function PersonalStats() {
  const { t, language } = useLanguage();
  const version = useStorageVersion();
  const data = useMemo(() => (version === 0 ? null : getAnalytics()), [version]);

  if (!data) return null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2.5">
        <StatCard value={data.totalQuestions} label={t("stats.questions")} icon={MessageSquare} />
        <StatCard value={data.totalSessions} label={t("stats.conversations")} icon={FolderOpen} tone="info" />
        <StatCard value={data.streak} label={t("stats.streak")} icon={Flame} tone="warning" />
      </div>
      {data.totalQuestions === 0 ? (
        <p className="py-10 text-center text-sm text-muted">{t("stats.emptyPersonal")}</p>
      ) : (
        <>
          <Panel title={t("stats.activity")}>
            <ActivityChart days={data.questionsPerDay} language={language} />
          </Panel>
          {data.topTags.length > 0 && (
            <Panel title={t("stats.topTopics")}>
              <RankList
                items={data.topTags.map((tag) => ({
                  key: tag.tag,
                  label: TAG_LABELS[tag.tag] ?? tag.tag,
                  count: tag.count,
                }))}
              />
            </Panel>
          )}
        </>
      )}
    </div>
  );
}

function GlobalStats() {
  const { t, language } = useLanguage();
  const [data, setData] = useState<GlobalAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getGlobalAnalytics().then((result) => {
      if (cancelled) return;
      setData(result);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2.5 py-16 text-sm text-muted">
        <Loader2 size={16} className="animate-spin text-brand" />
        {t("common.loading")}
      </div>
    );
  }

  if (!data) return <p className="py-16 text-center text-sm text-muted">{t("stats.unavailable")}</p>;

  const countries = data.top_countries ?? [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard value={data.total_questions} label={t("stats.totalQuestions")} icon={MessageSquare} />
        <StatCard value={data.total_users} label={t("stats.users")} icon={Users} tone="info" />
        <StatCard value={data.visitors_today} label={t("stats.today")} icon={Eye} tone="info" />
        <StatCard value={data.total_feedback_up} label={t("stats.helpful")} icon={ThumbsUp} tone="success" />
        <StatCard value={data.total_feedback_down} label={t("stats.notHelpful")} icon={ThumbsDown} tone="danger" />
      </div>

      <Panel title={t("stats.activity")}>
        <ActivityChart days={data.questions_per_day} language={language} />
      </Panel>

      {data.top_categories.length > 0 && (
        <Panel title={t("stats.categories")}>
          <RankList
            items={data.top_categories.map((c) => ({
              key: c.category,
              label: getCategoryLabel(c.category, language),
              count: c.count,
            }))}
          />
        </Panel>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {data.top_languages.length > 0 && (
          <Panel title={t("stats.languages")}>
            <RankList
              barClass="bg-info"
              items={data.top_languages.map((l) => ({ key: l.language, label: l.language.toUpperCase(), count: l.count }))}
            />
          </Panel>
        )}
        {countries.length > 0 && (
          <Panel title={t("stats.countries")}>
            <RankList
              barClass="bg-brand-strong"
              items={countries.map((c) => ({
                key: c.country,
                label: countryName(c.country, language),
                count: c.count,
                prefix: countryFlag(c.country),
              }))}
            />
          </Panel>
        )}
      </div>
    </div>
  );
}

export function StatsView() {
  const { t } = useLanguage();
  const [tab, setTab] = useState<Tab>("personal");

  return (
    <>
      <PageHeader title={t("nav.stats")} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl px-4 pt-5 pb-10">
          <Segmented<Tab>
            label={t("nav.stats")}
            value={tab}
            onChange={setTab}
            options={[
              { value: "personal", label: t("stats.personal") },
              { value: "global", label: t("stats.global") },
            ]}
            className="mb-5 max-sm:flex"
          />
          {tab === "personal" ? <PersonalStats /> : <GlobalStats />}
        </div>
      </div>
    </>
  );
}
