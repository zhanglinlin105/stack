import type { Metadata } from "next";
import { ChapterHeader } from "../../../_components/ChapterHeader";
import { ChapterFooter } from "../../../_components/ChapterFooter";
import { Callout } from "../../../_components/Callout";

export const metadata: Metadata = {
  title: "缓存与队列：Redis + BullMQ",
  description:
    "缓存策略、失效模式、用 BullMQ 把耗时任务挪到后台 worker。",
};

export default function CacheQueuePage() {
  return (
    <article>
      <ChapterHeader
        eyebrow="缓存 / 队列 / 部署 · 第 9 章"
        title="缓存与队列：Redis + BullMQ"
        duration="9 分钟"
        lead="当 MySQL 撑不住、或者接口里有耗时任务时，Redis 和队列就是你的两把手。"
      />

      <h2 id="why-cache">一、缓存：减少对数据库的重复提问</h2>
      <p>
        典型场景：首页热门文章列表，每秒被请求 100 次，但数据库真的需要每次算一遍吗？
        一次算完缓存 60 秒足矣。
      </p>

      <h3 id="patterns">常见缓存模式</h3>
      <ul>
        <li><strong>Cache Aside</strong>（最常用）：先查缓存，miss 时查库并回填。</li>
        <li><strong>Write Through</strong>：写库同时写缓存（保证一致性，但延迟高）。</li>
        <li><strong>Read Through</strong>：由缓存层自己去查库（用 CDN 比较常见）。</li>
      </ul>

      <pre><code>{`// lib/cache.ts  —— Cache Aside
import { Redis } from "ioredis";
const redis = new Redis(process.env.REDIS_URL!);

export async function cached<T>(
  key: string,
  ttlSec: number,
  loader: () => Promise<T>
): Promise<T> {
  const hit = await redis.get(key);
  if (hit) return JSON.parse(hit) as T;

  const data = await loader();
  await redis.set(key, JSON.stringify(data), "EX", ttlSec);
  return data;
}

// 用法
export async function getHotPosts() {
  return cached("posts:hot", 60, () =>
    db.post.findMany({ orderBy: { views: "desc" }, take: 10 })
  );
}`}</code></pre>

      <h3 id="invalidate">失效策略：让缓存不骗人</h3>
      <ul>
        <li><strong>TTL</strong>：最简单，允许短暂不一致。</li>
        <li><strong>主动删除</strong>：写操作时 <code>redis.del("posts:hot")</code>。</li>
        <li><strong>版本 key</strong>：不删缓存，改 key 名。例如 <code>posts:v2</code>，更安全。</li>
      </ul>

      <Callout variant="warn" title="缓存三大难题">
        <p>
          <strong>缓存穿透</strong>（查不存在的 key 每次打库）：对 null 也做短缓存或用布隆过滤器。
          <strong>缓存击穿</strong>（热 key 同时过期 → 瞬间几千并发打库）：加本地互斥锁或用 "probabilistic early expiration"。
          <strong>缓存雪崩</strong>（大量 key 同时失效）：TTL 加随机抖动。
        </p>
      </Callout>

      <h2 id="redis-data">二、Redis 数据结构速览</h2>
      <table>
        <thead>
          <tr><th>结构</th><th>用途</th><th>典型命令</th></tr>
        </thead>
        <tbody>
          <tr><td>String</td><td>KV 缓存、计数器</td><td><code>GET</code> / <code>SET</code> / <code>INCR</code></td></tr>
          <tr><td>Hash</td><td>小对象字段级更新</td><td><code>HSET</code> / <code>HGETALL</code></td></tr>
          <tr><td>List</td><td>队列、最近 N 条</td><td><code>LPUSH</code> / <code>RPOP</code> / <code>LRANGE</code></td></tr>
          <tr><td>Set</td><td>去重、交并差</td><td><code>SADD</code> / <code>SISMEMBER</code></td></tr>
          <tr><td>Sorted Set</td><td>排行榜、延迟队列</td><td><code>ZADD</code> / <code>ZRANGEBYSCORE</code></td></tr>
          <tr><td>Stream</td><td>事件日志</td><td><code>XADD</code> / <code>XREADGROUP</code></td></tr>
        </tbody>
      </table>

      <h2 id="why-queue">三、队列：为什么不该在 handler 里发邮件</h2>
      <p>
        如果用户注册成功后你直接在 POST handler 里发欢迎邮件、生成 PDF、上传到对象存储，
        就会有三个问题：
      </p>
      <ol>
        <li>响应时间拉长，用户等在转圈。</li>
        <li>外部服务一超时，你的接口跟着失败。</li>
        <li>失败了不能自动重试，用户自己重注册？</li>
      </ol>
      <p>
        正确做法：handler 立即入队，一个独立的 worker 进程异步消费。
      </p>

      <h2 id="bullmq">四、BullMQ：Node 最流行的队列方案</h2>
      <pre><code>{`pnpm add bullmq ioredis`}</code></pre>

      <pre><code>{`// lib/queues.ts  —— 定义队列（handler 进程 + worker 进程都要能 import）
import { Queue } from "bullmq";
import IORedis from "ioredis";

export const connection = new IORedis(process.env.REDIS_URL!, {
  maxRetriesPerRequest: null,
});

export const emailQueue = new Queue("email", { connection });`}</code></pre>

      <pre><code>{`// 在 Route Handler / Server Action 中入队
import { emailQueue } from "@/lib/queues";

export async function POST(req: Request) {
  const user = await registerUser(await req.json());

  await emailQueue.add(
    "welcome",
    { userId: user.id, email: user.email },
    {
      attempts: 5,
      backoff: { type: "exponential", delay: 2000 },  // 2s, 4s, 8s, ...
      removeOnComplete: 1000,
      removeOnFail: 5000,
    }
  );

  return Response.json({ ok: true }, { status: 201 });
}`}</code></pre>

      <pre><code>{`// workers/email.ts  —— 独立进程，用 pm2 / node / docker 单独起
import { Worker } from "bullmq";
import { connection } from "@/lib/queues";
import { sendWelcomeEmail } from "@/lib/mail";

const worker = new Worker(
  "email",
  async (job) => {
    if (job.name === "welcome") {
      await sendWelcomeEmail(job.data.email);
    }
  },
  { connection, concurrency: 10 }
);

worker.on("failed", (job, err) => {
  console.error("email job failed", { jobId: job?.id, err: err.message });
});`}</code></pre>

      <Callout variant="tip" title="queue + scheduler 做定时任务">
        <p>
          BullMQ 有 <code>repeat</code> 选项，可以替代 cron：
          <code>{`emailQueue.add("daily-digest", {}, { repeat: { pattern: "0 9 * * *" } })`}</code>。
          这样定时任务也和业务在同一套基础设施上。
        </p>
      </Callout>

      <h2 id="patterns">五、常见后台任务</h2>
      <ul>
        <li>发邮件 / 短信 / 推送。</li>
        <li>生成 PDF / 导出 Excel。</li>
        <li>图片转码、视频转码、缩略图。</li>
        <li>调用外部 API（尤其是会卡的那种）。</li>
        <li>定时报表、数据聚合。</li>
        <li>清理过期数据（Sessions、临时文件）。</li>
      </ul>

      <h2 id="deploy-shape">六、部署形态</h2>
      <p>用队列后，你的部署架构从"一坨 Next.js"升级到：</p>
      <pre><code>{`┌─────────────┐         ┌──────────┐
│  Next.js    │ ──enq──▶│  Redis   │
│  (web)      │         └──────────┘
└─────────────┘               ▲
                              │ deq
                        ┌───────────┐
                        │  Worker   │
                        │ (node)    │
                        └───────────┘`}</code></pre>
      <p>
        Web 容器和 Worker 容器用同一份代码 + 不同入口（<code>next start</code> vs <code>node workers/email.js</code>）。
        下一章讲 Docker 时会完整展示。
      </p>

      <ChapterFooter slug="/ops/cache-queue" />
    </article>
  );
}
