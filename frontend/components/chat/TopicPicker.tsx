"use client";

import { useEffect, useState } from "react";
import {
  Check,
  ChevronDown,
  ClipboardList,
  Cog,
  Database,
  Factory,
  FileText,
  FlaskConical,
  GitBranch,
  Layers,
  LayoutGrid,
  Lock,
  MoreHorizontal,
  Rocket,
  Shield,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { getCategories, type Category } from "@/lib/api";
import { getCategoryLabel, SMALL_CATEGORY_THRESHOLD } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { useLanguage } from "@/lib/i18n";
import { MenuItem, Popover } from "@/components/ui/Popover";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "Getting Started": Rocket,
  "Data Engineering": Cog,
  "Data Factory": Factory,
  "Data Warehouse": Database,
  "Data Science": FlaskConical,
  "Real-Time Intelligence": Zap,
  OneLake: Layers,
  Administration: Shield,
  Governance: ClipboardList,
  Security: Lock,
  General: FileText,
  "CI/CD": GitBranch,
};

interface TopicPickerProps {
  value: string | null;
  onChange: (category: string | null) => void;
}

/** Limits the documentation search to one category. Small categories are grouped under "Others". */
export function TopicPicker({ value, onChange }: TopicPickerProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [othersOpen, setOthersOpen] = useState(false);
  const { t, language } = useLanguage();

  useEffect(() => {
    getCategories().then(setCategories);
  }, []);

  const main = categories.filter((c) => c.doc_count >= SMALL_CATEGORY_THRESHOLD);
  const small = categories.filter((c) => c.doc_count < SMALL_CATEGORY_THRESHOLD);
  const smallSelected = small.some((c) => c.category === value);
  const showSmall = othersOpen || smallSelected;
  const ActiveIcon = value ? CATEGORY_ICONS[value] ?? FileText : LayoutGrid;

  function renderItem(category: Category, close: () => void, nested = false) {
    const Icon = CATEGORY_ICONS[category.category] ?? FileText;
    const selected = category.category === value;
    return (
      <MenuItem
        key={category.category}
        active={selected}
        className={cn(nested && "pl-7")}
        onClick={() => {
          onChange(selected ? null : category.category);
          close();
        }}
      >
        <Icon size={15} className={selected ? "text-brand" : "text-muted"} />
        <span className="min-w-0 flex-1 truncate">{getCategoryLabel(category.category, language)}</span>
        <span className="text-[11px] text-faint tabular-nums">{category.doc_count}</span>
      </MenuItem>
    );
  }

  return (
    <Popover
      side="top"
      className="w-64"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          onClick={() => {
            if (!open && categories.length === 0) getCategories().then(setCategories);
            toggle();
          }}
          aria-expanded={open}
          title={t("topic.choose")}
          className={cn(
            "inline-flex h-8 min-w-0 items-center gap-1.5 rounded-md border px-2.5 text-[12.5px] font-medium transition-colors",
            value
              ? "border-brand/40 bg-brand/10 text-brand"
              : "border-line-soft text-muted hover:bg-raised hover:text-fg"
          )}
        >
          <ActiveIcon size={14} className="shrink-0" />
          <span className="truncate">{value ? getCategoryLabel(value, language) : t("topic.all")}</span>
          <ChevronDown size={13} className={cn("shrink-0 opacity-60 transition-transform", open && "rotate-180")} />
        </button>
      )}
    >
      {(close) => (
        <>
          <MenuItem
            active={value === null}
            onClick={() => {
              onChange(null);
              close();
            }}
          >
            <LayoutGrid size={15} className={value === null ? "text-brand" : "text-muted"} />
            <span className="flex-1">{t("topic.all")}</span>
            {value === null && <Check size={14} className="text-brand" />}
          </MenuItem>
          {main.map((category) => renderItem(category, close))}
          {small.length > 0 && (
            <MenuItem onClick={() => setOthersOpen((open) => !open)} aria-expanded={showSmall}>
              <MoreHorizontal size={15} className={smallSelected ? "text-brand" : "text-muted"} />
              <span className="flex-1">{t("topic.others")}</span>
              <span className="text-[11px] text-faint tabular-nums">
                {small.reduce((sum, c) => sum + c.doc_count, 0)}
              </span>
              <ChevronDown size={13} className={cn("text-faint transition-transform", showSmall && "rotate-180")} />
            </MenuItem>
          )}
          {showSmall && small.map((category) => renderItem(category, close, true))}
        </>
      )}
    </Popover>
  );
}
