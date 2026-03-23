"use client";

import { useMemo } from "react";

/**
 * ConstellationBackground — CSS-based animated constellation
 * using FabricMind logo palette (teal/cyan/green).
 * Pure CSS animations = zero JS overhead, GPU-accelerated.
 */

interface Dot {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  delay: number;
  duration: number;
  type: "dot" | "hex" | "tri";
}

interface Line {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  delay: number;
}

const COLORS = ["#00be8c", "#32e69c", "#26c6da", "#64ffda", "#00897b"];

function seededRandom(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 49297;
  return x - Math.floor(x);
}

export function ConstellationBackground() {
  const { dots, lines } = useMemo(() => {
    const dotCount = 45;
    const dots: Dot[] = [];

    for (let i = 0; i < dotCount; i++) {
      const r = seededRandom;
      dots.push({
        id: i,
        x: r(i * 7 + 1) * 100,
        y: r(i * 13 + 3) * 100,
        size: r(i * 3 + 5) < 0.12 ? 4 + r(i * 11) * 3 : 1.5 + r(i * 9) * 2,
        color: COLORS[Math.floor(r(i * 17 + 7) * COLORS.length)],
        delay: r(i * 23 + 11) * 6,
        duration: 3 + r(i * 29 + 13) * 4,
        type: r(i * 31) < 0.12 ? "hex" : r(i * 37) < 0.1 ? "tri" : "dot",
      });
    }

    // Create connections between nearby dots
    const lines: Line[] = [];
    let lineId = 0;
    for (let i = 0; i < dots.length; i++) {
      for (let j = i + 1; j < dots.length; j++) {
        const dx = dots[i].x - dots[j].x;
        const dy = dots[i].y - dots[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 22 && lineId < 40) {
          lines.push({
            id: lineId++,
            x1: dots[i].x,
            y1: dots[i].y,
            x2: dots[j].x,
            y2: dots[j].y,
            delay: seededRandom(i * 41 + j * 43) * 5,
          });
        }
      }
    }

    return { dots, lines };
  }, []);

  return (
    <div className="constellation-bg" aria-hidden="true">
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="constellation-svg"
      >
        {/* Connection lines */}
        {lines.map((l) => (
          <line
            key={`l${l.id}`}
            x1={l.x1}
            y1={l.y1}
            x2={l.x2}
            y2={l.y2}
            stroke="rgba(0,190,140,0.12)"
            strokeWidth="0.08"
            className="constellation-line"
            style={{ animationDelay: `${l.delay}s` }}
          />
        ))}

        {/* Data stream lines (dashed, animated) */}
        {lines.filter((_, i) => i % 3 === 0).map((l) => (
          <line
            key={`ds${l.id}`}
            x1={l.x1}
            y1={l.y1}
            x2={l.x2}
            y2={l.y2}
            stroke="rgba(38,198,218,0.2)"
            strokeWidth="0.06"
            strokeDasharray="0.5 0.8"
            className="data-stream"
            style={{ animationDelay: `${l.delay * 0.7}s` }}
          />
        ))}
      </svg>

      {/* Floating dots */}
      {dots.map((d) => (
        <div
          key={d.id}
          className={`constellation-dot dot-${d.type}`}
          style={{
            left: `${d.x}%`,
            top: `${d.y}%`,
            width: d.size,
            height: d.size,
            backgroundColor: d.type === "dot" ? d.color : "transparent",
            borderColor: d.color,
            boxShadow: `0 0 ${d.size * 3}px ${d.color}40, 0 0 ${d.size * 6}px ${d.color}15`,
            animationDelay: `${d.delay}s`,
            animationDuration: `${d.duration}s`,
          }}
        />
      ))}

      {/* Ambient glow spots */}
      <div className="glow-spot glow-1" />
      <div className="glow-spot glow-2" />
      <div className="glow-spot glow-3" />

      <style jsx>{`
        .constellation-bg {
          position: fixed;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          overflow: hidden;
          opacity: 0.65;
        }

        .constellation-svg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
        }

        /* ── Nodes ── */
        .constellation-dot {
          position: absolute;
          border-radius: 50%;
          transform: translate(-50%, -50%);
          animation: floatPulse 4s ease-in-out infinite alternate;
          will-change: transform, opacity;
        }

        .dot-hex {
          border-radius: 2px;
          border: 1px solid;
          background: transparent !important;
          transform: translate(-50%, -50%) rotate(30deg);
          animation: floatHex 5s ease-in-out infinite alternate;
        }

        .dot-tri {
          border-radius: 0;
          background: transparent !important;
          border-left: 3px solid transparent;
          border-right: 3px solid transparent;
          border-bottom: 5px solid;
          width: 0 !important;
          height: 0 !important;
          animation: floatTri 4.5s ease-in-out infinite alternate;
        }

        /* ── Lines ── */
        .constellation-line {
          animation: linePulse 4s ease-in-out infinite alternate;
          will-change: opacity;
        }

        .data-stream {
          animation: streamFlow 2s linear infinite;
          will-change: stroke-dashoffset;
        }

        /* ── Ambient glows ── */
        .glow-spot {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          will-change: transform;
        }

        .glow-1 {
          width: 300px;
          height: 300px;
          background: radial-gradient(circle, rgba(0,190,140,0.08) 0%, transparent 70%);
          top: 10%;
          right: 15%;
          animation: driftSlow 20s ease-in-out infinite alternate;
        }

        .glow-2 {
          width: 250px;
          height: 250px;
          background: radial-gradient(circle, rgba(38,198,218,0.06) 0%, transparent 70%);
          bottom: 20%;
          left: 10%;
          animation: driftSlow 25s ease-in-out infinite alternate-reverse;
        }

        .glow-3 {
          width: 200px;
          height: 200px;
          background: radial-gradient(circle, rgba(100,255,218,0.05) 0%, transparent 70%);
          top: 50%;
          left: 50%;
          animation: driftSlow 18s ease-in-out infinite alternate;
        }

        /* ── Animations ── */
        @keyframes floatPulse {
          0% {
            transform: translate(-50%, -50%) translateY(0px);
            opacity: 0.4;
          }
          50% {
            opacity: 1;
          }
          100% {
            transform: translate(-50%, -50%) translateY(-8px);
            opacity: 0.6;
          }
        }

        @keyframes floatHex {
          0% {
            transform: translate(-50%, -50%) rotate(30deg) scale(0.9);
            opacity: 0.3;
          }
          50% {
            opacity: 0.9;
          }
          100% {
            transform: translate(-50%, -50%) rotate(90deg) scale(1.1);
            opacity: 0.5;
          }
        }

        @keyframes floatTri {
          0% {
            transform: translate(-50%, -50%) rotate(0deg);
            opacity: 0.3;
          }
          50% {
            opacity: 0.8;
          }
          100% {
            transform: translate(-50%, -50%) rotate(15deg) translateY(-6px);
            opacity: 0.4;
          }
        }

        @keyframes linePulse {
          0% { opacity: 0.3; }
          50% { opacity: 1; }
          100% { opacity: 0.4; }
        }

        @keyframes streamFlow {
          to { stroke-dashoffset: -2.6; }
        }

        @keyframes driftSlow {
          0% { transform: translate(0, 0); }
          100% { transform: translate(30px, -20px); }
        }

        /* Reduce motion for accessibility */
        @media (prefers-reduced-motion: reduce) {
          .constellation-dot,
          .constellation-line,
          .data-stream,
          .glow-spot {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
