"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";

const PROVIDERS = [
  {
    id: null as string | null,
    label: "Auto",
    sublabel: "Best available",
    icon: "⚡",
    color: "var(--accent)",
  },
  {
    id: "google",
    label: "Gemini",
    sublabel: "Google AI",
    icon: "✦",
    color: "#4285F4",
  },
  {
    id: "openai",
    label: "GPT-4o",
    sublabel: "OpenAI",
    icon: "◆",
    color: "#10a37f",
  },
  {
    id: "anthropic",
    label: "Claude",
    sublabel: "Anthropic",
    icon: "◈",
    color: "#d4a574",
  },
];

interface Props {
  value: string | null;
  onChange: (provider: string | null) => void;
}

export function ProviderSelector({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selected = PROVIDERS.find((p) => p.id === value) || PROVIDERS[0];

  // Close on click outside
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <div className="provider-selector" ref={ref}>
      <button
        className="provider-trigger"
        onClick={() => setOpen(!open)}
        type="button"
        title="Choose AI provider"
      >
        <span className="trigger-icon" style={{ color: selected.color }}>
          {selected.icon}
        </span>
        <span className="trigger-label">{selected.label}</span>
        <ChevronDown size={12} className={`trigger-chevron ${open ? "open" : ""}`} />
      </button>

      {open && (
        <div className="provider-dropdown">
          {PROVIDERS.map((p) => (
            <button
              key={p.id ?? "auto"}
              className={`provider-option ${p.id === value ? "active" : ""}`}
              onClick={() => {
                onChange(p.id);
                setOpen(false);
              }}
              type="button"
            >
              <span className="option-icon" style={{ color: p.color }}>
                {p.icon}
              </span>
              <div className="option-text">
                <span className="option-label">{p.label}</span>
                <span className="option-sub">{p.sublabel}</span>
              </div>
              {p.id === value && <span className="option-check">✓</span>}
            </button>
          ))}
        </div>
      )}

      <style jsx>{`
        .provider-selector {
          position: relative;
          align-self: center;
        }
        .provider-trigger {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px 8px;
          background: transparent;
          border: 1px solid var(--border);
          border-radius: 8px;
          color: var(--text-secondary);
          font-size: 0.72rem;
          font-weight: 500;
          cursor: pointer;
          transition: border-color 0.2s, background 0.2s;
          white-space: nowrap;
        }
        .provider-trigger:hover {
          border-color: var(--accent);
          background: var(--accent-dim);
        }
        .trigger-icon {
          font-size: 0.7rem;
          line-height: 1;
        }
        .trigger-label {
          letter-spacing: 0.3px;
        }
        .provider-trigger :global(.trigger-chevron) {
          transition: transform 0.2s;
          opacity: 0.5;
        }
        .provider-trigger :global(.trigger-chevron.open) {
          transform: rotate(180deg);
        }

        .provider-dropdown {
          position: absolute;
          bottom: calc(100% + 6px);
          left: 0;
          min-width: 180px;
          background: var(--bg-secondary);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 4px;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
          z-index: 100;
          animation: dropdownIn 0.15s ease-out;
        }
        @keyframes dropdownIn {
          from {
            opacity: 0;
            transform: translateY(4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .provider-option {
          display: flex;
          align-items: center;
          gap: 8px;
          width: 100%;
          padding: 8px 10px;
          background: transparent;
          border: none;
          border-radius: 8px;
          color: var(--text-primary);
          font-size: 0.8rem;
          cursor: pointer;
          transition: background 0.15s;
          text-align: left;
        }
        .provider-option:hover {
          background: var(--bg-tertiary);
        }
        .provider-option.active {
          background: var(--accent-dim);
        }
        .option-icon {
          font-size: 0.85rem;
          width: 20px;
          text-align: center;
          flex-shrink: 0;
        }
        .option-text {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 1px;
        }
        .option-label {
          font-weight: 600;
          font-size: 0.8rem;
        }
        .option-sub {
          font-size: 0.65rem;
          color: var(--text-secondary);
          opacity: 0.7;
        }
        .option-check {
          color: var(--accent);
          font-size: 0.8rem;
          font-weight: 700;
        }
      `}</style>
    </div>
  );
}
