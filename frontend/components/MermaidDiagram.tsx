"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  chart: string;
}

export function MermaidDiagram({ chart }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let cancelled = false;

    async function render() {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: "dark",
          themeVariables: {
            primaryColor: "#00be8c",
            primaryTextColor: "#e4e4ed",
            primaryBorderColor: "#2a2a3e",
            lineColor: "#9494a8",
            secondaryColor: "#1a1a2e",
            tertiaryColor: "#12121a",
            background: "#12121a",
            mainBkg: "#1a1a2e",
            nodeBorder: "#00be8c",
            clusterBkg: "#12121a",
            titleColor: "#e4e4ed",
            edgeLabelBackground: "#12121a",
          },
          fontFamily: "Inter, sans-serif",
          fontSize: 13,
        });

        const id = `mermaid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const { svg: rendered } = await mermaid.render(id, chart.trim());

        if (!cancelled) {
          setSvg(rendered);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError("Diagram rendering failed");
          console.warn("Mermaid render error:", err);
        }
      }
    }

    render();
    return () => { cancelled = true; };
  }, [chart]);

  if (error) {
    return (
      <div className="mermaid-error">
        <pre><code>{chart}</code></pre>
        <style jsx>{`
          .mermaid-error pre {
            background: var(--bg-tertiary);
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 12px;
            overflow-x: auto;
            font-size: 0.85rem;
          }
        `}</style>
      </div>
    );
  }

  if (!svg) {
    return (
      <div className="mermaid-loading">
        <div className="mermaid-spinner" />
        <style jsx>{`
          .mermaid-loading {
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            background: var(--bg-tertiary);
            border: 1px solid var(--border);
            border-radius: 12px;
            margin: 12px 0;
          }
          .mermaid-spinner {
            width: 24px;
            height: 24px;
            border: 2px solid var(--border);
            border-top-color: var(--accent);
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="mermaid-container">
      <div
        ref={containerRef}
        className="mermaid-svg"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <style jsx>{`
        .mermaid-container {
          margin: 12px 0;
          padding: 16px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 12px;
          overflow-x: auto;
          transition: border-color 0.2s;
        }
        .mermaid-container:hover {
          border-color: var(--accent);
        }
        .mermaid-svg {
          display: flex;
          justify-content: center;
        }
        .mermaid-svg :global(svg) {
          max-width: 100%;
          height: auto;
        }
      `}</style>
    </div>
  );
}
