"use client";

import { useCallback, useMemo, useState } from "react";
import { generateQuiz, trackEvent, type QuizQuestion } from "@/lib/api";
import { getRandomExamQuestions } from "@/lib/examQuestions";
import { useLanguage, type TranslationKey } from "@/lib/i18n";
import {
  AI_TOPICS,
  ALL_TOPICS,
  PASS_PERCENT,
  QUESTION_COUNTS,
  isAnswerCorrect,
  isMultiChoice,
  type Certification,
  type Difficulty,
  type QuizAnswer,
  type QuizSource,
} from "@/lib/quiz";
import { saveQuizScore } from "@/lib/storage";

export type QuizPhase = "setup" | "loading" | "playing" | "review";

export interface QuizConfig {
  certification: Certification;
  source: QuizSource;
  /** Practice-bank domain (or "all"). */
  examTopic: string;
  /** Topic for AI generation. */
  aiTopic: string;
  difficulty: Difficulty;
  count: number;
}

export interface QuizError {
  key: TranslationKey;
  vars?: Record<string, string>;
}

/** State machine of a quiz: setup → loading → playing → review. */
export function useQuiz(initialCertification: Certification) {
  const { language } = useLanguage();
  const [phase, setPhase] = useState<QuizPhase>("setup");
  const [config, setConfig] = useState<QuizConfig>({
    certification: initialCertification,
    source: "exam",
    examTopic: ALL_TOPICS,
    aiTopic: AI_TOPICS[initialCertification][0].key,
    difficulty: "intermediate",
    count: 5,
  });
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [index, setIndex] = useState(0);
  /** Options ticked on a multiple-answer question, before validation. */
  const [selection, setSelection] = useState<number[]>([]);
  const [error, setError] = useState<QuizError | null>(null);

  const score = useMemo(
    () => answers.reduce<number>((total, answer, i) => total + (isAnswerCorrect(answer, questions[i]) ? 1 : 0), 0),
    [answers, questions]
  );
  const percent = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;

  const setCertification = useCallback((certification: Certification) => {
    setConfig((c) => ({ ...c, certification, examTopic: ALL_TOPICS, aiTopic: AI_TOPICS[certification][0].key }));
  }, []);

  const setSource = useCallback((source: QuizSource) => {
    // The two sources offer different sizes; keep the count valid.
    setConfig((c) => ({ ...c, source, count: QUESTION_COUNTS[source].includes(c.count) ? c.count : 5 }));
  }, []);

  const update = useCallback((patch: Partial<Pick<QuizConfig, "examTopic" | "aiTopic" | "difficulty" | "count">>) => {
    setConfig((c) => ({ ...c, ...patch }));
  }, []);

  const begin = useCallback((list: QuizQuestion[]) => {
    setQuestions(list);
    setAnswers(new Array(list.length).fill(null));
    setIndex(0);
    setSelection([]);
    setError(null);
    setPhase("playing");
  }, []);

  const start = useCallback(async () => {
    const { certification, source, examTopic, aiTopic, difficulty, count } = config;
    setError(null);
    setPhase("loading");

    const fail = (quizError: QuizError) => {
      setError(quizError);
      setPhase("setup");
    };

    if (source === "exam") {
      trackEvent("quiz_start", { category: examTopic, language, metadata: { difficulty: "exam", certification, source } });
      try {
        const list = getRandomExamQuestions(certification, count, examTopic);
        if (list.length === 0) fail({ key: "quiz.error.noQuestions" });
        else begin(list);
      } catch {
        fail({ key: "quiz.error.load" });
      }
      return;
    }

    trackEvent("quiz_start", { category: aiTopic, language, metadata: { difficulty, certification, source } });
    try {
      const topic = AI_TOPICS[certification].find((item) => item.key === aiTopic);
      const list = await generateQuiz(topic?.label[language] ?? aiTopic, {
        category: aiTopic,
        count,
        difficulty,
        language,
        certification,
      });
      if (list.length === 0) fail({ key: "quiz.error.aiEmpty" });
      else begin(list);
    } catch (err) {
      fail({ key: "quiz.error.ai", vars: { message: err instanceof Error ? err.message : "Unknown error" } });
    }
  }, [config, language, begin]);

  /** Pick an option: answers a single-choice question, toggles a tick on a multiple-answer one. */
  const choose = useCallback(
    (option: number) => {
      const question = questions[index];
      if (!question || answers[index] !== null) return;
      if (isMultiChoice(question)) {
        setSelection((current) => (current.includes(option) ? current.filter((i) => i !== option) : [...current, option]));
      } else {
        setAnswers((current) => current.map((answer, i) => (i === index ? option : answer)));
      }
    },
    [questions, answers, index]
  );

  const validateSelection = useCallback(() => {
    if (selection.length === 0 || answers[index] !== null) return;
    setAnswers((current) => current.map((answer, i) => (i === index ? [...selection] : answer)));
    setSelection([]);
  }, [selection, answers, index]);

  const goTo = useCallback((target: number) => {
    setIndex(target);
    setSelection([]);
  }, []);

  const finish = useCallback(() => {
    const { certification, source, examTopic, aiTopic, difficulty } = config;
    const topic = source === "exam" ? examTopic : aiTopic;
    trackEvent("quiz_complete", {
      category: topic,
      language,
      metadata: { score, total: questions.length, difficulty, certification, source },
    });
    saveQuizScore({
      topic,
      difficulty,
      score,
      total: questions.length,
      percent,
      passed: percent >= PASS_PERCENT,
      certification,
      source,
    });
    setPhase("review");
  }, [config, language, score, percent, questions.length]);

  /** Next question, or the results after the last one. Needs the current question answered. */
  const next = useCallback(() => {
    if (answers[index] === null) return;
    if (index < questions.length - 1) goTo(index + 1);
    else finish();
  }, [answers, index, questions.length, goTo, finish]);

  const previous = useCallback(() => {
    if (index > 0) goTo(index - 1);
  }, [index, goTo]);

  /** Back to the setup screen. */
  const reset = useCallback(() => {
    setPhase("setup");
    setQuestions([]);
    setAnswers([]);
    setIndex(0);
    setSelection([]);
  }, []);

  /** Same questions again, answers cleared. */
  const retry = useCallback(() => begin(questions), [begin, questions]);

  return {
    phase,
    config,
    questions,
    answers,
    index,
    selection,
    error,
    score,
    percent,
    passed: percent >= PASS_PERCENT,
    setCertification,
    setSource,
    update,
    start,
    choose,
    validateSelection,
    goTo,
    next,
    previous,
    reset,
    retry,
  };
}

export type Quiz = ReturnType<typeof useQuiz>;
