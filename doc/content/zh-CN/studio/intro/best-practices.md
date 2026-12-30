---
title: 最佳实践指南
metaDescription: 明确「我的会话」与「我的任务」的分工，按方案设计、执行、验收三步推进 NocoBase Studio 开发，并避开任务沟通与方案准备中的常见误区。
---

<p class="sbp-lead">Studio 的高效协同建立在清晰的边界之上：<strong>「我的会话」用于聊需求、定方案与辅助验收，「我的任务」专门负责执行。</strong>把任务当做只用于执行的子 Agent，整个开发流程即可收束为轻量高效的三步闭环。</p>

## 两大核心工作区：各司其职，不越界

分清什么时候该在「[我的会话](../join/runner-agent.md)」里对话，什么时候该交给「[我的任务](../use/my-tasks.md)」去跑，是用好 Studio 的第一前提。

<div class="sbp-grid-2">
  <div class="sbp-card sbp-card-session">
    <div class="sbp-card-head">
      <div class="sbp-card-title">我的会话</div>
      <span class="sbp-badge sbp-badge-primary">主对话 · 思考与决策</span>
    </div>
    <p class="sbp-card-sub">用于<strong>聊需求、分析问题、做方案设计、辅助验收</strong>。</p>
    <ul class="sbp-list">
      <li>澄清模糊需求，对齐业务背景、边界与非目标</li>
      <li>深入分析问题根因，比较多种技术与交互方案</li>
      <li>沉淀完整执行方案、简易原型与验收标准</li>
      <li>拆解并创建任务，验收阶段辅助排查与核查</li>
    </ul>
    <div class="sbp-card-foot"><strong>沟通风格：</strong>自由讨论、反复追问、把不确定的事情全部聊透。</div>
  </div>
  <div class="sbp-card sbp-card-task">
    <div class="sbp-card-head">
      <div class="sbp-card-title">我的任务</div>
      <span class="sbp-badge sbp-badge-info">子 Agent · 纯粹执行</span>
    </div>
    <p class="sbp-card-sub">用于<strong>接收明确方案并端到端执行落地</strong>。</p>
    <ul class="sbp-list">
      <li>由调度 Agent 统筹编排，派发执行 Agent 编码实现</li>
      <li>自动完成代码检查、构建与预览环境部署</li>
      <li>先严格对照任务描述中的验收标准执行自检</li>
      <li>输出交付报告与预览链接，流转至「待验收」</li>
    </ul>
    <div class="sbp-card-foot"><strong>沟通风格：</strong>只下达具体、无歧义的指令，<strong>尽量不要发疑问句</strong>。</div>
  </div>
</div>

<div class="sbp-callout" role="note">
  <div class="sbp-callout-title">核心原则：把任务当做「只用于执行的子 Agent」，不要在任务里聊需求</div>
  <p>任务本身偏异步执行与多步编排。如果在任务里聊需求、分析琐碎问题或抛出开放式疑问，不仅<strong>每次响应链路都很长、一来一回非常耗时</strong>，而且在需求未收敛时直接驱动执行，<strong>结果还不一定对</strong>，容易陷入反复返工。</p>
  <p><strong>正确做法：</strong>凡是真正需要对话、澄清、排查或权衡的事情，一律回到「我的会话」聊清楚；回到任务时，只给出清晰确定的执行指令。</p>
</div>

## 协作关系模型：一个主会话，派发多个执行任务

::figure studio-best-practices-style+studio-sessions-and-tasks | 「我的会话」负责把需求收敛成清晰的方案并拆解派发；「任务 1 / 2 / 3」各自独立执行，聚焦交付。

## 简化的三步开发流程

不再需要繁琐的阶段审批与手工流转，现在的日常开发直接简化为三个清晰步骤（详见 [PR 预览](../configure/pr-previews.md) 与 [验收与合并](../use/accept.md)）：

<div class="sbp-steps">
  <div class="sbp-step">
    <div class="sbp-step-num">01</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Agent 方案设计</div>
        <span class="sbp-badge sbp-badge-primary">我的会话</span>
      </div>
      <p>在「我的会话」中与 Agent 充分讨论需求、梳理边界与实施方案，必要时产出一份轻量且符合 NocoBase 前端规范的简易原型。<strong>确保实施方案已写清楚、没有任何「待确认」事项后</strong>，再整理出上下文完整、验收标准清晰的任务描述，拆解并派发至「我的任务」。</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">02</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Agent 执行</div>
        <span class="sbp-badge sbp-badge-info">我的任务</span>
      </div>
      <p>任务启动后交由调度 Agent 自动编排与派活，执行 Agent 独立完成编码、自测、检查上报与预览环境构建。执行期间减少无效闲聊——若任务进入「阻塞中」需要决策，或需中途补充调整，仅给出具体明确的指令；复杂问题则回到「我的会话」讨论后再下达指令。</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">03</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Agent 验收</div>
        <span class="sbp-badge sbp-badge-success">我的任务 &amp; 我的会话</span>
      </div>
      <p>验收分为前后两道关卡，先由任务内 Agent 把关，再由人在预览环境做最终确认：</p>
      <div class="sbp-substeps">
        <div class="sbp-substep">
          <div class="sbp-substep-label">第 1 关 · 任务内按标准先验</div>
          <p>流转到「待验收」前，Agent 会严格对照任务描述里写明的<strong>验收标准</strong>逐项自检、跑通检查并生成交付报告与预览链接。</p>
        </div>
        <div class="sbp-substep">
          <div class="sbp-substep-label">第 2 关 · 预览环境终验（可 Agent 辅助）</div>
          <p>负责人打开<strong>预览环境</strong>做真实页面与业务验收；需要排查异常或核对细节时，可在「我的会话」中让 Agent 辅助验证，确认无误后合并完成。</p>
        </div>
      </div>
    </div>
  </div>
</div>

## 方案设计的四个核心注意事项

<p class="sbp-desc">决定执行质量上限的，往往不是代码怎么写，而是第一步方案设计交给任务的「输入质量」。以下四条务必守住：</p>

<div class="sbp-grid-2">
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">注意 01</span>
      <div class="sbp-rule-title">上下文不能有遗漏</div>
    </div>
    <p>任务是独立执行的子 Agent，它不会自动补全你在会话里口头约定、但未写入任务说明的背景信息。</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">推荐</span>目标背景、改动范围、边界/不做事项、验收标准全部自包含写进任务。</div>
      <div><span class="sbp-no">避免</span>只写一句话标题，指望任务自己猜出前置条件和业务口径。</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">注意 02</span>
      <div class="sbp-rule-title">实施方案写清无「待确认」，<span style="white-space:nowrap">拒绝大文档与 ZIP</span></div>
    </div>
    <p>开始任务前，实施方案必须完全拍板、不留任何「待确认 / TBD」项，并把核心逻辑、字段规则与验收标准直接写在任务描述正文里；视觉或交互可附一份简易原型。</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">推荐</span>正文直接写清已落定的实施方案（零待确认）+ 轻量单页原型附件，确认无歧义再开始任务。</div>
      <div><span class="sbp-no">避免</span>带着「待定 / 待确认」启动任务，或直接甩几十页庞大文档附件 / <code>.zip</code> 包让任务自行理解。</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">注意 03</span>
      <div class="sbp-rule-title">不要直接给外部链接</div>
    </div>
    <p>独立执行环境往往没有你的个人登录权限，无法稳定读取受限外链；且外链内容可能随时变动，导致执行依据失真。</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">推荐</span>先在「我的会话」消化外部资料，将确认结论直接提炼写入任务描述。</div>
      <div><span class="sbp-no">避免</span>任务描述里只贴语雀 / 飞书 / Figma / 外部文档链接让 Agent 自己看。</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">注意 04</span>
      <div class="sbp-rule-title">原型设计要遵循 NocoBase 前端规范</div>
    </div>
    <p>原型阶段就与现有界面体系对齐，避免执行落地时出现样式割裂、组件重造或反复返工。</p>
    <div class="sbp-pills" aria-label="NocoBase 前端规范要点">
      <span class="sbp-pill">shadcn/ui 组件</span>
      <span class="sbp-pill">语义化 Token</span>
      <span class="sbp-pill">PageHeader 单主操作</span>
      <span class="sbp-pill">DataTable + 行内 … 菜单</span>
      <span class="sbp-pill">Sheet / Dialog / AlertDialog</span>
    </div>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">推荐</span>复用既有布局、组件与主题 Token 出简易原型，实现零翻译损耗。</div>
      <div><span class="sbp-no">避免</span>脱离规范另起炉灶画定制样式，导致实现与全站风格冲突。</div>
    </div>
  </div>
</div>

## 任务内沟通示范：明确指令 vs 疑问讨论

<p class="sbp-desc">在任务里回复时，先自问一句：「这句话里有没有疑问句或未定决策？」如果有，请先回「我的会话」。</p>

<div class="sbp-table-wrap">
  <table class="sbp-table">
    <thead>
      <tr>
        <th style="width:18%">常见场景</th>
        <th style="width:40%">不推荐（在任务里发问 / 闲聊）</th>
        <th style="width:42%">推荐（先在会话定好，任务只发指令）</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>交互方式调整</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>「这个新建表单用弹窗还是右侧抽屉好？你觉得哪种更顺手？」</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>「将新建表单改为右侧中宽 Sheet 抽屉，字段不变；提交成功后关闭抽屉并刷新列表。」</td>
      </tr>
      <tr>
        <td>验收发现异常</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>「预览环境点保存没反应，是不是接口报错了还是前端没发请求？帮我看下？」</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>先在「我的会话」定位原因，再向任务下发：「修复保存按钮无响应问题：表单校验失败时在对应字段下方显示错误文案，校验通过后调用提交接口。」</td>
      </tr>
      <tr>
        <td>中途范围变更</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>「顺便看看能不能加上批量导出？如果麻烦的话先不做也行。」</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>先在「我的会话」拍板是否拆任务；若纳入本次则直接明确：「列表工具栏新增 CSV 导出按钮，仅导出当前筛选结果；权限与查看列表一致。」</td>
      </tr>
    </tbody>
  </table>
</div>

## 可直接复用的任务描述模板

<p class="sbp-desc">在「我的会话」完成方案设计、确认无待确认项后，按此结构整理并派发任务，既保证上下文零遗漏，又能让任务内第一关验收有据可依。</p>

```markdown title="高质量任务说明模板（Markdown）"
## 背景与目标
- 解决什么问题、期望达成什么结果（一句话说清核心价值）

## 实施方案（已拍板，无待确认项）
- 涉及页面 / 模块 / 接口 / 数据表：明确列出，不靠猜测
- 核心业务规则与交互逻辑（全部定死，不留「待确认 / TBD」）：
  1. 规则一（含关键字段、状态流转、权限边界）
  2. 规则二（含异常提示、空状态、边界情况）

## 不包含范围（Out of Scope）
- 明确本次不改动的内容，防止任务自行发散

## 简易原型（可选）
- 附上轻量的单页原型附件（遵循 NocoBase 前端规范：shadcn/ui 组件、语义化 Token、统一布局与交互）
- 不附加庞大 PRD 文档、ZIP 压缩包或外部受限链接

## 验收标准（任务内先自检 + 预览环境终验）
1. [功能] 具体可验证的行为与预期结果
2. [交互/规范] 符合 NocoBase 前端规范，亮暗主题与窄屏展示正常
3. [边界/权限] 异常输入与无权限场景处理符合约定
4. [交付] 必要检查通过，预览环境可正常打开并验证上述条目
```

<div class="sbp-summary" aria-label="核心口诀">
  <div class="sbp-summary-item">
    <strong>我的会话 = 思考与拍板</strong>
    <span>聊需求、分析问题、定方案、辅助验收，把不确定性全部消化在这里。</span>
  </div>
  <div class="sbp-summary-item">
    <strong>我的任务 = 独立子 Agent</strong>
    <span>只接收清晰方案与明确指令，不聊琐碎、不发疑问句，减少等待与返工。</span>
  </div>
  <div class="sbp-summary-item">
    <strong>高质量输入 = 一次做对</strong>
    <span>方案写清无待确认、上下文零遗漏、不扔大包和外链、原型严格对齐 NocoBase 前端规范。</span>
  </div>
</div>
