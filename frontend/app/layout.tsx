import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/Providers";
import "./globals.css";

const DESCRIPTION =
  "Ask questions about Microsoft Fabric and get answers grounded in the official documentation, with cited sources. Practice for the DP-600 and DP-700 certifications.";

export const metadata: Metadata = {
  metadataBase: new URL("https://fabricmind.vercel.app"),
  title: {
    default: "FabricMind — Ask Microsoft Fabric Docs",
    template: "%s · FabricMind",
  },
  description: DESCRIPTION,
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "FabricMind",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/icon-192.png",
  },
  openGraph: {
    type: "website",
    siteName: "FabricMind",
    title: "FabricMind — Ask Microsoft Fabric Docs",
    description: DESCRIPTION,
    url: "/",
    images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: "FabricMind" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#181818" },
    { media: "(prefers-color-scheme: light)", color: "#f3f3f3" },
  ],
};

/**
 * Runs before first paint. It applies the saved (or system) theme, and — because pages are
 * prerendered in English — hides the page for other languages until LanguageProvider has
 * switched, with a timeout so a script failure can never leave it hidden.
 */
const BOOT_SCRIPT = `(function(){try{var d=document.documentElement;var t=localStorage.getItem("fabricmind-theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"}d.dataset.theme=t;var l=localStorage.getItem("fabricmind-lang");if(l!=="fr"&&l!=="en"){l=(navigator.language||"").toLowerCase().indexOf("fr")===0?"fr":"en"}if(l!=="en"){d.lang=l;d.classList.add("i18n-pending");setTimeout(function(){d.classList.remove("i18n-pending")},3000)}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
