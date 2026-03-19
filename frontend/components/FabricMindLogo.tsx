/** FabricMind logo — uses the official PNG logo with glow effect */
import Image from "next/image";

export function FabricMindLogo({ size = 28 }: { size?: number }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: "8px",
        overflow: "hidden",
        filter: "drop-shadow(0 0 6px rgba(0, 190, 140, 0.4))",
      }}
    >
      <Image
        src="/logo.png"
        alt="FabricMind Logo"
        width={size}
        height={size}
        style={{ objectFit: "contain" }}
        priority
      />
    </span>
  );
}
