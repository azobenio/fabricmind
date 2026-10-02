"use client";

import { useState, useCallback } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Copy, Check } from "lucide-react";

interface Props {
  language: string;
  children: string;
}

export function CodeBlock({ language, children }: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(children);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const textarea = document.createElement("textarea");
      textarea.value = children;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [children]);

  // Custom theme extending oneDark to match FabricMind colors
  const customStyle = {
    ...oneDark,
    'pre[class*="language-"]': {
      ...oneDark['pre[class*="language-"]'],
      background: "var(--bg-tertiary)",
      margin: 0,
      padding: "14px",
      borderRadius: 0,
      fontSize: "0.85rem",
      lineHeight: "1.6",
    },
    'code[class*="language-"]': {
      ...oneDark['code[class*="language-"]'],
      background: "none",
      fontSize: "0.85rem",
    },
  };

  return (
    <div className="code-block">
      <div className="code-header">
        <span className="code-lang">{language || "code"}</span>
        <button
          className={`code-copy-btn ${copied ? "copied" : ""}`}
          onClick={handleCopy}
          title={copied ? "Copied!" : "Copy code"}
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <SyntaxHighlighter
        style={customStyle}
        language={language || "text"}
        PreTag="div"
        showLineNumbers={children.split("\n").length > 3}
        lineNumberStyle={{
          color: "var(--text-secondary)",
          opacity: 0.4,
          fontSize: "0.75rem",
          minWidth: "2.5em",
          paddingRight: "1em",
        }}
      >
        {children.trim()}
      </SyntaxHighlighter>

      <style jsx>{`
        .code-block {
          margin: 10px 0;
          border: 1px solid var(--border);
          border-radius: 10px;
          overflow: hidden;
          transition: border-color 0.2s;
        }
        .code-block:hover {
          border-color: rgba(var(--accent-rgb), 0.3);
        }
        .code-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 6px 12px;
          background: rgba(0, 0, 0, 0.3);
          border-bottom: 1px solid var(--border);
        }
        .code-lang {
          font-size: 0.7rem;
          font-weight: 600;
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .code-copy-btn {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 3px 8px;
          background: transparent;
          border: 1px solid transparent;
          border-radius: 5px;
          color: var(--text-secondary);
          font-size: 0.68rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        }
        .code-copy-btn:hover {
          border-color: var(--border);
          color: var(--accent);
          background: var(--accent-dim);
        }
        .code-copy-btn.copied {
          color: var(--success);
          border-color: var(--success);
        }
      `}</style>
    </div>
  );
}
