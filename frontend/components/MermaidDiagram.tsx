"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import type { DiagramScene } from "@/lib/excalidrawScene";
import { useLanguage } from "@/lib/i18n";

const ExcalidrawEditor = dynamic(() => import("./ExcalidrawEditor"), {
  ssr: false,
  loading: () => <div className="excalidraw-loading">Chargement d&apos;Excalidraw…</div>,
});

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

  // Labels wrapped in single quotes (SRC['Sources']) render the quotes literally
  chart = chart.replace(/\[\s*'([^'\]\n]*)'\s*\]/g, '["$1"]');
  chart = chart.replace(/\["'([^"\n]*)'"\]/g, '["$1"]');

  chart = layoutStages(chart);

  // For flowcharts: wrap labels with accented characters in quotes
  // Match patterns like A[some label] or A(some label) or A{some label}
  chart = chart.replace(
    /(\w+)([\[\(\{])([^\]\)\}]*[àâäéèêëïîôùûüÿçœæÀÂÄÉÈÊËÏÎÔÙÛÜŸÇŒÆ][^\]\)\}]*)([\]\)\}])/g,
    (match, id, open, label, close) => {
      if (/^\s*"/.test(label)) return match;
      const cleanLabel = label.replace(/"/g, "'");
      return `${id}${open}"${cleanLabel}"${close}`;
    }
  );

  return chart;
}

/**
 * Keep stage-based architecture diagrams readable at chat width (measured on a 6-stage chart):
 * - left-to-right stages with side-by-side components: 3465×169, unreadable strip;
 * - left-to-right stages with stacked components: 2153×348, still tiny text;
 * - top-to-bottom stages, one row of components each: 725×1112, full-size text.
 * Inside a subgraph, unconnected nodes share a rank, so the subgraph direction must match
 * the outer one (LR stacks them vertically, TB lines them up on a row).
 */
const MAX_LR_STAGES = 3;

function layoutStages(chart: string): string {
  const lines = chart.split("\n");
  const header = lines[0]?.match(/^(\s*(?:graph|flowchart)\s+)(LR|RL|TB|TD|BT)\b/);
  if (!header) return chart;
  const stageCount = lines.filter((l) => /^\s*subgraph\b/.test(l)).length;
  if (stageCount === 0) return chart;

  const horizontal = header[2] === "LR" || header[2] === "RL";
  const outer = horizontal && stageCount > MAX_LR_STAGES ? "TB" : header[2];
  const inner = outer === "LR" || outer === "RL" ? "LR" : "TB";

  const out = [lines[0].replace(header[0], `${header[1]}${outer}`)];
  let depth = 0;
  lines.slice(1).forEach((line, idx) => {
    if (depth > 0 && /^\s*direction\s+\w+/.test(line)) {
      out.push(line.replace(/direction\s+\w+/, `direction ${inner}`));
      return;
    }
    out.push(line);
    if (/^\s*subgraph\b/.test(line)) {
      depth++;
      const next = lines.slice(idx + 2).find((l) => l.trim() !== "") ?? "";
      if (!/^\s*direction\b/.test(next)) {
        const indent = (line.match(/^\s*/)?.[0] ?? "") + "  ";
        out.push(`${indent}direction ${inner}`);
      }
    } else if (/^\s*end\s*$/.test(line)) {
      depth = Math.max(0, depth - 1);
    }
  });
  return out.join("\n");
}

export function MermaidDiagram({ chart }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<boolean>(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [actualSize, setActualSize] = useState(false);
  const [scene, setScene] = useState<DiagramScene | null>(null);
  const [sketchSvg, setSketchSvg] = useState<string>("");
  const { language } = useLanguage();
  const fr = language === "fr";

  const openFullscreen = useCallback(() => setFullscreen(true), []);
  const closeFullscreen = useCallback(() => {
    setFullscreen(false);
    setActualSize(false);
  }, []);

  // Escape belongs to the Excalidraw editor (deselect); only use it to close the plain viewer.
  useEffect(() => {
    if (!fullscreen || scene) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeFullscreen(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen, scene, closeFullscreen]);

  const downloadPng = useCallback(async () => {
    if (!scene) return;
    const { sceneToPng } = await import("@/lib/excalidrawScene");
    const blob = await sceneToPng(scene);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fabricmind-architecture-${Date.now()}.png`;
    a.click();
    URL.revokeObjectURL(url);
  }, [scene]);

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
            useMaxWidth: true,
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

        // Upgrade to an Excalidraw sketch; the Mermaid render stays if conversion fails.
        try {
          const { mermaidToScene, sceneToSvg } = await import("@/lib/excalidrawScene");
          const converted = await mermaidToScene(sanitized);
          const preview = await sceneToSvg(converted);
          if (!cancelled) {
            setScene(converted);
            setSketchSvg(preview);
          }
        } catch (err) {
          console.warn("Excalidraw conversion failed, keeping Mermaid render:", err);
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
            border-radius: 6px;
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
            border-radius: 6px;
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
    <>
      {fullscreen && (
        <div className="mermaid-overlay" onClick={closeFullscreen}>
          <div className="mermaid-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mermaid-modal-header">
              <span className="mermaid-label">
                {scene ? (fr ? "Excalidraw — modifiable" : "Excalidraw — editable") : "diagram"}
              </span>
              <div className="mermaid-modal-actions">
                {scene ? (
                  <button className="mermaid-size-btn" onClick={downloadPng}>
                    {fr ? "Télécharger PNG" : "Download PNG"}
                  </button>
                ) : (
                  <button className="mermaid-size-btn" onClick={() => setActualSize((v) => !v)}>
                    {actualSize ? (fr ? "Ajuster à l'écran" : "Fit to screen") : (fr ? "Taille réelle" : "Actual size")}
                  </button>
                )}
                <button className="mermaid-close-btn" onClick={closeFullscreen} aria-label={fr ? "Fermer" : "Close"}>✕</button>
              </div>
            </div>
            {scene ? (
              <div className="excalidraw-host">
                <ExcalidrawEditor scene={scene} language={fr ? "fr" : "en"} />
              </div>
            ) : (
              <div
                className={`mermaid-svg-modal ${actualSize ? "actual" : "fit"}`}
                dangerouslySetInnerHTML={{ __html: svg }}
              />
            )}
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
              border-radius: 8px;
              overflow: hidden;
              width: 96vw;
              height: 92vh;
              display: flex;
              flex-direction: column;
              box-shadow: 0 0 60px rgba(42, 172, 148, 0.15);
            }
            .mermaid-modal-actions {
              display: flex;
              align-items: center;
              gap: 8px;
            }
            .mermaid-size-btn {
              background: none;
              border: 1px solid var(--border);
              color: var(--text-secondary);
              font-size: 0.75rem;
              cursor: pointer;
              padding: 4px 10px;
              border-radius: 4px;
            }
            .mermaid-size-btn:hover {
              color: var(--accent);
              border-color: var(--accent);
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
              flex: 1;
              min-height: 0;
              padding: 24px;
              overflow: auto;
            }
            .mermaid-svg-modal.fit {
              display: flex;
              align-items: center;
              justify-content: center;
            }
            .mermaid-svg-modal.fit :global(svg) {
              width: 100% !important;
              height: 100% !important;
              max-width: none !important;
              display: block;
            }
            .mermaid-svg-modal.actual :global(svg) {
              width: auto !important;
              height: auto !important;
              max-width: none !important;
              display: block;
            }
            .excalidraw-host {
              flex: 1;
              min-height: 0;
              position: relative;
              background: #ffffff;
            }
            .excalidraw-host :global(.excalidraw-loading) {
              height: 100%;
              display: flex;
              align-items: center;
              justify-content: center;
              color: #495057;
              font-size: 0.9rem;
            }
          `}</style>
        </div>
      )}

      <div className="mermaid-container">
        <div className="mermaid-header">
          <span className="mermaid-label">{sketchSvg ? "architecture" : "diagram"}</span>
          <div className="mermaid-actions">
            {scene && (
              <button className="mermaid-text-btn" onClick={downloadPng}>PNG</button>
            )}
            {scene && (
              <button className="mermaid-text-btn" onClick={openFullscreen}>
                {fr ? "Modifier dans Excalidraw" : "Edit in Excalidraw"}
              </button>
            )}
            <button className="mermaid-expand-btn" onClick={openFullscreen} title={fr ? "Agrandir le diagramme" : "Expand diagram"}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
              </svg>
            </button>
          </div>
        </div>
        <div
          ref={containerRef}
          className={`mermaid-svg ${sketchSvg ? "sketch" : ""}`}
          onClick={openFullscreen}
          title={fr ? "Cliquer pour agrandir" : "Click to expand"}
          dangerouslySetInnerHTML={{ __html: sketchSvg || svg }}
        />
        <style jsx>{`
          .mermaid-container {
            margin: 16px 0;
            background: #1f1f1f;
            border: 1px solid var(--border);
            border-radius: 6px;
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
          .mermaid-expand-btn {
            background: none;
            border: 1px solid var(--border);
            color: var(--text-secondary);
            cursor: pointer;
            padding: 3px 6px;
            border-radius: 4px;
            display: flex;
            align-items: center;
            transition: all 0.15s;
          }
          .mermaid-expand-btn:hover {
            color: var(--accent);
            border-color: var(--accent);
          }
          .mermaid-svg {
            padding: 16px;
            display: flex;
            justify-content: center;
            cursor: zoom-in;
          }
          .mermaid-svg :global(svg) {
            width: 100%;
            height: auto;
            display: block;
          }
          .mermaid-svg.sketch {
            background: #ffffff;
            padding: 8px;
          }
          .mermaid-text-btn {
            background: none;
            border: 1px solid var(--border);
            color: var(--text-secondary);
            font-size: 0.72rem;
            font-weight: 600;
            cursor: pointer;
            padding: 3px 8px;
            border-radius: 4px;
            transition: all 0.15s;
          }
          .mermaid-text-btn:hover {
            color: var(--accent);
            border-color: var(--accent);
          }
        `}</style>
      </div>
    </>
  );
}
