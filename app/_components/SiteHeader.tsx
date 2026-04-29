import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-[color:var(--border)] bg-[color:var(--background)]/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 text-sm font-semibold tracking-tight"
        >
          <span
            aria-hidden
            className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-violet-500 to-fuchsia-500 text-[11px] font-bold text-white"
          >
            FE
          </span>
          <span>前端 → Node 全栈</span>
        </Link>
        <nav className="hidden items-center gap-5 text-sm text-[color:var(--muted)] sm:flex">
          <Link href="/intro" className="hover:text-[color:var(--foreground)]">
            起步
          </Link>
          <Link href="/backend/routing" className="hover:text-[color:var(--foreground)]">
            后端
          </Link>
          <Link href="/db/mysql" className="hover:text-[color:var(--foreground)]">
            数据库
          </Link>
          <Link href="/ops/deploy" className="hover:text-[color:var(--foreground)]">
            部署
          </Link>
          <Link href="/resources" className="hover:text-[color:var(--foreground)]">
            资源
          </Link>
        </nav>
        <div className="ml-auto text-xs text-[color:var(--muted)]">
          Next.js 16 · React 19 · 2026
        </div>
      </div>
    </header>
  );
}
