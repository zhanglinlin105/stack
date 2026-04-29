import type { Metadata } from "next";
import { ChapterHeader } from "../../_components/ChapterHeader";
import { ChapterFooter } from "../../_components/ChapterFooter";
import { Callout } from "../../_components/Callout";

export const metadata: Metadata = {
  title: "Node.js 核心：运行时、模块、I/O",
  description:
    "事件循环、CommonJS 与 ESM、fs / stream / path、进程与环境变量、npm 生态——前端转 Node 的最小必备。",
};

export default function NodePage() {
  return (
    <article>
      <ChapterHeader
        eyebrow="起步 · 第 2 章"
        title="Node.js 核心：运行时、模块、I/O"
        duration="10 分钟"
        lead="JavaScript 你已经会了，这一章只讲浏览器里没有的那部分：事件循环、模块系统、文件/流、进程与 npm。"
      />

      <h2 id="what-is-node">一、Node.js 到底是什么</h2>
      <p>
        Node.js = V8 引擎（和浏览器一样） + libuv（跨平台 I/O 库） + 一堆内置模块（fs、net、http……）。
        它让 JS 能跑在服务器上，能开监听端口、读写文件、操作 TCP。
      </p>
      <p>
        跟浏览器相比，Node 里<strong>没有 window、document、DOM</strong>，
        但多了 <code>process</code>、<code>Buffer</code>、<code>__dirname</code>、<code>fs</code>、<code>http</code> 等全局对象和内置模块。
      </p>

      <h2 id="event-loop">二、事件循环：一图搞清</h2>
      <p>
        Node 的事件循环分多个阶段（timers → pending callbacks → poll → check → close）。
        你不需要死记阶段名，记住三条规则就够用：
      </p>
      <ul>
        <li><code>setTimeout</code>/<code>setInterval</code> 在 timers 阶段。</li>
        <li><code>setImmediate</code> 在 check 阶段（poll 之后）。</li>
        <li><code>process.nextTick</code> 和 Promise 微任务在每个阶段切换之间执行，优先级最高。</li>
      </ul>

      <pre><code>{`console.log("1 sync");

setTimeout(() => console.log("4 timeout 0"), 0);
setImmediate(() => console.log("5 immediate"));

Promise.resolve().then(() => console.log("3 microtask"));
process.nextTick(() => console.log("2 nextTick"));

// 输出顺序: 1 sync → 2 nextTick → 3 microtask → 4 timeout 0 → 5 immediate`}</code></pre>

      <Callout variant="warn" title="事件循环不是并发">
        <p>
          Node 仍然是单线程。异步只是"把等待让出来"，并不是"多 CPU 并行跑"。
          真正的 CPU 并行要靠 <code>worker_threads</code> 或多进程（cluster / PM2 / 多实例部署）。
        </p>
      </Callout>

      <h2 id="modules">三、模块系统：CommonJS vs ESM</h2>
      <p>
        Node 历史上用 CommonJS（<code>require</code> / <code>module.exports</code>），
        现代项目（包括 Next.js）几乎都是 ESM（<code>import</code> / <code>export</code>）。你大概率只需要记住 ESM 的用法：
      </p>

      <pre><code>{`// lib/math.ts
export function add(a: number, b: number) {
  return a + b;
}
export const PI = 3.14159;

// app/api/route.ts
import { add, PI } from "@/lib/math";`}</code></pre>

      <p>辨别两种格式的小技巧：</p>
      <ul>
        <li><code>package.json</code> 里 <code>"type": "module"</code> → ESM。</li>
        <li>文件扩展名 <code>.mjs</code> → ESM；<code>.cjs</code> → CommonJS。</li>
        <li>Next.js 项目默认 ESM，TS 编译也走 ESM。</li>
      </ul>

      <h2 id="fs">四、fs / path / stream：和真实世界打交道</h2>
      <p>
        前端只能通过 <code>fetch</code>、<code>File</code> API 摸到文件边缘。
        Node 里 <code>fs</code> 可以直接读写磁盘，<code>path</code> 帮你处理跨平台路径：
      </p>

      <pre><code>{`import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const file = path.join(process.cwd(), "data", "users.json");

// 小文件：一次读完
const raw = await readFile(file, "utf8");
const users = JSON.parse(raw);

// 大文件：用流，避免一次性占满内存
import { createReadStream } from "node:fs";
const stream = createReadStream(file, { encoding: "utf8" });
for await (const chunk of stream) {
  // 分块处理
}`}</code></pre>

      <Callout variant="tip" title="为什么要用 node: 前缀">
        <p>
          从 Node 16 起推荐写 <code>{`import fs from "node:fs"`}</code>，
          能清晰表明这是内置模块，避免被 npm 上的同名包误伤。
        </p>
      </Callout>

      <h2 id="process-env">五、进程与环境变量</h2>
      <p>
        服务器上没有"localStorage"。配置、密钥、数据库连接字符串都通过<strong>环境变量</strong>注入：
      </p>

      <pre><code>{`// 用 .env.local（开发）或 部署平台的环境变量设置
// DATABASE_URL=mysql://user:pass@localhost:3306/app

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

// Next.js：只有以 NEXT_PUBLIC_ 开头的变量会暴露到浏览器
// 不带前缀 = 只在服务端可见（你想要的默认）`}</code></pre>

      <Callout variant="danger" title="永远不要把密钥写进代码">
        <p>
          API Key / 数据库密码 / JWT Secret 一定走环境变量，
          <code>.env.local</code> 要加进 <code>.gitignore</code>。一旦提交到 Git，视为已泄露，立即轮换。
        </p>
      </Callout>

      <h2 id="npm">六、npm 生态：常备工具链</h2>
      <p>前端同学对 npm 已经很熟，下面这些是后端侧你可能还没用过的：</p>
      <table>
        <thead>
          <tr>
            <th>包</th>
            <th>用途</th>
            <th>为什么选它</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><code>zod</code> / <code>valibot</code></td><td>运行时 schema 校验</td><td>请求体、环境变量、第三方 API 响应都该过它。</td></tr>
          <tr><td><code>argon2</code> / <code>bcryptjs</code></td><td>密码哈希</td><td>绝对不要自己 SHA256 存密码。</td></tr>
          <tr><td><code>jose</code></td><td>JWT 签发/校验</td><td>维护好、API 现代。</td></tr>
          <tr><td><code>mysql2</code> / <code>pg</code></td><td>数据库驱动</td><td>支持连接池、prepared statement。</td></tr>
          <tr><td><code>prisma</code> / <code>drizzle-orm</code></td><td>ORM</td><td>类型安全查询、自动迁移。</td></tr>
          <tr><td><code>ioredis</code></td><td>Redis 客户端</td><td>连接池、pipeline、cluster 支持完整。</td></tr>
          <tr><td><code>bullmq</code></td><td>队列</td><td>基于 Redis，最流行的 Node 队列库。</td></tr>
          <tr><td><code>pino</code></td><td>结构化日志</td><td>比 console.log 快得多，JSON 输出易采集。</td></tr>
        </tbody>
      </table>

      <h2 id="error">七、错误处理：一个不能漏的坑</h2>
      <p>Node 里有两种"顶层错误"会把整个进程干掉：</p>
      <ul>
        <li><code>uncaughtException</code>：同步抛错没人接。</li>
        <li><code>unhandledRejection</code>：Promise reject 没写 <code>catch</code>。</li>
      </ul>
      <p>
        你不会主动去监听它们来"吞错"，但应该确保每个 <code>await</code> 都有<code>try/catch</code>、
        每条 Promise 链都能被上层 handler 捕获。Next.js Route Handler 里：
      </p>

      <pre><code>{`export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = await createOrder(body);
    return Response.json(result, { status: 201 });
  } catch (err) {
    // 记日志（结构化），不要把原始栈泄露给客户端
    console.error("createOrder failed", err);
    return Response.json(
      { error: "INTERNAL", message: "Something went wrong" },
      { status: 500 }
    );
  }
}`}</code></pre>

      <h2 id="checklist">八、本章自检清单</h2>
      <ul>
        <li>我能说出事件循环为什么不是多线程。</li>
        <li>我能区分 nextTick / 微任务 / setImmediate 的执行顺序。</li>
        <li>我知道模块顶层变量在所有请求之间共享。</li>
        <li>我会用 <code>fs/promises</code> + <code>path.join</code> 读写文件。</li>
        <li>我的密钥走环境变量，不进 Git。</li>
      </ul>

      <ChapterFooter slug="/node" />
    </article>
  );
}
