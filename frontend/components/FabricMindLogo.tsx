/** FabricMind geometric F logo — teal-to-green with neural nodes */
export function FabricMindLogo({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="fmStem" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="#00706e" />
          <stop offset="100%" stopColor="#004b5a" />
        </linearGradient>
        <linearGradient id="fmTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#00be8c" />
          <stop offset="100%" stopColor="#32e69c" />
        </linearGradient>
        <linearGradient id="fmMid" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#009c8c" />
          <stop offset="100%" stopColor="#1ed28a" />
        </linearGradient>
        <filter id="fmGlow">
          <feGaussianBlur stdDeviation="0.4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Background */}
      <rect width="32" height="32" rx="7" fill="#080a10" />

      {/* Stem — vertical bar (parallelogram, leaning right at top) */}
      <polygon
        points="14,6 17,6 13.5,26 10.5,26"
        fill="url(#fmStem)"
        opacity="0.95"
      />

      {/* Top horizontal bar */}
      <polygon
        points="13.5,6 24,6 22.8,10 12.3,10"
        fill="url(#fmTop)"
        opacity="0.95"
      />

      {/* Middle horizontal bar */}
      <polygon
        points="12,14.5 20.5,14.5 19.6,18 11.1,18"
        fill="url(#fmMid)"
        opacity="0.9"
      />

      {/* Overlap highlight — top bar / stem intersection */}
      <polygon
        points="14,6 17,6 15.8,10 12.8,10"
        fill="#14c896"
        opacity="0.15"
      />

      {/* Overlap highlight — mid bar / stem intersection */}
      <polygon
        points="12.6,14.5 14.8,14.5 14.2,18 11.9,18"
        fill="#10b080"
        opacity="0.12"
      />

      {/* Neural nodes — glowing dots at key vertices */}
      <circle cx="24" cy="8" r="1.1" fill="#32e696" opacity="0.85" filter="url(#fmGlow)" />
      <circle cx="24" cy="8" r="0.4" fill="#c8ffe4" opacity="0.9" />

      <circle cx="20.5" cy="16.2" r="0.9" fill="#32e696" opacity="0.75" filter="url(#fmGlow)" />
      <circle cx="20.5" cy="16.2" r="0.35" fill="#c8ffe4" opacity="0.85" />

      <circle cx="12" cy="26" r="0.85" fill="#32e696" opacity="0.65" filter="url(#fmGlow)" />
      <circle cx="12" cy="26" r="0.3" fill="#c8ffe4" opacity="0.8" />

      <circle cx="15.5" cy="8" r="0.6" fill="#32e696" opacity="0.5" filter="url(#fmGlow)" />

      <circle cx="13" cy="16.2" r="0.6" fill="#32e696" opacity="0.5" filter="url(#fmGlow)" />

      {/* Neural connections — subtle lines between nodes */}
      <g opacity="0.2" strokeWidth="0.4" fill="none" stroke="#32e696">
        <line x1="24" y1="8" x2="15.5" y2="8" />
        <line x1="20.5" y1="16.2" x2="13" y2="16.2" />
        <line x1="15.5" y1="8" x2="13" y2="16.2" />
        <line x1="13" y1="16.2" x2="12" y2="26" />
        <line x1="24" y1="8" x2="20.5" y2="16.2" />
      </g>

      {/* Circuit traces — right side */}
      <g opacity="0.15" strokeWidth="0.35" fill="none" stroke="#00c88c">
        <line x1="24.8" y1="8" x2="27.5" y2="8" />
        <line x1="27.5" y1="8" x2="27.5" y2="5.5" />
        <line x1="27.5" y1="8" x2="27.5" y2="10" />
        <circle cx="27.5" cy="5.5" r="0.5" fill="#32e696" opacity="0.4" />
        <circle cx="27.5" cy="10" r="0.5" fill="#32e696" opacity="0.3" />
      </g>
    </svg>
  );
}
