import type { QuizQuestion } from "./api";
import { getTopicLabel } from "./examQuestions";
import type { Language } from "./i18n";

export type Certification = "DP-600" | "DP-700";
export type Difficulty = "beginner" | "intermediate" | "advanced";
/** "exam" = the static bank of original practice questions, "ai" = generated on demand. */
export type QuizSource = "exam" | "ai";
export type QuizAnswer = number | number[] | null;

export const CERTIFICATIONS: Record<Certification, { name: string }> = {
  "DP-600": { name: "Fabric Analytics Engineer Associate" },
  "DP-700": { name: "Fabric Data Engineer Associate" },
};

export const DIFFICULTIES: Difficulty[] = ["beginner", "intermediate", "advanced"];
export const QUESTION_COUNTS: Record<QuizSource, number[]> = { exam: [5, 10, 15, 20], ai: [3, 5, 7, 10] };
export const PASS_PERCENT = 70;
export const ALL_TOPICS = "all";

interface AiTopic {
  key: string;
  label: Record<Language, string>;
}

/** Topics offered for AI-generated quizzes. */
export const AI_TOPICS: Record<Certification, AiTopic[]> = {
  "DP-600": [
    { key: "lakehouse", label: { en: "Lakehouse & Delta Tables", fr: "Lakehouse et tables Delta" } },
    { key: "pipelines", label: { en: "Data Pipelines & Dataflows", fr: "Pipelines de données et Dataflows" } },
    { key: "warehouse", label: { en: "Data Warehouse & T-SQL", fr: "Data Warehouse et T-SQL" } },
    { key: "notebooks", label: { en: "Spark Notebooks & PySpark", fr: "Notebooks Spark et PySpark" } },
    { key: "onelake", label: { en: "OneLake Architecture", fr: "Architecture OneLake" } },
    { key: "security", label: { en: "Security & Governance", fr: "Sécurité et Gouvernance" } },
    { key: "realtime", label: { en: "Real-Time Intelligence", fr: "Intelligence en temps réel" } },
    { key: "power-bi", label: { en: "Power BI & Semantic Models", fr: "Power BI et modèles sémantiques" } },
  ],
  "DP-700": [
    { key: "ingestion", label: { en: "Data Ingestion & Copy Activity", fr: "Ingestion de données et Copy Activity" } },
    { key: "transformation", label: { en: "Data Transformation & Dataflows Gen2", fr: "Transformation de données et Dataflows Gen2" } },
    { key: "lakehouse-eng", label: { en: "Lakehouse & Delta Optimization", fr: "Lakehouse et optimisation Delta" } },
    { key: "warehouse-eng", label: { en: "Data Warehouse & Schemas", fr: "Data Warehouse et schémas" } },
    { key: "spark", label: { en: "Spark Notebooks & PySpark", fr: "Notebooks Spark et PySpark" } },
    { key: "orchestration", label: { en: "Pipeline Orchestration & Scheduling", fr: "Orchestration de pipelines et planification" } },
    { key: "onelake-shortcuts", label: { en: "OneLake & Shortcuts", fr: "OneLake et raccourcis" } },
    { key: "realtime-eng", label: { en: "Real-Time Analytics & Eventstream", fr: "Analytique temps réel et Eventstream" } },
    { key: "monitoring", label: { en: "Monitoring & Optimization", fr: "Monitoring et optimisation" } },
    { key: "security-eng", label: { en: "Security, RLS & Governance", fr: "Sécurité, RLS et gouvernance" } },
  ],
};

const AI_TOPIC_LIST = Object.values(AI_TOPICS).flat();

/** Display name of a stored topic key: an AI topic, a practice-bank domain, or "all". */
export function topicLabel(key: string, language: Language, allLabel: string): string {
  if (key === ALL_TOPICS) return allLabel;
  return AI_TOPIC_LIST.find((topic) => topic.key === key)?.label[language] ?? getTopicLabel(key, language);
}

export function isMultiChoice(question: QuizQuestion): boolean {
  return Array.isArray(question.correct_index);
}

export function correctIndices(question: QuizQuestion): number[] {
  return Array.isArray(question.correct_index) ? question.correct_index : [question.correct_index];
}

export function isAnswerCorrect(answer: QuizAnswer, question: QuizQuestion): boolean {
  if (answer === null) return false;
  if (!Array.isArray(question.correct_index)) return answer === question.correct_index;
  if (!Array.isArray(answer)) return false;
  const given = [...answer].sort();
  const expected = [...question.correct_index].sort();
  return given.length === expected.length && given.every((value, i) => value === expected[i]);
}
