import type { Metadata } from "next";
import { ChapterHeader } from "../../../_components/ChapterHeader";
import { ChapterFooter } from "../../../_components/ChapterFooter";
import { Callout } from "../../../_components/Callout";

export const metadata: Metadata = {
  title: "MySQL 深入：引擎、索引、隔离级别、连接池",
  description:
    "MySQL 重头戏：InnoDB 存储、数据类型选择、范式与反范式、索引最左前缀、事务隔离与 MVCC、mysql2 连接池、常见坑。",
};

export default function MysqlPage() {
  return (
    <article>
      <ChapterHeader
        eyebrow="数据库 · 第 7 章 · 重头戏"
        title="MySQL 深入：引擎、索引、隔离级别、连接池"
        duration="15 分钟"
        lead="整个教程里最长的一章。从 InnoDB 存储结构到 mysql2 连接池，把你做全栈最常踩的 MySQL 坑都盖一遍。"
      />

      <h2 id="why-mysql">一、为什么从 MySQL 学起</h2>
      <p>
        MySQL 是中小型全栈项目最常用的关系数据库。它便宜、稳定、生态好、运维简单；
        语法和 PostgreSQL 有 95% 相通，学完 MySQL 再换 PG 只需要补差异点。
      </p>
      <p>本章假设你会用一个前面章节讲过的基础 SQL。我们把精力集中在：</p>
      <ul>
        <li>InnoDB 引擎、数据类型、字符集。</li>
        <li>索引原理与最左前缀。</li>
        <li>事务隔离级别与 MVCC。</li>
        <li>连接池与 Node 集成。</li>
        <li>常见的线上坑。</li>
      </ul>

      <h2 id="install">二、开发环境：三秒起一个 MySQL</h2>
      <pre><code>{`# 用 Docker 最省事
docker run -d --name mysql-dev \\
  -e MYSQL_ROOT_PASSWORD=devpass \\
  -e MYSQL_DATABASE=app \\
  -p 3306:3306 \\
  --restart unless-stopped \\
  mysql:8.0

# 进入交互 shell
docker exec -it mysql-dev mysql -uroot -pdevpass app

# 在 .env.local 里
# DATABASE_URL=mysql://root:devpass@localhost:3306/app`}</code></pre>

      <Callout variant="tip" title="GUI 工具">
        <p>
          推荐 TablePlus / DBeaver / DataGrip。写查询时看看执行计划、看看行数预估，
          比盲写 SQL 学得快得多。
        </p>
      </Callout>

      <h2 id="engine">三、InnoDB：你 99% 的时间会用的引擎</h2>
      <p>
        MySQL 是"可插拔引擎"设计。常见的两个：
      </p>
      <ul>
        <li><strong>InnoDB</strong>（默认）：支持事务、行锁、外键、崩溃恢复，所有生产库都该用它。</li>
        <li><strong>MyISAM</strong>：老的、不支持事务，只在只读场景见到。新项目不要用。</li>
      </ul>
      <p>InnoDB 的几个关键事实：</p>
      <ul>
        <li>数据按<strong>主键聚簇</strong>：主键决定物理存储顺序，主键附近的行在磁盘上也挨着。</li>
        <li>所有二级索引的叶子节点都存<strong>主键值</strong>（不是行地址），回表查主键索引拿完整数据。</li>
        <li>建议主键用<strong>自增 BIGINT</strong>（不用 UUID v4，后面讲原因）。</li>
      </ul>

      <h2 id="types">四、数据类型：选对了省一半问题</h2>
      <table>
        <thead>
          <tr><th>场景</th><th>推荐类型</th><th>备注</th></tr>
        </thead>
        <tbody>
          <tr><td>主键 / 外键</td><td><code>BIGINT UNSIGNED</code></td><td>范围足够，永远别怕溢出。INT 有 21 亿上限，大项目会炸。</td></tr>
          <tr><td>短字符串</td><td><code>VARCHAR(255)</code> 以内</td><td>指定合理长度，不要一律给 255。</td></tr>
          <tr><td>超长文本</td><td><code>MEDIUMTEXT</code> / <code>LONGTEXT</code></td><td>博客正文用 MEDIUMTEXT（16MB）。</td></tr>
          <tr><td>金额</td><td><code>DECIMAL(18, 2)</code></td><td>绝不要用 FLOAT / DOUBLE 存钱！</td></tr>
          <tr><td>布尔</td><td><code>TINYINT(1)</code></td><td>MySQL 没原生 BOOLEAN，TINYINT 是别名。</td></tr>
          <tr><td>时间戳</td><td><code>DATETIME(3)</code></td><td>精度到毫秒；<code>TIMESTAMP</code> 有 2038 年问题。</td></tr>
          <tr><td>枚举状态</td><td><code>TINYINT</code> + 注释</td><td>不要用 <code>ENUM</code>，改起来痛苦。</td></tr>
          <tr><td>JSON 片段</td><td><code>JSON</code></td><td>真正结构化的字段仍要拆表。</td></tr>
        </tbody>
      </table>

      <Callout variant="danger" title="NULL vs 空串">
        <p>
          NULL 有特殊语义：它表示"未知"，<code>NULL = NULL</code> 不是 TRUE。
          查询时要用 <code>IS NULL</code>。尽量把字段设为 <code>NOT NULL</code> 并给默认值，减少歧义。
        </p>
      </Callout>

      <h2 id="charset">五、字符集与排序规则</h2>
      <p>
        <strong>一律用 <code>utf8mb4</code>。</strong> 老的 <code>utf8</code> 是 3 字节、存不了 emoji。
      </p>
      <pre><code>{`CREATE DATABASE app
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE       utf8mb4_0900_ai_ci;

-- 建表时也要指定
CREATE TABLE users (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  UNIQUE KEY uk_email (email)
) ENGINE=InnoDB CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;`}</code></pre>

      <h2 id="index-deep">六、索引深入：B+ 树与最左前缀</h2>
      <p>InnoDB 的索引是 B+ 树——一棵排序的、多叉的平衡树。几个要点：</p>
      <ul>
        <li>叶子节点按索引 key 有序排列，相邻叶子间有链表指针（支持范围扫描）。</li>
        <li>查询从根节点二分下降，<strong>一般 3–4 层就能定位到任意行</strong>。</li>
        <li>主键索引 = 聚簇索引，叶子存整行；其他索引 = 二级索引，叶子存主键值。</li>
      </ul>

      <h3 id="leftmost">最左前缀原则</h3>
      <p>给复合索引 <code>(a, b, c)</code>，下面这些查询能命中索引：</p>
      <ul>
        <li><code>WHERE a = ?</code> ✓</li>
        <li><code>WHERE a = ? AND b = ?</code> ✓</li>
        <li><code>WHERE a = ? AND b = ? AND c = ?</code> ✓</li>
        <li><code>WHERE a = ? AND c = ?</code> ⚠ 只用到 a，c 不走索引</li>
        <li><code>WHERE b = ?</code> ✗ 完全用不上索引</li>
        <li><code>WHERE a = ? ORDER BY b</code> ✓（排序也走索引）</li>
      </ul>

      <pre><code>{`-- 博客列表常用查询
-- SELECT * FROM posts
-- WHERE  author_id = ? AND status = 'published'
-- ORDER BY created_at DESC;

-- 正确的复合索引
CREATE INDEX idx_posts_author_status_created
  ON posts (author_id, status, created_at DESC);`}</code></pre>

      <Callout variant="warn" title="函数调用会让索引失效">
        <p>
          <code>WHERE DATE(created_at) = '2026-04-29'</code> 会让 created_at 索引失效。
          改写成 <code>WHERE created_at {`>=`} '2026-04-29' AND created_at {`<`} '2026-04-30'</code>。
        </p>
      </Callout>

      <h3 id="covering">覆盖索引：查询不回表</h3>
      <p>
        如果 SELECT 的字段全在索引里，数据库不用回到主键树取数据，这叫覆盖索引：
      </p>
      <pre><code>{`-- 索引
CREATE INDEX idx_author_id ON posts (author_id, title);

-- 查询命中覆盖索引（id, author_id, title 都在索引树里）
SELECT id, title FROM posts WHERE author_id = 1;
-- EXPLAIN 里会看到 Extra: Using index`}</code></pre>

      <h3 id="pk-choice">主键选 UUID 还是自增？</h3>
      <p>
        自增 BIGINT 胜。理由：InnoDB 聚簇索引按主键顺序写，自增 ID 总是追加到末尾，
        磁盘写入顺序；UUID v4 完全随机，导致<strong>频繁页分裂、写放大、缓存不友好</strong>。
      </p>
      <p>
        如果必须暴露 ID 不能让人猜出顺序，<strong>混合用</strong>：内部自增 ID 做主键，
        对外另发一个短 slug 或 ULID/UUIDv7。
      </p>

      <h2 id="isolation">七、事务隔离级别与 MVCC</h2>
      <p>MySQL InnoDB 四个隔离级别（越往下越严格）：</p>
      <table>
        <thead>
          <tr><th>级别</th><th>脏读</th><th>不可重复读</th><th>幻读</th></tr>
        </thead>
        <tbody>
          <tr><td>READ UNCOMMITTED</td><td>可能</td><td>可能</td><td>可能</td></tr>
          <tr><td>READ COMMITTED</td><td>✗</td><td>可能</td><td>可能</td></tr>
          <tr><td><strong>REPEATABLE READ</strong>（MySQL 默认）</td><td>✗</td><td>✗</td><td>InnoDB 用间隙锁基本避免</td></tr>
          <tr><td>SERIALIZABLE</td><td>✗</td><td>✗</td><td>✗</td></tr>
        </tbody>
      </table>
      <p>
        InnoDB 的 MVCC（多版本并发控制）让 READ 不加锁：每个事务拿到一致性快照，
        看到的是"事务开始时"的数据视图。写操作仍然行锁。
      </p>

      <h3 id="lock">行锁与死锁</h3>
      <pre><code>{`-- 显式加锁
SELECT * FROM orders WHERE id = 42 FOR UPDATE;     -- 行写锁
SELECT * FROM orders WHERE id = 42 LOCK IN SHARE MODE; -- 行读锁`}</code></pre>
      <p>死锁经典配方：两个事务以相反顺序锁两行。解决方案：</p>
      <ul>
        <li>同一事务里永远按<strong>固定顺序</strong>访问行（比如 id 升序）。</li>
        <li>让事务尽量短，SQL 尽量少。</li>
        <li>MySQL 侦测到死锁会自动回滚其中一个事务，业务层要重试。</li>
      </ul>

      <h2 id="pool">八、连接池：Node 里正确连 MySQL</h2>
      <p>
        <strong>每次请求新建连接 = 灾难</strong>。TCP 握手、鉴权、状态重置每次都来一遍。
        必须用连接池：
      </p>

      <pre><code>{`// lib/db.ts
import mysql from "mysql2/promise";

declare global {
  // Next.js 开发模式热重载时复用同一个池，避免连接泄漏
  var __mysqlPool: mysql.Pool | undefined;
}

export const pool =
  globalThis.__mysqlPool ??
  mysql.createPool({
    uri: process.env.DATABASE_URL,
    waitForConnections: true,
    connectionLimit: 10,     // 单实例最多 10 条连接
    queueLimit: 0,
    namedPlaceholders: true,
    decimalNumbers: true,    // DECIMAL 返回 number 而不是 string
    timezone: "Z",
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__mysqlPool = pool;
}`}</code></pre>

      <pre><code>{`// 业务中使用
import { pool } from "@/lib/db";

export async function listPosts(authorId: number, page = 1, size = 20) {
  const [rows] = await pool.execute(
    \`SELECT id, title, created_at
     FROM   posts
     WHERE  author_id = :authorId
     ORDER BY created_at DESC
     LIMIT :size OFFSET :offset\`,
    { authorId, size, offset: (page - 1) * size }
  );
  return rows as { id: number; title: string; created_at: Date }[];
}`}</code></pre>

      <Callout variant="warn" title="Serverless 部署要特别小心">
        <p>
          Vercel / Lambda 这种 serverless 场景，每个实例都会起自己的连接池；
          冷启动风暴可能让 MySQL 连接数爆表。应对方案：<strong>前面放一层 PgBouncer / ProxySQL</strong>
          或用 PlanetScale / Neon 这类原生支持 serverless 的托管库。
        </p>
      </Callout>

      <h2 id="migrations">九、Schema 变更：永远通过迁移</h2>
      <p>
        别在 GUI 里手动改生产库。把 DDL 存成迁移文件（Prisma / Drizzle / node-pg-migrate 都行），
        和代码一起进 Git，一起走 CI/CD。
      </p>
      <pre><code>{`-- migrations/20260429_add_post_status.sql
ALTER TABLE posts
  ADD COLUMN status TINYINT NOT NULL DEFAULT 0 COMMENT '0=draft,1=published,2=archived',
  ADD INDEX idx_posts_author_status_created (author_id, status, created_at DESC);`}</code></pre>

      <Callout variant="danger" title="大表 ALTER 要谨慎">
        <p>
          MySQL 8 的 instant ADD COLUMN 很多场景不锁表，但加索引、改类型、加外键仍可能锁很久。
          线上大表优先用 <code>pt-online-schema-change</code> 或 <code>gh-ost</code> 做在线变更。
        </p>
      </Callout>

      <h2 id="perf">十、性能 Top 10 清单</h2>
      <ol>
        <li>所有 WHERE/ORDER BY/JOIN 的字段都该考虑索引。</li>
        <li>用 <code>EXPLAIN</code> 看慢查询，目标是 type ≥ ref。</li>
        <li>分页避免 <code>LIMIT 100000, 20</code>，改用"游标分页"（<code>WHERE id &lt; ? ORDER BY id DESC LIMIT 20</code>）。</li>
        <li>只 SELECT 需要的字段，不要 <code>SELECT *</code>。</li>
        <li>批量写用 <code>INSERT INTO ... VALUES (...), (...), (...)</code> 或事务包裹。</li>
        <li>短事务原则：事务里不要发 HTTP 请求、不要等锁外的 I/O。</li>
        <li>合理用 <code>LIMIT</code>，别让 ORM 一次返回几万行。</li>
        <li>文件/图片不塞 BLOB，放对象存储，表里只存 URL。</li>
        <li>统计类查询考虑单独的只读从库或缓存层（下一章 Redis）。</li>
        <li>开 slow_query_log，把 &gt; 200ms 的查询都记下来。</li>
      </ol>

      <h2 id="pitfalls">十一、十个血泪坑</h2>
      <ul>
        <li>用 FLOAT 存金额，对账永远差几分钱。</li>
        <li>字符集混用 utf8 / utf8mb4，emoji 进来变 ??。</li>
        <li>忘了加 <code>NOT NULL</code>，空值污染统计结果。</li>
        <li>用 <code>SELECT COUNT(*)</code> 给大表做分页总数，扫全表。</li>
        <li>ORDER BY 字段没索引，每次查询都 Using filesort。</li>
        <li>IN 里塞几千个 ID，SQL 文本爆炸。</li>
        <li>用 UUIDv4 当主键，写性能下降明显。</li>
        <li>表没有主键，InnoDB 会偷偷生成一个隐藏主键，复制卡顿。</li>
        <li>外键 + 级联删除 没在索引列，DELETE 触发全表扫描。</li>
        <li>时区没设成 UTC，跨时区看时间全错。</li>
      </ul>

      <ChapterFooter slug="/db/mysql" />
    </article>
  );
}
