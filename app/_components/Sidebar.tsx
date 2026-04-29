"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { sections } from "../_data/nav";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar-scroll sticky top-14 hidden max-h-[calc(100vh-3.5rem)] w-64 shrink-0 overflow-y-auto border-r border-[color:var(--border)] py-8 pr-6 lg:block">
      <nav className="space-y-6">
        {sections.map((section) => (
          <div key={section.id}>
            <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-[color:var(--muted)]">
              {section.title}
            </div>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = pathname === item.slug;
                return (
                  <li key={item.slug}>
                    <Link
                      href={item.slug}
                      className={[
                        "flex items-center justify-between rounded-md px-2 py-1.5 text-sm transition-colors",
                        active
                          ? "bg-[color:var(--accent-soft)] text-[color:var(--accent)]"
                          : "text-[color:var(--foreground)]/80 hover:bg-[color:var(--accent-soft)]/60 hover:text-[color:var(--foreground)]",
                      ].join(" ")}
                    >
                      <span className="truncate">{item.title}</span>
                      {item.tag ? (
                        <span className="ml-2 shrink-0 rounded-full border border-[color:var(--accent)]/30 bg-[color:var(--accent)]/10 px-1.5 py-0.5 text-[10px] font-medium text-[color:var(--accent)]">
                          {item.tag}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
