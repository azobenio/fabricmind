import { cn } from "@/lib/cn";

/**
 * Decorative constellation behind hero areas. The layout is deterministic (seeded), so the
 * server and the browser render identical markup. Positions are percentages of the container.
 */

interface Dot {
  x: number;
  y: number;
  size: number;
  delay: number;
  duration: number;
}

interface Line {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  delay: number;
  flowing: boolean;
}

const COLS = 9;
const ROWS = 6;
const MAX_LINES = 34;
const LINK_DISTANCE = 19;

function seeded(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 49297;
  return x - Math.floor(x);
}

const round = (n: number) => Math.round(n * 100) / 100;

function build(): { dots: Dot[]; lines: Line[] } {
  const dots: Dot[] = [];
  const cellW = 100 / COLS;
  const cellH = 100 / ROWS;

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const seed = row * COLS + col;
      if (seeded(seed * 97 + 13) < 0.3) continue; // leave gaps for an organic feel
      dots.push({
        x: round(col * cellW + cellW / 2 + (seeded(seed * 7 + 1) - 0.5) * cellW * 0.8),
        y: round(row * cellH + cellH / 2 + (seeded(seed * 13 + 3) - 0.5) * cellH * 0.8),
        size: round(2 + seeded(seed * 9) * 2.5),
        delay: round(seeded(seed * 23 + 11) * 6),
        duration: round(4 + seeded(seed * 29 + 13) * 4),
      });
    }
  }

  const lines: Line[] = [];
  for (let i = 0; i < dots.length && lines.length < MAX_LINES; i++) {
    for (let j = i + 1; j < dots.length && lines.length < MAX_LINES; j++) {
      const distance = Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y);
      if (distance < LINK_DISTANCE) {
        lines.push({
          x1: dots[i].x,
          y1: dots[i].y,
          x2: dots[j].x,
          y2: dots[j].y,
          delay: round(seeded(i * 41 + j * 43) * 5),
          flowing: lines.length % 4 === 0,
        });
      }
    }
  }

  return { dots, lines };
}

const { dots, lines } = build();

export function Constellation({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {lines.map((line, i) => (
          <line
            key={i}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            vectorEffect="non-scaling-stroke"
            strokeWidth={1}
            strokeDasharray={line.flowing ? "4 6" : undefined}
            className={cn("stroke-brand/25", line.flowing ? "animate-flow" : "animate-twinkle")}
            style={{ animationDelay: `${line.delay}s` }}
          />
        ))}
      </svg>
      {dots.map((dot, i) => (
        <span
          key={i}
          className="absolute -translate-x-1/2 -translate-y-1/2 animate-twinkle rounded-full bg-brand-soft shadow-[0_0_8px_var(--brand)]"
          style={{
            left: `${dot.x}%`,
            top: `${dot.y}%`,
            width: dot.size,
            height: dot.size,
            animationDelay: `${dot.delay}s`,
            animationDuration: `${dot.duration}s`,
          }}
        />
      ))}
    </div>
  );
}
