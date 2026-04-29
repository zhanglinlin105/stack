import type { Metadata } from "next";
import { ChapterHeader } from "../../../_components/ChapterHeader";
import { ChapterFooter } from "../../../_components/ChapterFooter";
import { Callout } from "../../../_components/Callout";

export const metadata: Metadata = {
  title: "Next.js 后端能力：Route Handlers + Server Actions",
  description:
    "在 Next.js 16 里写接口的两条主路：Route Handlers 对外提供 REST；Server Actions 处理表单与受保护的数据变更。",
};

export default function RoutingPage() {
  return (
    <article>
      <ChapterHeader
        eyebrow="后端基本功 · 第 4 章"
        title="Next.js 后端能力：Route Handlers + Server Actions"
        duration="10 分钟"
        lead="Next.js 16 在 app/ 目录下提供两种后端编程模型：对外的 Route Handlers（REST 接口）和对内的 Server Actions（React 表单动作）。两者都运行在 Node/Edge 服务端。"
      />

      <h2 id="map">一、全景：什么时候用哪个</h2>
      <table>
        <thead>
          <tr><th></th><th>Route Handlers</th><th>Server Actions</th></tr>
        </thead>
        <tbody>
          <tr><td>文件</td><td><code>app/**/route.ts</code></td><td>任意 <code>.ts</code> 文件中 <code>"use server"</code></td></tr>
          <tr><td>调用方</td><td>浏览器 fetch / 第三方 / webhook</td><td>React 组件 / 表单 action</td></tr>
          <tr><td>返回</td><td><code>Response</code> 对象（JSON / 文本 / 流）</td><td>任意可序列化值</td></tr>
          <tr><td>适合</td><td>对外 API、webhook、文件下载</td><td>内部数据变更、表单提交</td></tr>
        </tbody>
      </table>
      <Callout variant="tip" title="一句话选择">
        <p>
          被外部系统（移动端、第三方、自动化）调用 → Route Handler。
          只在你自己 UI 里用、想少写 fetch 代码 → Server Action。
        </p>
      </Callout>

      <h2 id="route-handlers">二、Route Handlers：写一个真正的 REST 接口</h2>
      <p>在 <code>app/api/posts/route.ts</code> 里导出方法名就是对应的 HTTP 方法：</p>

      <pre><code>{`// app/api/posts/route.ts
import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const CreatePost = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1),
});

export async function GET(req: NextRequest) {
  const page = Number(req.nextUrl.searchParams.get("page") ?? "1");
  const pageSize = 20;

  const posts = await db.post.findMany({
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return Response.json({ page, posts });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = CreatePost.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "VALIDATION", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const post = await db.post.create({ data: parsed.data });
  return Response.json(post, {
    status: 201,
    headers: { Location: \`/api/posts/\${post.id}\` },
  });
}`}</code></pre>

      <h3 id="dynamic">动态段：params 现在是 Promise</h3>
      <p>Next.js 16 里 <code>params</code> 返回的是 Promise，必须 <code>await</code>：</p>

      <pre><code>{`// app/api/posts/[id]/route.ts
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const post = await db.post.findUnique({ where: { id: Number(id) } });
  if (!post) return new Response("Not Found", { status: 404 });
  return Response.json(post);
}`}</code></pre>

      <h3 id="streaming">流式响应</h3>
      <p>Route Handler 可以直接返回 <code>ReadableStream</code>，常用于 LLM 流式接口：</p>

      <pre><code>{`export async function GET() {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      for (const word of ["Hello ", "world ", "from ", "Next.js"]) {
        controller.enqueue(encoder.encode(word));
        await new Promise((r) => setTimeout(r, 200));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}`}</code></pre>

      <h2 id="server-actions">三、Server Actions：写一个表单提交</h2>
      <p>
        Server Action 是"标了 <code>'use server'</code> 的 async 函数"。它会被 React 序列化成一个 POST 端点，
        由客户端通过 <code>&lt;form action={`{fn}`}&gt;</code> 或 <code>startTransition</code> 触发。
      </p>

      <pre><code>{`// app/posts/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

const CreatePost = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1),
});

export async function createPost(_prev: unknown, formData: FormData) {
  const session = await auth();
  if (!session?.user) {
    return { ok: false, error: "UNAUTHORIZED" as const };
  }

  const parsed = CreatePost.safeParse({
    title: formData.get("title"),
    content: formData.get("content"),
  });
  if (!parsed.success) {
    return { ok: false, error: "VALIDATION" as const, issues: parsed.error.flatten() };
  }

  const post = await db.post.create({
    data: { ...parsed.data, authorId: session.user.id },
  });

  // 让博客列表页重新拉数据
  revalidatePath("/posts");
  redirect(\`/posts/\${post.id}\`);
}`}</code></pre>

      <p>在客户端组件中用 <code>useActionState</code> 绑定：</p>

      <pre><code>{`// app/posts/new/page.tsx
"use client";
import { useActionState } from "react";
import { createPost } from "../actions";

export default function NewPostPage() {
  const [state, action, pending] = useActionState(createPost, null);

  return (
    <form action={action} className="space-y-3">
      <input name="title" className="input" required />
      <textarea name="content" className="input" required />
      <button disabled={pending}>{pending ? "提交中…" : "发布"}</button>

      {state?.ok === false && state.error === "VALIDATION" && (
        <pre className="text-xs text-rose-600">
          {JSON.stringify(state.issues?.fieldErrors, null, 2)}
        </pre>
      )}
    </form>
  );
}`}</code></pre>

      <Callout variant="danger" title="Server Action 也会被直接 POST">
        <p>
          Server Action 暴露为真实的 HTTP 端点，任何人都可以直接 POST 过来。
          所以<strong>每个 action 内部都要自己做鉴权和输入校验</strong>，不能依赖调用方是"自家前端"。
        </p>
      </Callout>

      <h2 id="caching">四、缓存与重新校验</h2>
      <p>
        在 Next.js 16 里，数据获取默认"不缓存"。想缓存有两种姿势，按场景挑：
      </p>
      <ul>
        <li><strong>用 <code>use cache</code> 指令</strong>（需在 <code>next.config.ts</code> 里开启 <code>cacheComponents: true</code>）。</li>
        <li><strong>手动写 HTTP <code>Cache-Control</code></strong> 并在 Action 里调用 <code>revalidatePath</code> / <code>revalidateTag</code>。</li>
      </ul>

      <pre><code>{`// lib/data.ts —— 数据级缓存
import { cacheLife } from "next/cache";

export async function getHotPosts() {
  "use cache";
  cacheLife("minutes");      // 预设：seconds / minutes / hours / days / weeks
  return db.post.findMany({ orderBy: { views: "desc" }, take: 10 });
}

// actions.ts —— 变更后失效
import { revalidateTag } from "next/cache";

export async function publishPost(id: number) {
  "use server";
  await db.post.update({ where: { id }, data: { published: true } });
  revalidateTag("hot-posts");    // 失效所有带这个 tag 的缓存
}`}</code></pre>

      <h2 id="middleware">五、中间件（Proxy）：统一鉴权 / 重写 / 限流</h2>
      <p>
        Next.js 16 里 <code>middleware.ts</code> 改名为 <code>proxy.ts</code>，
        放在项目根目录，可以在请求到达 handler 之前拦截：
      </p>

      <pre><code>{`// proxy.ts  （Next.js 16 中取代旧的 middleware.ts）
import { NextRequest, NextResponse } from "next/server";

export default function proxy(req: NextRequest) {
  // 仅保护 /admin 前缀
  if (req.nextUrl.pathname.startsWith("/admin")) {
    const session = req.cookies.get("sid");
    if (!session) {
      const url = new URL("/login", req.url);
      url.searchParams.set("from", req.nextUrl.pathname);
      return NextResponse.redirect(url);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};`}</code></pre>

      <Callout variant="warn" title="Proxy 只适合轻量判断">
        <p>
          Proxy 运行在 Edge runtime，没有 Node.js 完整 API。
          数据库查询、哈希密码这类重活放到 Route Handler 或 Action 里，proxy 只做路由级的 gate。
        </p>
      </Callout>

      <h2 id="error">六、错误与响应封装</h2>
      <p>把响应格式统一成一个小工具，避免到处重复：</p>

      <pre><code>{`// lib/http.ts
export function ok<T>(data: T, init?: ResponseInit) {
  return Response.json({ ok: true, data }, init);
}
export function fail(
  code: string,
  message: string,
  status = 400,
  extra?: Record<string, unknown>
) {
  return Response.json({ ok: false, error: { code, message, ...extra } }, { status });
}

// 用法
import { ok, fail } from "@/lib/http";

export async function POST(req: Request) {
  const parsed = Schema.safeParse(await req.json());
  if (!parsed.success) return fail("VALIDATION", "参数不合法", 400, { issues: parsed.error.flatten() });
  const record = await db.thing.create({ data: parsed.data });
  return ok(record, { status: 201 });
}`}</code></pre>

      <ChapterFooter slug="/backend/routing" />
    </article>
  );
}
