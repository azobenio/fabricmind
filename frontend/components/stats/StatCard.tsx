import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type Tone = "brand" | "info" | "warning" | "success" | "danger";

const TONES: Record<Tone, string> = {
  brand: "bg-brand/15 text-brand",
  info: "bg-info/15 text-info",
  warning: "bg-warning/15 text-warning",
  success: "bg-success/15 text-success",
  danger: "bg-danger/15 text-danger",
};

interface StatCardProps {
  value: React.ReactNode;
  label: string;
  icon?: LucideIcon;
  tone?: Tone;
}

export function StatCard({ value, label, icon: Icon, tone = "brand" }: StatCardProps) {
  return (
    <div className="rounded-lg border border-line-soft bg-surface p-4">
      {Icon && (
        <span className={cn("mb-3 grid size-8 place-items-center rounded-md", TONES[tone])}>
          <Icon size={16} />
        </span>
      )}
      <p className="text-2xl leading-none font-bold tabular-nums">{value}</p>
      <p className="mt-1.5 text-xs text-muted">{label}</p>
    </div>
  );
}
