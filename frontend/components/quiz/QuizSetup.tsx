"use client";

import { BookOpen, GraduationCap, Sparkles, type LucideIcon } from "lucide-react";
import type { Quiz } from "@/hooks/useQuiz";
import { cn } from "@/lib/cn";
import { getExamBankInfo, getExamTopicGroups } from "@/lib/examQuestions";
import { useLanguage } from "@/lib/i18n";
import {
  AI_TOPICS,
  ALL_TOPICS,
  CERTIFICATIONS,
  DIFFICULTIES,
  QUESTION_COUNTS,
  topicLabel,
  type Certification,
  type QuizSource,
} from "@/lib/quiz";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2.5 text-[11px] font-semibold tracking-wide text-faint uppercase">{label}</h2>
      {children}
    </section>
  );
}

interface ChoiceCardProps {
  selected: boolean;
  onSelect: () => void;
  icon: LucideIcon;
  title: string;
  description: string;
  detail?: string;
}

function ChoiceCard({ selected, onSelect, icon: Icon, title, description, detail }: ChoiceCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex items-start gap-3 rounded-lg border p-3.5 text-left transition-colors",
        selected ? "border-brand bg-brand/10" : "border-line-soft bg-surface hover:border-line-strong"
      )}
    >
      <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-md", selected ? "bg-brand-strong text-white" : "bg-raised text-muted")}>
        <Icon size={16} />
      </span>
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="mt-0.5 block text-[13px] leading-snug text-muted">{description}</span>
        {detail && <span className="mt-1.5 block text-xs text-faint">{detail}</span>}
      </span>
    </button>
  );
}

function Chip({ selected, onSelect, children }: { selected: boolean; onSelect: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "min-h-8 rounded-full border px-3 py-1 text-left text-[13px] transition-colors",
        selected ? "border-brand bg-brand/12 font-medium text-fg" : "border-line-soft text-fg-soft hover:border-line-strong hover:text-fg"
      )}
    >
      {children}
    </button>
  );
}

export function QuizSetup({ quiz }: { quiz: Quiz }) {
  const { t, language } = useLanguage();
  const { config } = quiz;
  const isExam = config.source === "exam";
  const bankSize = (certification: Certification) => getExamBankInfo(certification).totalQuestions;
  const currentTopic = topicLabel(isExam ? config.examTopic : config.aiTopic, language, t("quiz.allTopics"));

  const sources: { id: QuizSource; icon: LucideIcon; title: string; description: string }[] = [
    {
      id: "exam",
      icon: BookOpen,
      title: t("quiz.source.exam"),
      description: t("quiz.source.examDesc", { count: bankSize(config.certification) }),
    },
    { id: "ai", icon: Sparkles, title: t("quiz.source.ai"), description: t("quiz.source.aiDesc") },
  ];

  return (
    <>
      <div className="mx-auto max-w-3xl space-y-7 px-4 pt-5 pb-8">
        {quiz.error && (
          <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm">
            {t(quiz.error.key, quiz.error.vars)}
          </p>
        )}

        <Field label={t("quiz.certification")}>
          <div role="radiogroup" aria-label={t("quiz.certification")} className="grid gap-2.5 sm:grid-cols-2">
            {(Object.keys(CERTIFICATIONS) as Certification[]).map((certification) => (
              <ChoiceCard
                key={certification}
                selected={config.certification === certification}
                onSelect={() => quiz.setCertification(certification)}
                icon={GraduationCap}
                title={certification}
                description={CERTIFICATIONS[certification].name}
              />
            ))}
          </div>
        </Field>

        <Field label={t("quiz.source")}>
          <div role="radiogroup" aria-label={t("quiz.source")} className="grid gap-2.5 sm:grid-cols-2">
            {sources.map((source) => (
              <ChoiceCard
                key={source.id}
                selected={config.source === source.id}
                onSelect={() => quiz.setSource(source.id)}
                icon={source.icon}
                title={source.title}
                description={source.description}
              />
            ))}
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-muted">{t(isExam ? "quiz.note.exam" : "quiz.note.ai")}</p>
        </Field>

        {isExam ? (
          <Field label={t("quiz.domain")}>
            <div role="radiogroup" aria-label={t("quiz.domain")} className="space-y-4">
              <Chip selected={config.examTopic === ALL_TOPICS} onSelect={() => quiz.update({ examTopic: ALL_TOPICS })}>
                {t("quiz.allTopics")}
              </Chip>
              {getExamTopicGroups(config.certification).map((group) => (
                <div key={group.label.en}>
                  <p className="mb-2 flex items-baseline justify-between gap-3 text-[13px] font-medium">
                    {group.label[language]}
                    <span className="shrink-0 text-xs font-normal text-faint">{group.weight}</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {group.topics.map((topic) => (
                      <Chip
                        key={topic.key}
                        selected={config.examTopic === topic.key}
                        onSelect={() => quiz.update({ examTopic: topic.key })}
                      >
                        {topic.label[language]}
                      </Chip>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Field>
        ) : (
          <>
            <Field label={t("quiz.topic")}>
              <div role="radiogroup" aria-label={t("quiz.topic")} className="flex flex-wrap gap-2">
                {AI_TOPICS[config.certification].map((topic) => (
                  <Chip key={topic.key} selected={config.aiTopic === topic.key} onSelect={() => quiz.update({ aiTopic: topic.key })}>
                    {topic.label[language]}
                  </Chip>
                ))}
              </div>
            </Field>
            <Field label={t("quiz.difficulty")}>
              <Segmented
                label={t("quiz.difficulty")}
                value={config.difficulty}
                onChange={(difficulty) => quiz.update({ difficulty })}
                options={DIFFICULTIES.map((difficulty) => ({ value: difficulty, label: t(`quiz.difficulty.${difficulty}`) }))}
                className="max-sm:flex"
              />
            </Field>
          </>
        )}

        <Field label={t("quiz.count")}>
          <Segmented
            label={t("quiz.count")}
            value={config.count}
            onChange={(count) => quiz.update({ count })}
            options={QUESTION_COUNTS[config.source].map((count) => ({ value: count, label: count }))}
          />
        </Field>
      </div>

      <div className="sticky bottom-0 border-t border-line-soft bg-canvas/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center gap-4">
          <p className="min-w-0 flex-1 truncate text-[13px] text-muted max-sm:hidden">
            <span className="font-semibold text-fg">{config.certification}</span>
            {" · "}
            {currentTopic}
            {" · "}
            {t("quiz.questionCount", { count: config.count })}
          </p>
          <Button size="lg" onClick={quiz.start} className="max-sm:flex-1">
            {isExam ? <BookOpen size={17} /> : <Sparkles size={17} />}
            {t(isExam ? "quiz.start.exam" : "quiz.start.ai")}
          </Button>
        </div>
      </div>
    </>
  );
}
