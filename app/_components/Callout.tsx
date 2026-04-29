import type { ReactNode } from "react";

type Variant = "info" | "tip" | "warn" | "danger";

const styles: Record<Variant, { bg: string; border: string; icon: string; label: string }> = {
  info: {
    bg: "bg-sky-500/5",
    border: "border-sky-500/30",
    icon: "ℹ",
    label: "说明",
  },
  tip: {
    bg: "bg-emerald-500/5",
    border: "border-emerald-500/30",
    icon: "✓",
    label: "小贴士",
  },
  warn: {
    bg: "bg-amber-500/5",
    border: "border-amber-500/30",
    icon: "!",
    label: "注意",
  },
  danger: {
    bg: "bg-rose-500/5",
    border: "border-rose-500/30",
    icon: "✖",
    label: "坑",
  },
};

export function Callout({
  variant = "info",
  title,
  children,
}: {
  variant?: Variant;
  title?: string;
  children: ReactNode;
}) {
  const s = styles[variant];
  return (
    <div
      className={`my-4 rounded-lg border ${s.border} ${s.bg} px-4 py-3 text-sm leading-6`}
    >
      <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[color:var(--foreground)]/80">
        <span
          aria-hidden
          className="flex h-4 w-4 items-center justify-center rounded-full border border-current text-[10px]"
        >
          {s.icon}
        </span>
        <span>{title ?? s.label}</span>
      </div>
      <div className="text-[color:var(--foreground)]/85 [&>p]:my-1">{children}</div>
    </div>
  );
}
