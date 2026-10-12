"use client";

import { convertToExcalidrawElements, exportToSvg, exportToBlob } from "@excalidraw/excalidraw";
import { parseMermaidToExcalidraw } from "@excalidraw/mermaid-to-excalidraw";

type ExcalidrawElements = ReturnType<typeof convertToExcalidrawElements>;
export type BinaryFiles = Parameters<typeof exportToSvg>[0]["files"];

export interface DiagramScene {
  elements: ExcalidrawElements;
  files: BinaryFiles;
}

// Fonts are served from our own origin (copied by scripts/copy-excalidraw-assets.js).
if (typeof window !== "undefined") {
  (window as unknown as { EXCALIDRAW_ASSET_PATH: string }).EXCALIDRAW_ASSET_PATH = "/excalidraw-assets/";
}

// Fabric brand ramp (Fabric UX System) for a consistent, presentable look.
const STYLE = {
  stageStroke: "#868e96",
  stageFill: "#f8f9fa",
  nodeStroke: "#117865",
  nodeFill: "#e3f7ef",
  arrow: "#495057",
  text: "#1e1e1e",
};

export async function mermaidToScene(chart: string): Promise<DiagramScene> {
  // Emoji variation selectors (U+FE0F) fall into the CJK fallback font's range, which we don't ship.
  const { elements: skeleton, files } = await parseMermaidToExcalidraw(chart.replace(/️/g, ""), {
    themeVariables: { fontSize: "18px" },
  });
  const elements = convertToExcalidrawElements(skeleton, { regenerateIds: true });

  // Rectangles that contain other shapes are the stages (subgraphs); the rest are components.
  const stageIds = new Set(
    elements.filter((e) => e.type === "rectangle" && isStage(e, elements)).map((e) => e.id)
  );

  const styled = elements.map((e) => {
    if (e.type === "arrow") return { ...e, strokeColor: STYLE.arrow, strokeWidth: 2 };
    if (e.type === "text") return { ...e, strokeColor: STYLE.text };
    if (stageIds.has(e.id)) {
      return { ...e, roughness: 1, strokeColor: STYLE.stageStroke, backgroundColor: STYLE.stageFill, fillStyle: "solid" as const, strokeStyle: "dashed" as const, roundness: { type: 3 } };
    }
    if (e.type === "rectangle" || e.type === "ellipse" || e.type === "diamond") {
      return { ...e, roughness: 1, strokeColor: STYLE.nodeStroke, backgroundColor: STYLE.nodeFill, fillStyle: "solid" as const, strokeWidth: 2, roundness: { type: 3 } };
    }
    return e;
  }) as ExcalidrawElements;

  return { elements: styled, files: files ?? {} };
}

// A stage rectangle fully contains at least one other shape.
function isStage(rect: ExcalidrawElements[number], all: ExcalidrawElements): boolean {
  return all.some(
    (o) =>
      o.id !== rect.id &&
      o.type !== "text" &&
      o.type !== "arrow" &&
      o.x >= rect.x &&
      o.y >= rect.y &&
      o.x + o.width <= rect.x + rect.width &&
      o.y + o.height <= rect.y + rect.height
  );
}

export async function sceneToSvg(scene: DiagramScene): Promise<string> {
  const svg = await exportToSvg({
    elements: scene.elements,
    files: scene.files,
    appState: { exportBackground: true, viewBackgroundColor: "#ffffff" },
    exportPadding: 24,
  });
  // Scale down to the chat width, but never above natural size.
  const naturalWidth = svg.getAttribute("width");
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  if (naturalWidth) svg.style.maxWidth = `${parseFloat(naturalWidth)}px`;
  return svg.outerHTML;
}

export async function sceneToPng(scene: DiagramScene): Promise<Blob> {
  return exportToBlob({
    elements: scene.elements,
    files: scene.files,
    mimeType: "image/png",
    appState: { exportBackground: true, viewBackgroundColor: "#ffffff" },
    exportPadding: 32,
    getDimensions: (w: number, h: number) => ({ width: w * 2, height: h * 2, scale: 2 }),
  });
}
