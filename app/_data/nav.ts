// 教学站的章节索引 —— 侧边栏、首页卡片、上/下一章翻页都基于这份数据。

export type NavItem = {
  title: string;
  slug: string; // 以 `/` 开头的完整路径
  summary: string;
  tag?: string; // 徽章文字，如「重头戏」
  duration?: string; // 预计阅读时长
};

export type NavSection = {
  id: string;
  title: string;
  intro: string;
  items: NavItem[];
};

export const sections: NavSection[] = [
  {
    id: "getting-started",
    title: "起步",
    intro: "先把前端到全栈的心智模型切换过来，再熟悉 Node.js 这门后端语言本身。",
    items: [
      {
        title: "为什么要转全栈？心智模型切换",
        slug: "/intro",
        summary: "浏览器 vs 服务器的运行时差异、请求-响应生命周期、状态与并发。",
        duration: "6 分钟",
      },
      {
        title: "Node.js 核心：运行时、模块、I/O",
        slug: "/node",
        summary: "事件循环、CommonJS/ESM、fs / stream / path、进程与环境变量、npm 生态。",
        duration: "10 分钟",
      },
    ],
  },
  {
    id: "backend",
    title: "后端基本功",
    intro: "HTTP/REST 的原理，以及 Next.js 16 中写接口的两条主路：Route Handlers 与 Server Actions。",
    items: [
      {
        title: "HTTP 与 REST：语义和约定",
        slug: "/backend/http",
        summary: "方法语义、状态码、幂等与安全、Content-Type、缓存头、CORS 入门。",
        duration: "7 分钟",
      },
      {
        title: "Next.js 后端能力：Route Handlers + Server Actions",
        slug: "/backend/routing",
        summary: "用 route.ts 写 REST 接口；用 Server Actions 做受保护的数据变更。",
        duration: "10 分钟",
      },
      {
        title: "鉴权与安全：Cookie / Session / JWT / CSRF",
        slug: "/backend/auth",
        summary: "密码哈希、Session vs JWT、Cookie 安全属性、CSRF/CORS、速率限制。",
        duration: "12 分钟",
      },
    ],
  },
  {
    id: "database",
    title: "数据库",
    intro: "全栈绕不开的一关。SQL 原理 + MySQL 细节 + ORM 工程实践。",
    items: [
      {
        title: "SQL 基础：查询、连接、事务、索引",
        slug: "/db/sql",
        summary: "CRUD / JOIN / GROUP BY / 事务 ACID / 索引为什么快。",
        duration: "8 分钟",
      },
      {
        title: "MySQL 深入：引擎、索引、隔离级别、连接池",
        slug: "/db/mysql",
        summary: "InnoDB 存储结构、索引最左前缀、事务隔离与 MVCC、mysql2 连接池、常见坑。",
        tag: "重头戏",
        duration: "15 分钟",
      },
      {
        title: "ORM 实战：Prisma vs Drizzle",
        slug: "/db/orm",
        summary: "建模、迁移、类型安全查询、在 Next.js 中如何组织 db 单例。",
        duration: "9 分钟",
      },
    ],
  },
  {
    id: "ops",
    title: "缓存 / 队列 / 部署",
    intro: "把应用扛起真实流量所需的工程化能力。",
    items: [
      {
        title: "缓存与队列：Redis + BullMQ",
        slug: "/ops/cache-queue",
        summary: "缓存策略、失效模式、用 BullMQ 把耗时任务挪到后台 worker。",
        duration: "9 分钟",
      },
      {
        title: "部署与运维：Docker / Vercel / 日志监控",
        slug: "/ops/deploy",
        summary: "Dockerfile、环境变量、平台选型、健康检查、日志与可观测性。",
        duration: "8 分钟",
      },
    ],
  },
  {
    id: "resources",
    title: "延伸阅读",
    intro: "走完主线之后推荐的书单、练习与下一步。",
    items: [
      {
        title: "学习资源与练手项目",
        slug: "/resources",
        summary: "官方文档、经典书籍、练习项目清单与进阶方向。",
        duration: "3 分钟",
      },
    ],
  },
];

// 扁平化顺序，用于上/下一章翻页。
export const flatChapters: NavItem[] = sections.flatMap((s) => s.items);

export function getAdjacent(slug: string) {
  const idx = flatChapters.findIndex((c) => c.slug === slug);
  return {
    prev: idx > 0 ? flatChapters[idx - 1] : null,
    next: idx >= 0 && idx < flatChapters.length - 1 ? flatChapters[idx + 1] : null,
  };
}
