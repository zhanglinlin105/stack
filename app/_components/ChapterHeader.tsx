export function ChapterHeader({
  eyebrow,
  title,
  lead,
  duration,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  duration?: string;
}) {
  return (
    <header className="mb-10 border-b border-[color:var(--border)] pb-8">
      <div className="mb-3 flex items-center gap-3 text-xs">
        <span className="rounded-full bg-[color:var(--accent-soft)] px-2 py-0.5 font-medium text-[color:var(--accent)]">
          {eyebrow}
        </span>
        {duration ? (
          <span className="text-[color:var(--muted)]">预计 {duration}</span>
        ) : null}
      </div>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
      {lead ? (
        <p className="mt-3 max-w-2xl text-base leading-7 text-[color:var(--muted)]">{lead}</p>
      ) : null}
    </header>
  );
}
