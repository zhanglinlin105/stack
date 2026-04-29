import type { Metadata } from "next";
import { ChapterHeader } from "../../../_components/ChapterHeader";
import { ChapterFooter } from "../../../_components/ChapterFooter";
import { Callout } from "../../../_components/Callout";

export const metadata: Metadata = {
  title: "ORM 实战：Prisma vs Drizzle",
  description:
    "建模、迁移、类型安全查询，以及在 Next.js 中如何组织 db 单例与连接池。",
};

export default function OrmPage() {
  return (
    <article>
      <ChapterHeader
        eyebrow="数据库 · 第 8 章"
        title="ORM 实战：Prisma vs Drizzle"
        duration="9 分钟"
        lead="裸 SQL 你已经会了。这一章讲真实项目里怎么用 ORM 把建模、迁移、类型安全一次拿下。"
      />

      <h2 id="why-orm">一、为什么还要 ORM</h2>
      <p>
        裸 SQL 好处是透明、可控；坏处是每条查询都要自己写、每个字段都要自己映射类型。
        ORM 做三件事：
      </p>
      <ul>
        <li><strong>建模</strong>：用一份声明生成表结构。</li>
        <li><strong>迁移</strong>：schema 变更自动生成 SQL diff。</li>
        <li><strong>类型安全查询</strong>：查询条件和返回值都有 TypeScript 类型。</li>
      </ul>

      <h2 id="pick">二、Prisma vs Drizzle：怎么选</h2>
      <table>
        <thead>
          <tr><th></th><th>Prisma</th><th>Drizzle</th></tr>
        </thead>
        <tbody>
          <tr><td>DSL 风格</td><td>独立 <code>.prisma</code> schema 语言</td><td>纯 TS 声明</td></tr>
          <tr><td>查询体验</td><td>类似 Mongoose：<code>findMany / include</code></td><td>类似 SQL：<code>select().from().where()</code></td></tr>
          <tr><td>运行时</td><td>自带查询引擎（Rust 二进制）</td><td>薄封装，直接跑底层驱动</td></tr>
          <tr><td>Edge / serverless</td><td>要用 Driver Adapter 或 Accelerate</td><td>原生支持 Edge</td></tr>
          <tr><td>生态 / 学习曲线</td><td>成熟，文档最全</td><td>新，SQL 思维者更舒服</td></tr>
        </tbody>
      </table>
      <Callout variant="tip" title="选择建议">
        <p>
          第一次做全栈 / 主要跑 Node runtime → <strong>Prisma</strong>。
          追求极致性能、部署到 Edge、喜欢贴近 SQL → <strong>Drizzle</strong>。
        </p>
      </Callout>

      <h2 id="prisma">三、Prisma 快速上手</h2>
      <pre><code>{`# 安装
pnpm add -D prisma
pnpm add @prisma/client
pnpm prisma init --datasource-provider mysql`}</code></pre>

      <pre><code>{`// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

model User {
  id        BigInt   @id @default(autoincrement())
  email     String   @unique @db.VarChar(255)
  name      String   @db.VarChar(100)
  posts     Post[]
  createdAt DateTime @default(now())
}

model Post {
  id        BigInt   @id @default(autoincrement())
  title     String   @db.VarChar(200)
  content   String   @db.MediumText
  status    Int      @default(0)
  author    User     @relation(fields: [authorId], references: [id])
  authorId  BigInt
  createdAt DateTime @default(now())

  @@index([authorId, status, createdAt])
}`}</code></pre>

      <pre><code>{`# 首次生成迁移 + 同步到数据库
pnpm prisma migrate dev --name init

# 之后每次修改 schema
pnpm prisma migrate dev --name add_post_status`}</code></pre>

      <p>在 Next.js 里复用 Prisma Client 单例（避免热重载时连接泄漏）：</p>
      <pre><code>{`// lib/db.ts
import { PrismaClient } from "@prisma/client";

declare global {
  var __prisma: PrismaClient | undefined;
}

export const db =
  globalThis.__prisma ??
  new PrismaClient({
    log: ["warn", "error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__prisma = db;
}`}</code></pre>

      <h3 id="prisma-query">Prisma 常用查询</h3>
      <pre><code>{`// 创建
const post = await db.post.create({
  data: {
    title: "Hello",
    content: "...",
    author: { connect: { id: userId } },
  },
});

// 分页列表 + 作者 + 排序
const posts = await db.post.findMany({
  where: { authorId, status: 1 },
  orderBy: { createdAt: "desc" },
  take: 20,
  include: { author: { select: { id: true, name: true } } },
});

// 事务
await db.$transaction(async (tx) => {
  await tx.account.update({
    where: { id: 1 },
    data: { balance: { decrement: 100 } },
  });
  await tx.account.update({
    where: { id: 2 },
    data: { balance: { increment: 100 } },
  });
});`}</code></pre>

      <h2 id="drizzle">四、Drizzle 快速上手</h2>
      <pre><code>{`pnpm add drizzle-orm mysql2
pnpm add -D drizzle-kit`}</code></pre>

      <pre><code>{`// db/schema.ts
import { mysqlTable, bigint, varchar, mediumtext, int, datetime, uniqueIndex, index } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: bigint("id", { mode: "number", unsigned: true }).primaryKey().autoincrement(),
  email: varchar("email", { length: 255 }).notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 3 }).notNull(),
}, (t) => ({
  uqEmail: uniqueIndex("uk_email").on(t.email),
}));

export const posts = mysqlTable("posts", {
  id: bigint("id", { mode: "number", unsigned: true }).primaryKey().autoincrement(),
  title: varchar("title", { length: 200 }).notNull(),
  content: mediumtext("content").notNull(),
  status: int("status").notNull().default(0),
  authorId: bigint("author_id", { mode: "number", unsigned: true }).notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 3 }).notNull(),
}, (t) => ({
  byAuthor: index("idx_author_status_created").on(t.authorId, t.status, t.createdAt),
}));`}</code></pre>

      <pre><code>{`// db/index.ts
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

const pool = mysql.createPool(process.env.DATABASE_URL!);
export const db = drizzle(pool, { schema, mode: "default" });`}</code></pre>

      <pre><code>{`// 查询
import { db } from "@/db";
import { posts, users } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";

const rows = await db
  .select({
    id: posts.id,
    title: posts.title,
    authorName: users.name,
  })
  .from(posts)
  .innerJoin(users, eq(users.id, posts.authorId))
  .where(and(eq(posts.authorId, userId), eq(posts.status, 1)))
  .orderBy(desc(posts.createdAt))
  .limit(20);`}</code></pre>

      <h2 id="anti-patterns">五、ORM 常见反模式</h2>
      <ul>
        <li><strong>无脑 include 全部关联</strong> → N+1 变成一次 JOIN 出 1 万行。只 include 需要的。</li>
        <li><strong>把 ORM 当数据库</strong>：复杂分析用纯 SQL（或视图），ORM 做 CRUD 就好。</li>
        <li><strong>不看生成的 SQL</strong>：开 <code>log: ["query"]</code> 跑一次压测，能立刻发现问题。</li>
        <li><strong>在循环里 await</strong>：<code>for (const id of ids) await db.x.find(...)</code> 是 N 次 round-trip，改成 <code>findMany({`{ where: { id: { in: ids } } }`})</code>。</li>
      </ul>

      <h2 id="raw-sql">六、逃生出口：随时能写原生 SQL</h2>
      <pre><code>{`// Prisma
const rows = await db.$queryRaw\`
  SELECT author_id, COUNT(*) AS cnt
  FROM   posts
  WHERE  created_at > \${sevenDaysAgo}
  GROUP BY author_id
\`;

// Drizzle
import { sql } from "drizzle-orm";
const rows = await db.execute(sql\`
  SELECT author_id, COUNT(*) AS cnt FROM posts
  WHERE created_at > \${sevenDaysAgo}
  GROUP BY author_id
\`);`}</code></pre>

      <ChapterFooter slug="/db/orm" />
    </article>
  );
}
