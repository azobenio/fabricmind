"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Download, Loader2, Maximize2, PencilLine, X } from "lucide-react";
import type { DiagramScene } from "@/lib/excalidrawScene";
import { downloadFile } from "@/lib/clipboard";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/lib/i18n";
import { sanitizeChart } from "@/lib/mermaid";

function EditorLoading() {
  const { t } = useLanguage();
  return <div className="grid h-full place-items-center text-sm text-[#495057]">{t("diagram.loadingEditor")}</div>;
}

const ExcalidrawEditor = dynamic(() => import("./ExcalidrawEditor"), { ssr: false, loading: EditorLoading });

const headerButton =
  "inline-flex h-7 items-center gap-1.5 rounded border border-white/15 px-2 text-xs font-semibold text-[#adadad] transition-colors hover:border-[#2aac94] hover:text-[#2aac94]";

/**
 * Renders a Mermaid chart, then upgrades it to an Excalidraw sketch that can be edited and
 * exported. The frame keeps fixed dark colors in both themes: the Mermaid theme is dark and
 * the sketch brings its own white sheet.
 */
export function MermaidDiagram({ chart }: { chart: string }) {
  const [svg, setSvg] = useState("");
  const [error, setError] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [actualSize, setActualSize] = useState(false);
  const [scene, setScene] = useState<DiagramScene | null>(null);
  const [sketchSvg, setSketchSvg] = useState("");
  const { t, language } = useLanguage();

  const openFullscreen = useCallback(() => setFullscreen(true), []);
  const closeFullscreen = useCallback(() => {
    setFullscreen(false);
    setActualSize(false);
  }, []);

  // Escape belongs to the Excalidraw editor (deselect); only use it to close the plain viewer.
  useEffect(() => {
    if (!fullscreen || scene) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeFullscreen();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen, scene, closeFullscreen]);

  const downloadPng = useCallback(async () => {
    if (!scene) return;
    const { sceneToPng } = await import("@/lib/excalidrawScene");
    downloadFile(await sceneToPng(scene), `fabricmind-architecture-${Date.now()}.png`);
  }, [scene]);

  useEffect(() => {
    let cancelled = false;

    async function render() {
      try {
        const mermaid = (await import("mermaid")).default;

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
          flowchart: { useMaxWidth: true, htmlLabels: true, curve: "basis", padding: 20 },
        });

        const sanitized = sanitizeChart(chart);
        const id = `mermaid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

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
        document.querySelectorAll('[id^="dmermaid-"], .mermaid-error-overlay').forEach((el) => el.remove());
      }
    }

    render();
    return () => {
      cancelled = true;
    };
  }, [chart]);

  if (error) {
    return (
      <div className="my-4 overflow-hidden rounded-lg border border-line">
        <div className="flex items-center justify-between border-b border-line bg-raised px-3 py-1.5">
          <span className="text-[11px] font-semibold tracking-wide text-muted uppercase">mermaid</span>
          <span className="text-[11px] text-faint">{t("diagram.unavailable")}</span>
        </div>
        <pre className="overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed">
          <code>{chart.trim()}</code>
        </pre>
      </div>
    );
  }

  if (!svg) {
    return (
      <div className="my-4 grid place-items-center rounded-lg border border-line bg-raised p-6">
        <Loader2 size={22} className="animate-spin text-brand" />
      </div>
    );
  }

  return (
    <>
      {fullscreen && (
        <div
          className="fixed inset-0 z-[70] flex animate-fade-in items-center justify-center bg-black/85 p-2 backdrop-blur-sm sm:p-6"
          onClick={closeFullscreen}
        >
          <div
            className="flex h-full w-full flex-col overflow-hidden rounded-lg border border-[#2aac94]/60 bg-[#1f1f1f]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-black/40 px-3 py-2">
              <span className="truncate text-[11px] font-semibold tracking-wide text-[#2aac94] uppercase">
                {scene ? t("diagram.editable") : t("diagram.diagram")}
              </span>
              <div className="flex shrink-0 items-center gap-2">
                {scene ? (
                  <button className={headerButton} onClick={downloadPng}>
                    <Download size={13} />
                    {t("diagram.downloadPng")}
                  </button>
                ) : (
                  <button className={headerButton} onClick={() => setActualSize((value) => !value)}>
                    {t(actualSize ? "diagram.fit" : "diagram.actual")}
                  </button>
                )}
                <button className={cn(headerButton, "w-7 justify-center px-0")} onClick={closeFullscreen} aria-label={t("common.close")}>
                  <X size={15} />
                </button>
              </div>
            </div>
            {scene ? (
              <div className="relative min-h-0 flex-1 bg-white">
                <ExcalidrawEditor scene={scene} language={language} />
              </div>
            ) : (
              <div
                className={cn(
                  "min-h-0 flex-1 overflow-auto p-6 [&_svg]:block [&_svg]:!max-w-none",
                  actualSize
                    ? "[&_svg]:!h-auto [&_svg]:!w-auto"
                    : "flex items-center justify-center [&_svg]:!h-full [&_svg]:!w-full"
                )}
                dangerouslySetInnerHTML={{ __html: svg }}
              />
            )}
          </div>
        </div>
      )}

      <figure className="my-4 overflow-hidden rounded-lg border border-line bg-[#1f1f1f] transition-colors hover:border-brand/60">
        <figcaption className="flex items-center justify-between gap-2 border-b border-white/10 bg-black/40 py-1.5 pr-2 pl-3.5">
          <span className="text-[11px] font-semibold tracking-wide text-[#2aac94] uppercase">
            {t(sketchSvg ? "diagram.architecture" : "diagram.diagram")}
          </span>
          <div className="flex items-center gap-1.5">
            {scene && (
              <>
                <button className={headerButton} onClick={downloadPng} title={t("diagram.downloadPng")}>
                  <Download size={13} />
                  PNG
                </button>
                <button className={headerButton} onClick={openFullscreen}>
                  <PencilLine size={13} />
                  <span className="max-sm:hidden">{t("diagram.edit")}</span>
                </button>
              </>
            )}
            <button
              className={cn(headerButton, "w-7 justify-center px-0")}
              onClick={openFullscreen}
              title={t("diagram.expand")}
              aria-label={t("diagram.expand")}
            >
              <Maximize2 size={13} />
            </button>
          </div>
        </figcaption>
        <div
          onClick={openFullscreen}
          title={t("diagram.expand")}
          className={cn(
            "flex cursor-zoom-in justify-center [&_svg]:block [&_svg]:h-auto [&_svg]:w-full",
            sketchSvg ? "bg-white p-2" : "p-4"
          )}
          dangerouslySetInnerHTML={{ __html: sketchSvg || svg }}
        />
      </figure>
    </>
  );
}
