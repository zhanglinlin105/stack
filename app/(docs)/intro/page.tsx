import type { Metadata } from "next";
import { ChapterHeader } from "../../_components/ChapterHeader";
import { ChapterFooter } from "../../_components/ChapterFooter";
import { Callout } from "../../_components/Callout";

export const metadata: Metadata = {
  title: "为什么要转全栈？心智模型切换",
  description:
    "浏览器和服务器的运行时差异、请求-响应生命周期、状态与并发——前端转全栈首先要切换的心智模型。",
};

export default function IntroPage() {
  return (
    <article>
      <ChapterHeader
        eyebrow="起步 · 第 1 章"
        title="为什么要转全栈？先切换心智模型"
        duration="6 分钟"
        lead="你写前端的那些肌肉记忆大部分可以平移过来，但有三件事必须先重新理解：运行时、生命周期、并发。"
      />

      <h2 id="why">一、为什么前端同学最适合转全栈</h2>
      <p>
        你已经写过 TypeScript、用过 async/await、读过 HTTP devtools、调过 CORS、
        处理过状态管理，这些在后端几乎一字不差。你缺的其实只有三块：
      </p>
      <ul>
        <li><strong>Node.js 运行时</strong>：事件循环、模块系统、文件 I/O、进程与环境变量。</li>
        <li><strong>数据层</strong>：SQL 思维、关系建模、事务、索引。</li>
        <li><strong>服务器工程</strong>：鉴权、缓存、队列、日志、部署。</li>
      </ul>
      <p>
        换句话说，全栈 = 前端 +「Node 这门语言怎么跑」+「一把数据库」+「把服务搭起来」。
        这份指南就是按这条路线展开的。
      </p>

      <h2 id="runtime">二、运行时：你面对的已经不是单一浏览器 tab</h2>
      <p>
        前端代码跑在浏览器里，<strong>每个用户一个运行时、一块内存、一个 DOM</strong>。
        你写的模块级变量是私有的，页面关掉就没了。
      </p>
      <p>
        后端代码跑在一个长期存活的 Node.js 进程里，<strong>所有用户共享同一进程、同一内存</strong>。
        这意味着几件事立刻变得危险：
      </p>

      <pre><code>{`// ❌ 前端写法搬到后端 —— 多用户共享状态，第二个请求就串了
let currentUser = null;

export async function GET() {
  currentUser = await getUser();          // 所有并发请求都在改同一块内存
  return Response.json(currentUser);
}

// ✅ 后端思维：每个请求独立作用域
export async function GET(req: Request) {
  const user = await getUserFromRequest(req);
  return Response.json(user);
}`}</code></pre>

      <Callout variant="warn" title="模块级变量 ≠ 用户状态">
        <p>
          在 Node 服务器里，模块顶层的变量只在<strong>进程启动时执行一次</strong>，
          之后由所有请求共享。要存"当前用户"这种东西，必须放到请求参数、Cookie、Session 或数据库里。
        </p>
      </Callout>

      <h2 id="lifecycle">三、请求 → 响应：一次完整的生命周期</h2>
      <p>
        前端的生命周期是"页面渲染、组件挂载、事件、卸载"。后端的生命周期更短但更清晰：
      </p>
      <ol>
        <li>客户端发来一个 <code>Request</code>（方法、URL、Header、Body）。</li>
        <li>服务端路由分发到对应的 handler。</li>
        <li>handler 读参数、校验、查数据库、做业务逻辑。</li>
        <li>返回一个 <code>Response</code>（状态码、Header、Body）。</li>
        <li>连接关闭，handler 作用域内的变量被 GC。</li>
      </ol>
      <p>
        整个过程通常 &lt; 100ms，要能<strong>独立复述出来</strong>，后面讲 REST、鉴权、缓存才不会迷路。
      </p>

      <h2 id="concurrency">四、并发模型：单线程 ≠ 串行</h2>
      <p>
        Node 是单线程 + 事件循环。你可以把它想成前端的浏览器主线程：
        同一时刻只做一件"同步"的事，但 I/O（网络、数据库、文件）通过回调/Promise 异步进行。
      </p>
      <p>
        这带来一个重要的工程直觉：<strong>在 handler 里写 CPU 密集的同步循环 = 把整台服务器阻塞</strong>。
        所有其他用户都会卡住。这类任务要扔到 worker thread 或队列。
      </p>

      <pre><code>{`// ❌ 阻塞事件循环，其他请求全部排队
app.get("/bad", (req, res) => {
  let n = 0;
  for (let i = 0; i < 1e10; i++) n += i;   // 同步热循环
  res.json({ n });
});

// ✅ 把重活交给队列/worker，handler 立即返回
app.post("/report", async (req, res) => {
  await queue.add("generateReport", { userId: req.user.id });
  res.status(202).json({ status: "queued" });
});`}</code></pre>

      <h2 id="security">五、信任边界：一切从客户端来的都是敌意输入</h2>
      <p>
        前端经常在 UI 层做校验。后端的第一条安全公理：<strong>永远重新校验一遍</strong>。
        任何人都可以用 curl 绕过你的表单，给你发任意 JSON。
      </p>
      <p>具体来说，后端必须做：</p>
      <ul>
        <li>权限校验（这个用户能不能做这件事？）。</li>
        <li>输入校验（用 zod / valibot 做 schema 校验）。</li>
        <li>SQL 参数化（绝不拼字符串）。</li>
        <li>输出时不要泄露敏感字段。</li>
      </ul>

      <Callout variant="tip" title="一条准则">
        <p>
          <strong>客户端负责体验，服务端负责真相。</strong>
          UI 可以做乐观更新、预校验，但最终决定权永远在服务端。
        </p>
      </Callout>

      <h2 id="roadmap">六、这本指南之后怎么走</h2>
      <p>按顺序读，每章配可复制的示例代码：</p>
      <ol>
        <li>Node.js 核心（下一章）—— 补齐运行时基础。</li>
        <li>HTTP/REST 语义 —— 写接口前必修。</li>
        <li>Next.js 后端能力 —— Route Handlers + Server Actions。</li>
        <li>鉴权与安全 —— 登录态不是选修。</li>
        <li>SQL → MySQL → ORM —— 数据库从原理到工程。</li>
        <li>缓存 / 队列 / 部署 —— 让服务扛住真实流量。</li>
      </ol>

      <ChapterFooter slug="/intro" />
    </article>
  );
}
