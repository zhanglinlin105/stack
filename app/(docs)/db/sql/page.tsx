import type { Metadata } from "next";
import { ChapterHeader } from "../../../_components/ChapterHeader";
import { ChapterFooter } from "../../../_components/ChapterFooter";
import { Callout } from "../../../_components/Callout";

export const metadata: Metadata = {
  title: "SQL 基础：查询、连接、事务、索引",
  description:
    "给前端同学的 SQL 思维入门：CRUD、JOIN、GROUP BY、事务 ACID、索引为什么快。",
};

export default function SqlPage() {
  return (
    <article>
      <ChapterHeader
        eyebrow="数据库 · 第 6 章"
        title="SQL 基础：查询、连接、事务、索引"
        duration="8 分钟"
        lead="前端的数据通常是 JSON / 嵌套对象。后端的数据是一张张扁平的表 + 关系。这一章把 SQL 的几个关键概念一次讲透。"
      />

      <h2 id="model">一、关系模型：表 = 实体，外键 = 关系</h2>
      <p>
        JSON 里你会直接把评论塞进文章对象里。SQL 里我们拆表，用外键关联：
      </p>
      <pre><code>{`-- 一篇文章可以有多条评论（一对多）
CREATE TABLE posts (
  id         BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  title      VARCHAR(200)   NOT NULL,
  content    MEDIUMTEXT     NOT NULL,
  author_id  BIGINT UNSIGNED NOT NULL,
  created_at DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE comments (
  id         BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  post_id    BIGINT UNSIGNED NOT NULL,
  body       TEXT           NOT NULL,
  created_at DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_post FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);`}</code></pre>

      <h2 id="crud">二、CRUD：四句最常写的 SQL</h2>
      <pre><code>{`-- Create
INSERT INTO posts (title, content, author_id)
VALUES ('Hello', '第一篇', 1);

-- Read
SELECT id, title, created_at
FROM   posts
WHERE  author_id = 1
ORDER BY created_at DESC
LIMIT  20 OFFSET 0;

-- Update
UPDATE posts
SET    title = 'Hello (修订版)'
WHERE  id = 42;

-- Delete
DELETE FROM posts WHERE id = 42;`}</code></pre>

      <Callout variant="danger" title="永远参数化 —— 永远">
        <p>
          千万不要把用户输入拼进 SQL 字符串。SQL 注入是个 30 年的老洞，90% 的事故都是拼字符串导致的。
          用驱动的 placeholder：<code>conn.execute(&quot;... WHERE id = ?&quot;, [id])</code>。
        </p>
      </Callout>

      <h2 id="join">三、JOIN：把多张表拼成一张"视图"</h2>
      <pre><code>{`-- 文章 + 作者 + 评论数
SELECT  p.id, p.title,
        u.name   AS author,
        COUNT(c.id) AS comments_count
FROM    posts p
JOIN    users u ON u.id = p.author_id
LEFT JOIN comments c ON c.post_id = p.id
WHERE   p.created_at > NOW() - INTERVAL 7 DAY
GROUP BY p.id, p.title, u.name
ORDER BY comments_count DESC
LIMIT 20;`}</code></pre>
      <ul>
        <li><code>INNER JOIN</code>（或 <code>JOIN</code>）：两边都必须匹配。</li>
        <li><code>LEFT JOIN</code>：左表全留，右表没匹配就 NULL。</li>
        <li><code>RIGHT JOIN</code>：很少用，一般用 LEFT JOIN 改写。</li>
      </ul>

      <h2 id="aggregation">四、GROUP BY + 聚合函数</h2>
      <p>
        统计类需求几乎都是 GROUP BY。记住一条：
        <strong>SELECT 里出现的非聚合列，都必须出现在 GROUP BY 里</strong>。
      </p>
      <pre><code>{`-- 每位作者的发文数与最新发文时间
SELECT  author_id,
        COUNT(*)        AS post_count,
        MAX(created_at) AS last_post_at
FROM    posts
GROUP BY author_id
HAVING  COUNT(*) >= 5          -- 筛选已经发过 5 篇以上的
ORDER BY post_count DESC;`}</code></pre>
      <Callout variant="tip" title="WHERE vs HAVING">
        <p>
          <code>WHERE</code> 在分组<strong>之前</strong>过滤行；
          <code>HAVING</code> 在分组<strong>之后</strong>过滤组。
          规则：能放在 WHERE 就不要放 HAVING，性能更好。
        </p>
      </Callout>

      <h2 id="transaction">五、事务：ACID 保证</h2>
      <p>事务是把一组 SQL 打包执行，要么都成，要么都回滚：</p>
      <ul>
        <li><strong>A</strong>tomicity 原子性：全成功 or 全失败。</li>
        <li><strong>C</strong>onsistency 一致性：约束（外键、唯一键）不被破坏。</li>
        <li><strong>I</strong>solation 隔离性：并发事务互相不打架。</li>
        <li><strong>D</strong>urability 持久性：提交后不丢。</li>
      </ul>

      <pre><code>{`-- 扣款 + 加款必须同时成功
START TRANSACTION;

UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;

COMMIT;    -- 或 ROLLBACK;`}</code></pre>

      <p>在 Node 里（以 mysql2 为例）：</p>
      <pre><code>{`const conn = await pool.getConnection();
try {
  await conn.beginTransaction();
  await conn.execute("UPDATE accounts SET balance = balance - ? WHERE id = ?", [100, 1]);
  await conn.execute("UPDATE accounts SET balance = balance + ? WHERE id = ?", [100, 2]);
  await conn.commit();
} catch (err) {
  await conn.rollback();
  throw err;
} finally {
  conn.release();
}`}</code></pre>

      <h2 id="index">六、索引：为什么加了索引查询快了 1000 倍</h2>
      <p>
        索引 = 一棵按字段排序的 B+ 树。没有索引时，查 1 条记录数据库要<strong>全表扫描 N 行</strong>；
        有索引时，B+ 树可以 O(log N) 找到。
      </p>
      <pre><code>{`-- 加索引
CREATE INDEX idx_posts_author_created
  ON posts (author_id, created_at DESC);

-- 查询命中索引
SELECT * FROM posts
WHERE author_id = 1
ORDER BY created_at DESC
LIMIT 20;`}</code></pre>

      <p>哪些场景需要索引？</p>
      <ul>
        <li><code>WHERE</code> 常用的字段。</li>
        <li><code>JOIN</code> 用到的外键字段。</li>
        <li><code>ORDER BY</code> 排序字段。</li>
        <li>有唯一约束的字段（<code>UNIQUE</code> 自带索引）。</li>
      </ul>

      <Callout variant="warn" title="索引不是越多越好">
        <p>
          每条写入/更新都要维护所有相关索引，过多索引拖慢写入。
          先用 <code>EXPLAIN</code> 找真实慢查询再加，不要凭感觉狂加。
        </p>
      </Callout>

      <h2 id="explain">七、EXPLAIN：打开数据库的黑盒</h2>
      <pre><code>{`EXPLAIN SELECT id, title
FROM   posts
WHERE  author_id = 1
ORDER BY created_at DESC;

-- 关注几列：
-- type:    const / eq_ref / ref / range / index / ALL  （越靠后越慢，ALL = 全表扫描）
-- key:     实际用到的索引
-- rows:    预估要扫描的行数
-- Extra:   Using index / Using filesort / Using temporary`}</code></pre>
      <p>
        看到 <code>type = ALL</code> 或 <code>Using filesort</code> 几乎一定能优化——
        通常是缺合适的复合索引。
      </p>

      <h2 id="n-plus-one">八、N+1 问题：一个前端最常掉坑的地方</h2>
      <pre><code>{`// ❌ 典型 N+1：查 20 篇文章 + 每篇再查一次作者 = 21 次 SQL
const posts = await db.post.findMany({ take: 20 });
for (const p of posts) {
  p.author = await db.user.findUnique({ where: { id: p.authorId } });
}

// ✅ 一次 JOIN / include
const posts = await db.post.findMany({
  take: 20,
  include: { author: true },
});`}</code></pre>

      <ChapterFooter slug="/db/sql" />
    </article>
  );
}
