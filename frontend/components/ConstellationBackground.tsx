"use client";

import { useMemo } from "react";

/**
 * ConstellationBackground — Full-viewport animated constellation
 * Grid-distributed for even coverage across the screen.
 * FabricMind identity: teal glow nodes + white dots + neural connections.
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

function sr(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 49297;
  return x - Math.floor(x);
}

export function ConstellationBackground() {
  const { dots, lines } = useMemo(() => {
    const dots: Dot[] = [];
    const COLS = 10;
    const ROWS = 7;
    const cellW = 100 / COLS;
    const cellH = 100 / ROWS;
    let id = 0;

    // Grid-based placement with jitter for even distribution
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const seed = row * COLS + col;
        // Skip some cells for organic feel (~65% fill)
        if (sr(seed * 97 + 13) < 0.35) continue;

        const jitterX = (sr(seed * 7 + 1) - 0.5) * cellW * 0.8;
        const jitterY = (sr(seed * 13 + 3) - 0.5) * cellH * 0.8;

        const colors = ["#ffffff", "#e3f7ef", "#c0ecdd", "#9ee0cb", "#78d3b9"];
        dots.push({
          id: id++,
          x: col * cellW + cellW / 2 + jitterX,
          y: row * cellH + cellH / 2 + jitterY,
          size: 2 + sr(seed * 9) * 4,
          color: colors[Math.floor(sr(seed * 17 + 7) * colors.length)],
          delay: sr(seed * 23 + 11) * 8,
          duration: 4 + sr(seed * 29 + 13) * 5,
          driftX: (sr(seed * 31 + 2) - 0.5) * 20,
          driftY: (sr(seed * 37 + 4) - 0.5) * 15,
        });
      }
    }

    // Connect nearby dots
    const lines: Line[] = [];
    let lid = 0;
    for (let i = 0; i < dots.length && lid < 50; i++) {
      for (let j = i + 1; j < dots.length && lid < 50; j++) {
        const dx = dots[i].x - dots[j].x;
        const dy = dots[i].y - dots[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 18) {
          lines.push({
            id: lid,
            x1: dots[i].x, y1: dots[i].y,
            x2: dots[j].x, y2: dots[j].y,
            delay: sr(i * 41 + j * 43) * 5,
            stream: lid % 4 === 0,
          });
          lid++;
        }
      }
    }

    return { dots, lines };
  }, []);

  return (
    <>
      <div className="constellation-wrap" aria-hidden="true">
        <svg className="constellation-lines" viewBox="0 0 100 100" preserveAspectRatio="none">
          {lines.map((l) => (
            <line
              key={l.id}
              x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2}
              className={l.stream ? "stream-line" : "connect-line"}
              style={{ animationDelay: `${l.delay}s` }}
            />
          ))}
        </svg>

        {dots.map((d) => (
          <div
            key={d.id}
            className="c-dot"
            style={{
              left: `${d.x}%`,
              top: `${d.y}%`,
              width: d.size,
              height: d.size,
              ["--drift-x" as string]: `${d.driftX}px`,
              ["--drift-y" as string]: `${d.driftY}px`,
              animationDelay: `${d.delay}s`,
              animationDuration: `${d.duration}s`,
            }}
          />
        ))}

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

        .constellation-lines {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
        }

        .connect-line {
          stroke: rgba(var(--accent-rgb), 0.18);
          stroke-width: 0.15;
          animation: lineFade 5s ease-in-out infinite alternate;
        }

        .stream-line {
          stroke: rgba(var(--accent-rgb), 0.28);
          stroke-width: 0.12;
          stroke-dasharray: 0.8 1.2;
          animation: streamMove 3s linear infinite;
        }

        .c-dot {
          position: absolute;
          border-radius: 50%;
          transform: translate(-50%, -50%);
          background: #ffffff;
          box-shadow:
            0 0 4px rgba(255, 255, 255, 0.9),
            0 0 12px rgba(var(--accent-rgb), 0.6),
            0 0 30px rgba(var(--accent-rgb), 0.2);
          animation: drift 6s ease-in-out infinite alternate;
          will-change: transform, opacity;
        }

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
          background: rgba(var(--accent-rgb), 0.12);
          top: 5%;
          right: 15%;
        }

        .g2 {
          width: 400px;
          height: 400px;
          background: rgba(38, 198, 218, 0.08);
          bottom: 10%;
          left: 8%;
          animation-delay: -8s;
        }

        .g3 {
          width: 350px;
          height: 350px;
          background: rgba(120, 211, 185, 0.06);
          top: 40%;
          left: 45%;
          animation-delay: -14s;
        }

        @keyframes drift {
          0% {
            transform: translate(-50%, -50%) translate(0, 0);
            opacity: 0.45;
          }
          50% { opacity: 1; }
          100% {
            transform: translate(-50%, -50%) translate(var(--drift-x), var(--drift-y));
            opacity: 0.55;
          }
        }

        @keyframes lineFade {
          0% { opacity: 0.3; }
          50% { opacity: 1; }
          100% { opacity: 0.4; }
        }

        @keyframes streamMove {
          to { stroke-dashoffset: -4; }
        }

        @keyframes glowDrift {
          0% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(30px, -20px) scale(1.1); }
          100% { transform: translate(-15px, 15px) scale(0.95); }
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
