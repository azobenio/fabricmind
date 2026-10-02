import type { Language } from "./i18n";

// Category keys are the values stored in the backend; only their display label is localized.
const CATEGORY_LABELS: Record<string, { en: string; fr: string }> = {
  "Getting Started": { en: "Getting Started", fr: "Premiers pas" },
  "Data Engineering": { en: "Data Engineering", fr: "Ingénierie des données" },
  "Data Factory": { en: "Data Factory", fr: "Data Factory" },
  "Data Warehouse": { en: "Data Warehouse", fr: "Entrepôt de données" },
  "Data Science": { en: "Data Science", fr: "Science des données" },
  "Real-Time Intelligence": { en: "Real-Time Intelligence", fr: "Intelligence en temps réel" },
  OneLake: { en: "OneLake", fr: "OneLake" },
  Administration: { en: "Administration", fr: "Administration" },
  Governance: { en: "Governance", fr: "Gouvernance" },
  Security: { en: "Security", fr: "Sécurité" },
  General: { en: "General", fr: "Général" },
  "CI/CD": { en: "CI/CD", fr: "CI/CD" },
};

export function getCategoryLabel(category: string, language: Language): string {
  return CATEGORY_LABELS[category]?.[language] ?? category;
}

/** Categories with fewer documents than this are grouped under "Others". */
export const SMALL_CATEGORY_THRESHOLD = 5;
