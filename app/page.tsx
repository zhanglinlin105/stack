import Link from "next/link";
import { SiteHeader } from "./_components/SiteHeader";
import { sections } from "./_data/nav";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-[color:var(--border)]">
          <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[color:var(--border)] bg-[color:var(--card)] px-3 py-1 text-xs text-[color:var(--muted)]">
              <span
                aria-hidden
                className="h-1.5 w-1.5 rounded-full bg-emerald-500"
              />
              面向前端开发者的 Node.js 全栈教学站 · Next.js 16 + React 19
            </div>
            <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              你已经会前端了。<br />
              现在来把<span className="text-[color:var(--accent)]">服务器这一侧</span>也拿下。
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-[color:var(--muted)]">
              这套指南专门为前端开发者设计：前端已有的知识（JS、异步、组件、TS）只做简要对齐，
              把精力花在你真正缺的那一半——Node.js 运行时、HTTP/REST 语义、鉴权安全、
              SQL 与 MySQL、ORM、缓存队列、Docker 部署。
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/intro"
                className="inline-flex h-11 items-center justify-center rounded-full bg-[color:var(--foreground)] px-6 text-sm font-medium text-[color:var(--background)] transition-opacity hover:opacity-90"
              >
                从第 1 章开始 →
              </Link>
              <Link
                href="/db/mysql"
                className="inline-flex h-11 items-center justify-center rounded-full border border-[color:var(--border)] bg-[color:var(--card)] px-6 text-sm font-medium hover:border-[color:var(--accent)]/60"
              >
                直接看 MySQL 深入
              </Link>
            </div>

            {/* Highlights */}
            <div className="mt-12 grid gap-4 sm:grid-cols-3">
              {[
                {
                  k: "10",
                  l: "个核心章节",
                  d: "按学习顺序组织，每章 6–15 分钟。",
                },
                {
                  k: "MySQL",
                  l: "重头戏详讲",
                  d: "索引、事务、隔离级别、连接池与常见坑。",
                },
                {
                  k: "Next.js 16",
                  l: "最新姿势",
                  d: "Route Handlers、Server Actions、use cache 指令。",
                },
              ].map((x) => (
                <div
                  key={x.l}
                  className="rounded-xl border border-[color:var(--border)] bg-[color:var(--card)] p-5"
                >
                  <div className="text-2xl font-bold text-[color:var(--accent)]">{x.k}</div>
                  <div className="mt-1 text-sm font-medium">{x.l}</div>
                  <div className="mt-1 text-xs leading-5 text-[color:var(--muted)]">{x.d}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Roadmap */}
        <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">学习路线图</h2>
              <p className="mt-1 text-sm text-[color:var(--muted)]">
                从心智模型到生产部署，按顺序走完即可获得一份可工作的全栈知识框架。
              </p>
            </div>
          </div>

          <div className="space-y-10">
            {sections.map((section, si) => (
              <div key={section.id}>
                <div className="mb-3 flex items-baseline gap-3">
                  <span className="text-xs font-semibold tracking-wider text-[color:var(--muted)]">
                    模块 {String(si + 1).padStart(2, "0")}
                  </span>
                  <h3 className="text-lg font-semibold">{section.title}</h3>
                </div>
                <p className="mb-4 max-w-2xl text-sm text-[color:var(--muted)]">
                  {section.intro}
                </p>
                <div className="grid gap-3 md:grid-cols-2">
                  {section.items.map((item) => (
                    <Link
                      key={item.slug}
                      href={item.slug}
                      className="group relative overflow-hidden rounded-xl border border-[color:var(--border)] bg-[color:var(--card)] p-5 transition-all hover:-translate-y-0.5 hover:border-[color:var(--accent)]/60 hover:shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h4 className="text-sm font-semibold tracking-tight">
                          {item.title}
                        </h4>
                        {item.tag ? (
                          <span className="shrink-0 rounded-full border border-[color:var(--accent)]/30 bg-[color:var(--accent)]/10 px-2 py-0.5 text-[10px] font-medium text-[color:var(--accent)]">
                            {item.tag}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-2 text-sm leading-6 text-[color:var(--muted)]">
                        {item.summary}
                      </p>
                      <div className="mt-4 flex items-center justify-between text-xs text-[color:var(--muted)]">
                        <span>{item.duration ?? ""}</span>
                        <span className="text-[color:var(--accent)] opacity-0 transition-opacity group-hover:opacity-100">
                          进入 →
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-5xl px-4 pb-24 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[color:var(--border)] bg-gradient-to-br from-[color:var(--accent-soft)] to-transparent p-8 sm:p-12">
            <h3 className="max-w-xl text-xl font-semibold sm:text-2xl">
              不是前端的补丁，而是从"写页面"到"设计服务"的完整升级。
            </h3>
            <p className="mt-2 max-w-2xl text-sm text-[color:var(--muted)]">
              每章都带可复制的示例代码，MySQL 章节还附了索引原理与事务实例。
              配合 <code>app/</code> 目录下的代码一起看效果最好。
            </p>
            <Link
              href="/intro"
              className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-[color:var(--accent)] px-5 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              开始第一章
            </Link>
          </div>
        </section>
      </main>
      <footer className="border-t border-[color:var(--border)] py-6 text-center text-xs text-[color:var(--muted)]">
        为前端开发者打造的 Node.js 全栈路线图 · 示例代码基于 Next.js 16 + React 19
      </footer>
    </>
  );
}
