"use client";

import { useState, useEffect } from "react";
import { fetchProviderInfo, ProviderInfo } from "@/lib/api";
import { Cpu } from "lucide-react";

const PROVIDER_DISPLAY: Record<string, { label: string; color: string; icon: string }> = {
  google: { label: "Gemini", color: "#4285F4", icon: "✦" },
  openai: { label: "GPT", color: "#10a37f", icon: "◆" },
  anthropic: { label: "Claude", color: "#d4a574", icon: "◈" },
};

interface Props {
  variant?: "inline" | "footer";
}

export function ProviderBadge({ variant = "inline" }: Props) {
  const [info, setInfo] = useState<ProviderInfo | null>(null);

  useEffect(() => {
    fetchProviderInfo().then(setInfo);
  }, []);

  if (!info?.active_provider) return null;

  const provider = PROVIDER_DISPLAY[info.active_provider] || {
    label: info.active_provider,
    color: "var(--accent)",
    icon: "●",
  };

  const providerCount = info.available_providers?.length || 1;

  if (variant === "footer") {
    return (
      <span className="provider-footer">
        <Cpu size={10} />
        <span>
          Powered by <strong style={{ color: provider.color }}>{provider.label}</strong>
          {providerCount > 1 && (
            <span className="fallback-note"> +{providerCount - 1} fallback{providerCount > 2 ? "s" : ""}</span>
          )}
        </span>

        <style jsx>{`
          .provider-footer {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 0.65rem;
            color: var(--text-secondary);
            opacity: 0.6;
          }
          .provider-footer strong {
            font-weight: 600;
          }
          .fallback-note {
            opacity: 0.7;
          }
        `}</style>
      </span>
    );
  }

  return (
    <span className="provider-badge" title={`Model: ${info.active_model || "unknown"}`}>
      <span className="provider-icon" style={{ color: provider.color }}>{provider.icon}</span>
      <span className="provider-label">{provider.label}</span>

      <style jsx>{`
        .provider-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 2px 7px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border);
          border-radius: 4px;
          font-size: 0.6rem;
          color: var(--text-secondary);
          font-weight: 500;
          letter-spacing: 0.3px;
          cursor: default;
          transition: border-color 0.2s;
        }
        .provider-badge:hover {
          border-color: ${provider.color};
        }
        .provider-icon {
          font-size: 0.55rem;
          line-height: 1;
        }
        .provider-label {
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
      `}</style>
    </span>
  );
}
