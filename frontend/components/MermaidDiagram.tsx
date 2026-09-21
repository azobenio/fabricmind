"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  chart: string;
}

/**
 * Sanitize mermaid chart text to prevent syntax errors.
 * - Wraps node labels containing special chars in quotes
 * - Removes problematic Unicode that mermaid can't handle
 */
function sanitizeChart(raw: string): string {
  let chart = raw.trim();

  // Replace common problematic patterns:
  // - Smart quotes → regular quotes
  chart = chart.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
  // - Em/en dashes → regular dashes
  chart = chart.replace(/[\u2013\u2014]/g, "-");
  // - Ellipsis → three dots
  chart = chart.replace(/\u2026/g, "...");

  // For flowcharts: wrap labels with accented characters in quotes
  // Match patterns like A[some label] or A(some label) or A{some label}
  chart = chart.replace(
    /(\w+)([\[\(\{])([^\]\)\}]*[àâäéèêëïîôùûüÿçœæÀÂÄÉÈÊËÏÎÔÙÛÜŸÇŒÆ][^\]\)\}]*)([\]\)\}])/g,
    (_, id, open, label, close) => {
      // If not already quoted, wrap in quotes
      const cleanLabel = label.replace(/"/g, "'");
      return `${id}${open}"${cleanLabel}"${close}`;
    }
  );

  return chart;
}

export function MermaidDiagram({ chart }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;

    async function render() {
      try {
        const mermaid = (await import("mermaid")).default;

        // Suppress mermaid's default error rendering
        mermaid.initialize({
          startOnLoad: false,
          suppressErrorRendering: true,
          theme: "dark",
          themeVariables: {
            primaryColor: "#00be8c",
            primaryTextColor: "#e4e4ed",
            primaryBorderColor: "#00be8c",
            lineColor: "#9494a8",
            secondaryColor: "#1a1a2e",
            tertiaryColor: "#12121a",
            background: "#12121a",
            mainBkg: "#1a1a2e",
            nodeBorder: "#00be8c",
            clusterBkg: "#0d1117",
            clusterBorder: "#2a2a3e",
            titleColor: "#00be8c",
            edgeLabelBackground: "#12121a",
            nodeTextColor: "#e4e4ed",
          },
          fontFamily: "Inter, sans-serif",
          fontSize: 15,
          flowchart: {
            useMaxWidth: false,
            htmlLabels: true,
            curve: "basis",
            padding: 20,
          },
        });

        const sanitized = sanitizeChart(chart);
        const id = `mermaid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

        // Validate first
        const isValid = await mermaid.parse(sanitized, { suppressErrors: true });
        if (!isValid) {
          if (!cancelled) setError(true);
          return;
        }

        const { svg: rendered } = await mermaid.render(id, sanitized);

        if (!cancelled) {
          setSvg(rendered);
          setError(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(true);
          console.warn("Mermaid render error:", err);
        }
      } finally {
        // Clean up any error elements mermaid injected into the DOM
        if (typeof document !== "undefined") {
          document.querySelectorAll('[id^="d"]').forEach((el) => {
            if (el.id.startsWith("dmermaid-") || el.classList.contains("error-icon")) {
              el.remove();
            }
          });
          // Remove mermaid error containers
          document.querySelectorAll(".mermaid-error-overlay, .error-text").forEach((el) => el.remove());
        }
      }
    }

    render();
    return () => { cancelled = true; };
  }, [chart]);

  // Error fallback: show code block
  if (error) {
    return (
      <div className="mermaid-fallback">
        <div className="fallback-header">
          <span className="fallback-label">mermaid</span>
          <span className="fallback-note">Diagram preview unavailable</span>
        </div>
        <pre className="fallback-code"><code>{chart.trim()}</code></pre>
        <style jsx>{`
          .mermaid-fallback {
            margin: 10px 0;
            border: 1px solid var(--border);
            border-radius: 10px;
            overflow: hidden;
          }
          .fallback-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 6px 12px;
            background: rgba(0, 0, 0, 0.3);
            border-bottom: 1px solid var(--border);
          }
          .fallback-label {
            font-size: 0.7rem;
            font-weight: 600;
            color: var(--text-secondary);
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .fallback-note {
            font-size: 0.65rem;
            color: var(--text-secondary);
            opacity: 0.6;
          }
          .fallback-code {
            background: var(--bg-tertiary);
            padding: 14px;
            overflow-x: auto;
            font-size: 0.82rem;
            line-height: 1.5;
            margin: 0;
            color: var(--text-primary);
          }
        `}</style>
      </div>
    );
  }

  // Loading state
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

  // Success: render SVG
  return (
    <div className="mermaid-container">
      <div className="mermaid-header">
        <span className="mermaid-label">diagram</span>
        <span className="mermaid-hint">← scroll →</span>
      </div>
      <div
        ref={containerRef}
        className="mermaid-svg"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <style jsx>{`
        .mermaid-container {
          margin: 16px 0;
          background: #0d1117;
          border: 1px solid var(--border);
          border-radius: 12px;
          overflow: hidden;
          transition: border-color 0.2s;
        }
        .mermaid-container:hover {
          border-color: var(--accent);
        }
        .mermaid-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 6px 14px;
          background: rgba(0, 0, 0, 0.4);
          border-bottom: 1px solid var(--border);
        }
        .mermaid-label {
          font-size: 0.7rem;
          font-weight: 600;
          color: var(--accent);
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .mermaid-hint {
          font-size: 0.65rem;
          color: var(--text-secondary);
          opacity: 0.5;
        }
        .mermaid-svg {
          padding: 20px 24px;
          overflow-x: auto;
          overflow-y: hidden;
          min-height: 200px;
          display: flex;
          align-items: center;
        }
        .mermaid-svg :global(svg) {
          min-width: 600px;
          height: auto;
          display: block;
        }
      `}</style>
    </div>
  );
}
