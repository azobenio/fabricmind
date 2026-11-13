"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useQuiz } from "@/hooks/useQuiz";
import { useLanguage } from "@/lib/i18n";
import type { Certification } from "@/lib/quiz";
import { PageHeader } from "@/components/shell/PageHeader";
import { Segmented } from "@/components/ui/Segmented";
import { QuizPlayer } from "./QuizPlayer";
import { QuizProgress } from "./QuizProgress";
import { QuizReview } from "./QuizReview";
import { QuizSetup } from "./QuizSetup";

type Tab = "practice" | "progress";

export function QuizView() {
  const { t } = useLanguage();
  // /quiz?cert=DP-700 preselects a certification (links from the home page).
  const initial: Certification = useSearchParams().get("cert") === "DP-700" ? "DP-700" : "DP-600";
  const quiz = useQuiz(initial);
  const [tab, setTab] = useState<Tab>("practice");

  return (
    <>
      <PageHeader title={quiz.phase === "setup" ? t("nav.quiz") : `${t("nav.quiz")} · ${quiz.config.certification}`} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {quiz.phase === "setup" && (
          <>
            <div className="mx-auto max-w-3xl px-4 pt-5">
              <p className="mb-4 text-sm text-muted">{t("quiz.subtitle")}</p>
              <Segmented<Tab>
                label={t("nav.quiz")}
                value={tab}
                onChange={setTab}
                options={[
                  { value: "practice", label: t("quiz.tab.practice") },
                  { value: "progress", label: t("quiz.tab.progress") },
                ]}
                className="max-sm:flex"
              />
            </div>
            {tab === "practice" ? <QuizSetup quiz={quiz} /> : <QuizProgress />}
          </>
        )}

        {quiz.phase === "loading" && (
          <div role="status" className="flex flex-col items-center gap-4 px-4 py-24 text-sm text-muted">
            <Loader2 size={32} className="animate-spin text-brand" />
            {t(quiz.config.source === "exam" ? "quiz.loading.exam" : "quiz.loading.ai")}
          </div>
        )}

        {quiz.phase === "playing" && <QuizPlayer quiz={quiz} />}
        {quiz.phase === "review" && <QuizReview quiz={quiz} />}
      </div>
    </>
  );
}
