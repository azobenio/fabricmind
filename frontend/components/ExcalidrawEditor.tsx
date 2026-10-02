"use client";

import "@excalidraw/excalidraw/index.css";
import { Excalidraw } from "@excalidraw/excalidraw";
import type { DiagramScene } from "@/lib/excalidrawScene";

interface Props {
  scene: DiagramScene;
  language: "en" | "fr";
}

export default function ExcalidrawEditor({ scene, language }: Props) {
  return (
    <Excalidraw
      initialData={{
        elements: scene.elements,
        files: scene.files,
        appState: { viewBackgroundColor: "#ffffff", currentItemFontFamily: 5 },
        scrollToContent: true,
      }}
      theme="light"
      langCode={language === "fr" ? "fr-FR" : "en"}
      UIOptions={{ canvasActions: { loadScene: false, saveToActiveFile: false } }}
    />
  );
}
