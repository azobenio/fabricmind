"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, BookOpen, CheckCircle2, ChevronLeft, ChevronRight, LayoutGrid, XCircle } from "lucide-react";
import type { Quiz } from "@/hooks/useQuiz";
import { cn } from "@/lib/cn";
import { getTopicLabel } from "@/lib/examQuestions";
import { useLanguage } from "@/lib/i18n";
import { correctIndices, isAnswerCorrect, isMultiChoice } from "@/lib/quiz";
import { Button, IconButton } from "@/components/ui/Button";

export function QuizPlayer({ quiz }: { quiz: Quiz }) {
  const { t, language } = useLanguage();
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const { questions, answers, index, selection, config } = quiz;
  const question = questions[index];
  const answer = answers[index];
  const answered = answer !== null;
  const multi = isMultiChoice(question);
  const correct = correctIndices(question);
  const isLast = index === questions.length - 1;

  // Keyboard: 1–9 pick an option, Enter validates or moves on.
  const { choose, validateSelection, next } = quiz;
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, [role=dialog]")) return;
      const digit = Number(e.key);
      if (Number.isInteger(digit) && digit >= 1 && digit <= question.options.length) {
        choose(digit - 1);
      } else if (e.key === "Enter") {
        // On a focused button or link, Enter already activates it.
        if (e.target instanceof HTMLElement && e.target.closest("button, a")) return;
        e.preventDefault();
        if (answered) next();
        else if (multi) validateSelection();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [question, answered, multi, choose, validateSelection, next]);

  return (
    <>
      <div className="mx-auto max-w-3xl px-4 pt-4 pb-8">
        <div className="flex items-center gap-3">
          <div
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={questions.length}
            aria-valuenow={index + 1}
            aria-label={t("quiz.position", { current: index + 1, total: questions.length })}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"
          >
            <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${((index + 1) / questions.length) * 100}%` }} />
          </div>
          <span className="text-[13px] font-semibold text-muted tabular-nums">
            {index + 1} / {questions.length}
          </span>
          <IconButton size="sm" label={t("quiz.questions")} active={navigatorOpen} aria-expanded={navigatorOpen} onClick={() => setNavigatorOpen((open) => !open)}>
            <LayoutGrid size={16} />
          </IconButton>
          <Button variant="ghost" size="sm" onClick={quiz.reset}>
            {t("quiz.change")}
          </Button>
        </div>

        {navigatorOpen && (
          <div className="mt-3 flex animate-fade-in flex-wrap gap-1.5 rounded-lg border border-line-soft bg-surface p-3">
            {questions.map((q, i) => {
              const done = answers[i] !== null;
              const right = done && isAnswerCorrect(answers[i], q);
              return (
                <button
                  key={i}
                  onClick={() => {
                    quiz.goTo(i);
                    setNavigatorOpen(false);
                  }}
                  aria-current={i === index ? "step" : undefined}
                  className={cn(
                    "grid size-9 place-items-center rounded-md border text-[13px] font-semibold transition-colors",
                    !done && "border-line text-muted hover:border-brand hover:text-fg",
                    done && right && "border-success/60 bg-success/15 text-success",
                    done && !right && "border-danger/60 bg-danger/15 text-danger",
                    i === index && "ring-2 ring-brand ring-offset-2 ring-offset-surface"
                  )}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        )}

        <div key={index} className="mt-6 animate-fade-in">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold tracking-wide text-brand uppercase">
              <BookOpen size={13} />
              {config.source === "exam" ? t("quiz.badge.practice") : t(`quiz.difficulty.${config.difficulty}`)}
            </span>
            {question.source_hint && (
              <span className="rounded-full bg-raised px-2 py-0.5 text-muted">{getTopicLabel(question.source_hint, language)}</span>
            )}
          </div>

          <h2 className="text-[17px] leading-snug font-semibold text-pretty sm:text-lg">{question.question}</h2>
          {multi && !answered && (
            <p className="mt-2 text-[13px] text-muted">{t("quiz.multi", { count: correct.length })}</p>
          )}

          <div className="mt-5 flex flex-col gap-2">
            {question.options.map((option, i) => {
              const isCorrect = correct.includes(i);
              const isSelected = answered ? (Array.isArray(answer) ? answer.includes(i) : answer === i) : selection.includes(i);
              return (
                <button
                  key={i}
                  onClick={() => quiz.choose(i)}
                  disabled={answered}
                  className={cn(
                    "flex items-start gap-3 rounded-lg border px-3.5 py-3 text-left text-[15px] leading-snug transition-colors",
                    !answered && !isSelected && "border-line-soft bg-surface hover:border-brand/60",
                    !answered && isSelected && "border-brand bg-brand/10",
                    answered && isCorrect && "border-success/70 bg-success/10",
                    answered && !isCorrect && isSelected && "border-danger/70 bg-danger/10",
                    answered && !isCorrect && !isSelected && "border-line-soft bg-surface opacity-55"
                  )}
                >
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-md text-[13px] font-semibold",
                      answered && isCorrect
                        ? "bg-success text-white"
                        : answered && isSelected
                          ? "bg-danger text-white"
                          : isSelected
                            ? "bg-brand-strong text-white"
                            : "bg-raised text-muted"
                    )}
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span className="min-w-0 flex-1 pt-0.5">{option}</span>
                  {answered && isCorrect && <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-success" />}
                  {answered && !isCorrect && isSelected && <XCircle size={18} className="mt-0.5 shrink-0 text-danger" />}
                </button>
              );
            })}
          </div>

          {multi && !answered && (
            <Button className="mt-3 w-full" onClick={quiz.validateSelection} disabled={selection.length === 0}>
              {t("quiz.validate")} ({selection.length}/{correct.length})
            </Button>
          )}

          {answered && (
            <div
              className={cn(
                "mt-4 animate-fade-in rounded-lg border px-4 py-3.5 text-sm leading-relaxed",
                isAnswerCorrect(answer, question) ? "border-success/30 bg-success/10" : "border-danger/30 bg-danger/10"
              )}
            >
              <p>
                <strong className={isAnswerCorrect(answer, question) ? "text-success" : "text-danger"}>
                  {t(isAnswerCorrect(answer, question) ? "quiz.correct" : "quiz.incorrect")}
                </strong>{" "}
                {question.explanation}
              </p>
              {question.source_url && (
                <a
                  href={question.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline"
                >
                  <BookOpen size={13} />
                  {t("quiz.sourceLearn")}
                  <ArrowUpRight size={13} />
                </a>
              )}
            </div>
          )}

          <p className="mt-5 hidden text-xs text-faint [@media(hover:hover)]:block">{t("quiz.keyboardHint")}</p>
        </div>
      </div>

      <div className="sticky bottom-0 border-t border-line-soft bg-canvas/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl justify-between gap-3">
          <Button variant="secondary" onClick={quiz.previous} disabled={index === 0}>
            <ChevronLeft size={16} />
            {t("quiz.prev")}
          </Button>
          <Button onClick={quiz.next} disabled={!answered}>
            {t(isLast ? "quiz.results" : "quiz.next")}
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>
    </>
  );
}
