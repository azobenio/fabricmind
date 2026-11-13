/** Static FabricMind mark (the geometric F). Light enough to repeat in lists and headers. */
export function LogoMark({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="89 70 160 160"
      className={className}
      style={{ display: "block" }}
      aria-hidden="true"
    >
      <polygon points="138,75 160,75 132,225 110,225" fill="#0c695a" />
      <polygon points="135,75 228,75 220,108 127,108" fill="#2aac94" />
      <polygon points="124,143 198,143 192,172 118,172" fill="#1f937e" />
    </svg>
  );
}
