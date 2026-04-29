import type { Metadata } from "next";
import { ChapterHeader } from "../../../_components/ChapterHeader";
import { ChapterFooter } from "../../../_components/ChapterFooter";
import { Callout } from "../../../_components/Callout";

export const metadata: Metadata = {
  title: "部署与运维：Docker / Vercel / 日志监控",
  description:
    "Dockerfile、环境变量、平台选型、健康检查、日志与可观测性。",
};

export default function DeployPage() {
  return (
    <article>
      <ChapterHeader
        eyebrow="缓存 / 队列 / 部署 · 第 10 章"
        title="部署与运维：Docker / Vercel / 日志监控"
        duration="8 分钟"
        lead="从本地跑起来到真实用户访问之间，最后一里路。Docker 打包、平台选型、监控与日志。"
      />

      <h2 id="platforms">一、平台选型：五分钟决策表</h2>
      <table>
        <thead>
          <tr><th>平台</th><th>适合</th><th>注意</th></tr>
        </thead>
        <tbody>
          <tr><td>Vercel</td><td>演示、中小项目、博客、纯 Next.js</td><td>Serverless 模式，长连接/worker 不合适。</td></tr>
          <tr><td>自建 Docker（EC2/ECS/K8s）</td><td>需要后台 worker、定时任务、完整控制</td><td>要自己搞 CI/CD、日志、监控。</td></tr>
          <tr><td>Fly.io / Railway / Render</td><td>单人/小团队，想要"Heroku 式"体验</td><td>价格按容器小时计，便宜但要自己盯。</td></tr>
          <tr><td>国内云（阿里 / 腾讯 / 华为）</td><td>要给国内用户服务、要 ICP 备案</td><td>冷门技术生态差些，文档以中文为主。</td></tr>
        </tbody>
      </table>

      <Callout variant="tip" title="一条经验">
        <p>
          <strong>纯前端项目 + API Route</strong> → 直接扔 Vercel。
          <strong>有队列 / worker / 长连接 / Webhook 批处理</strong> → 自己一套 Docker。
          起步不要复杂，能用 Vercel 就先用 Vercel。
        </p>
      </Callout>

      <h2 id="docker">二、一份可生产用的 Dockerfile</h2>

      <pre><code>{`# Dockerfile
# ---- 1) 依赖安装层 ----
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml* ./
RUN corepack enable pnpm && pnpm install --frozen-lockfile

# ---- 2) 构建层 ----
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN corepack enable pnpm && pnpm build

# ---- 3) 运行层（更小） ----
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# next.config.ts 里开启 output: "standalone" 后，产物会自带最小依赖
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
ENV PORT=3000
USER node
CMD ["node", "server.js"]`}</code></pre>

      <pre><code>{`// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",    // 生成 .next/standalone，Dockerfile 直接拷贝
};

export default nextConfig;`}</code></pre>

      <h3 id="worker-image">给 worker 单独一份镜像</h3>
      <pre><code>{`# Dockerfile.worker
FROM node:20-alpine
WORKDIR /app
COPY package.json pnpm-lock.yaml* ./
RUN corepack enable pnpm && pnpm install --frozen-lockfile --prod
COPY workers ./workers
COPY lib     ./lib
USER node
CMD ["node", "workers/email.js"]`}</code></pre>

      <h2 id="compose">三、docker-compose：本地一把起</h2>
      <pre><code>{`# docker-compose.yml  —— 本地开发用
services:
  db:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: devpass
      MYSQL_DATABASE: app
    ports: ["3306:3306"]
    volumes: ["mysql-data:/var/lib/mysql"]

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]

  web:
    build: { context: ., dockerfile: Dockerfile }
    environment:
      DATABASE_URL: mysql://root:devpass@db:3306/app
      REDIS_URL:    redis://redis:6379
    depends_on: [db, redis]
    ports: ["3000:3000"]

  worker:
    build: { context: ., dockerfile: Dockerfile.worker }
    environment:
      DATABASE_URL: mysql://root:devpass@db:3306/app
      REDIS_URL:    redis://redis:6379
    depends_on: [db, redis]

volumes:
  mysql-data:`}</code></pre>

      <h2 id="env">四、环境变量与配置</h2>
      <ul>
        <li>本地：<code>.env.local</code>（加 <code>.gitignore</code>）。</li>
        <li>CI：平台 Secret 注入（GitHub Actions Secrets / Vercel Env）。</li>
        <li>生产：<strong>绝不要把 .env 打进镜像</strong>，用平台变量或挂载 Secret。</li>
        <li>每个变量在入口处用 zod 校验一遍，缺了就启动即失败。</li>
      </ul>

      <pre><code>{`// lib/env.ts
import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().url(),
  REDIS_URL:    z.string().url(),
  JWT_SECRET:   z.string().min(32),
  NODE_ENV:     z.enum(["development", "test", "production"]),
});

export const env = schema.parse(process.env);  // 校验失败直接抛错，启动中断`}</code></pre>

      <h2 id="healthcheck">五、健康检查与优雅关闭</h2>
      <pre><code>{`// app/api/health/route.ts  —— 给负载均衡器 / K8s 探活用
import { pool } from "@/lib/db";

export async function GET() {
  try {
    await pool.query("SELECT 1");
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}`}</code></pre>

      <pre><code>{`// 优雅关闭：进程收到 SIGTERM 时，先停止接收新请求，再收尾
process.on("SIGTERM", async () => {
  console.log("SIGTERM received, shutting down...");
  await worker.close();     // BullMQ worker
  await pool.end();         // MySQL 连接池
  await redis.quit();
  process.exit(0);
});`}</code></pre>

      <h2 id="logging">六、日志：从 console.log 升级到结构化日志</h2>

      <pre><code>{`// lib/logger.ts
import pino from "pino";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  base: { service: "app", env: process.env.NODE_ENV },
  redact: {
    paths: ["password", "authorization", "cookie", "*.password"],
    censor: "[REDACTED]",
  },
});

// 用法
logger.info({ userId, durationMs }, "post.created");
logger.error({ err, jobId }, "email.job.failed");`}</code></pre>

      <Callout variant="warn" title="别往日志里写敏感信息">
        <p>
          密码、token、信用卡号、身份证、手机号……日志系统一旦泄露就是大事故。
          <strong>redact 必配</strong>，并且评审 PR 时专门盯一眼日志字段。
        </p>
      </Callout>

      <h2 id="observability">七、可观测性：看不见就救不回来</h2>
      <ul>
        <li><strong>Logs</strong>：结构化日志 → Loki / Elastic / Datadog。</li>
        <li><strong>Metrics</strong>：QPS / 延迟 / 错误率 / DB 连接数 → Prometheus / Grafana。</li>
        <li><strong>Traces</strong>：一条请求跨服务的全路径 → OpenTelemetry → Jaeger / Tempo。</li>
        <li><strong>Error tracking</strong>：Sentry，把异常堆栈和上下文打包送走。</li>
      </ul>

      <h2 id="ci">八、一个最小 CI 流水线</h2>
      <pre><code>{`# .github/workflows/deploy.yml
name: deploy
on:
  push: { branches: [main] }

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm prisma generate
      - run: pnpm build
      # 构建镜像并推送
      - uses: docker/build-push-action@v6
        with:
          context: .
          push: true
          tags: ghcr.io/\${{ github.repository }}:\${{ github.sha }}`}</code></pre>

      <h2 id="checklist">九、上线前自检清单</h2>
      <ul>
        <li>所有密钥走环境变量并校验。</li>
        <li>Cookie 开 Secure、HttpOnly、SameSite。</li>
        <li>关键接口加速率限制。</li>
        <li>数据库有备份，并演练过恢复。</li>
        <li>有健康检查端点。</li>
        <li>日志结构化且脱敏，接入平台。</li>
        <li>错误上报接入 Sentry 或同类工具。</li>
        <li>监控告警：CPU / 内存 / DB 连接 / 队列积压。</li>
      </ul>

      <ChapterFooter slug="/ops/deploy" />
    </article>
  );
}
