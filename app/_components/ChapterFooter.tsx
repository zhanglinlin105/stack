import Link from "next/link";
import { getAdjacent } from "../_data/nav";

export function ChapterFooter({ slug }: { slug: string }) {
  const { prev, next } = getAdjacent(slug);
  if (!prev && !next) return null;
  return (
    <div className="mt-16 grid gap-3 border-t border-[color:var(--border)] pt-6 sm:grid-cols-2">
      {prev ? (
        <Link
          href={prev.slug}
          className="group rounded-lg border border-[color:var(--border)] px-4 py-3 transition-colors hover:border-[color:var(--accent)]/60"
        >
          <div className="text-[11px] uppercase tracking-wider text-[color:var(--muted)]">
            ← 上一章
          </div>
          <div className="mt-1 text-sm font-medium text-[color:var(--foreground)] group-hover:text-[color:var(--accent)]">
            {prev.title}
          </div>
        </Link>
      ) : (
        <div />
      )}
      {next ? (
        <Link
          href={next.slug}
          className="group rounded-lg border border-[color:var(--border)] px-4 py-3 text-right transition-colors hover:border-[color:var(--accent)]/60"
        >
          <div className="text-[11px] uppercase tracking-wider text-[color:var(--muted)]">
            下一章 →
          </div>
          <div className="mt-1 text-sm font-medium text-[color:var(--foreground)] group-hover:text-[color:var(--accent)]">
            {next.title}
          </div>
        </Link>
      ) : (
        <div />
      )}
    </div>
  );
}
