import type { Metadata } from "next";
import { ChapterHeader } from "../../_components/ChapterHeader";
import { ChapterFooter } from "../../_components/ChapterFooter";
import { Callout } from "../../_components/Callout";

export const metadata: Metadata = {
  title: "学习资源与练手项目",
  description:
    "官方文档、经典书籍、练习项目清单与进阶方向。",
};

export default function ResourcesPage() {
  return (
    <article>
      <ChapterHeader
        eyebrow="延伸阅读"
        title="学习资源与练手项目"
        duration="3 分钟"
        lead="主线走完之后，把下面这些当成你的第二阶段清单。挑三个项目亲手做一遍，比刷十个教程都有用。"
      />

      <h2 id="docs">一、官方文档（每一份都值得读）</h2>
      <ul>
        <li><a href="https://nextjs.org/docs" target="_blank" rel="noreferrer">Next.js Docs</a> —— 本项目 <code>node_modules/next/dist/docs</code> 就是它的拷贝。</li>
        <li><a href="https://nodejs.org/docs/latest-v20.x/api/" target="_blank" rel="noreferrer">Node.js API</a> —— 内置模块参考，最权威。</li>
        <li><a href="https://dev.mysql.com/doc/refman/8.0/en/" target="_blank" rel="noreferrer">MySQL Reference Manual</a> —— InnoDB 一章特别值得精读。</li>
        <li><a href="https://www.prisma.io/docs" target="_blank" rel="noreferrer">Prisma Docs</a> / <a href="https://orm.drizzle.team/docs/overview" target="_blank" rel="noreferrer">Drizzle Docs</a>。</li>
        <li><a href="https://redis.io/docs/latest/" target="_blank" rel="noreferrer">Redis Docs</a> —— 数据结构页必读。</li>
        <li><a href="https://developer.mozilla.org/en-US/docs/Web/HTTP" target="_blank" rel="noreferrer">MDN HTTP</a> —— 状态码和 Header 的权威查阅点。</li>
      </ul>

      <h2 id="books">二、经典书籍</h2>
      <ul>
        <li><strong>《高性能 MySQL》(4th)</strong> —— 行业圣经，索引和复制两章反复看。</li>
        <li><strong>《数据密集型应用系统设计 (DDIA)》</strong> —— 一站式建立分布式/存储的直觉。</li>
        <li><strong>《HTTP 权威指南》</strong> 或 HTTP/2、HTTP/3 相关的 RFC 导读。</li>
        <li><strong>《Node.js Design Patterns》(3rd)</strong> —— 流、异步、模块组织的最佳实践。</li>
        <li><strong>《Web 应用安全权威指南》</strong> —— CSRF、XSS、注入、会话劫持全覆盖。</li>
      </ul>

      <h2 id="projects">三、练手项目（按难度递增）</h2>
      <ol>
        <li>
          <strong>个人博客（1–2 天）</strong> —— Next.js + MySQL + Prisma，实现登录、文章 CRUD、评论。
          覆盖本指南 80% 的内容。
        </li>
        <li>
          <strong>短链服务（1 天）</strong> —— POST 长链 → 返回短链；访问短链 302 跳转；
          用 Redis 做 hot key 缓存和点击计数。
        </li>
        <li>
          <strong>简易邮件群发（2–3 天）</strong> —— 上传 CSV → 入队 → worker 逐条发邮件 → 前端展示进度。
          体会 BullMQ 的完整生命周期。
        </li>
        <li>
          <strong>Todo SaaS（3–5 天）</strong> —— 多租户模型，每个组织一批用户；加角色权限、API key、计费。
          把鉴权、RBAC、速率限制都练一遍。
        </li>
        <li>
          <strong>简易电商（1 周）</strong> —— 商品、下单、库存扣减、支付回调、订单状态机。
          踩一遍事务、幂等键、并发扣库存的坑。
        </li>
      </ol>

      <h2 id="next">四、主线之外的进阶方向</h2>
      <ul>
        <li><strong>WebSocket / SSE</strong>：实时推送、聊天、股票行情。</li>
        <li><strong>文件上传与对象存储</strong>：S3 / MinIO + 预签名 URL。</li>
        <li><strong>测试</strong>：Vitest + Playwright，把单测、集成测、E2E 分层。</li>
        <li><strong>安全进阶</strong>：OWASP Top 10、SSRF、原型链污染、依赖审计。</li>
        <li><strong>运维进阶</strong>：Kubernetes 基础、Terraform、SRE 的四个黄金指标。</li>
        <li><strong>系统设计</strong>：消息系统、分库分表、一致性模型、分布式事务。</li>
      </ul>

      <Callout variant="tip" title="学习节奏建议">
        <p>
          不要试图"学完再做"。第一个项目就该动手写，边写边回本指南查。
          遇到看不懂的报错才是真正在学。
        </p>
      </Callout>

      <h2 id="good-luck">五、写在最后</h2>
      <p>
        从前端到全栈最大的不同，不是"多学了一门语言"，而是<strong>视角变了</strong>。
        你会开始关心数据怎么流动、请求怎么被调度、服务器为什么凌晨三点崩。
        这本指南只是路标，真正教会你的永远是你自己写过、改过、救过火的那些代码。祝你走得稳、走得远。
      </p>

      <ChapterFooter slug="/resources" />
    </article>
  );
}
