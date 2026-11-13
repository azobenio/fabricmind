"use client";

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from "react";
import { en, type TranslationKey } from "./en";
import { fr } from "./fr";

export type Language = "en" | "fr";
export type { TranslationKey };
export type Translate = (key: TranslationKey, vars?: Record<string, string | number>) => string;

const DICTIONARIES: Record<Language, Record<TranslationKey, string>> = { en, fr };
const STORAGE_KEY = "fabricmind-lang";

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: Translate;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: "en",
  setLanguage: () => {},
  toggleLanguage: () => {},
  t: (key) => en[key] ?? key,
});

function detectLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "fr" || saved === "en") return saved;
  } catch {}
  return navigator.language.toLowerCase().startsWith("fr") ? "fr" : "en";
}

/**
 * Pages are prerendered in English. For another language, the boot script in app/layout.tsx
 * hides the page (html.i18n-pending) until this provider has switched, so nothing flashes.
 */
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");
  const [resolved, setResolved] = useState(false);

  useLayoutEffect(() => {
    setLanguageState(detectLanguage());
    setResolved(true);
  }, []);

  useLayoutEffect(() => {
    if (!resolved) return;
    document.documentElement.lang = language;
    document.documentElement.classList.remove("i18n-pending");
  }, [resolved, language]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {}
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === "en" ? "fr" : "en");
  }, [language, setLanguage]);

  const t = useCallback<Translate>(
    (key, vars) => {
      let text: string = DICTIONARIES[language][key] ?? en[key] ?? key;
      if (vars) {
        for (const [name, value] of Object.entries(vars)) {
          text = text.replaceAll(`{${name}}`, String(value));
        }
      }
      return text;
    },
    [language]
  );

  const value = useMemo(
    () => ({ language, setLanguage, toggleLanguage, t }),
    [language, setLanguage, toggleLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
