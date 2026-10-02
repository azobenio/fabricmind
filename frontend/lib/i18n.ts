"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import React from "react";

export type Language = "en" | "fr";

const translations = {
  en: {
    // Welcome
    "welcome.title": "Ask anything about Microsoft Fabric",
    "welcome.subtitle": "Powered by RAG with cited sources from official documentation.",
    "welcome.hint.enter": "Enter",
    "welcome.hint.shift": "Shift+Enter",
    "welcome.hint.text": "to send,",
    "welcome.hint.newline": "for new line",

    // Suggestions
    "suggestion.1": "What is a Lakehouse in Microsoft Fabric?",
    "suggestion.2": "How do Data Pipelines work in Fabric?",
    "suggestion.3": "Explain OneLake architecture",
    "suggestion.4": "What are Fabric notebooks?",

    // Input
    "input.placeholder": "Ask about Microsoft Fabric...",
    "input.footer": "FabricMind can make mistakes. Always verify with official docs.",

    // Loading states
    "loading.searching": "Searching documentation...",
    "loading.analyzing": "Analyzing and ranking sources...",
    "loading.waking": "Server is waking up, hang tight...",

    // Sources
    "sources.label": "Sources:",
    "sources.match": "match",

    // Feedback
    "feedback.ask": "Was this helpful?",
    "feedback.thanks": "Thanks for your feedback!",

    // Follow-up
    "followup.label": "Related questions",

    // History
    "history.title": "History",
    "history.empty": "No conversations yet",
    "history.search": "Search conversations...",
    "history.noResults": "No matching conversations",

    // Sidebar
    "sidebar.newChat": "New chat",
    "sidebar.categories": "Categories",
    "sidebar.allTopics": "All topics",
    "sidebar.others": "Others",
    "sidebar.install": "Install app",
    "sidebar.openMenu": "Open menu",
    "sidebar.closeMenu": "Close menu",

    // Banners
    "banner.waking": "Waking up the server... This may take up to 50 seconds on first visit.",
    "banner.error": "Server is unreachable. Please refresh the page or try again later.",
    "banner.beta": "FabricMind is in beta — your feedback helps us improve!",
    "banner.feedback": "Give Feedback",

    // Export
    "export.copy": "Copy",
    "export.copied": "Copied!",
    "export.download": "Download",

    // Voice
    "voice.start": "Voice input",
    "voice.listening": "Listening...",
    "voice.unsupported": "Voice input not supported in this browser",

    // Error
    "error.chat": "Sorry, an error occurred while processing your question. Please try again.",

    // Quiz
    "quiz.title": "Quiz Mode",
    "quiz.launch": "Quiz DP-600 · DP-700",

    // Language
    "lang.switch": "FR",
  },
  fr: {
    // Welcome
    "welcome.title": "Posez vos questions sur Microsoft Fabric",
    "welcome.subtitle": "Propulsé par RAG avec des sources citées de la documentation officielle.",
    "welcome.hint.enter": "Entrée",
    "welcome.hint.shift": "Maj+Entrée",
    "welcome.hint.text": "pour envoyer,",
    "welcome.hint.newline": "nouvelle ligne",

    // Suggestions
    "suggestion.1": "Qu'est-ce qu'un Lakehouse dans Microsoft Fabric ?",
    "suggestion.2": "Comment fonctionnent les Data Pipelines dans Fabric ?",
    "suggestion.3": "Expliquez l'architecture OneLake",
    "suggestion.4": "Que sont les notebooks Fabric ?",

    // Input
    "input.placeholder": "Posez une question sur Microsoft Fabric...",
    "input.footer": "FabricMind peut faire des erreurs. Vérifiez toujours avec la documentation officielle.",

    // Loading states
    "loading.searching": "Recherche dans la documentation...",
    "loading.analyzing": "Analyse et classement des sources...",
    "loading.waking": "Le serveur se réveille, patientez...",

    // Sources
    "sources.label": "Sources :",
    "sources.match": "pertinence",

    // Feedback
    "feedback.ask": "Cela vous a aidé ?",
    "feedback.thanks": "Merci pour votre retour !",

    // Follow-up
    "followup.label": "Questions associées",

    // History
    "history.title": "Historique",
    "history.empty": "Aucune conversation",
    "history.search": "Rechercher dans les conversations...",
    "history.noResults": "Aucun résultat",

    // Sidebar
    "sidebar.newChat": "Nouvelle discussion",
    "sidebar.categories": "Catégories",
    "sidebar.allTopics": "Tous les sujets",
    "sidebar.others": "Autres",
    "sidebar.install": "Installer l'app",
    "sidebar.openMenu": "Ouvrir le menu",
    "sidebar.closeMenu": "Fermer le menu",

    // Banners
    "banner.waking": "Démarrage du serveur... Cela peut prendre jusqu'à 50 secondes lors de la première visite.",
    "banner.error": "Le serveur est inaccessible. Veuillez rafraîchir la page ou réessayer plus tard.",
    "banner.beta": "FabricMind est en bêta — vos retours nous aident à nous améliorer !",
    "banner.feedback": "Donner un Avis",

    // Export
    "export.copy": "Copier",
    "export.copied": "Copié !",
    "export.download": "Exporter",

    // Voice
    "voice.start": "Saisie vocale",
    "voice.listening": "Écoute en cours...",
    "voice.unsupported": "La saisie vocale n'est pas supportée par ce navigateur",

    // Error
    "error.chat": "Désolé, une erreur est survenue lors du traitement de votre question. Veuillez réessayer.",

    // Quiz
    "quiz.title": "Mode Quiz",
    "quiz.launch": "Quiz DP-600 · DP-700",

    // Language
    "lang.switch": "EN",
  },
} as const;

type TranslationKey = keyof typeof translations.en;

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: "en",
  setLanguage: () => {},
  toggleLanguage: () => {},
  t: (key) => key,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    const saved = localStorage.getItem("fabricmind-lang") as Language | null;
    if (saved === "fr" || saved === "en") {
      setLanguageState(saved);
    } else {
      // Auto-detect from browser
      const browserLang = navigator.language.toLowerCase();
      if (browserLang.startsWith("fr")) {
        setLanguageState("fr");
      }
    }
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("fabricmind-lang", lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next = prev === "en" ? "fr" : "en";
      localStorage.setItem("fabricmind-lang", next);
      return next;
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey): string => {
      return translations[language][key] || translations.en[key] || key;
    },
    [language]
  );

  return React.createElement(
    LanguageContext.Provider,
    { value: { language, setLanguage, toggleLanguage, t } },
    children
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
