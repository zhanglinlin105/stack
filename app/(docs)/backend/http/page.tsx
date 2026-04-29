import type { Metadata } from "next";
import { ChapterHeader } from "../../../_components/ChapterHeader";
import { ChapterFooter } from "../../../_components/ChapterFooter";
import { Callout } from "../../../_components/Callout";

export const metadata: Metadata = {
  title: "HTTP 与 REST：语义和约定",
  description:
    "方法语义、状态码、幂等与安全、Content-Type、缓存头、CORS 入门——写接口前必修的一章。",
};

export default function HttpPage() {
  return (
    <article>
      <ChapterHeader
        eyebrow="后端基本功 · 第 3 章"
        title="HTTP 与 REST：语义和约定"
        duration="7 分钟"
        lead="写接口前必修的一章。前端常读 HTTP，后端要亲手设计 HTTP——方法、状态码、幂等性、缓存、CORS 一次对齐。"
      />

      <h2 id="anatomy">一、一次请求由什么组成</h2>
      <p>HTTP 是纯文本协议，请求和响应都是"起始行 + Header + 空行 + Body"：</p>
      <pre><code>{`POST /api/posts HTTP/1.1
Host: example.com
Content-Type: application/json
Authorization: Bearer eyJhbGci...
Cookie: sid=abc123

{"title":"Hello","content":"..."}

---

HTTP/1.1 201 Created
Content-Type: application/json
Location: /api/posts/42

{"id":42,"title":"Hello"}`}</code></pre>

      <h2 id="methods">二、方法语义：别把 GET 当 POST 用</h2>
      <table>
        <thead>
          <tr><th>方法</th><th>用途</th><th>安全</th><th>幂等</th></tr>
        </thead>
        <tbody>
          <tr><td>GET</td><td>读取资源</td><td>✓</td><td>✓</td></tr>
          <tr><td>HEAD</td><td>只要响应头</td><td>✓</td><td>✓</td></tr>
          <tr><td>POST</td><td>创建资源 / 触发动作</td><td>✗</td><td>✗</td></tr>
          <tr><td>PUT</td><td>整体替换</td><td>✗</td><td>✓</td></tr>
          <tr><td>PATCH</td><td>局部更新</td><td>✗</td><td>可设计成幂等</td></tr>
          <tr><td>DELETE</td><td>删除资源</td><td>✗</td><td>✓</td></tr>
        </tbody>
      </table>
      <ul>
        <li><strong>安全（safe）</strong>：不修改服务端状态。</li>
        <li><strong>幂等（idempotent）</strong>：同样的请求发 N 次和发 1 次效果相同。</li>
      </ul>

      <Callout variant="warn" title="GET 不能有副作用">
        <p>
          浏览器、爬虫、CDN、预取器随时会重复 GET。如果你在 GET 里"顺便"改数据库，
          早晚出大问题。要改数据 → POST/PUT/PATCH/DELETE。
        </p>
      </Callout>

      <h2 id="status">三、状态码：回答"发生了什么"</h2>
      <p>记住这几类就够用：</p>
      <ul>
        <li><strong>2xx 成功</strong>：<code>200 OK</code>（读/改）、<code>201 Created</code>（新建，配合 <code>Location</code> 头）、<code>204 No Content</code>（删除/无返回体）。</li>
        <li><strong>3xx 重定向</strong>：<code>301</code> 永久、<code>302/303/307</code> 临时。</li>
        <li><strong>4xx 客户端错</strong>：<code>400</code> 参数错、<code>401</code> 未登录、<code>403</code> 无权限、<code>404</code> 没这个资源、<code>409</code> 冲突、<code>422</code> 语义错、<code>429</code> 速率限制。</li>
        <li><strong>5xx 服务端错</strong>：<code>500</code> 内部错、<code>502/503/504</code> 网关/依赖/超时。</li>
      </ul>

      <Callout variant="tip" title="401 vs 403">
        <p>
          <code>401 Unauthorized</code> = 你没带凭证（让你去登录）。
          <code>403 Forbidden</code> = 你登录了但没权限（别指望重试）。
          实际命名反了，记忆口诀："401 没带证，403 带了证也没用"。
        </p>
      </Callout>

      <h2 id="rest">四、REST：资源与动作分离</h2>
      <p>
        REST 的核心是<strong>用 URL 表达"资源"，用方法表达"动作"</strong>。
        一个常见的博客系统：
      </p>
      <pre><code>{`GET    /api/posts           列表
POST   /api/posts           新建
GET    /api/posts/42        详情
PATCH  /api/posts/42        局部更新
DELETE /api/posts/42        删除

GET    /api/posts/42/comments       子资源列表
POST   /api/posts/42/comments       在某帖子下评论`}</code></pre>
      <p>常见反模式：</p>
      <ul>
        <li><code>GET /api/deletePost?id=42</code> —— 把动作写进 URL，破坏幂等。</li>
        <li>用 200 + <code>{`{ ok: false }`}</code> 表达错误，丢失状态码的语义。</li>
        <li>返回 404 时又有 <code>{`{ data: null }`}</code>，让客户端写两套分支。</li>
      </ul>

      <h2 id="content-type">五、Content-Type：别让客户端猜</h2>
      <p>最常见的三种：</p>
      <ul>
        <li><code>application/json</code>：REST 接口默认。</li>
        <li><code>application/x-www-form-urlencoded</code>：原生表单提交。</li>
        <li><code>multipart/form-data</code>：带文件上传的表单。</li>
      </ul>
      <p>在 Next.js Route Handler 中读 Body：</p>
      <pre><code>{`export async function POST(req: Request) {
  const ctype = req.headers.get("content-type") ?? "";

  if (ctype.includes("application/json")) {
    const data = await req.json();
    return Response.json({ echo: data });
  }

  if (ctype.includes("multipart/form-data")) {
    const form = await req.formData();
    const file = form.get("avatar") as File | null;
    // file.arrayBuffer() / file.stream()
    return Response.json({ size: file?.size ?? 0 });
  }

  return new Response("Unsupported Media Type", { status: 415 });
}`}</code></pre>

      <h2 id="cache">六、缓存头：让请求别白跑</h2>
      <p>
        后端通过响应头告诉浏览器/代理"这份数据能不能缓存、缓存多久"：
      </p>
      <pre><code>{`Cache-Control: public, max-age=60, stale-while-revalidate=300
ETag: "v1-abc123"
Last-Modified: Tue, 29 Apr 2026 02:00:00 GMT`}</code></pre>
      <p>
        客户端下次会带上 <code>If-None-Match</code> / <code>If-Modified-Since</code>，
        如果内容没变，服务端返回 <code>304 Not Modified</code>，只发一个空响应，省带宽。
      </p>

      <Callout variant="info" title="Next.js 16 的缓存模型">
        <p>
          在 Next 16 里，路由级和数据级缓存用 <code>use cache</code> 指令 + <code>cacheLife</code> / <code>cacheTag</code> 配置，
          HTTP 层的 <code>Cache-Control</code> 仍然要你自己在 Route Handler 里写。两者可以叠加。
        </p>
      </Callout>

      <h2 id="cors">七、CORS：跨源请求为什么被拦</h2>
      <p>
        浏览器会根据<strong>同源策略</strong>拦截跨域请求。
        如果前端 <code>https://app.example.com</code> 去调后端 <code>https://api.example.com</code>，
        在"简单请求"以外（比如带 JSON body、带自定义头），浏览器会先发一个
        <code>OPTIONS</code> 预检，服务端必须正确响应：
      </p>
      <pre><code>{`// Next.js Route Handler 中放开 CORS
export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "https://app.example.com",
      "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Max-Age": "86400",
    },
  });
}

export async function POST(req: Request) {
  const res = Response.json(await handle(req));
  res.headers.set("Access-Control-Allow-Origin", "https://app.example.com");
  return res;
}`}</code></pre>
      <p>
        注意：<strong>CORS 是给浏览器看的，不是安全边界</strong>。
        任何 curl/脚本都能无视 CORS 直接发请求，真正的访问控制在鉴权层。
      </p>

      <h2 id="idempotency">八、幂等键：重复提交的解药</h2>
      <p>
        POST 本身不幂等。但支付、下单这种场景需要"即便客户端重试，也不能多建一条"。
        标准做法是让客户端生成 <code>Idempotency-Key</code>，服务端把 key 存 Redis，命中就返回上次结果：
      </p>
      <pre><code>{`// 伪代码
const key = req.headers.get("Idempotency-Key");
const cached = await redis.get(\`idem:\${key}\`);
if (cached) return Response.json(JSON.parse(cached));

const result = await createOrder(await req.json());
await redis.set(\`idem:\${key}\`, JSON.stringify(result), "EX", 86400);
return Response.json(result, { status: 201 });`}</code></pre>

      <ChapterFooter slug="/backend/http" />
    </article>
  );
}
