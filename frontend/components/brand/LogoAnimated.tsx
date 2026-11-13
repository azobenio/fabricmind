"use client";

import { useId } from "react";

/**
 * Animated FabricMind emblem (geometric F, rings and data streams). It carries SVG filters and
 * animations, so it is reserved for hero-sized spots — use LogoMark everywhere else.
 */
export function LogoAnimated({ size = 120, className }: { size?: number; className?: string }) {
  // Several emblems can be on a page; gradient and filter ids must not collide.
  const p = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 300 300"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ display: "block" }}
      aria-hidden="true"
    >
      <defs>
        {/* Stem gradient — dark teal */}
        <linearGradient id={`${p}-fStem`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="#0c695a" />
          <stop offset="100%" stopColor="#054d43" />
        </linearGradient>

        {/* Top bar gradient — bright green */}
        <linearGradient id={`${p}-fTop`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2aac94" />
          <stop offset="100%" stopColor="#52c7aa" />
        </linearGradient>

        {/* Middle bar gradient */}
        <linearGradient id={`${p}-fMid`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1f937e" />
          <stop offset="100%" stopColor="#52c7aa" />
        </linearGradient>

        {/* Ring gradient */}
        <linearGradient id={`${p}-gRing`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2aac94" stopOpacity={0.7} />
          <stop offset="50%" stopColor="#26c6da" stopOpacity={0.4} />
          <stop offset="100%" stopColor="#2aac94" stopOpacity={0.7} />
        </linearGradient>

        <linearGradient id={`${p}-gTeal`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#054d43" />
          <stop offset="50%" stopColor="#117865" />
          <stop offset="100%" stopColor="#2aac94" />
        </linearGradient>

        {/* Filters */}
        <filter id={`${p}-glow`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id={`${p}-softGlow`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id={`${p}-neon`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="6" result="b1" />
          <feGaussianBlur stdDeviation="2.5" result="b2" />
          <feMerge>
            <feMergeNode in="b1" />
            <feMergeNode in="b2" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Hex data pattern */}
        <pattern id={`${p}-hex`} x="0" y="0" width="24" height="21" patternUnits="userSpaceOnUse">
          <polygon points="12,1 19,5 19,14 12,18 5,14 5,5"
            fill="none" stroke="rgba(42,172,148,0.1)" strokeWidth="0.5" />
        </pattern>

        <radialGradient id={`${p}-maskGrad`} cx="50%" cy="50%" r="50%">
          <stop offset="30%" stopColor="white" />
          <stop offset="100%" stopColor="black" />
        </radialGradient>
        <mask id={`${p}-cMask`}>
          <circle cx="150" cy="150" r="105" fill={`url(#${p}-maskGrad)`} />
        </mask>
      </defs>

      {/* ── BACKGROUND CIRCLE — glass effect ── */}
      <circle cx="150" cy="150" r="112" fill="rgba(20,20,20,0.5)" stroke={`url(#${p}-gRing)`} strokeWidth="1.5" opacity="0.9">
        <animate attributeName="stroke-dasharray" values="0 705;705 0;0 705" dur="8s" repeatCount="indefinite" />
      </circle>
      {/* Inner subtle gradient fill */}
      <circle cx="150" cy="150" r="110" fill={`url(#${p}-maskGrad)`} opacity="0.04" />

      {/* Hex pattern */}
      <circle cx="150" cy="150" r="108" fill={`url(#${p}-hex)`} mask={`url(#${p}-cMask)`} opacity="0.4" />

      {/* ── OUTER RINGS ── */}
      <g filter={`url(#${p}-softGlow)`}>
        <circle cx="150" cy="150" r="110" fill="none" stroke={`url(#${p}-gTeal)`} strokeWidth="1.8"
          strokeDasharray="24 12 6 12" opacity="0.45">
          <animateTransform attributeName="transform" type="rotate"
            from="0 150 150" to="360 150 150" dur="22s" repeatCount="indefinite" />
        </circle>
        <circle cx="150" cy="150" r="103" fill="none" stroke="#26c6da" strokeWidth="0.8"
          strokeDasharray="10 18 4 18" opacity="0.2">
          <animateTransform attributeName="transform" type="rotate"
            from="0 150 150" to="-360 150 150" dur="30s" repeatCount="indefinite" />
        </circle>
      </g>

      {/* ── CARDINAL NODES ── */}
      <g filter={`url(#${p}-glow)`}>
        <circle cx="150" cy="38" r="4" fill="#9ee0cb">
          <animate attributeName="r" values="3;5.5;3" dur="2.6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values=".6;1;.6" dur="2.6s" repeatCount="indefinite" />
        </circle>
        <circle cx="262" cy="150" r="4" fill="#2aac94">
          <animate attributeName="r" values="3;5.5;3" dur="2.2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values=".6;1;.6" dur="2.2s" repeatCount="indefinite" />
        </circle>
        <circle cx="150" cy="262" r="4" fill="#117865">
          <animate attributeName="r" values="3;5.5;3" dur="2.8s" repeatCount="indefinite" />
          <animate attributeName="opacity" values=".6;1;.6" dur="2.8s" repeatCount="indefinite" />
        </circle>
        <circle cx="38" cy="150" r="4" fill="#26c6da">
          <animate attributeName="r" values="3;5.5;3" dur="3s" repeatCount="indefinite" />
          <animate attributeName="opacity" values=".6;1;.6" dur="3s" repeatCount="indefinite" />
        </circle>
      </g>

      {/* ── THE GEOMETRIC "F" — parallelogram style ── */}
      <g filter={`url(#${p}-neon)`}>
        {/* Subtle glow behind F */}
        <ellipse cx="150" cy="150" rx="50" ry="60" fill="rgba(42,172,148,.05)" />

        {/* Stem — vertical parallelogram leaning right at top */}
        <polygon
          points="138,75 160,75 132,225 110,225"
          fill={`url(#${p}-fStem)`} opacity="0.95"
        />

        {/* Top horizontal bar — wide */}
        <polygon
          points="135,75 228,75 220,108 127,108"
          fill={`url(#${p}-fTop)`} opacity="0.95"
        />

        {/* Middle horizontal bar — shorter */}
        <polygon
          points="124,143 198,143 192,172 118,172"
          fill={`url(#${p}-fMid)`} opacity="0.92"
        />

        {/* Overlap highlight — top bar / stem intersection */}
        <polygon
          points="138,75 160,75 152,108 130,108"
          fill="#52c7aa" opacity="0.18"
        />

        {/* Overlap highlight — mid bar / stem intersection */}
        <polygon
          points="129,143 148,143 144,172 125,172"
          fill="#1f937e" opacity="0.14"
        />

        {/* Neural glow nodes at key vertices */}
        <circle cx="228" cy="91" r="4.5" fill="#52c7aa" opacity="0.85" filter={`url(#${p}-glow)`}>
          <animate attributeName="r" values="3.5;5.5;3.5" dur="2s" repeatCount="indefinite" />
        </circle>
        <circle cx="228" cy="91" r="1.8" fill="#c0ecdd" opacity="0.9" />

        <circle cx="198" cy="157" r="3.8" fill="#52c7aa" opacity="0.75" filter={`url(#${p}-glow)`}>
          <animate attributeName="r" values="3;5;3" dur="2.2s" repeatCount="indefinite" />
        </circle>
        <circle cx="198" cy="157" r="1.5" fill="#c0ecdd" opacity="0.85" />

        <circle cx="118" cy="225" r="3.5" fill="#52c7aa" opacity="0.65" filter={`url(#${p}-glow)`}>
          <animate attributeName="r" values="2.5;4.5;2.5" dur="2.4s" repeatCount="indefinite" />
        </circle>
        <circle cx="118" cy="225" r="1.3" fill="#c0ecdd" opacity="0.8" />

        {/* Small accent nodes */}
        <circle cx="148" cy="91" r="2.5" fill="#52c7aa" opacity="0.5" filter={`url(#${p}-glow)`} />
        <circle cx="132" cy="157" r="2.5" fill="#52c7aa" opacity="0.5" filter={`url(#${p}-glow)`} />
      </g>

      {/* ── NEURAL CONNECTIONS between nodes ── */}
      <g opacity="0.2" strokeWidth="1.2" fill="none" stroke="#52c7aa">
        <line x1="228" y1="91" x2="148" y2="91" />
        <line x1="198" y1="157" x2="132" y2="157" />
        <line x1="148" y1="91" x2="132" y2="157" />
        <line x1="132" y1="157" x2="118" y2="225" />
        <line x1="228" y1="91" x2="198" y2="157" />
      </g>

      {/* ── DATA STREAMS — right side ── */}
      <g filter={`url(#${p}-softGlow)`}>
        {/* Stream 1 — top right */}
        <path d="M 228 88 Q 248 80 260 68 Q 268 58 278 54"
          fill="none" stroke="#2aac94" strokeWidth="1.5" strokeDasharray="6 4" opacity="0.7">
          <animate attributeName="stroke-dashoffset" from="0" to="-20" dur="0.9s" repeatCount="indefinite" />
        </path>

        {/* Stream 2 — middle right */}
        <path d="M 198 155 Q 225 152 245 148 Q 260 144 278 140"
          fill="none" stroke="#26c6da" strokeWidth="2" strokeDasharray="8 4" opacity="0.8">
          <animate attributeName="stroke-dashoffset" from="0" to="-24" dur="0.75s" repeatCount="indefinite" />
        </path>

        {/* Stream 3 — bottom right */}
        <path d="M 162 222 Q 200 232 228 242 Q 248 248 268 250"
          fill="none" stroke="#117865" strokeWidth="1.5" strokeDasharray="6 4" opacity="0.7">
          <animate attributeName="stroke-dashoffset" from="0" to="-20" dur="1s" repeatCount="indefinite" />
        </path>

        {/* Endpoint — triangle */}
        <g transform="translate(278,54)" filter={`url(#${p}-glow)`}>
          <circle r="5" fill="#2aac94" opacity=".1" />
          <polygon points="0,-4.5 3.9,2.2 -3.9,2.2" fill="#9ee0cb" opacity=".8">
            <animate attributeName="opacity" values=".5;1;.5" dur="1.5s" repeatCount="indefinite" />
          </polygon>
        </g>

        {/* Endpoint — hexagon */}
        <g transform="translate(278,140)" filter={`url(#${p}-glow)`}>
          <circle r="6" fill="#26c6da" opacity=".08" />
          <polygon points="0,-5.5 4.8,-2.75 4.8,2.75 0,5.5 -4.8,2.75 -4.8,-2.75"
            fill="#26c6da" opacity=".8">
            <animate attributeName="opacity" values=".6;1;.6" dur="1.2s" repeatCount="indefinite" />
          </polygon>
        </g>

        {/* Endpoint — rotating square */}
        <g transform="translate(268,250)" filter={`url(#${p}-glow)`}>
          <circle r="5" fill="#117865" opacity=".1" />
          <rect x="-3.5" y="-3.5" width="7" height="7" rx="1.2" fill="#26c6da" opacity=".8">
            <animate attributeName="opacity" values=".5;1;.5" dur="1.8s" repeatCount="indefinite" />
            <animateTransform attributeName="transform" type="rotate"
              from="0" to="90" dur="4s" repeatCount="indefinite" />
          </rect>
        </g>

        {/* Flowing particles */}
        <circle r="2" fill="#9ee0cb" filter={`url(#${p}-glow)`} opacity="0">
          <animateMotion dur="1.3s" repeatCount="indefinite"
            path="M 228 88 Q 248 80 260 68 Q 268 58 278 54" />
          <animate attributeName="opacity" values="0;.85;0" dur="1.3s" repeatCount="indefinite" />
        </circle>
        <circle r="2.5" fill="#26c6da" filter={`url(#${p}-glow)`} opacity="0">
          <animateMotion dur="1.1s" repeatCount="indefinite" begin="0.3s"
            path="M 198 155 Q 225 152 245 148 Q 260 144 278 140" />
          <animate attributeName="opacity" values="0;.85;0" dur="1.1s" repeatCount="indefinite" begin="0.3s" />
        </circle>
        <circle r="2" fill="#2aac94" filter={`url(#${p}-glow)`} opacity="0">
          <animateMotion dur="1.4s" repeatCount="indefinite" begin="0.6s"
            path="M 162 222 Q 200 232 228 242 Q 248 248 268 250" />
          <animate attributeName="opacity" values="0;.85;0" dur="1.4s" repeatCount="indefinite" begin="0.6s" />
        </circle>
      </g>

      {/* ── SUBTLE CORNER ACCENTS ── */}
      <path d="M 32 52 L 38 46 L 44 52 L 38 58 Z"
        fill="none" stroke="#117865" strokeWidth="1" opacity=".4">
        <animateTransform attributeName="transform" type="rotate"
          from="0 38 52" to="360 38 52" dur="12s" repeatCount="indefinite" />
      </path>

      <g opacity=".35" transform="translate(268,48)">
        <line x1="0" y1="-5" x2="0" y2="5" stroke="#2aac94" strokeWidth="1.2" />
        <line x1="-5" y1="0" x2="5" y2="0" stroke="#2aac94" strokeWidth="1.2" />
        <circle cx="0" cy="0" r="2" fill="#9ee0cb" filter={`url(#${p}-glow)`}>
          <animate attributeName="r" values="1.5;3;1.5" dur="2s" repeatCount="indefinite" />
        </circle>
      </g>
    </svg>
  );
}
