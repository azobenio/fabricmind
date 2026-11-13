"use client";

import { memo, useMemo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Loader2 } from "lucide-react";
import type { Source } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { MermaidDiagram } from "@/components/diagram/MermaidDiagram";
import { CodeBlock } from "./CodeBlock";

// "[Source 1]", "[Source 1, Source 2]", "[Sources 1 and 3]", "[Source 1 et 2]"
const CITATION_MARKER = /\[\s*Sources?\s+\d+(?:\s*(?:,|and|et|&)\s*(?:Sources?\s+)?\d+)*\s*\]/gi;
const CODE_FENCE = /(```[\s\S]*?(?:```|$))/;
const CITATION_HREF = /^#cite-(\d+)$/;

/** Rewrite the model's source markers as links that the renderer turns into citation chips. */
export function linkCitations(markdown: string): string {
  return markdown
    .split(CODE_FENCE)
    .map((part, i) =>
      i % 2 === 1
        ? part // inside a code fence
        : part.replace(CITATION_MARKER, (marker) =>
            (marker.match(/\d+/g) ?? []).map((n) => `[${n}](#cite-${n})`).join("")
          )
    )
    .join("");
}

const chipClass =
  "cite mx-0.5 inline-flex h-[18px] min-w-[18px] -translate-y-px items-center justify-center rounded-full bg-brand/15 px-1 align-middle text-[11px] leading-none font-semibold text-brand no-underline transition-colors";

function Citation({ index, source }: { index: number; source?: Source }) {
  if (!source) return <span className={chipClass}>{index}</span>;
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      title={source.heading ? `${source.title} › ${source.heading}` : source.title}
      className={`${chipClass} hover:bg-brand-strong hover:text-white`}
    >
      {index}
    </a>
  );
}

function DiagramPending() {
  const { t } = useLanguage();
  return (
    <div className="my-4 flex items-center gap-2.5 rounded-lg border border-dashed border-line px-4 py-5 text-[13px] text-muted">
      <Loader2 size={15} className="animate-spin text-brand" />
      {t("chat.diagramPending")}
    </div>
  );
}

interface MarkdownProps {
  content: string;
  sources?: Source[];
  /** While the answer is still arriving, diagrams wait instead of re-rendering on every token. */
  streaming?: boolean;
}

export const Markdown = memo(function Markdown({ content, sources, streaming }: MarkdownProps) {
  const components = useMemo<Components>(
    () => ({
      a({ href, children }) {
        const citation = CITATION_HREF.exec(href ?? "");
        if (citation) {
          const index = Number(citation[1]);
          return <Citation index={index} source={sources?.[index - 1]} />;
        }
        return (
          <a href={href} target="_blank" rel="noopener noreferrer">
            {children}
          </a>
        );
      },
      // Code blocks bring their own frame.
      pre: ({ children }) => <>{children}</>,
      code({ className, children }) {
        const text = String(children).replace(/\n$/, "");
        const language = /language-(\w+)/.exec(className ?? "")?.[1];
        if (language === "mermaid") return streaming ? <DiagramPending /> : <MermaidDiagram chart={text} />;
        if (language || text.includes("\n")) return <CodeBlock language={language ?? ""}>{text}</CodeBlock>;
        return <code className="inline-code">{children}</code>;
      },
      table: ({ children }) => (
        <div className="table-wrap">
          <table>{children}</table>
        </div>
      ),
    }),
    [sources, streaming]
  );

  const markdown = useMemo(() => linkCitations(content), [content]);

  return (
    <div className="prose-fm">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
});
