"use client";

import { useEffect, useRef, useState, useCallback } from "react";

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
  const [fullscreen, setFullscreen] = useState(false);

  const openFullscreen = useCallback(() => setFullscreen(true), []);
  const closeFullscreen = useCallback(() => setFullscreen(false), []);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeFullscreen(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen, closeFullscreen]);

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
            primaryColor: "#117865",
            primaryTextColor: "#ffffff",
            primaryBorderColor: "#2aac94",
            lineColor: "#adadad",
            secondaryColor: "#333333",
            tertiaryColor: "#292929",
            background: "#292929",
            mainBkg: "#333333",
            nodeBorder: "#2aac94",
            clusterBkg: "#1f1f1f",
            clusterBorder: "#3d3d3d",
            titleColor: "#2aac94",
            edgeLabelBackground: "#292929",
            nodeTextColor: "#ffffff",
          },
          fontFamily: "'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif",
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

  const diagramContent = (isModal: boolean) => (
    <div
      ref={isModal ? undefined : containerRef}
      className={isModal ? "mermaid-svg-modal" : "mermaid-svg"}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );

  // Success: render SVG
  return (
    <>
      {fullscreen && (
        <div className="mermaid-overlay" onClick={closeFullscreen}>
          <div className="mermaid-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mermaid-modal-header">
              <span className="mermaid-label">diagram</span>
              <button className="mermaid-close-btn" onClick={closeFullscreen} aria-label="Fermer">✕</button>
            </div>
            {diagramContent(true)}
          </div>
          <style jsx>{`
            .mermaid-overlay {
              position: fixed;
              inset: 0;
              background: rgba(0, 0, 0, 0.85);
              z-index: 9999;
              display: flex;
              align-items: center;
              justify-content: center;
              padding: 24px;
              backdrop-filter: blur(4px);
            }
            .mermaid-modal {
              background: #1f1f1f;
              border: 1px solid var(--accent);
              border-radius: 16px;
              overflow: hidden;
              max-width: 95vw;
              max-height: 90vh;
              display: flex;
              flex-direction: column;
              box-shadow: 0 0 60px rgba(42, 172, 148, 0.15);
            }
            .mermaid-modal-header {
              display: flex;
              align-items: center;
              justify-content: space-between;
              padding: 10px 16px;
              background: rgba(0, 0, 0, 0.5);
              border-bottom: 1px solid var(--border);
              flex-shrink: 0;
            }
            .mermaid-label {
              font-size: 0.7rem;
              font-weight: 600;
              color: var(--accent);
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .mermaid-close-btn {
              background: none;
              border: none;
              color: var(--text-secondary);
              font-size: 1rem;
              cursor: pointer;
              padding: 2px 6px;
              border-radius: 4px;
              line-height: 1;
            }
            .mermaid-close-btn:hover {
              color: var(--text-primary);
              background: rgba(255,255,255,0.05);
            }
            .mermaid-svg-modal {
              overflow: auto;
              padding: 32px;
              flex: 1;
              display: flex;
              align-items: center;
              justify-content: center;
            }
            .mermaid-svg-modal :global(svg) {
              max-width: none;
              height: auto;
              display: block;
            }
          `}</style>
        </div>
      )}

      <div className="mermaid-container">
        <div className="mermaid-header">
          <span className="mermaid-label">diagram</span>
          <div className="mermaid-actions">
            <span className="mermaid-hint">← scroll →</span>
            <button className="mermaid-expand-btn" onClick={openFullscreen} title="Agrandir le diagramme">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
              </svg>
            </button>
          </div>
        </div>
        <div
          ref={containerRef}
          className="mermaid-svg"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <style jsx>{`
          .mermaid-container {
            margin: 16px 0;
            background: #1f1f1f;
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
          .mermaid-actions {
            display: flex;
            align-items: center;
            gap: 10px;
          }
          .mermaid-hint {
            font-size: 0.65rem;
            color: var(--text-secondary);
            opacity: 0.5;
          }
          .mermaid-expand-btn {
            background: none;
            border: 1px solid var(--border);
            color: var(--text-secondary);
            cursor: pointer;
            padding: 3px 6px;
            border-radius: 6px;
            display: flex;
            align-items: center;
            transition: all 0.15s;
          }
          .mermaid-expand-btn:hover {
            color: var(--accent);
            border-color: var(--accent);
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
    </>
  );
}
