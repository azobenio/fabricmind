"use client";

import { useState, useCallback, useEffect } from "react";
import { generateQuiz, QuizQuestion, trackEvent } from "@/lib/api";
import { getRandomExamQuestions, getExamTopicGroups, getExamBankInfo, getTopicLabel } from "@/lib/examQuestions";
import { saveQuizScore, getQuizStats, QuizStats } from "@/lib/storage";
import { useLanguage } from "@/lib/i18n";
import {
  X,
  GraduationCap,
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Trophy,
  RotateCcw,
  Grid3X3,
  Loader2,
  Sparkles,
  Target,
  Zap,
  Brain,
  BookOpen,
  Cpu,
  ExternalLink,
} from "lucide-react";

type Certification = "DP-600" | "DP-700";

interface Props {
  open: boolean;
  onClose: () => void;
  initialCertification?: Certification;
}

type QuizState = "setup" | "loading" | "playing" | "review";
type Difficulty = "beginner" | "intermediate" | "advanced";
type QuizSource = "exam" | "ai";

interface TopicItem {
  key: string;
  label: { en: string; fr: string };
  icon: string;
}

const DP600_TOPICS: TopicItem[] = [
  { key: "lakehouse", label: { en: "Lakehouse & Delta Tables", fr: "Lakehouse et tables Delta" }, icon: "database" },
  { key: "pipelines", label: { en: "Data Pipelines & Dataflows", fr: "Pipelines de données et Dataflows" }, icon: "workflow" },
  { key: "warehouse", label: { en: "Data Warehouse & T-SQL", fr: "Data Warehouse et T-SQL" }, icon: "database" },
  { key: "notebooks", label: { en: "Spark Notebooks & PySpark", fr: "Notebooks Spark et PySpark" }, icon: "sparkles" },
  { key: "onelake", label: { en: "OneLake Architecture", fr: "Architecture OneLake" }, icon: "brain" },
  { key: "security", label: { en: "Security & Governance", fr: "Sécurité et Gouvernance" }, icon: "target" },
  { key: "realtime", label: { en: "Real-Time Intelligence", fr: "Intelligence en temps réel" }, icon: "zap" },
  { key: "power-bi", label: { en: "Power BI & Semantic Models", fr: "Power BI et modèles sémantiques" }, icon: "sparkles" },
];

const DP700_TOPICS: TopicItem[] = [
  { key: "ingestion", label: { en: "Data Ingestion & Copy Activity", fr: "Ingestion de données et Copy Activity" }, icon: "workflow" },
  { key: "transformation", label: { en: "Data Transformation & Dataflows Gen2", fr: "Transformation de données et Dataflows Gen2" }, icon: "zap" },
  { key: "lakehouse-eng", label: { en: "Lakehouse & Delta Optimization", fr: "Lakehouse et optimisation Delta" }, icon: "database" },
  { key: "warehouse-eng", label: { en: "Data Warehouse & Schemas", fr: "Data Warehouse et schémas" }, icon: "database" },
  { key: "spark", label: { en: "Spark Notebooks & PySpark", fr: "Notebooks Spark et PySpark" }, icon: "sparkles" },
  { key: "orchestration", label: { en: "Pipeline Orchestration & Scheduling", fr: "Orchestration de pipelines et planification" }, icon: "workflow" },
  { key: "onelake-shortcuts", label: { en: "OneLake & Shortcuts", fr: "OneLake et raccourcis" }, icon: "brain" },
  { key: "realtime-eng", label: { en: "Real-Time Analytics & Eventstream", fr: "Analytique temps réel et Eventstream" }, icon: "zap" },
  { key: "monitoring", label: { en: "Monitoring & Optimization", fr: "Monitoring et optimisation" }, icon: "target" },
  { key: "security-eng", label: { en: "Security, RLS & Governance", fr: "Sécurité, RLS et gouvernance" }, icon: "target" },
];

const CERT_CONFIG: Record<Certification, {
  label: { en: string; fr: string };
  subtitle: { en: string; fr: string };
  topics: TopicItem[];
  color: string;
}> = {
  "DP-600": {
    label: { en: "DP-600", fr: "DP-600" },
    subtitle: {
      en: "Fabric Analytics Engineer Associate",
      fr: "Fabric Analytics Engineer Associate",
    },
    topics: DP600_TOPICS,
    color: "var(--accent)",
  },
  "DP-700": {
    label: { en: "DP-700", fr: "DP-700" },
    subtitle: {
      en: "Fabric Data Engineer Associate",
      fr: "Fabric Data Engineer Associate",
    },
    topics: DP700_TOPICS,
    color: "var(--info)",
  },
};

const ALL_TOPICS = [...DP600_TOPICS, ...DP700_TOPICS];

const DIFFICULTY_CONFIG: Record<Difficulty, { label: { en: string; fr: string }; color: string; icon: React.ReactNode }> = {
  beginner: { label: { en: "Beginner", fr: "Débutant" }, color: "var(--success)", icon: <Target size={16} /> },
  intermediate: { label: { en: "Intermediate", fr: "Intermédiaire" }, color: "var(--warning)", icon: <Zap size={16} /> },
  advanced: { label: { en: "Advanced", fr: "Avancé" }, color: "var(--error)", icon: <Brain size={16} /> },
};

export function QuizMode({ open, onClose, initialCertification = "DP-600" }: Props) {
  const { language, t } = useLanguage();
  const [state, setState] = useState<QuizState>("setup");
  const [quizSource, setQuizSource] = useState<QuizSource>("exam");
  const [certification, setCertification] = useState<Certification>(initialCertification);
  const [selectedTopic, setSelectedTopic] = useState<string>(CERT_CONFIG[initialCertification].topics[0].key);
  const [selectedExamTopic, setSelectedExamTopic] = useState<string>("all");
  const [difficulty, setDifficulty] = useState<Difficulty>("intermediate");
  const [questionCount, setQuestionCount] = useState(5);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | number[] | null)[]>([]);
  const [multiSelections, setMultiSelections] = useState<number[]>([]);
  const [showExplanation, setShowExplanation] = useState(false);
  const [stats, setStats] = useState<QuizStats | null>(null);
  const [showStats, setShowStats] = useState(false);
  const [showQuestionNav, setShowQuestionNav] = useState(false);
  const [error, setError] = useState<string>("");

  const currentQuestion = questions[currentIndex];
  const isMultiChoice = (q: QuizQuestion) => Array.isArray(q.correct_index);

  const isAnswerCorrect = (answer: number | number[] | null, q: QuizQuestion): boolean => {
    if (answer === null) return false;
    if (Array.isArray(q.correct_index)) {
      if (!Array.isArray(answer)) return false;
      const sorted = [...answer].sort();
      const expected = [...q.correct_index].sort();
      return sorted.length === expected.length && sorted.every((v, i) => v === expected[i]);
    }
    return answer === q.correct_index;
  };

  const score = answers.reduce<number>(
    (acc, answer, i) => acc + (isAnswerCorrect(answer, questions[i]) ? 1 : 0),
    0
  );

  // Sync certification when modal opens with a different initial value
  useEffect(() => {
    if (open) {
      setCertification(initialCertification);
      setSelectedTopic(CERT_CONFIG[initialCertification].topics[0].key);
    }
  }, [open, initialCertification]);

  const certConfig = CERT_CONFIG[certification];
  const topics = certConfig.topics;

  const examBankInfo = getExamBankInfo(certification);
  const examTopicGroups = getExamTopicGroups(certification);

  const handleStartQuiz = useCallback(async () => {
    setState("loading");
    setError("");

    if (quizSource === "exam") {
      // ── Practice Mode: static practice question bank ──
      try {
        trackEvent("quiz_start", {
          category: selectedExamTopic,
          language,
          metadata: { difficulty: "exam", certification, source: "exam" },
        });

        const result = getRandomExamQuestions(
          certification,
          questionCount,
          selectedExamTopic
        );

        if (result.length === 0) {
          setError(
            language === "fr"
              ? "Aucune question trouvée pour ce sujet. Essayez 'Tous les sujets'."
              : "No questions found for this topic. Try 'All topics'."
          );
          setState("setup");
          return;
        }

        setQuestions(result);
        setAnswers(new Array(result.length).fill(null));
        setCurrentIndex(0);
        setShowExplanation(false);
        setError("");
        setState("playing");
      } catch {
        setError(
          language === "fr"
            ? "Erreur lors du chargement des questions d'entraînement."
            : "Error loading practice questions."
        );
        setState("setup");
      }
    } else {
      // ── AI Mode: generate questions via API ──
      const topic = topics.find((t) => t.key === selectedTopic);
      const topicLabel = topic?.label[language] || selectedTopic;

      try {
        trackEvent("quiz_start", {
          category: selectedTopic,
          language,
          metadata: { difficulty, certification, source: "ai" },
        });

        const result = await generateQuiz(topicLabel, {
          category: selectedTopic,
          count: questionCount,
          difficulty,
          language,
          certification,
        });

        if (result.length === 0) {
          setError(
            language === "fr"
              ? "Aucune question générée. Le serveur n'a pas trouvé de contenu pertinent. Réessayez ou changez de sujet."
              : "No questions generated. The server couldn't find relevant content. Try again or change the topic."
          );
          setState("setup");
          return;
        }

        setQuestions(result);
        setAnswers(new Array(result.length).fill(null));
        setCurrentIndex(0);
        setShowExplanation(false);
        setError("");
        setState("playing");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unknown error";
        setError(
          language === "fr"
            ? `Erreur de génération : ${msg}. Vérifiez que le serveur est actif.`
            : `Generation error: ${msg}. Check that the server is running.`
        );
        setState("setup");
      }
    }
  }, [selectedTopic, selectedExamTopic, difficulty, questionCount, language, certification, topics, quizSource]);

  const handleAnswer = (optionIndex: number) => {
    if (answers[currentIndex] !== null) return; // Already answered
    const q = questions[currentIndex];

    if (isMultiChoice(q)) {
      // Toggle selection for multi-choice
      setMultiSelections(prev =>
        prev.includes(optionIndex)
          ? prev.filter(i => i !== optionIndex)
          : [...prev, optionIndex]
      );
      return;
    }

    // Single choice — immediate validation
    const newAnswers = [...answers];
    newAnswers[currentIndex] = optionIndex;
    setAnswers(newAnswers);
    setShowExplanation(true);
  };

  const handleValidateMulti = () => {
    if (multiSelections.length === 0) return;
    const newAnswers = [...answers];
    newAnswers[currentIndex] = [...multiSelections];
    setAnswers(newAnswers);
    setShowExplanation(true);
    setMultiSelections([]);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setShowExplanation(false);
      setMultiSelections([]);
    } else {
      const percent = Math.round((score / questions.length) * 100);
      trackEvent("quiz_complete", {
        category: selectedTopic,
        language,
        metadata: { score, total: questions.length, difficulty, certification },
      });
      // Save score to localStorage
      saveQuizScore({
        topic: selectedTopic,
        difficulty,
        score,
        total: questions.length,
        percent,
        passed: percent >= 70,
        certification,
      });
      setStats(getQuizStats());
      setState("review");
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setShowExplanation(answers[currentIndex - 1] !== null);
      setMultiSelections([]);
    }
  };

  const handleReset = () => {
    setState("setup");
    setQuestions([]);
    setAnswers([]);
    setCurrentIndex(0);
    setShowExplanation(false);
    setShowQuestionNav(false);
  };

  const handleGoToQuestion = (index: number) => {
    setCurrentIndex(index);
    setShowExplanation(answers[index] !== null);
    setShowQuestionNav(false);
  };

  if (!open) return null;

  const scorePercent = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;
  const passed = scorePercent >= 70;

  return (
    <div className="quiz-overlay">
      <div className="quiz-modal">
        {/* Header */}
        <div className="quiz-header">
          <div className="quiz-header-left">
            <GraduationCap size={20} />
            <div>
              <h2>{language === "fr" ? `Mode Quiz ${certification}` : `${certification} Quiz Mode`}</h2>
              <p className="quiz-subtitle">
                {certConfig.subtitle[language]}
              </p>
            </div>
          </div>
          <div className="quiz-header-right">
            {state === "setup" && (
              <button
                className={`stats-toggle ${showStats ? "active" : ""}`}
                onClick={() => { setShowStats(!showStats); setStats(getQuizStats()); }}
              >
                <Trophy size={14} />
                <span>{language === "fr" ? "Progression" : "Progress"}</span>
              </button>
            )}
            {state === "playing" && (
              <>
                <button
                  className={`stats-toggle ${showQuestionNav ? "active" : ""}`}
                  onClick={() => setShowQuestionNav(!showQuestionNav)}
                >
                  <Grid3X3 size={14} />
                  <span>{language === "fr" ? "Questions" : "Questions"}</span>
                </button>
                <button
                  className="stats-toggle"
                  onClick={handleReset}
                >
                  <ArrowLeft size={14} />
                  <span>{language === "fr" ? "Changer de quiz" : "Change quiz"}</span>
                </button>
              </>
            )}
            <button className="quiz-close" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Stats panel */}
        {state === "setup" && showStats && stats && (
          <div className="quiz-stats">
            <div className="stats-overview">
              <div className="stat-card">
                <span className="stat-value">{stats.totalQuizzes}</span>
                <span className="stat-label">{language === "fr" ? "Quiz joués" : "Quizzes taken"}</span>
              </div>
              <div className="stat-card">
                <span className="stat-value">{stats.averagePercent}%</span>
                <span className="stat-label">{language === "fr" ? "Moyenne" : "Average"}</span>
              </div>
              <div className="stat-card">
                <span className="stat-value">{stats.bestStreak}</span>
                <span className="stat-label">{language === "fr" ? "Meilleure série" : "Best streak"}</span>
              </div>
              <div className="stat-card">
                <span className="stat-value">{stats.totalCorrect}/{stats.totalQuestions}</span>
                <span className="stat-label">{language === "fr" ? "Bonnes réponses" : "Correct"}</span>
              </div>
            </div>

            {/* Per-topic progress */}
            {Object.keys(stats.byTopic).length > 0 && (
              <div className="topic-progress">
                <h4 className="progress-title">
                  {language === "fr" ? "Progression par domaine" : "Progress by domain"}
                </h4>
                {Object.entries(stats.byTopic).map(([topic, data]) => {
                  const topicObj = ALL_TOPICS.find((t) => t.key === topic);
                  return (
                    <div key={topic} className="topic-row">
                      <span className="topic-name">
                        {topicObj?.label[language] || topic}
                      </span>
                      <div className="topic-bar-bg">
                        <div
                          className="topic-bar-fill"
                          style={{
                            width: `${data.avgPercent}%`,
                            background: data.avgPercent >= 70
                              ? "var(--success)"
                              : data.avgPercent >= 50
                              ? "var(--warning)"
                              : "var(--error)",
                          }}
                        />
                      </div>
                      <span className="topic-percent">{data.avgPercent}%</span>
                      <span className="topic-best">
                        {language === "fr" ? "Max" : "Best"}: {data.bestScore}%
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Recent scores */}
            {stats.recentScores.length > 0 && (
              <div className="recent-scores">
                <h4 className="progress-title">
                  {language === "fr" ? "Derniers résultats" : "Recent results"}
                </h4>
                {stats.recentScores.slice(0, 5).map((s) => (
                  <div key={s.id} className={`recent-row ${s.passed ? "passed" : "failed"}`}>
                    <span className="recent-icon">
                      {s.passed ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    </span>
                    <span className="recent-topic">{s.topic}</span>
                    <span className="recent-score">{s.percent}%</span>
                    <span className="recent-date">
                      {new Date(s.date).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {stats.totalQuizzes === 0 && (
              <p className="stats-empty">
                {language === "fr"
                  ? "Aucun quiz terminé. Commencez votre premier quiz !"
                  : "No quizzes completed yet. Start your first quiz!"}
              </p>
            )}
          </div>
        )}

        {/* Setup */}
        {state === "setup" && !showStats && (
          <div className="quiz-setup">
            {error && (
              <div className="quiz-error">
                <p>{error}</p>
              </div>
            )}

            {/* Source toggle: Exam vs AI */}
            <div className="setup-section">
              <label className="setup-label">
                {language === "fr" ? "Source des questions" : "Question Source"}
              </label>
              <div className="source-row">
                <button
                  className={`source-btn ${quizSource === "exam" ? "active exam" : ""}`}
                  onClick={() => setQuizSource("exam")}
                >
                  <BookOpen size={15} />
                  <div className="source-btn-text">
                    <span className="source-btn-name">
                      {language === "fr" ? "Questions d'entraînement" : "Practice Questions"}
                    </span>
                    <span className="source-btn-desc">
                      {language === "fr"
                        ? `${examBankInfo.totalQuestions} questions de pratique`
                        : `${examBankInfo.totalQuestions} practice questions`}
                    </span>
                  </div>
                </button>
                <button
                  className={`source-btn ${quizSource === "ai" ? "active ai" : ""}`}
                  onClick={() => setQuizSource("ai")}
                >
                  <Cpu size={15} />
                  <div className="source-btn-text">
                    <span className="source-btn-name">
                      {language === "fr" ? "Généré par IA" : "AI Generated"}
                    </span>
                    <span className="source-btn-desc">
                      {language === "fr"
                        ? "Questions illimitées"
                        : "Unlimited questions"}
                    </span>
                  </div>
                </button>
              </div>
              <p className="practice-note">
                {quizSource === "exam"
                  ? (language === "fr"
                      ? "Questions originales rédigées à partir de Microsoft Learn — elles ne proviennent pas de l'examen. Chaque réponse renvoie à sa source."
                      : "Original questions written from Microsoft Learn — they don't come from the exam. Each answer links to its source.")
                  : (language === "fr"
                      ? "Questions générées à partir de la documentation Microsoft Fabric indexée."
                      : "Questions generated from the indexed Microsoft Fabric documentation.")}
              </p>
            </div>

            {/* Certification */}
            <div className="setup-section">
              <label className="setup-label">
                {language === "fr" ? "Certification" : "Certification"}
              </label>
              <div className="cert-row">
                {(Object.keys(CERT_CONFIG) as Certification[]).map((cert) => (
                  <button
                    key={cert}
                    className={`cert-btn ${certification === cert ? "active" : ""}`}
                    style={{ "--cert-color": CERT_CONFIG[cert].color } as React.CSSProperties}
                    onClick={() => {
                      setCertification(cert);
                      setSelectedTopic(CERT_CONFIG[cert].topics[0].key);
                      setSelectedExamTopic("all");
                    }}
                  >
                    <GraduationCap size={14} />
                    <div className="cert-btn-text">
                      <span className="cert-btn-name">{cert}</span>
                      <span className="cert-btn-desc">{CERT_CONFIG[cert].subtitle[language]}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Topic selector — different for exam vs AI */}
            {quizSource === "exam" ? (
              <div className="setup-section">
                <label className="setup-label">
                  {language === "fr" ? "Domaine" : "Domain"}
                </label>
                <button
                  className={`topic-btn topic-all ${selectedExamTopic === "all" ? "active" : ""}`}
                  onClick={() => setSelectedExamTopic("all")}
                >
                  <Sparkles size={14} />
                  <span>{language === "fr" ? "Tous les sujets" : "All topics"}</span>
                </button>
                {examTopicGroups.map((group) => (
                  <div key={group.label.en} className="topic-group">
                    <div className="topic-group-header">
                      <span>{group.label[language]}</span>
                      <span className="topic-group-weight">{group.weight}</span>
                    </div>
                    <div className="topic-grid">
                      {group.topics.map((topic) => (
                        <button
                          key={topic.key}
                          className={`topic-btn ${selectedExamTopic === topic.key ? "active" : ""}`}
                          onClick={() => setSelectedExamTopic(topic.key)}
                        >
                          <Target size={14} />
                          <span>{topic.label[language]}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="setup-section">
                <label className="setup-label">
                  {language === "fr" ? "Sujet" : "Topic"}
                </label>
                <div className="topic-grid">
                  {topics.map((topic) => (
                    <button
                      key={topic.key}
                      className={`topic-btn ${selectedTopic === topic.key ? "active" : ""}`}
                      onClick={() => setSelectedTopic(topic.key)}
                    >
                      {topic.icon === "sparkles" && <Sparkles size={14} />}
                      {topic.icon === "database" && <Target size={14} />}
                      {topic.icon === "workflow" && <Zap size={14} />}
                      {topic.icon === "brain" && <Brain size={14} />}
                      {topic.icon === "target" && <Target size={14} />}
                      {topic.icon === "zap" && <Zap size={14} />}
                      <span>{topic.label[language]}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Difficulty — only for AI mode */}
            {quizSource === "ai" && (
              <div className="setup-section">
                <label className="setup-label">
                  {language === "fr" ? "Difficulté" : "Difficulty"}
                </label>
                <div className="difficulty-row">
                  {(Object.keys(DIFFICULTY_CONFIG) as Difficulty[]).map((d) => (
                    <button
                      key={d}
                      className={`difficulty-btn ${difficulty === d ? "active" : ""}`}
                      onClick={() => setDifficulty(d)}
                      style={{ "--diff-color": DIFFICULTY_CONFIG[d].color } as React.CSSProperties}
                    >
                      {DIFFICULTY_CONFIG[d].icon}
                      <span>{DIFFICULTY_CONFIG[d].label[language]}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="setup-section">
              <label className="setup-label">
                {language === "fr" ? "Nombre de questions" : "Number of questions"}
              </label>
              <div className="count-row">
                {(quizSource === "exam" ? [5, 10, 15, 20] : [3, 5, 7, 10]).map((n) => (
                  <button
                    key={n}
                    className={`count-btn ${questionCount === n ? "active" : ""}`}
                    onClick={() => setQuestionCount(n)}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <button className="start-btn" onClick={handleStartQuiz}>
              {quizSource === "exam" ? <BookOpen size={16} /> : <Sparkles size={16} />}
              {quizSource === "exam"
                ? (language === "fr" ? "Lancer l'entraînement" : "Start Practice")
                : (language === "fr" ? "Générer le quiz" : "Generate Quiz")}
            </button>
          </div>
        )}

        {/* Loading */}
        {state === "loading" && (
          <div className="quiz-loading">
            <Loader2 size={40} className="spin" />
            <p>
              {quizSource === "exam"
                ? (language === "fr"
                    ? "Chargement des questions d'entraînement..."
                    : "Loading practice questions...")
                : (language === "fr"
                    ? "Génération des questions à partir de la documentation..."
                    : "Generating questions from documentation...")}
            </p>
          </div>
        )}

        {/* Playing */}
        {state === "playing" && currentQuestion && (
          <div className="quiz-playing">
            {/* Progress bar */}
            <div className="quiz-progress">
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                />
              </div>
              <span className="progress-text">
                {currentIndex + 1} / {questions.length}
              </span>
            </div>

            {/* Question navigator grid */}
            {showQuestionNav && (
              <div className="question-nav-grid">
                {questions.map((_, i) => {
                  const isAnswered = answers[i] !== null;
                  const isCorrect = isAnswered && isAnswerCorrect(answers[i], questions[i]);
                  const isCurrent = i === currentIndex;
                  let navClass = "qnav-btn";
                  if (isCurrent) navClass += " current";
                  if (isAnswered && isCorrect) navClass += " correct";
                  else if (isAnswered && !isCorrect) navClass += " wrong";
                  return (
                    <button
                      key={i}
                      className={navClass}
                      onClick={() => handleGoToQuestion(i)}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Question */}
            <div className="question-card">
              <div className="question-meta">
                {quizSource === "exam" ? (
                  <span className="difficulty-badge exam-badge">
                    <BookOpen size={14} />
                    {language === "fr" ? "Question d'entraînement" : "Practice Question"}
                  </span>
                ) : (
                  <span
                    className="difficulty-badge"
                    style={{ color: DIFFICULTY_CONFIG[difficulty].color }}
                  >
                    {DIFFICULTY_CONFIG[difficulty].icon}
                    {DIFFICULTY_CONFIG[difficulty].label[language]}
                  </span>
                )}
                {currentQuestion.source_hint && (
                  <span className="source-hint">{getTopicLabel(currentQuestion.source_hint, language)}</span>
                )}
              </div>

              <h3 className="question-text">{currentQuestion.question}</h3>

              <div className="options-list">
                {currentQuestion.options.map((option, i) => {
                  const isAnswered = answers[currentIndex] !== null;
                  const multi = isMultiChoice(currentQuestion);
                  const correctIndices = Array.isArray(currentQuestion.correct_index)
                    ? currentQuestion.correct_index
                    : [currentQuestion.correct_index];
                  const isCorrect = correctIndices.includes(i);

                  let isSelected: boolean;
                  if (isAnswered) {
                    const ans = answers[currentIndex];
                    isSelected = Array.isArray(ans) ? ans.includes(i) : ans === i;
                  } else {
                    isSelected = multi ? multiSelections.includes(i) : false;
                  }

                  let optionClass = "option-btn";
                  if (!isAnswered && multi && isSelected) {
                    optionClass += " selected";
                  }
                  if (isAnswered) {
                    if (isCorrect) optionClass += " correct";
                    else if (isSelected && !isCorrect) optionClass += " wrong";
                    else optionClass += " faded";
                  }

                  return (
                    <button
                      key={i}
                      className={optionClass}
                      onClick={() => handleAnswer(i)}
                      disabled={isAnswered}
                    >
                      <span className="option-letter">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="option-text">{option}</span>
                      {!isAnswered && multi && isSelected && <CheckCircle2 size={18} className="text-emerald-400" />}
                      {isAnswered && isCorrect && <CheckCircle2 size={18} />}
                      {isAnswered && isSelected && !isCorrect && <XCircle size={18} />}
                    </button>
                  );
                })}
                {/* Validate button for multi-choice */}
                {isMultiChoice(currentQuestion) && answers[currentIndex] === null && (
                  <button
                    className="validate-multi-btn"
                    onClick={handleValidateMulti}
                    disabled={multiSelections.length === 0}
                  >
                    {language === "fr" ? "Valider" : "Validate"} ({multiSelections.length}/{(currentQuestion.correct_index as number[]).length})
                  </button>
                )}
              </div>

              {/* Explanation */}
              {showExplanation && (
                <div className={`explanation ${isAnswerCorrect(answers[currentIndex], currentQuestion) ? "correct" : "wrong"}`}>
                  <p>
                    <strong>
                      {isAnswerCorrect(answers[currentIndex], currentQuestion)
                        ? (language === "fr" ? "Correct !" : "Correct!")
                        : (language === "fr" ? "Incorrect." : "Incorrect.")}
                    </strong>{" "}
                    {currentQuestion.explanation}
                  </p>
                  {currentQuestion.source_url && (
                    <a
                      className="learn-source"
                      href={currentQuestion.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <BookOpen size={13} />
                      {language === "fr" ? "Source : Microsoft Learn" : "Source: Microsoft Learn"}
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Navigation */}
            <div className="quiz-nav">
              <button
                className="nav-btn"
                onClick={handlePrev}
                disabled={currentIndex === 0}
              >
                <ChevronLeft size={16} />
                {language === "fr" ? "Précédent" : "Previous"}
              </button>
              <button
                className="nav-btn primary"
                onClick={handleNext}
                disabled={answers[currentIndex] === null}
              >
                {currentIndex === questions.length - 1
                  ? (language === "fr" ? "Voir les résultats" : "See Results")
                  : (language === "fr" ? "Suivant" : "Next")}
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Review */}
        {state === "review" && (
          <div className="quiz-review">
            <div className={`score-card ${passed ? "passed" : "failed"}`}>
              <Trophy size={48} />
              <h3 className="score-value">{scorePercent}%</h3>
              <p className="score-detail">
                {score} / {questions.length}{" "}
                {language === "fr" ? "bonnes réponses" : "correct answers"}
              </p>
              <p className="score-verdict">
                {passed
                  ? (language === "fr" ? `Bravo ! Vous êtes sur la bonne voie pour le ${certification} !` : `Great job! You're on track for the ${certification}!`)
                  : (language === "fr" ? `Continuez à réviser. Le seuil ${certification} est de 70%.` : `Keep studying. The ${certification} passing score is 70%.`)}
              </p>
            </div>

            {/* Question review */}
            <div className="review-list">
              {questions.map((q, i) => {
                const isCorrect = isAnswerCorrect(answers[i], q);
                return (
                  <div key={i} className={`review-item ${isCorrect ? "correct" : "wrong"}`}>
                    <div className="review-header">
                      <span className="review-icon">
                        {isCorrect ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                      </span>
                      <span className="review-number">Q{i + 1}</span>
                    </div>
                    <p className="review-question">{q.question}</p>
                    {!isCorrect && (
                      <p className="review-correction">
                        <strong>{language === "fr" ? "Réponse :" : "Answer:"}</strong>{" "}
                        {Array.isArray(q.correct_index)
                          ? q.correct_index.map(idx => q.options[idx]).join(", ")
                          : q.options[q.correct_index]}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="review-actions">
              <button className="nav-btn" onClick={handleReset}>
                <RotateCcw size={16} />
                {language === "fr" ? "Nouveau Quiz" : "New Quiz"}
              </button>
              <button className="nav-btn primary" onClick={handleReset}>
                {language === "fr" ? "Choisir un quiz" : "Back to Selection"}
              </button>
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .quiz-overlay {
          position: fixed;
          inset: 0;
          z-index: 100;
          background: rgba(0, 0, 0, 0.6);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          animation: fadeIn 0.3s var(--ease-out-expo) both;
        }
        .quiz-modal {
          width: 100%;
          max-width: 680px;
          max-height: 90vh;
          background: var(--bg-secondary);
          border: 1px solid var(--border);
          border-radius: 8px;
          overflow-y: auto;
          animation: slideInUp 0.35s var(--ease-out-expo) both;
        }

        /* Header */
        .quiz-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          padding: 24px 24px 16px;
          border-bottom: 1px solid var(--border);
        }
        .quiz-header-left {
          display: flex;
          gap: 12px;
          color: var(--accent);
        }
        .quiz-header-left h2 {
          font-size: 1.15rem;
          font-weight: 700;
          color: var(--text-primary);
        }
        .quiz-subtitle {
          font-size: 0.78rem;
          color: var(--text-secondary);
          margin-top: 2px;
        }
        .quiz-header-right {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .stats-toggle {
          display: flex;
          align-items: center;
          gap: 5px;
          padding: 6px 12px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 4px;
          color: var(--text-secondary);
          font-size: 0.75rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }
        .stats-toggle:hover,
        .stats-toggle.active {
          border-color: var(--accent);
          color: var(--accent);
          background: var(--accent-dim);
        }
        .quiz-close {
          background: none;
          border: 1px solid transparent;
          color: var(--text-secondary);
          cursor: pointer;
          padding: 6px;
          border-radius: 4px;
          transition: all 0.2s;
        }
        .quiz-close:hover {
          border-color: var(--border);
          color: var(--text-primary);
          background: var(--bg-tertiary);
        }

        /* Stats panel */
        .quiz-stats {
          padding: 24px;
        }
        .stats-overview {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 10px;
          margin-bottom: 24px;
        }
        .stat-card {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 14px 8px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 6px;
        }
        .stat-value {
          font-size: 1.3rem;
          font-weight: 800;
          color: var(--accent);
        }
        .stat-label {
          font-size: 0.65rem;
          color: var(--text-secondary);
          text-align: center;
          margin-top: 4px;
        }
        .topic-progress,
        .recent-scores {
          margin-bottom: 20px;
        }
        .progress-title {
          font-size: 0.72rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.6px;
          color: var(--text-secondary);
          margin-bottom: 10px;
        }
        .topic-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 6px 0;
        }
        .topic-name {
          font-size: 0.78rem;
          color: var(--text-primary);
          width: 140px;
          min-width: 140px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .topic-bar-bg {
          flex: 1;
          height: 8px;
          background: var(--bg-tertiary);
          border-radius: 4px;
          overflow: hidden;
        }
        .topic-bar-fill {
          height: 100%;
          border-radius: 4px;
          transition: width 0.6s var(--ease-out-expo);
        }
        .topic-percent {
          font-size: 0.75rem;
          font-weight: 700;
          color: var(--text-primary);
          min-width: 35px;
          text-align: right;
        }
        .topic-best {
          font-size: 0.65rem;
          color: var(--text-secondary);
          min-width: 65px;
          text-align: right;
        }
        .recent-row {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          background: var(--bg-tertiary);
          border-radius: 4px;
          margin-bottom: 4px;
          border-left: 3px solid transparent;
        }
        .recent-row.passed {
          border-left-color: var(--success);
        }
        .recent-row.failed {
          border-left-color: var(--error);
        }
        .recent-icon {
          display: flex;
        }
        .recent-row.passed .recent-icon { color: var(--success); }
        .recent-row.failed .recent-icon { color: var(--error); }
        .recent-topic {
          flex: 1;
          font-size: 0.78rem;
          text-transform: capitalize;
          color: var(--text-primary);
        }
        .recent-score {
          font-size: 0.8rem;
          font-weight: 700;
          color: var(--text-primary);
        }
        .recent-date {
          font-size: 0.68rem;
          color: var(--text-secondary);
        }
        .stats-empty {
          text-align: center;
          color: var(--text-secondary);
          font-size: 0.85rem;
          padding: 40px 20px;
        }

        /* Error */
        .quiz-error {
          margin: 16px 24px 0;
          padding: 12px 16px;
          background: color-mix(in srgb, var(--error) 10%, transparent);
          border: 1px solid color-mix(in srgb, var(--error) 30%, transparent);
          border-radius: 6px;
          color: var(--error);
          font-size: 0.82rem;
          line-height: 1.5;
          animation: fadeIn 0.3s var(--ease-out-expo) both;
        }

        /* Source toggle (Exam / AI) */
        .source-row {
          display: flex;
          gap: 8px;
        }
        .source-btn {
          flex: 1;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 14px;
          background: var(--bg-tertiary);
          border: 1.5px solid var(--border);
          border-radius: 6px;
          color: var(--text-primary);
          cursor: pointer;
          text-align: left;
          transition: all 0.2s var(--ease-out-expo);
        }
        .source-btn:hover {
          border-color: var(--text-secondary);
          background: rgba(0, 0, 0, 0.15);
        }
        .source-btn.active.exam {
          border-color: var(--accent);
          background: rgba(var(--accent-rgb), 0.1);
          box-shadow: 0 0 0 1px var(--accent);
        }
        .source-btn.active.exam svg {
          color: var(--accent);
        }
        .source-btn.active.ai {
          border-color: var(--info);
          background: rgba(var(--info-rgb), 0.1);
          box-shadow: 0 0 0 1px var(--info);
        }
        .source-btn.active.ai svg {
          color: var(--info);
        }
        .source-btn-text {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .source-btn-name {
          font-size: 0.88rem;
          font-weight: 700;
        }
        .source-btn-desc {
          font-size: 0.68rem;
          color: var(--text-secondary);
          line-height: 1.3;
        }
        .exam-badge {
          color: var(--accent) !important;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        /* Certification selector */
        .cert-row {
          display: flex;
          gap: 8px;
        }
        .cert-btn {
          flex: 1;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 14px;
          background: var(--bg-tertiary);
          border: 1.5px solid var(--border);
          border-radius: 6px;
          color: var(--text-primary);
          cursor: pointer;
          text-align: left;
          transition: all 0.2s var(--ease-out-expo);
        }
        .cert-btn:hover {
          border-color: var(--cert-color);
          background: rgba(0, 0, 0, 0.15);
        }
        .cert-btn.active {
          border-color: var(--cert-color);
          background: color-mix(in srgb, var(--cert-color) 10%, transparent);
          box-shadow: 0 0 0 1px var(--cert-color);
        }
        .cert-btn.active .cert-btn-name {
          color: var(--cert-color);
        }
        .cert-btn-text {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .cert-btn-name {
          font-size: 0.9rem;
          font-weight: 700;
          letter-spacing: 0.3px;
        }
        .cert-btn-desc {
          font-size: 0.68rem;
          color: var(--text-secondary);
          line-height: 1.3;
        }

        /* Setup */
        .quiz-setup {
          padding: 24px;
        }
        .setup-section {
          margin-bottom: 24px;
        }
        .setup-label {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.8px;
          margin-bottom: 10px;
          display: block;
        }
        .topic-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }
        .topic-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 14px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 4px;
          color: var(--text-primary);
          font-size: 0.82rem;
          cursor: pointer;
          text-align: left;
          transition: all 0.2s var(--ease-out-expo);
        }
        .topic-btn:hover {
          border-color: var(--accent);
          background: var(--accent-dim);
        }
        .topic-btn.active {
          border-color: var(--accent);
          background: var(--accent-dim);
          color: var(--accent);
          font-weight: 600;
        }
        .topic-all {
          width: 100%;
          margin-bottom: 14px;
        }
        .topic-group {
          margin-bottom: 14px;
        }
        .topic-group:last-child {
          margin-bottom: 0;
        }
        .topic-group-header {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 12px;
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--text-primary);
          margin-bottom: 8px;
          padding-left: 2px;
        }
        .topic-group-weight {
          font-size: 0.7rem;
          font-weight: 500;
          color: var(--text-secondary);
          white-space: nowrap;
        }
        .difficulty-row {
          display: flex;
          gap: 8px;
        }
        .difficulty-btn {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 10px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 4px;
          color: var(--text-primary);
          font-size: 0.82rem;
          cursor: pointer;
          transition: all 0.2s var(--ease-out-expo);
        }
        .difficulty-btn:hover,
        .difficulty-btn.active {
          border-color: var(--diff-color);
          color: var(--diff-color);
          background: rgba(0, 0, 0, 0.2);
        }
        .difficulty-btn.active {
          font-weight: 600;
        }
        .count-row {
          display: flex;
          gap: 8px;
        }
        .count-btn {
          width: 48px;
          height: 40px;
          border-radius: 4px;
          border: 1px solid var(--border);
          background: var(--bg-tertiary);
          color: var(--text-primary);
          font-size: 0.9rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }
        .count-btn:hover,
        .count-btn.active {
          border-color: var(--accent);
          color: var(--accent);
          background: var(--accent-dim);
        }
        .start-btn {
          width: 100%;
          padding: 14px;
          background: var(--accent-gradient);
          color: white;
          border: none;
          border-radius: 6px;
          font-size: 1rem;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: transform 0.2s var(--ease-spring), box-shadow 0.2s;
        }
        .start-btn:hover {
          transform: scale(1.02);
          box-shadow: var(--accent-glow);
        }

        /* Loading */
        .quiz-loading {
          padding: 80px 24px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          color: var(--text-secondary);
          font-size: 0.9rem;
        }
        .quiz-loading :global(.spin) {
          color: var(--accent);
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        /* Playing */
        .quiz-playing {
          padding: 24px;
        }
        .quiz-progress {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 20px;
        }
        .progress-bar {
          flex: 1;
          height: 6px;
          background: var(--bg-tertiary);
          border-radius: 4px;
          overflow: hidden;
        }
        .progress-fill {
          height: 100%;
          background: var(--accent-gradient);
          border-radius: 4px;
          transition: width 0.4s var(--ease-out-expo);
        }
        .progress-text {
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--text-secondary);
          white-space: nowrap;
        }

        /* Question navigator grid */
        .question-nav-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-bottom: 16px;
          padding: 14px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 6px;
          animation: fadeIn 0.2s var(--ease-out-expo) both;
        }
        .qnav-btn {
          width: 36px;
          height: 36px;
          border-radius: 4px;
          border: 1.5px solid var(--border);
          background: var(--bg-secondary);
          color: var(--text-secondary);
          font-size: 0.78rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .qnav-btn:hover {
          border-color: var(--accent);
          color: var(--accent);
          background: var(--accent-dim);
        }
        .qnav-btn.current {
          border-color: var(--accent);
          background: var(--accent-dim);
          color: var(--accent);
          box-shadow: 0 0 0 2px var(--accent);
        }
        .qnav-btn.correct {
          border-color: var(--success);
          background: color-mix(in srgb, var(--success) 15%, transparent);
          color: var(--success);
        }
        .qnav-btn.wrong {
          border-color: var(--error);
          background: color-mix(in srgb, var(--error) 15%, transparent);
          color: var(--error);
        }
        .qnav-btn.current.correct {
          box-shadow: 0 0 0 2px var(--success);
        }
        .qnav-btn.current.wrong {
          box-shadow: 0 0 0 2px var(--error);
        }

        .question-card {
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 20px;
        }
        .question-meta {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 12px;
        }
        .difficulty-badge {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 0.72rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .source-hint {
          font-size: 0.7rem;
          color: var(--text-secondary);
          padding: 2px 8px;
          background: var(--bg-secondary);
          border-radius: 4px;
        }
        .question-text {
          font-size: 1rem;
          font-weight: 600;
          line-height: 1.5;
          margin-bottom: 16px;
          color: var(--text-primary);
        }
        .options-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .option-btn {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          background: var(--bg-secondary);
          border: 1.5px solid var(--border);
          border-radius: 6px;
          color: var(--text-primary);
          font-size: 0.9rem;
          cursor: pointer;
          text-align: left;
          transition: all 0.2s var(--ease-out-expo);
        }
        .option-btn:hover:not(:disabled) {
          border-color: var(--accent);
          background: var(--accent-dim);
          transform: translateX(4px);
        }
        .option-btn.correct {
          border-color: var(--success);
          background: color-mix(in srgb, var(--success) 10%, transparent);
          color: var(--success);
        }
        .option-btn.wrong {
          border-color: var(--error);
          background: color-mix(in srgb, var(--error) 10%, transparent);
          color: var(--error);
        }
        .option-btn.selected {
          border-color: var(--accent);
          background: rgba(var(--accent-rgb), 0.1);
        }
        .option-btn.faded {
          opacity: 0.4;
        }
        .option-btn:disabled {
          cursor: default;
        }
        .validate-multi-btn {
          margin-top: 12px;
          padding: 10px 24px;
          border-radius: 4px;
          border: none;
          background: var(--accent);
          color: white;
          font-weight: 600;
          font-size: 0.95rem;
          cursor: pointer;
          transition: opacity 0.2s;
          width: 100%;
        }
        .validate-multi-btn:hover:not(:disabled) {
          opacity: 0.9;
        }
        .validate-multi-btn:disabled {
          opacity: 0.4;
          cursor: default;
        }
        .option-letter {
          width: 28px;
          height: 28px;
          min-width: 28px;
          border-radius: 4px;
          background: var(--bg-tertiary);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 0.8rem;
        }
        .option-btn.correct .option-letter {
          background: var(--success);
          color: white;
        }
        .option-btn.wrong .option-letter {
          background: var(--error);
          color: white;
        }
        .option-text {
          flex: 1;
          line-height: 1.4;
        }

        .explanation {
          margin-top: 12px;
          padding: 14px;
          border-radius: 6px;
          font-size: 0.85rem;
          line-height: 1.5;
          animation: fadeIn 0.3s var(--ease-out-expo) both;
        }
        .explanation.correct {
          background: color-mix(in srgb, var(--success) 8%, transparent);
          border: 1px solid color-mix(in srgb, var(--success) 20%, transparent);
          color: var(--text-primary);
        }
        .explanation.correct strong {
          color: var(--success);
        }
        .explanation.wrong {
          background: color-mix(in srgb, var(--error) 8%, transparent);
          border: 1px solid color-mix(in srgb, var(--error) 20%, transparent);
          color: var(--text-primary);
        }
        .explanation.wrong strong {
          color: var(--error);
        }
        .learn-source {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin-top: 10px;
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--accent);
          text-decoration: none;
        }
        .learn-source:hover {
          text-decoration: underline;
        }
        .practice-note {
          margin-top: 8px;
          font-size: 0.72rem;
          line-height: 1.4;
          color: var(--text-secondary);
        }

        /* Navigation */
        .quiz-nav {
          display: flex;
          justify-content: space-between;
          margin-top: 20px;
          gap: 12px;
        }
        .nav-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 10px 18px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 4px;
          color: var(--text-primary);
          font-size: 0.85rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s var(--ease-out-expo);
        }
        .nav-btn:hover:not(:disabled) {
          border-color: var(--accent);
          background: var(--accent-dim);
        }
        .nav-btn:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }
        .nav-btn.primary {
          background: var(--accent-gradient);
          color: white;
          border: none;
        }
        .nav-btn.primary:hover:not(:disabled) {
          transform: scale(1.02);
          box-shadow: var(--accent-glow);
        }

        /* Review */
        .quiz-review {
          padding: 24px;
        }
        .score-card {
          text-align: center;
          padding: 32px 24px;
          background: var(--bg-tertiary);
          border-radius: 8px;
          margin-bottom: 24px;
          border: 2px solid transparent;
        }
        .score-card.passed {
          border-color: color-mix(in srgb, var(--success) 30%, transparent);
          color: var(--success);
        }
        .score-card.failed {
          border-color: color-mix(in srgb, var(--error) 20%, transparent);
          color: var(--error);
        }
        .score-value {
          font-size: 3rem;
          font-weight: 800;
          margin: 8px 0;
        }
        .score-detail {
          font-size: 0.9rem;
          color: var(--text-secondary);
          margin-bottom: 8px;
        }
        .score-verdict {
          font-size: 0.85rem;
          color: var(--text-primary);
          font-weight: 500;
        }

        .review-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-bottom: 20px;
          max-height: 300px;
          overflow-y: auto;
        }
        .review-item {
          padding: 12px 16px;
          background: var(--bg-tertiary);
          border-radius: 6px;
          border-left: 3px solid transparent;
        }
        .review-item.correct {
          border-left-color: var(--success);
        }
        .review-item.wrong {
          border-left-color: var(--error);
        }
        .review-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 4px;
        }
        .review-icon {
          display: flex;
        }
        .review-item.correct .review-icon {
          color: var(--success);
        }
        .review-item.wrong .review-icon {
          color: var(--error);
        }
        .review-number {
          font-size: 0.72rem;
          font-weight: 700;
          color: var(--text-secondary);
        }
        .review-question {
          font-size: 0.82rem;
          color: var(--text-primary);
          line-height: 1.4;
        }
        .review-correction {
          font-size: 0.78rem;
          color: var(--text-secondary);
          margin-top: 4px;
        }
        .review-correction strong {
          color: var(--success);
        }

        .review-actions {
          display: flex;
          gap: 12px;
          justify-content: center;
        }

        @media (max-width: 600px) {
          .quiz-modal {
            max-height: 100vh;
            border-radius: 0;
          }
          .topic-grid {
            grid-template-columns: 1fr;
          }
          .difficulty-row {
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  );
}
