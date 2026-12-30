---
title: 最佳实践指南
metaDescription: 明确「我的会话」与「我的任务」的分工，理解 Studio 交付耗时预期，搭配本地 Coding Agent、批量任务与复用模板高效推进开发与验收。
---

<p class="sbp-lead">Studio 的高效协同建立在清晰的边界之上：<strong>「我的会话」用于聊需求、定方案与辅助验收，「我的任务」专门负责执行。</strong>把任务当作只用于执行的子 Agent，整个开发流程即可收束为轻量高效的三步闭环。</p>

## 两大核心工作区：各司其职，不越界

分清什么时候该在「[我的会话](../join/runner-agent.md)」里对话，什么时候该交给「[我的任务](../use/my-tasks.md)」执行，是用好 Studio 的第一前提。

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
  <div class="sbp-callout-title">核心原则：把任务当作「只用于执行的子 Agent」，不要在任务里聊需求</div>
  <p>任务本身偏异步执行与多步编排。如果在任务里聊需求、分析琐碎问题或抛出开放式疑问，不仅<strong>每次响应链路都很长、一来一回非常耗时</strong>，而且在需求未收敛时直接驱动执行，<strong>结果还不一定对</strong>，容易陷入反复返工。</p>
  <p><strong>正确做法：</strong>凡是真正需要对话、澄清、排查或权衡的事情，一律回到「我的会话」聊清楚；回到任务时，只给出清晰确定的执行指令。</p>
</div>

## 协作关系模型：一个主会话，派发多个执行任务

::figure studio-best-practices-style+studio-sessions-and-tasks | 「我的会话」负责把需求收敛成清晰的方案并拆解派发；「任务 1 / 2 / 3」各自独立执行，聚焦交付。

## 简化的三步开发流程

日常开发按三个清晰步骤循环推进（详见 [PR 预览](../configure/pr-previews.md) 与 [验收与合并](../use/accept.md)）：

<div class="sbp-steps">
  <div class="sbp-step">
    <div class="sbp-step-num">01</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">方案设计</div>
        <span class="sbp-badge sbp-badge-primary">我的会话</span>
      </div>
      <p>在「我的会话」中与 Agent 充分讨论需求、梳理边界与实施方案，涉及界面改动时可先产出一份符合项目前端规范的轻量原型。<strong>确保方案已写清楚、没有「待确认」事项后</strong>，再整理出上下文完整、验收标准清晰的任务描述，拆解并派发至「我的任务」。</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">02</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Agent 执行</div>
        <span class="sbp-badge sbp-badge-info">我的任务</span>
      </div>
      <p>任务启动后交由调度 Agent 自动编排与派活，执行 Agent 独立完成编码、自测、检查与预览环境构建。执行期间避免反复追问——若任务进入「阻塞中」需要决策，先回「我的会话」确认方案，再回到任务给出明确指令。</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">03</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">自检与人工验收</div>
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
          <p>确认预览对应最新提交后，切到<strong>真实业务角色</strong>实测核心流程与权限，必要时在「我的会话」让 Agent 辅助排查；发现偏差退回修改时，写清<strong>所用账号、操作步骤、实际结果与期望结果</strong>，确认无误再合并。</p>
        </div>
      </div>
    </div>
  </div>
</div>

## 方案设计的四个核心注意事项

<p class="sbp-desc">执行质量很大程度取决于派发前的输入质量，启动任务前重点确认以下四点：</p>

<div class="sbp-grid-2">
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">注意 01</span>
      <div class="sbp-rule-title">上下文自包含、无「待确认」，补齐权限与边界</div>
    </div>
    <p>任务是独立执行的子 Agent，不会记住会话里的口头约定。启动前把方案全部确定、不留「待确认 / TBD」项，并重点补齐最容易遗漏的<strong>权限边界、存量数据影响、不做事项（Out of Scope）和可验证的验收标准</strong>。</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">推荐</span>目标、改动范围、权限与存量数据规则、可测验收标准全部自包含写入任务正文。</div>
      <div><span class="sbp-no">避免</span>只写一句话标题或正常流程，带着「待确认」启动任务让 Agent 自行猜测边界。</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">注意 02</span>
      <div class="sbp-rule-title">先读现有代码定方案，优先复用已有能力</div>
    </div>
    <p>在「我的会话」选定目标项目，先让 Agent 读取现有表结构、组件与内置能力（如权限、审批、文件存储），再基于真实架构敲定改动方案，避免脱离现状凭空设计或重复造轮子。</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">推荐</span>先让会话 Agent 查清项目现状、指出可复用的现有模块，再共同确定改动路径。</div>
      <div><span class="sbp-no">避免</span>不选项目直接口述方案，或凭印象指定接口与表结构，导致方案与现有架构冲突。</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">注意 03</span>
      <div class="sbp-rule-title">先在会话消化提炼，拒绝大文档、ZIP 与受限外链</div>
    </div>
    <p>独立运行环境没有你的个人登录态，无法稳定读取受限外链，外链内容也可能随时变动；几十页原始文档或 <code>.zip</code> 压缩包同样会稀释关键约束、增加误读风险。</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">推荐</span>先在「我的会话」消化外部文档、设计稿或压缩包，将确认后的精炼结论写入任务正文。</div>
      <div><span class="sbp-no">避免</span>任务描述里直接附带几十页 PRD / <code>.zip</code> 包，或只贴语雀 / 飞书 / Figma 链接让 Agent 自己看。</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">注意 04</span>
      <div class="sbp-rule-title">涉及界面先出轻量原型，并遵循项目既有前端规范</div>
    </div>
    <p>页面布局与复杂交互很难靠纯文字说清——涉及界面改动时，先在「我的会话」生成单页 HTML 原型确认效果，并从原型阶段对齐项目既有界面体系。以 NocoBase 应用为例，通常复用以下约定：</p>
    <div class="sbp-pills" aria-label="项目前端规范示例">
      <span class="sbp-pill">shadcn/ui 组件</span>
      <span class="sbp-pill">语义化主题 Token</span>
      <span class="sbp-pill">既有页面布局</span>
      <span class="sbp-pill">统一表单与表格交互</span>
      <span class="sbp-pill">弹窗 / 抽屉规范</span>
    </div>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">推荐</span>先用轻量单页原型对齐布局与交互，并复用项目既有组件和主题 Token，减少落地偏差。</div>
      <div><span class="sbp-no">避免</span>纯靠文字盲写复杂界面，或脱离项目规范另行设计定制样式导致返工。</div>
    </div>
  </div>
</div>

## 实战场景与耗时预期

<p class="sbp-desc">理解 Studio 为什么单次任务耗时更长，并在不同阶段搭配本地 Coding Agent 与「我的会话」，能显著减少等待感与返工。</p>

### 为什么 Studio 单任务耗时更长

本地 Coding Agent 只完成**单人编码**这一步，改完即停；Studio 的标准任务会在后台自动跑完一整条团队交付链路（详见[工作流程](../project/workflows.md)）：

- **自动闭环执行**：准备隔离分支并加载项目技能与记忆，按需先做方案设计，随后编码、跑通仓库检查（检查失败时自动交回修复），再由**另一家厂商的模型做独立交叉评审**并处理问题，最后部署在线 PR 预览、按验收标准自检并生成交付报告。
- **换取的价值**：用单次更长的异步耗时，换来无需人工盯终端的并发执行与团队级交付可靠性，人可以把精力集中在定方案和验收上。
- **提速方式**：范围小、风险低的改动（如文案或字段名调整）可在任务属性中切到**精简流程**；不需要运行界面的改动可勾选**不需要预览环境**（见 [PR 预览](../configure/pr-previews.md)）。

### 基础搭建先用本地 Coding Agent，再用 Studio 验收

不同研发阶段对反馈速度与治理深度的诉求不同，不必把所有环节都塞进同一种方式：

- **0 到 1 基础搭建与强探索期**：架构骨架、核心页面布局和原型试错需要高频即时交互，优先用本地 Coding Agent 快速跑通基础搭建；成型后推入仓库并提 PR，交由 Studio 执行自动检查、独立交叉评审与在线 PR 预览验收（可直接套用文末的[已有 PR 的验收任务模板](#已有-pr-的验收任务模板)）。
- **1 到 N 持续迭代与团队协作**：底座稳定后的日常需求、缺陷修复和多人并行开发，全面转入 Studio 的「我的会话定方案 → 我的任务并行执行 → 预览验收」闭环；也可以把本地 Coding Agent 通过 `nb-studio` 接入 Studio 来查任务与建单（见[在本地 Coding Agent 中使用](../join/local-agent.md)）。

### 按可独立验收的业务闭环拆任务

大需求既不要全塞进一个巨型任务（PR 过大、评审反复打回、预览难以逐项核对），也不要机械拆成「任务 1 写后端、任务 2 写前端」（单独的后端任务无法在预览里验业务效果，前端还要干等）。

- **按可独立验证的垂直闭环拆单**：每个任务尽量对应一个能在预览环境独立演示和验收的完整小闭环。
- **有先后顺序用前置依赖，互不冲突再并行**：前后强依赖的拆分项在任务属性中设置**前置依赖**（见[提出需求](../use/raise-a-request.md)），不改同一批文件的任务再并行推进。

### 零碎任务交给 Agent 批量归类与处理

验收一轮后常会冒出一批小问题（文案修正、样式微调、筛选项补充等），逐个手工建单和盯进度效率很低，直接把完整清单交给「我的会话」里的 Agent（或接入 `nb-studio` 的本地 Coding Agent）统一处理：

- **同页面/同模块的碎改动合并成 1 个任务**：避免同时开多个 PR 修改同一批文件导致频繁合并冲突，也省去重复的评审与预览构建耗时。
- **跨模块、互不干扰的碎任务批量拆单并行**：让 Agent 一次整理好描述与验收标准并批量建单，低风险小改搭配**精简流程**提速；后续直接在「我的会话」右侧任务列表让 Agent 统一汇总进展与待验收项，不用逐条翻找。

### 遇到任务阻塞，回「我的会话」问 Agent 怎么解

当任务进入「阻塞中」并弹出「需要你」卡片时，如果对业务规则影响、代码实现或报错根因拿不准，不要在任务评论区直接反问——在任务里一问一答会重新触发完整编排，等待时间很长。

- **一键带上下文咨询**：点任务页右上角**问 Agent**（自动带入当前任务上下文，见[跟进进展](../use/follow-progress.md)），或在原话题会话里输入 `#任务编号` 把阻塞任务拉入讨论。
- **先求解、再下令**：让会话里的 Agent 读代码和运行记录、解释卡点并列出备选方案与利弊；确定方案后，再把清晰结论回复到阻塞任务中解除阻塞。

### 把长期规则沉淀到技能、知识库与项目记忆

反复在每个任务描述里重申同一套规范和业务约束，既耗时又容易遗漏。按规则的复用范围沉淀到对应位置，后续任务就会自动生效：

- **编码、UI 与评审规范**：沉淀到[技能](../project/skills.md)并挂载为项目常驻技能，无需每次在任务里重复交代写法。
- **长期业务制度与参考文档**：维护在[知识库](../project/knowledge-base.md)，供成员与 Agent 共同查阅并控制权限。
- **开发与验收中确定的细节约束**：随 PR 沉淀进[项目记忆](../project/project-memory.md)，换人或换模型也能延续上下文，并定期清理过期条目。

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
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>先在「我的会话」确定是否拆任务；若纳入本次则直接明确：「列表工具栏新增 CSV 导出按钮，仅导出当前筛选结果；权限与查看列表一致。」</td>
      </tr>
      <tr>
        <td>任务阻塞决策</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>「这里卡住了，你说方案 A 和方案 B 哪个对现有接口影响小？我也不太确定。」</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>先回「我的会话」评估完方案，再直接回复决定：「采用方案 A：保留原接口字段兼容历史数据，新字段设为可选并补充单元测试。」</td>
      </tr>
    </tbody>
  </table>
</div>

## 可直接复用的任务描述模板

### 常规开发任务模板

在「我的会话」完成方案设计、确认无待确认项后，按此结构整理并派发任务，既保证上下文零遗漏，又能让任务内第一关验收有据可依。

```markdown title="常规开发任务说明模板（Markdown）"
## 背景与目标
- 解决什么问题、期望达成什么结果（一句话说清核心价值）

## 实施方案（已确定，无待确认项）
- 涉及页面 / 模块 / 接口 / 数据表：明确列出（非研发成员可先让会话 Agent 结合代码补充）
- 核心业务规则与交互逻辑（全部明确，不留「待确认 / TBD」）：
  1. 规则一（含关键字段、状态流转、权限边界）
  2. 规则二（含异常提示、空状态、边界情况）

## 不包含范围（Out of Scope）
- 明确本次不改动的内容，防止任务自行发散

## 简易原型（可选，涉及界面时）
- 附上轻量的单页原型附件（遵循项目既有前端规范，如 NocoBase 应用使用 shadcn/ui 组件与语义化 Token）
- 不附带庞大 PRD 文档、ZIP 压缩包或受限外部链接

## 验收标准（任务内先自检 + 预览环境终验）
1. [功能] 具体可验证的行为与预期结果
2. [交互/规范]（涉及界面时）符合项目既有前端规范，主题与窄屏展示正常
3. [边界/权限] 异常输入与无权限场景处理符合约定
4. [交付] 必需检查全部通过，预览环境可正常打开并验证上述条目
```

### 已有 PR 的验收任务模板

用本地 Coding Agent 完成基础搭建或功能开发并推送 PR 后，按此结构建单并将该 PR 关联到任务，明确要求 Agent **基于现有 PR 分支做检查、交叉评审、预览验证与问题修复，不要另开新 PR**：

```markdown title="已有 PR 的验收任务模板（Markdown）"
## 已有 PR 与改动背景
- 目标仓库与 PR：<仓库名> #<PR 编号>（分支：<源分支> -> <目标分支>）
- 执行要求：本地已完成基础开发并推送 PR，本次基于该 PR 分支直接推进检查、独立交叉评审与验收，不要另建新分支或重复开发
- 改动目标：一句话说明本次 PR 解决的问题与业务价值

## 改动范围与验证前提
- 涉及页面 / 模块 / 接口 / 数据表：列出核心改动范围
- 验证前提与测试入口：说明所需环境变量或演示数据、验收起始页面/菜单及测试角色账号
- 本地已验证：例如已跑通单元测试与基础页面流程
- 重点待验：例如多角色权限、边界输入、PR 预览部署与实测

## 评审与修复要求
- 交叉评审重点：业务规则一致性、权限越权风险、数据兼容与回归风险、项目代码与界面规范
- 缺陷处理：如自动检查失败或交叉评审发现阻塞问题，直接在当前 PR 分支修复并推送更新，直至检查通过且预览反映最新提交
- 不包含范围（Out of Scope）：明确不在本次 PR 内顺手改造的内容，避免扩大改动面

## 验收标准（任务内自检 + 预览环境终验）
1. [功能] 列出需逐条验证的核心业务流程与预期结果
2. [权限/边界] 使用真实业务角色（非仅管理员）验证菜单、数据范围与越权拦截
3. [UI/规范]（涉及界面时）符合项目既有前端规范，主题与窄屏显示正常
4. [交付] 必需检查全部通过、独立评审无阻塞项，PR 预览环境可访问并附交付报告与验证证据
```
