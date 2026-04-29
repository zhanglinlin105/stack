import type { ReactNode } from "react";
import { SiteHeader } from "../_components/SiteHeader";
import { Sidebar } from "../_components/Sidebar";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-8 px-4 sm:px-6 lg:px-8">
        <Sidebar />
        <main className="prose min-w-0 flex-1 py-10 lg:py-14">{children}</main>
      </div>
      <footer className="border-t border-[color:var(--border)] py-6 text-center text-xs text-[color:var(--muted)]">
        为前端开发者打造的 Node.js 全栈路线图 · 示例代码基于 Next.js 16 + React 19
      </footer>
    </>
  );
}
