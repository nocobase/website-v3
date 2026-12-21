---
title: 审批与流程协调
metaDescription: 使用 @nocobase/app-plugin-approvals 构建代码仓库管理的审批流，按需扩展 Approvals Pro，并通过 @nocobase/app-plugin-lifecycle-coordination 编排父子流程。
---

NocoBase 3 通过三个职责明确的插件分别支持人工审批流与父子流程协调：

| 插件包 | 适用版本 | 职责 |
| --- | --- | --- |
| `@nocobase/app-plugin-approvals` | 社区版 | 仓库化审批定义（`approvals/<key>/`）、`/approvals` 审批中心工作区、主库事务钩子与离线 CLI 校验测试 |
| `@nocobase/app-plugin-approvals-pro` | 专业版与企业版 | 增量扩展：在线设计器、`pull`/`push`/`simulate` 同步、会签阈值、审批人去重、个人委托（`/approvals/delegations`）、自定义节点页（`steps/*.tsx`）与外部 `HookOutbox` |
| `@nocobase/app-plugin-lifecycle-coordination` | 专业版与企业版 | 纯服务端父子流程协调（`LifecycleCoordinator`），面向 `@nocobase/lifecycle` 提供条件分支、聚合阈值与策略、协作取消与持久恢复 |

> [!NOTE]
> 旧版单包 `@nocobase/app-plugin-approval` 与 `@nocobase/app-plugin-task-center` 已标记为 `deprecated`，新应用不应再安装它们。新审批需求请使用 `@nocobase/app-plugin-approvals`（商业能力按需叠加 `@nocobase/app-plugin-approvals-pro`），多记录父子流程编排请使用 `@nocobase/lifecycle` 与 `@nocobase/app-plugin-lifecycle-coordination`。

## 仓库化审批流（`@nocobase/app-plugin-approvals`）

> [!NOTE]
> 本节只概述开发者需要的接入点。审批目录各文件的写法、操作、钩子、表单页和命令行见[审批插件参考](../../../core/using-plugins/approvals/index.md)，面向使用者和管理员的说明见[审批手册](../../../manual/foundation/approvals/overview.md)。

### 启用与配置社区版审批

默认模板已预装 `@nocobase/app-plugin-approvals` 但未启用。执行注册，在 `server/config/index.ts` 中接入 `defineApprovalsConfig()`，并校验配置与迁移：

```bash
pnpm nocobase plugin register approvals
pnpm nocobase config check
pnpm nocobase db apply
```

注册后插件会自动提供 `/approvals` **审批中心** 及专属工作区侧边栏（**发起审批**、**待我处理** `/approvals/pending`、**我发起的** `/approvals/mine` 及草稿标签、**我已处理**、**抄送给我**、**审批管理**）。可通过 `sidebarMenus['@nocobase/app-plugin-approvals:approvals']` 调整侧边栏，在 `appMenu` 中通过 `hide('@nocobase/app-plugin-approvals:approvals')` 隐藏主菜单，在 `client/config/header-menu.ts` 中通过 `headerAction('approval-flows-todo')` 添加顶栏待办入口，或借助 `@nocobase/app-plugin-approvals/client` 的 `ApprovalTaskBoxView` 扩展自定义任务箱。

### 审批包目录结构与本地 CLI 工作流

每个审批流程存放在代码仓库的 `approvals/<key>/` 目录中：

| 文件或目录 | 用途 |
| --- | --- |
| `approval.json` | 元数据、展示名、分类与摘要字段 |
| `flow.json` | 发起配置、节点（`approve`、`handle`、`branch`、`cc`）、会签或依次审批（`mode: "all"` 配合 `sequential: true`）、审批人（`env`、`users`、`role`、`applicant`）与动作（`approve`、`reject`、`complete`、退回至 `applicant`/`previous`/`visited`、`withdraw`、`cancel`、`comment`） |
| `model.json` | 表单字段模型（含 `relation` 关联引用） |
| `permissions.json` | 按节点配置的字段权限矩阵 |
| `env.json` | 环境人员绑定（`start.users`、`nodes.<key>.users`） |
| `hooks/*.ts` | 针对主数据库的事务级生命周期钩子（`defineHook`、`defineApprovalFunction`） |
| `locales/*.json` | 多语言名称与标签 |
| `tests/**/*.test.json` | 由 CLI 运行的离线包测试用例 |

在启动应用导入候选版本前，先在本地完成检查与测试：

```bash
pnpm nocobase approvals options --json
pnpm nocobase approvals check approvals/<key> --offline --json
pnpm nocobase approvals test approvals/<key> --json
pnpm nocobase approvals versions list <key> --json
```

启动导入只会生成 **候选版本**，需由管理员在 **系统设置 › 审批管理** 中审查后手动点击 **使用此版本** 并开启发起。社区版支持 `onEmpty: "fail"` 以及全员会签或依次审批。

## 商业版增量扩展（`@nocobase/app-plugin-approvals-pro`）

需要在线设计器、投票阈值、个人委托或外部系统回写时，先安装设计器代码编辑器依赖的 `@codemirror/*` 与 `@lezer/highlight` 包（清单见[快速开始](../../../manual/foundation/approvals/quickstart.md#注册插件)），再按顺序在 Server、Client 和 CLI 注册 `approvals` 与 `approvals-pro`，并在 `server/config/index.ts` 中使用 `@nocobase/app-plugin-approvals-pro/server` 导出的 `defineApprovalsProConfig()` **替代** 社区版 `defineApprovalsConfig()`：

- **在线设计器与 CLI 同步**：支持在线编辑候选版本（`flows/manage` 权限属于高危权限，因为审批钩子在审批事务内拥有系统级数据库读写能力，仅授予系统管理员），并通过 `nocobase approvals pull`、`push`（仅限开发环境）、`status`、`diff`、`simulate` 与本地仓库同步。
- **高级路由与审批人策略**：支持按票数或比例通过（`mode: "vote"`、`passPercentage`/`passCount`）、审批人去重（`settings.dedupe`）、动态环境范围（`envScope` 与 `env.<name>.json`）、空审批人策略（`onEmpty: "admin" | "autoApprove"`）、加签（`addSigner: "next" | "back"`）与转交（`actions.transfer`、`actions.delegate`）。
- **个人委托与工作交接**：在审批中心侧边栏中增加 **审批委托**（`/approvals/delegations`，包含 `?tab=mine`、`?tab=toMe`、`?tab=tasks` 三个标签；旧地址 `/me/approval-delegations` 与 `/approvals/delegated` 自动重定向至此），并提供批量交接、无人处理队列与管理员干预能力。
- **自定义节点界面与外部 Outbox**：通过 `steps/*.tsx` 结合 `@nocobase/approval-ui` 的 `ApprovalFields`/`ApprovalField` 定制审批节点页（默认模板会经由 `loadAppVitePlugins` 自动加载 `@nocobase/app-plugin-approvals-pro/vite`），支持 `connections/<name>/...` 外部数据库连接与 `HookOutbox` 异步重试（`retryExternalSync`）、`notifications.json` 通知覆盖，以及审批在线 Agent（`approvals.agent: true`）。

当 `approvals check` 报 `FEATURE_UNAVAILABLE` 时，按报错的 JSON Pointer 确认是否已在 `cli/plugins.ts`（离线检查）和 `server/plugins.ts`（在线检查）注册 `approvals-pro`，或移除对应的 Pro 专用字段。

## 生命周期流程协调（`@nocobase/app-plugin-lifecycle-coordination`）

当基于 `@nocobase/lifecycle`（见[业务工作流与生命周期](../server/workflows-and-lifecycle.md)）的父业务记录需要派生并等待**多个拥有独立生命周期的子流程**（每个子流程可有各自的修订、审批与外部副作用）时，使用 `@nocobase/app-plugin-lifecycle-coordination`。单记录顺序流转直接使用 `@nocobase/lifecycle`，独立异步任务使用[后台任务与队列](../server/background-tasks-and-queues.md)。

### 注册并接入 `LifecycleCoordinator`

在 `server/plugins.ts` 中注册 `@nocobase/app-plugin-lifecycle-coordination/server` 并执行迁移（创建 `lifecycleCoordinations` 账本表，无需注册 Client 或 CLI 插件）。所有参与定义必须声明稳定的 `key`、数值 `version` 与 `definitionField`，子表还需包含仅供协调器写入的 `coordination` JSON 字段：

```ts
import {
  LifecycleCoordinator,
  createRepositoryCoordinationStorage,
} from '@nocobase/app-plugin-lifecycle-coordination/server';

const coordinator = new LifecycleCoordinator(
  runtime,
  createRepositoryCoordinationStorage(database, store),
);

// 在父定义状态中声明等待态（例如 procurement.v1）：
coordinator.waitingState('waiting', 'reviews', ({ record }) => ({
  key: 'reviews',
  success: 'order',
  failure: 'reject',
  remaining: 'cancel',
  branches: (record.financeRequired ? ['legal', 'finance'] : ['legal']).map(
    (department) => ({
      key: department,
      lifecycle: `procurement.${department}.v1`,
      values: { department },
      outcomes: {
        succeeded: ['succeeded'],
        failed: ['failed'],
        cancelled: ['cancelled'],
      },
      cancelTransition: 'cancel',
    }),
  ),
}));

// 在 runtime.register(parent) 之后保护收口迁移：
coordinator.protect('procurement.v1', ['order', 'reject']);

// 在子流程业务终态中上报结果：
{
  name: 'succeeded',
  final: true,
  onEnterState: (context) =>
    coordinator.complete(context, 'succeeded', { receipt: 'business-result' }),
}
```

![示例宿主界面中展示的采购并行协调执行图与各分支状态](/assets/core/lifecycle-coordination/coordination-execution.png)

核心运行机制：

- **受保护的收口迁移**：`success` 与 `failure` 迁移须声明 `manual: false` 并通过 `coordinator.protect(...)` 保护，防止外部调用绕过聚合强行推进父状态。
- **阈值与版本化策略**：省略 `required` 表示全部分支成功；`required: 1` 表示任一成功，`required: K` 表示至少 K 个成功；涉及按分支身份判定（如财务必过）时，通过 `coordinator.registerStrategy({ name, version, decide })` 注册版本化纯函数策略。
- **协作取消与轮次隔离**：`remaining: 'retain'` 保留未完子分支继续运行，`'cancel'` 持久投递 `cancelTransition`（`cancellation: 'delivered'` 仅代表迁移提交，子流程到达终态才记为 `outcome: 'cancelled'`）。撤回并重新提交会开启新轮次，彻底隔离旧轮次迟到结果；支持最多 16 层嵌套协调。
- **事务边界、恢复与流程图**：子流程终态在其自身事务提交，父流程结算在提交后独立事务执行，避免回滚已完成的外部副作用。并发接口使用 `coordinator.transaction(tx => ...)` 自动重试乐观锁冲突；在应用启动与宿主 Jobs 的 `onSweep` 中调用 `coordinator.recover()`，使用 `inspect(id)` / `resume(id)` 排障，并通过 `waitingState()` 第四个参数提供嵌套流程图元数据。

## 使用场景与 Coding Agent 提示词

### 示例：采购申请审批流与法务/财务并行子流程协调

```text
1. 注册 @nocobase/app-plugin-approvals（若需要投票阈值或个人委托且具备商业授权，再顺序注册
   @nocobase/app-plugin-approvals-pro），在 server/config/index.ts 中声明对应配置段。
   在 approvals/purchase-request/ 下创建 approval.json、flow.json、model.json、
   permissions.json、env.json、事务钩子与离线测试，运行 approvals check --offline
   与 approvals test，并保留由人工管理员在系统设置中激活候选版本的流程。
2. 针对多部门并行采购评审，注册 @nocobase/app-plugin-lifecycle-coordination/server，
   通过 LifecycleCoordinator 配置 waitingState()、protect()、子终态 complete()、
   coordinator.transaction() 以及启动与 onSweep 阶段的 coordinator.recover()。
请验证条件分支、阈值提前结算、撤回重提轮次隔离、协作取消与中断恢复。
```

## 开发约束与验证

- **新应用勿使用废弃包**：不要再安装 `@nocobase/app-plugin-approval` 或 `@nocobase/app-plugin-task-center`。
- **严格管控 `flows/manage` 权限**：审批钩子拥有系统级数据库权限，仅授予系统管理员，并由人工审查后再激活候选版本。
- **守住协调器边界**：禁止向客户端暴露原始 `complete()` 或直接写 `lifecycleCoordinations` 及子表 `coordination`/`definitionField` 字段；禁止在子流程创建钩子内同步调用 `complete()`；在途运行未结束前保留旧定义与旧策略版本。

相关文档：[业务工作流与生命周期](../server/workflows-and-lifecycle.md)、[后台任务与队列](../server/background-tasks-and-queues.md)、[事务与并发控制](../database/transactions-and-concurrency.md)、[管理插件](plugin-management.md)、[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)、[测试与验收检查](../engineering/testing-and-checks.md)。
