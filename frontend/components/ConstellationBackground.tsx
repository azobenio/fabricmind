"use client";

import { useMemo } from "react";

/**
 * ConstellationBackground — CSS-animated constellation background
 * using FabricMind logo palette (teal/cyan/green).
 * Pure CSS animations = GPU-accelerated, zero JS frame loop.
 */

interface Dot {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  delay: number;
  duration: number;
  driftX: number;
  driftY: number;
}

interface Line {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  delay: number;
  stream: boolean;
}

const COLORS = ["#ffffff", "#e0fff6", "#d0f0ff", "#ffffff", "#c8ffe4"];

function sr(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 49297;
  return x - Math.floor(x);
}

export function ConstellationBackground() {
  const { dots, lines } = useMemo(() => {
    const dots: Dot[] = [];

    for (let i = 0; i < 50; i++) {
      dots.push({
        id: i,
        x: sr(i * 7 + 1) * 100,
        y: sr(i * 13 + 3) * 100,
        size: 4 + sr(i * 9) * 6,
        color: COLORS[Math.floor(sr(i * 17 + 7) * COLORS.length)],
        delay: sr(i * 23 + 11) * 8,
        duration: 4 + sr(i * 29 + 13) * 6,
        driftX: (sr(i * 31 + 2) - 0.5) * 30,
        driftY: (sr(i * 37 + 4) - 0.5) * 20,
      });
    }

    const lines: Line[] = [];
    let lid = 0;
    for (let i = 0; i < dots.length && lid < 35; i++) {
      for (let j = i + 1; j < dots.length && lid < 35; j++) {
        const dx = dots[i].x - dots[j].x;
        const dy = dots[i].y - dots[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 20) {
          lines.push({
            id: lid++,
            x1: dots[i].x,
            y1: dots[i].y,
            x2: dots[j].x,
            y2: dots[j].y,
            delay: sr(i * 41 + j * 43) * 5,
            stream: lid % 3 === 0,
          });
        }
      }
    }

    return { dots, lines };
  }, []);

  return (
    <>
      <div className="constellation-wrap" aria-hidden="true">
        {/* SVG lines layer */}
        <svg className="constellation-lines" viewBox="0 0 100 100" preserveAspectRatio="none">
          {lines.map((l) => (
            <line
              key={l.id}
              x1={l.x1} y1={l.y1}
              x2={l.x2} y2={l.y2}
              className={l.stream ? "stream-line" : "connect-line"}
              style={{ animationDelay: `${l.delay}s` }}
            />
          ))}
        </svg>

        {/* Dots layer */}
        {dots.map((d) => (
          <div
            key={d.id}
            className="c-dot"
            style={{
              left: `${d.x}%`,
              top: `${d.y}%`,
              width: d.size,
              height: d.size,
              ["--dot-color" as string]: d.color,
              ["--drift-x" as string]: `${d.driftX}px`,
              ["--drift-y" as string]: `${d.driftY}px`,
              animationDelay: `${d.delay}s`,
              animationDuration: `${d.duration}s`,
            }}
          />
        ))}

        {/* Large ambient glow blobs */}
        <div className="glow g1" />
        <div className="glow g2" />
        <div className="glow g3" />
      </div>

      <style jsx>{`
        .constellation-wrap {
          position: fixed;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          overflow: hidden;
        }

        /* ── SVG Lines ── */
        .constellation-lines {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
        }

        .connect-line {
          stroke: rgba(255, 255, 255, 0.2);
          stroke-width: 0.2;
          animation: lineFade 5s ease-in-out infinite alternate;
        }

        .stream-line {
          stroke: rgba(255, 255, 255, 0.3);
          stroke-width: 0.15;
          stroke-dasharray: 1 1.5;
          animation: streamMove 3s linear infinite;
        }

        /* ── Dots ── */
        .c-dot {
          position: absolute;
          border-radius: 50%;
          transform: translate(-50%, -50%);
          background: var(--dot-color);
          box-shadow:
            0 0 8px rgba(255, 255, 255, 0.8),
            0 0 20px rgba(0, 190, 140, 0.5),
            0 0 50px rgba(0, 190, 140, 0.2);
          animation: drift 6s ease-in-out infinite alternate;
          will-change: transform, opacity;
        }

        /* ── Ambient glows ── */
        .glow {
          position: absolute;
          border-radius: 50%;
          filter: blur(100px);
          animation: glowDrift 22s ease-in-out infinite alternate;
          will-change: transform;
        }

        .g1 {
          width: 500px;
          height: 500px;
          background: rgba(0, 190, 140, 0.15);
          top: 5%;
          right: 10%;
        }

        .g2 {
          width: 450px;
          height: 450px;
          background: rgba(38, 198, 218, 0.12);
          bottom: 15%;
          left: 5%;
          animation-delay: -8s;
        }

        .g3 {
          width: 400px;
          height: 400px;
          background: rgba(100, 255, 218, 0.1);
          top: 45%;
          left: 40%;
          animation-delay: -14s;
        }

        /* ── Keyframes ── */
        @keyframes drift {
          0% {
            transform: translate(-50%, -50%) translate(0, 0);
            opacity: 0.5;
          }
          50% {
            opacity: 1;
          }
          100% {
            transform: translate(-50%, -50%) translate(var(--drift-x), var(--drift-y));
            opacity: 0.6;
          }
        }

        @keyframes lineFade {
          0% { opacity: 0.3; }
          50% { opacity: 1; }
          100% { opacity: 0.4; }
        }

        @keyframes streamMove {
          to { stroke-dashoffset: -5; }
        }

        @keyframes glowDrift {
          0% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(40px, -30px) scale(1.15); }
          100% { transform: translate(-20px, 20px) scale(0.95); }
        }

        @media (prefers-reduced-motion: reduce) {
          .c-dot, .connect-line, .stream-line, .glow {
            animation: none !important;
          }
        }
      `}</style>
    </>
  );
}
