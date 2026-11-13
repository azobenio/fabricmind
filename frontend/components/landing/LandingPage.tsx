"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BookOpenCheck,
  Download,
  Filter,
  GraduationCap,
  MessageSquareQuote,
  PencilRuler,
  Sparkles,
  UserRoundCheck,
  type LucideIcon,
} from "lucide-react";
import { ensureServerAwake } from "@/lib/api";
import { useLanguage, type TranslationKey } from "@/lib/i18n";
import { AUTHOR_URL, FEEDBACK_URL } from "@/lib/links";
import { Constellation } from "@/components/brand/Constellation";
import { LogoMark } from "@/components/brand/LogoMark";
import { SUGGESTIONS } from "@/components/chat/Welcome";
import { LanguageToggle, ThemeToggle } from "@/components/shell/Toggles";
import { buttonClass } from "@/components/ui/Button";

const askUrl = (question: string) => `/chat?q=${encodeURIComponent(question)}`;

const STEPS: { title: TranslationKey; desc: TranslationKey }[] = [
  { title: "landing.how.1.title", desc: "landing.how.1.desc" },
  { title: "landing.how.2.title", desc: "landing.how.2.desc" },
  { title: "landing.how.3.title", desc: "landing.how.3.desc" },
];

const FEATURES: { icon: LucideIcon; title: TranslationKey; desc: TranslationKey }[] = [
  { icon: MessageSquareQuote, title: "landing.feature.cited.title", desc: "landing.feature.cited.desc" },
  { icon: PencilRuler, title: "landing.feature.diagrams.title", desc: "landing.feature.diagrams.desc" },
  { icon: BookOpenCheck, title: "landing.feature.quiz.title", desc: "landing.feature.quiz.desc" },
  { icon: Filter, title: "landing.feature.topics.title", desc: "landing.feature.topics.desc" },
  { icon: UserRoundCheck, title: "landing.feature.private.title", desc: "landing.feature.private.desc" },
  { icon: Download, title: "landing.feature.install.title", desc: "landing.feature.install.desc" },
];

// Illustrative sources for the example answer; both are real Microsoft Learn pages.
const DEMO_SOURCES = [
  { title: "OneLake, the OneDrive for data", url: "https://learn.microsoft.com/fabric/onelake/onelake-overview", score: 96 },
  { title: "OneLake shortcuts", url: "https://learn.microsoft.com/fabric/onelake/onelake-shortcuts", score: 91 },
];

const citeClass =
  "mx-0.5 inline-flex h-[18px] min-w-[18px] -translate-y-px items-center justify-center rounded-full bg-brand/15 px-1 align-middle text-[11px] font-semibold text-brand";

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-center text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{children}</h2>;
}

/** Public home page: what FabricMind is, with a question box that opens the chat. */
export function LandingPage({ practiceQuestionCount }: { practiceQuestionCount: number }) {
  const { t } = useLanguage();
  const router = useRouter();
  const [question, setQuestion] = useState("");

  // The API sleeps when idle: start waking it while the visitor reads.
  useEffect(() => {
    ensureServerAwake();
  }, []);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    router.push(question.trim() ? askUrl(question.trim()) : "/chat");
  }

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line-soft bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-[17px] font-semibold">
            <LogoMark size={26} />
            FabricMind
          </Link>
          <nav className="ml-8 hidden items-center gap-7 text-sm text-muted md:flex">
            <a href="#how" className="transition-colors hover:text-fg">{t("landing.nav.how")}</a>
            <a href="#features" className="transition-colors hover:text-fg">{t("landing.nav.features")}</a>
            <a href="#quiz" className="transition-colors hover:text-fg">{t("landing.nav.quiz")}</a>
          </nav>
          <div className="ml-auto flex items-center gap-0.5">
            <LanguageToggle />
            <ThemeToggle />
            <Link href="/chat" className={buttonClass("primary", "md", "ml-2 max-sm:h-9 max-sm:px-3 max-sm:text-[13px]")}>
              {t("landing.open")}
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* ── Hero ── */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_55%_60%_at_50%_0%,color-mix(in_srgb,var(--brand)_16%,transparent),transparent)]" />
          <Constellation className="h-[620px] [mask-image:linear-gradient(to_bottom,black_35%,transparent)] opacity-60" />

          <div className="relative mx-auto max-w-4xl px-4 pt-16 pb-12 text-center sm:px-6 sm:pt-24">
            <p className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-[13px] font-medium text-brand">
              <Sparkles size={14} />
              {t("landing.eyebrow")}
            </p>
            <h1 className="mt-6 text-4xl font-semibold tracking-tight text-balance sm:text-6xl sm:leading-[1.06]">
              {t("landing.title.a")}{" "}
              <span className="bg-linear-to-r from-brand to-brand-soft bg-clip-text text-transparent">
                {t("landing.title.b")}
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-[17px] leading-relaxed text-pretty text-muted sm:text-lg">
              {t("landing.subtitle")}
            </p>

            <form
              onSubmit={submit}
              className="mx-auto mt-9 flex max-w-2xl items-center gap-2 rounded-xl border border-line bg-surface p-2 pl-4 shadow-elevated transition-colors focus-within:border-brand/70"
            >
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={t("chat.placeholder")}
                aria-label={t("chat.placeholder")}
                className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-faint"
              />
              <button type="submit" className={buttonClass("primary", "md", "max-sm:w-10 max-sm:px-0")}>
                <span className="max-sm:hidden">{t("landing.ask")}</span>
                <ArrowUp size={17} strokeWidth={2.5} className="sm:hidden" />
                <ArrowRight size={16} className="max-sm:hidden" />
              </button>
            </form>

            <div className="mx-auto mt-5 flex max-w-3xl flex-wrap items-center justify-center gap-2 text-[13px]">
              <span className="text-faint">{t("landing.examples")}</span>
              {SUGGESTIONS.slice(0, 3).map(({ key }) => (
                <Link
                  key={key}
                  href={askUrl(t(key))}
                  className="rounded-full border border-line-soft bg-surface/70 px-3 py-1 text-fg-soft transition-colors hover:border-brand/60 hover:text-fg"
                >
                  {t(key)}
                </Link>
              ))}
            </div>
          </div>

          {/* ── Example answer ── */}
          <div className="relative mx-auto max-w-3xl px-4 pb-16 sm:px-6">
            <div className="rounded-xl border border-line bg-surface/90 p-5 text-left shadow-elevated backdrop-blur-sm sm:p-6">
              <p className="mb-4 text-[11px] font-semibold tracking-wide text-faint uppercase">{t("landing.demo.label")}</p>
              <div className="flex justify-end">
                <p className="rounded-2xl rounded-br-md border border-brand/20 bg-brand/15 px-4 py-2 text-[15px]">
                  {t("landing.demo.question")}
                </p>
              </div>
              <div className="mt-5 mb-2 flex items-center gap-2">
                <span className="grid size-6 place-items-center rounded-md border border-line-soft bg-canvas">
                  <LogoMark size={14} />
                </span>
                <span className="text-[13px] font-semibold">FabricMind</span>
              </div>
              <p className="text-[15px] leading-relaxed sm:pl-8">
                {t("landing.demo.answer.a")}
                <span className={citeClass}>1</span>. {t("landing.demo.answer.b")}
                <span className={citeClass}>2</span>.
              </p>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2 sm:pl-8">
                {DEMO_SOURCES.map((source, i) => (
                  <li key={source.url}>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center gap-2.5 rounded-lg border border-line-soft bg-canvas px-3 py-2.5 transition-colors hover:border-line-strong"
                    >
                      <span className="grid size-[18px] shrink-0 place-items-center rounded-full bg-brand/15 text-[11px] font-semibold text-brand">
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold group-hover:text-brand">{source.title}</span>
                      <span className="shrink-0 text-[11px] text-faint tabular-nums">{source.score}%</span>
                      <ArrowUpRight size={13} className="shrink-0 text-faint" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ── Key figures ── */}
        <section className="border-y border-line-soft bg-sidebar">
          <dl className="mx-auto grid max-w-4xl grid-cols-3 divide-x divide-line-soft px-4 py-8 text-center sm:px-6">
            {[
              { value: "250+", label: t("landing.stat.docs") },
              { value: practiceQuestionCount, label: t("landing.stat.questions") },
              { value: "FR · EN", label: t("landing.stat.languages") },
            ].map((stat) => (
              <div key={stat.label} className="px-2">
                <dt className="sr-only">{stat.label}</dt>
                <dd className="text-2xl font-semibold tracking-tight text-brand sm:text-3xl">{stat.value}</dd>
                <dd className="mt-1 text-xs text-pretty text-muted sm:text-sm">{stat.label}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ── How it works ── */}
        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
          <SectionTitle>{t("landing.how.title")}</SectionTitle>
          <ol className="mt-12 grid gap-4 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="rounded-xl border border-line-soft bg-surface p-6">
                <span className="grid size-9 place-items-center rounded-full bg-brand-strong text-sm font-semibold text-white">{i + 1}</span>
                <h3 className="mt-4 text-[17px] font-semibold">{t(step.title)}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{t(step.desc)}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ── Features ── */}
        <section id="features" className="scroll-mt-20 border-y border-line-soft bg-sidebar">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <SectionTitle>{t("landing.features.title")}</SectionTitle>
            <ul className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, desc }) => (
                <li key={title} className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand/12 text-brand">
                    <Icon size={19} />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold">{t(title)}</h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{t(desc, { count: practiceQuestionCount })}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Certification quiz ── */}
        <section id="quiz" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
          <div className="grid items-center gap-8 rounded-2xl border border-line-soft bg-surface p-7 sm:p-10 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">{t("landing.quiz.title")}</h2>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">{t("landing.quiz.desc")}</p>
              <Link href="/quiz" className={buttonClass("primary", "lg", "mt-6")}>
                <GraduationCap size={18} />
                {t("landing.quiz.cta")}
              </Link>
            </div>
            <div className="grid gap-3">
              {(["DP-600", "DP-700"] as const).map((certification) => (
                <Link
                  key={certification}
                  href={`/quiz?cert=${certification}`}
                  className="group flex items-center gap-4 rounded-xl border border-line-soft bg-canvas p-4 transition-colors hover:border-brand/60"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand/12 text-brand">
                    <GraduationCap size={19} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-semibold">{certification}</span>
                    <span className="block truncate text-[13px] text-muted">
                      {certification === "DP-600" ? "Fabric Analytics Engineer Associate" : "Fabric Data Engineer Associate"}
                    </span>
                  </span>
                  <ArrowRight size={17} className="shrink-0 text-faint transition-colors group-hover:text-brand" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ── Closing call to action ── */}
        <section className="relative overflow-hidden border-t border-line-soft">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_50%_90%_at_50%_100%,color-mix(in_srgb,var(--brand)_14%,transparent),transparent)]" />
          <div className="relative mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
            <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{t("landing.final.title")}</h2>
            <p className="mt-3 text-[17px] text-muted">{t("landing.final.desc")}</p>
            <Link href="/chat" className={buttonClass("primary", "lg", "mt-7")}>
              {t("landing.open")}
              <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line-soft bg-sidebar">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 text-[13px] text-muted sm:px-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xl">
            <p className="flex items-center gap-2 text-sm font-semibold text-fg">
              <LogoMark size={18} />
              FabricMind
            </p>
            <p className="mt-2 leading-relaxed text-faint">{t("landing.footer.disclaimer")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/chat" className="hover:text-fg">Chat</Link>
            <Link href="/quiz" className="hover:text-fg">{t("landing.nav.quiz")}</Link>
            <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" className="hover:text-fg">
              {t("nav.feedback")}
            </a>
            <span>
              {t("landing.footer.madeBy")}{" "}
              <a href={AUTHOR_URL} target="_blank" rel="noopener" className="font-medium text-fg-soft hover:text-brand">
                Jean Marie Sadio
              </a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
