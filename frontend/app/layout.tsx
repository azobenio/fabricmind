import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FabricMind — Ask Microsoft Fabric Docs",
  description:
    "RAG-powered Q&A on Microsoft Fabric documentation with cited sources.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
