"use client";

import { Check, Copy } from "lucide-react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { useCopy } from "@/hooks/useCopy";
import { useLanguage } from "@/lib/i18n";

// Code keeps a dark sheet in both themes, like most editors and docs sites.
const theme = {
  ...oneDark,
  'pre[class*="language-"]': {
    ...oneDark['pre[class*="language-"]'],
    background: "transparent",
    margin: 0,
    padding: "14px 16px",
    borderRadius: 0,
    fontSize: "13px",
    lineHeight: "1.6",
  },
  'code[class*="language-"]': {
    ...oneDark['code[class*="language-"]'],
    background: "none",
    fontSize: "13px",
    fontFamily: "var(--font-mono)",
  },
};

export function CodeBlock({ language, children }: { language: string; children: string }) {
  const { copied, copy } = useCopy();
  const { t } = useLanguage();
  const code = children.trim();

  return (
    <div className="my-4 overflow-hidden rounded-lg border border-line bg-[#1b1b1b]">
      <div className="flex items-center justify-between border-b border-white/10 py-1 pr-1.5 pl-3.5">
        <span className="font-mono text-[11px] tracking-wide text-[#adadad] uppercase">{language || "code"}</span>
        <button
          onClick={() => copy(code)}
          title={t("code.copy")}
          className="inline-flex h-7 items-center gap-1.5 rounded px-2 text-xs text-[#adadad] transition-colors hover:bg-white/10 hover:text-white"
        >
          {copied ? <Check size={13} className="text-[#54b054]" /> : <Copy size={13} />}
          {t(copied ? "common.copied" : "common.copy")}
        </button>
      </div>
      <SyntaxHighlighter
        style={theme}
        language={language || "text"}
        PreTag="div"
        showLineNumbers={code.split("\n").length > 3}
        lineNumberStyle={{ color: "#6b6b6b", fontSize: "12px", minWidth: "2.5em", paddingRight: "1em" }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}
