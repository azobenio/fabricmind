/** Bantaflow-style brain logo for FabricMind */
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
        <linearGradient id="fmBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4338ca" />
          <stop offset="40%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
        <linearGradient id="fmCyan" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#06b6d4" />
          <stop offset="100%" stopColor="#3b82f6" />
        </linearGradient>
        <filter id="fmGlow">
          <feGaussianBlur stdDeviation="0.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Background */}
      <rect width="32" height="32" rx="7" fill="#0d0f1a" />
      <rect width="32" height="32" rx="7" fill="url(#fmBg)" opacity="0.15" />

      {/* Outer ring */}
      <circle
        cx="16" cy="16" r="12"
        fill="none" stroke="url(#fmBg)" strokeWidth="0.8" opacity="0.5"
        strokeDasharray="4 2 1.5 2"
      />

      {/* Brain — left hemisphere */}
      <path
        d="M 15 7 C 10.5 7, 7 10, 7 14 C 7 18, 9 21, 11 22.5 C 12.5 23.5, 14 24, 15 24"
        fill="url(#fmBg)" stroke="rgba(196,181,253,0.4)" strokeWidth="0.5" opacity="0.9"
      />
      {/* Brain — right hemisphere */}
      <path
        d="M 17 7 C 21.5 7, 25 10, 25 14 C 25 18, 23 21, 21 22.5 C 19.5 23.5, 18 24, 17 24"
        fill="url(#fmBg)" stroke="rgba(196,181,253,0.4)" strokeWidth="0.5" opacity="0.9"
      />

      {/* Central sulcus — cyan */}
      <line x1="16" y1="7" x2="16" y2="24" stroke="url(#fmCyan)" strokeWidth="0.8" opacity="0.8" />

      {/* Gyri lines left */}
      <path d="M 9 11 Q 11.5 10, 14.5 12" stroke="rgba(196,181,253,0.35)" strokeWidth="0.6" strokeLinecap="round" />
      <path d="M 8 15 Q 11 13.5, 14.5 15" stroke="rgba(196,181,253,0.3)" strokeWidth="0.6" strokeLinecap="round" />
      <path d="M 9 19 Q 11.5 17.5, 14.5 19" stroke="rgba(196,181,253,0.25)" strokeWidth="0.6" strokeLinecap="round" />

      {/* Gyri lines right */}
      <path d="M 17.5 12 Q 20.5 10, 23 11" stroke="rgba(196,181,253,0.35)" strokeWidth="0.6" strokeLinecap="round" />
      <path d="M 17.5 15 Q 21 13.5, 24 15" stroke="rgba(196,181,253,0.3)" strokeWidth="0.6" strokeLinecap="round" />
      <path d="M 17.5 19 Q 20.5 17.5, 23 19" stroke="rgba(196,181,253,0.25)" strokeWidth="0.6" strokeLinecap="round" />

      {/* Synaptic nodes */}
      <circle cx="16" cy="9" r="1.2" fill="#e0d4ff" filter="url(#fmGlow)" />
      <circle cx="12" cy="14" r="1" fill="#06b6d4" filter="url(#fmGlow)" />
      <circle cx="20" cy="14" r="1" fill="#3b82f6" filter="url(#fmGlow)" />
      <circle cx="16" cy="20" r="1" fill="#8b5cf6" filter="url(#fmGlow)" />

      {/* Neural connections */}
      <g opacity="0.35" strokeWidth="0.5" fill="none">
        <line x1="16" y1="9" x2="12" y2="14" stroke="#c4b5fd" />
        <line x1="16" y1="9" x2="20" y2="14" stroke="#c4b5fd" />
        <line x1="12" y1="14" x2="16" y2="20" stroke="#06b6d4" />
        <line x1="20" y1="14" x2="16" y2="20" stroke="#3b82f6" />
      </g>
    </svg>
  );
}
