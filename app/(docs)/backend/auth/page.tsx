import type { Metadata } from "next";
import { ChapterHeader } from "../../../_components/ChapterHeader";
import { ChapterFooter } from "../../../_components/ChapterFooter";
import { Callout } from "../../../_components/Callout";

export const metadata: Metadata = {
  title: "鉴权与安全：Cookie / Session / JWT / CSRF",
  description:
    "密码哈希、Session vs JWT、Cookie 安全属性、CSRF/CORS、速率限制——写全栈应用必备的安全基础。",
};

export default function AuthPage() {
  return (
    <article>
      <ChapterHeader
        eyebrow="后端基本功 · 第 5 章"
        title="鉴权与安全：Cookie / Session / JWT / CSRF"
        duration="12 分钟"
        lead="全栈项目里最容易翻车的一章。把 Cookie / Session / JWT / CSRF / 限流 一次理顺，后面你就不再害怕登录系统。"
      />

      <h2 id="hash">一、密码哈希：第 0 步</h2>
      <p>
        明文存密码 = 事故。<strong>一定要用慢哈希（argon2 / bcrypt / scrypt）</strong>，
        它们天生带盐、天生慢，抵御撞库。
      </p>
      <pre><code>{`// lib/password.ts
import argon2 from "argon2";

export const hashPassword = (plain: string) =>
  argon2.hash(plain, { type: argon2.argon2id });

export const verifyPassword = (hash: string, plain: string) =>
  argon2.verify(hash, plain);`}</code></pre>
      <Callout variant="danger" title="三个严禁">
        <p>
          严禁：① 用 MD5 / SHA256 存密码；② 自己发明加盐算法；③ 在日志里打印密码或 token。
        </p>
      </Callout>

      <h2 id="session-vs-jwt">二、Session vs JWT：到底选哪个</h2>
      <table>
        <thead>
          <tr><th></th><th>Session（服务端存）</th><th>JWT（自包含签名）</th></tr>
        </thead>
        <tbody>
          <tr><td>怎么存</td><td>随机 sessionId 存 Redis/DB，客户端只拿 Cookie</td><td>整段签名 token 放客户端</td></tr>
          <tr><td>撤销</td><td>容易：删 Redis 一行</td><td>难：要维护黑名单</td></tr>
          <tr><td>扩展</td><td>需要共享存储</td><td>天然无状态</td></tr>
          <tr><td>尺寸</td><td>小（几十字节）</td><td>大（几百字节起）</td></tr>
          <tr><td>适合</td><td>Web 登录、需要立即踢人</td><td>跨服务鉴权、短生命 token、API → API</td></tr>
        </tbody>
      </table>
      <p>
        <strong>新手默认选 Session</strong>。JWT 的复杂度常被低估；除非你有多服务、无状态部署或移动端 SDK 的强需求。
      </p>

      <h2 id="cookie">三、Cookie：不起眼但最容易出错</h2>
      <p>设置登录态 Cookie 必须四件套：</p>
      <ul>
        <li><code>HttpOnly</code> —— JS 读不到，防 XSS 偷 Cookie。</li>
        <li><code>Secure</code> —— 仅 HTTPS 发送。</li>
        <li><code>SameSite=Lax</code>（或 <code>Strict</code>）—— 防 CSRF 的一道天然墙。</li>
        <li><code>Path=/</code> + 合理 <code>Max-Age</code>。</li>
      </ul>

      <pre><code>{`// 在 Server Action / Route Handler 里写入 Cookie
import { cookies } from "next/headers";

export async function login(_: unknown, form: FormData) {
  "use server";
  const user = await verifyCredentials(form);
  const sid = await createSession(user.id);

  const jar = await cookies();
  jar.set("sid", sid, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,    // 7 天
  });
}`}</code></pre>

      <Callout variant="warn" title="Next.js 16 细节">
        <p>
          <code>cookies()</code> 在 Next.js 16 里<strong>返回 Promise</strong>，必须 <code>await</code>。
          <code>headers()</code>、<code>draftMode()</code> 同理。
        </p>
      </Callout>

      <h2 id="session-impl">四、一个最小 Session 实现</h2>

      <pre><code>{`// lib/session.ts
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";

const COOKIE = "sid";
const TTL_MS = 7 * 24 * 60 * 60 * 1000;

export async function createSession(userId: number) {
  const id = randomBytes(32).toString("hex");
  await db.session.create({
    data: { id, userId, expiresAt: new Date(Date.now() + TTL_MS) },
  });
  return id;
}

export async function getSession() {
  const jar = await cookies();
  const id = jar.get(COOKIE)?.value;
  if (!id) return null;

  const s = await db.session.findUnique({
    where: { id },
    include: { user: true },
  });
  if (!s || s.expiresAt < new Date()) return null;
  return s;
}

export async function destroySession() {
  const jar = await cookies();
  const id = jar.get(COOKIE)?.value;
  if (id) await db.session.delete({ where: { id } }).catch(() => null);
  jar.delete(COOKIE);
}`}</code></pre>

      <h2 id="jwt">五、JWT：如果你确实需要它</h2>
      <p>
        现代推荐用 <code>jose</code>。注意一定用非对称算法（RS256/ES256）或强密钥；
        <strong>绝不用 <code>alg:none</code></strong>。
      </p>

      <pre><code>{`// lib/jwt.ts
import { SignJWT, jwtVerify } from "jose";

const secret = new TextEncoder().encode(process.env.JWT_SECRET!);

export async function signAccessToken(userId: number) {
  return await new SignJWT({ sub: String(userId) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret);
}

export async function verifyAccessToken(token: string) {
  const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
  return payload;
}`}</code></pre>

      <Callout variant="tip" title="access + refresh 双 token">
        <p>
          access token 短命（15 分钟内）、放 memory 或 HttpOnly Cookie；
          refresh token 长命（7 天）、只用来换新 access；refresh 要能撤销（存一份到 DB）。
        </p>
      </Callout>

      <h2 id="csrf">六、CSRF：别人替你点的按钮</h2>
      <p>
        CSRF（跨站请求伪造）的经典场景：你在 <code>bank.com</code> 登录着，
        另一个恶意站点诱导浏览器发一个跨站 POST 到 <code>bank.com/transfer</code>，
        浏览器<strong>自动带上 Cookie</strong>，转账就成功了。
      </p>
      <p>现代防护手段（按推荐度递减）：</p>
      <ol>
        <li><strong>SameSite=Lax 或 Strict Cookie</strong>：浏览器级别挡住跨站 POST 的 Cookie，多数场景足够。</li>
        <li><strong>双提交 Token</strong>：服务端在 Cookie 里放一个随机 token，同时要求请求体/Header 带同样的值。</li>
        <li><strong>Origin / Referer 校验</strong>：重要接口校验来源域。</li>
      </ol>

      <Callout variant="info" title="Server Actions 的 CSRF">
        <p>
          Next.js Server Action 默认会校验请求的 Origin 与 Host 是否一致，
          对 same-origin 之外的跨站 POST 会直接 403。这相当于内置了一层 CSRF 防护，
          但不代表你就不需要 SameSite Cookie——两道都要。
        </p>
      </Callout>

      <h2 id="cors">七、CORS ≠ 鉴权</h2>
      <p>
        HTTP 章节里已经讲过 CORS 的机制。在这里只强调一点：
        <strong>CORS 保护的是浏览器用户，不是你的服务器</strong>。
        任何脚本都能绕过浏览器直接 curl 你的接口。真正的访问控制永远靠：
      </p>
      <ul>
        <li>鉴权（你是谁）。</li>
        <li>授权（你能不能做）。</li>
        <li>速率限制（是否在刷）。</li>
      </ul>

      <h2 id="rate-limit">八、速率限制：最常被省略的一道墙</h2>

      <pre><code>{`// lib/rate-limit.ts  —— 基于 Redis 的简单滑动窗
import { Redis } from "ioredis";
const redis = new Redis(process.env.REDIS_URL!);

export async function rateLimit(key: string, limit: number, windowSec: number) {
  const now = Date.now();
  const windowStart = now - windowSec * 1000;

  const pipe = redis.pipeline();
  pipe.zremrangebyscore(key, 0, windowStart);
  pipe.zadd(key, now, \`\${now}-\${Math.random()}\`);
  pipe.zcard(key);
  pipe.expire(key, windowSec + 1);
  const res = await pipe.exec();
  const count = (res?.[2]?.[1] as number) ?? 0;
  return { ok: count <= limit, count };
}

// Route Handler 里
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "unknown";
  const { ok } = await rateLimit(\`login:\${ip}\`, 5, 60);  // 1 分钟 5 次
  if (!ok) return new Response("Too Many Requests", { status: 429 });
  // ...
}`}</code></pre>

      <h2 id="checklist">九、本章自检清单</h2>
      <ul>
        <li>密码用 argon2，不打印、不上报。</li>
        <li>Cookie 四件套：HttpOnly + Secure + SameSite + 合理 Max-Age。</li>
        <li>每个 Server Action 内部都做鉴权校验，不靠前端。</li>
        <li>敏感接口加速率限制（登录、注册、验证码、发送邮件）。</li>
        <li>登出要同时：删 Session 行 + 清 Cookie。</li>
      </ul>

      <ChapterFooter slug="/backend/auth" />
    </article>
  );
}
