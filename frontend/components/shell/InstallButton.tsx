"use client";

import { useEffect, useState } from "react";
import { Download, Share } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** "Install app" entry: native prompt on Chrome/Edge, a how-to tip elsewhere. Hidden once installed. */
export function InstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showTip, setShowTip] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setInstalled(true);
      return;
    }
    setIsIos(/iPad|iPhone|iPod/.test(navigator.userAgent));

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  async function handleClick() {
    if (!deferredPrompt) {
      setShowTip((value) => !value);
      return;
    }
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") setInstalled(true);
    setDeferredPrompt(null);
  }

  return (
    <div className="mb-2">
      <button
        onClick={handleClick}
        className="flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-[13.5px] text-muted transition-colors hover:bg-raised hover:text-fg"
      >
        {isIos && !deferredPrompt ? <Share size={16} /> : <Download size={16} />}
        {t("nav.install")}
      </button>
      {showTip && !deferredPrompt && (
        <p className="mt-1 animate-fade-in rounded-md bg-raised px-2.5 py-2 text-xs leading-relaxed text-muted">
          {t(isIos ? "install.iosTip" : "install.otherTip")}
        </p>
      )}
    </div>
  );
}
