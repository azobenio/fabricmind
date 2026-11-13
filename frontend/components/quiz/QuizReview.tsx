"use client";

import { ArrowUpRight, BookOpen, CheckCircle2, ChevronDown, Plus, RotateCcw, XCircle } from "lucide-react";
import type { Quiz } from "@/hooks/useQuiz";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/lib/i18n";
import { correctIndices, isAnswerCorrect } from "@/lib/quiz";
import { Button } from "@/components/ui/Button";

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function QuizReview({ quiz }: { quiz: Quiz }) {
  const { t } = useLanguage();
  const { questions, answers, score, percent, passed, config } = quiz;

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 pb-10">
      <div className="flex animate-rise flex-col items-center rounded-xl border border-line-soft bg-surface px-6 py-8 text-center">
        <div className="relative size-32">
          <svg viewBox="0 0 120 120" className="size-full -rotate-90">
            <circle cx="60" cy="60" r={RADIUS} fill="none" strokeWidth="9" className="stroke-line" />
            <circle
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - percent / 100)}
              className={passed ? "stroke-success" : "stroke-danger"}
            />
          </svg>
          <span className="absolute inset-0 grid place-items-center text-3xl font-bold tabular-nums">{percent}%</span>
        </div>
        <p className="mt-4 text-sm text-muted">{t("quiz.score", { score, total: questions.length })}</p>
        <p className="mt-1.5 max-w-md text-[15px] font-medium text-pretty">
          {t(passed ? "quiz.verdict.pass" : "quiz.verdict.fail", { cert: config.certification })}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Button onClick={quiz.reset}>
            <Plus size={16} />
            {t("quiz.new")}
          </Button>
          <Button variant="secondary" onClick={quiz.retry}>
            <RotateCcw size={15} />
            {t("quiz.retry")}
          </Button>
        </div>
      </div>

      <ul className="mt-6 space-y-2">
        {questions.map((question, i) => {
          const right = isAnswerCorrect(answers[i], question);
          return (
            <li key={i}>
              <details className="group rounded-lg border border-line-soft bg-surface open:border-line">
                <summary className="flex list-none items-start gap-3 px-3.5 py-3 [&::-webkit-details-marker]:hidden">
                  {right ? (
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-success" />
                  ) : (
                    <XCircle size={18} className="mt-0.5 shrink-0 text-danger" />
                  )}
                  <span className="min-w-0 flex-1 text-sm leading-snug">
                    <span className="mr-1.5 font-semibold text-muted">Q{i + 1}</span>
                    {question.question}
                  </span>
                  <ChevronDown size={16} className="mt-0.5 shrink-0 text-faint transition-transform group-open:rotate-180" />
                </summary>
                <div className="border-t border-line-soft px-3.5 py-3 text-[13.5px] leading-relaxed sm:pl-[2.9rem]">
                  <p>
                    <strong className={cn("font-semibold", right ? "text-success" : "text-fg")}>{t("quiz.answer")}</strong>{" "}
                    {correctIndices(question)
                      .map((index) => question.options[index])
                      .join(" · ")}
                  </p>
                  {question.explanation && <p className="mt-2 text-fg-soft">{question.explanation}</p>}
                  {question.source_url && (
                    <a
                      href={question.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline"
                    >
                      <BookOpen size={13} />
                      {t("quiz.sourceLearn")}
                      <ArrowUpRight size={13} />
                    </a>
                  )}
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
