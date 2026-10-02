"use client";

import { useState, useEffect } from "react";
import { Download, Share } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallButton() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showIosTip, setShowIosTip] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    // Check if already installed (standalone mode)
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
      return;
    }

    // Detect iOS
    setIsIos(/iPad|iPhone|iPod/.test(navigator.userAgent));

    // Listen for install prompt (Chrome, Edge, Samsung Internet)
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);

    // Detect successful install
    const installHandler = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener("appinstalled", installHandler);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installHandler);
    };
  }, []);

  async function handleInstall() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    }
  }

  // Already installed — don't show
  if (isInstalled) return null;

  return (
    <div className="install-wrapper">
      {deferredPrompt ? (
        /* Chrome/Edge — native install prompt */
        <button className="install-btn" onClick={handleInstall}>
          <Download size={15} />
          {t("sidebar.install")}
        </button>
      ) : isIos ? (
        /* iOS — show "Add to Home Screen" tip */
        <>
          <button className="install-btn" onClick={() => setShowIosTip(!showIosTip)}>
            <Share size={15} />
            {t("sidebar.install")}
          </button>
          {showIosTip && (
            <div className="ios-tip">
              Tap <strong>Share</strong> then{" "}
              <strong>Add to Home Screen</strong>
            </div>
          )}
        </>
      ) : (
        /* Firefox, Safari desktop, etc. — always show the button */
        <button className="install-btn" onClick={() => setShowIosTip(!showIosTip)}>
          <Download size={15} />
          {t("sidebar.install")}
        </button>
      )}

      {/* Tip for browsers without native install prompt */}
      {!deferredPrompt && !isIos && showIosTip && (
        <div className="ios-tip">
          Use <strong>Chrome</strong> or <strong>Edge</strong> to install, or look for{" "}
          <strong>&quot;Install&quot;</strong> in your browser menu (⋮)
        </div>
      )}

      <style jsx>{`
        .install-wrapper {
          animation: fadeIn 0.4s var(--ease-out-expo) both;
        }
        .install-btn {
          width: 100%;
          padding: 9px;
          background: none;
          color: var(--text-secondary);
          border: 1px dashed var(--border);
          border-radius: 10px;
          font-size: 0.85rem;
          font-weight: 500;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          transition: color 0.2s, border-color 0.2s, background 0.2s;
          margin-top: 8px;
        }
        .install-btn:hover {
          color: var(--accent);
          border-color: var(--accent);
          background: var(--accent-dim);
        }
        .ios-tip {
          margin-top: 6px;
          padding: 8px 10px;
          font-size: 0.78rem;
          color: var(--text-secondary);
          background: var(--bg-tertiary);
          border-radius: 8px;
          line-height: 1.4;
          animation: fadeIn 0.3s var(--ease-out-expo) both;
        }
        .ios-tip strong {
          color: var(--text-primary);
        }
      `}</style>
    </div>
  );
}
