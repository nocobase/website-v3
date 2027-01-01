---
title: 事件
metaDescription: "审批事件的触发时机与能力边界、编写事件读写主库数据、跨库写回与外部调用，以及注册事件服务端函数与幂等处理。"
---

审批默认只读写自身单据；需要在提交前校验业务规则、审批通过后更新业务表或同步外部系统时，可在审批包中编写事件（`hooks/<时机>.ts`），也可交由 Agent 自动生成。

> [!NOTE]
> 社区版支持编写并运行读写应用主库业务表或调用同步服务端函数的基础事件，并在流程设计中提供只读“事件”视图；专业版在此基础上提供在线 Agent 编写，以及跨库写回和异步调用外部系统。

## 触发时机与能力边界

钩子可挂接在审批流转的关键时机，分为**拦截型**（执行前校验或自动计算，失败时阻断操作并提示操作人）和**后置型**（操作落库后读写业务表或触发外部联动）：

| 时机 | 类型 | 触发场景 |
| --- | --- | --- |
| 提交 / 重新提交前 | 拦截型 | 校验业务规则，或计算本步不可编辑的衍生字段 |
| 提交 / 重新提交后 | 后置型 | 保存单据后执行业务写入（如占用额度） |
| 进入节点后 | 后置型 | 到达审批、办理或抄送节点且待办/抄送已生成时 |
| 处理待办前 | 拦截型 | 处理人提交审批/办理动作之前校验或计算 |
| 处理待办后 | 后置型 | 单条待办完成后（含自动同意、转签、加签、指定处理人） |
| 离开节点后 | 后置型 | 节点得出结论，或因退回、拒绝、撤回、终止中断时 |
| 审批单结束后 | 后置型 | 审批单最终通过、被拒绝、撤销申请或被管理员终止时 |

钩子受以下边界约束：

- **不能改变审批流向**：钩子不能修改节点路由、处理人或审批单状态；条件分支和子流程节点不挂接钩子。并行审批节点自身支持 `node.<key>.afterEnter`（在分支进入前执行，即使无分支参与也会运行）和 `node.<key>.afterLeave`（`ctx.outcome` 可为 `approved`、`rejected`、`returned`、`skipped`、`cancelled`），不支持 `beforeAct` 与 `afterAct`（分支内审批节点继续拥有完整的 4 类节点钩子）。
- **事务一致性**：主库钩子与当前审批动作共用同一数据库事务，单次审批动作中的同步钩子共用 3 秒超时上限；任一钩子失败或超时都会导致本次操作整体回滚。
- **权限边界**：钩子运行在服务端沙箱中，不能直接读写服务器文件或发起任意网络请求，但拥有系统级数据库读写权限（审批自有表除外），且单次批量写入最多影响 200 行。因此编写或导入钩子代码需要高风险的 **编辑审批代码**（`approvalFlows.flows/code`）权限，仅应授予系统管理员。

### 撤回与撤销对业务数据的影响

向 Agent 描述“提交时占用预算或库存、结束时释放”等业务联动需求时，需注意**撤回**与**撤销申请**的区别：

- **撤回**：申请人收回单据准备修改，审批并未结束，不会触发“审批单结束后”联动；重新提交时会再次触发提交前/后联动，因此需提醒 Agent 避免重复占用额度。
- **撤销申请**：申请人放弃本次申请，审批正式结束，此时才会触发“审批单结束后”联动以释放占用的预算或库存（拒绝、管理员终止同理）。

## 编写事件与读写业务数据

钩子运行在服务端受限沙箱内，不能直接访问文件系统或发起网络请求。读写主库业务表可直接在钩子中通过 `ctx.db.repository(...)` 完成；跨库写回使用专业版 `outbox`；复用应用服务或调用外部 HTTP 接口时，先在应用服务端注册函数，再在钩子中通过 `ctx.fn` 或 `ctx.enqueue` 调用。

钩子放在 `approvals/<key>/hooks/<时机>.ts`，默认导出从 `@nocobase/app-plugin-approvals/hooks` 引入的 `defineHook(...)`。钩子在当前审批操作的数据库事务内执行，失败时整次操作回滚。

```ts
// approvals/expense-claim/hooks/afterEnd.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'record-claim',
  title: 'hook.claim.title',
  description: 'hook.claim.description',
  kind: 'write',
  when: { outcome: ['approved'] },
  async run(ctx) {
    await ctx.db.repository('expenseRecords').createOne({
      values: {
        documentId: ctx.document.id,
        applicantId: ctx.document.applicant.id,
        title: ctx.values.title,
        amount: ctx.values.amount,
        spentOn: ctx.values.expenseDate,
      },
    });
  },
});
```

- **元数据与类型**：`id` 在包内唯一且稳定；`title` 与 `description` 为 `locales/` 中的文案 key；`kind` 取 `validate`、`compute`、`write`、`function` 或 `custom`。`Values` 等类型由检查命令根据 `model.json` 和 `flow.json` 生成，共用纯函数放在 `lib/*.ts`。
- **支持时机**：拦截型为 `beforeStart`、`node.<key>.beforeAct`（可调用 `ctx.reject({ field, message })` 阻断，或返回本步不可编辑字段的计算值）；后置型为 `afterStart`、`node.<key>.afterEnter`、`node.<key>.afterAct`、`node.<key>.afterLeave`、`afterEnd`。`afterLeave`/`afterEnd` 可按 `outcome` 过滤，`beforeAct`/`afterAct` 可按 `action` 过滤。
- **撤回与撤销结果名**：点击**撤回**触发当前节点的 `afterLeave`（`outcome: 'cancelled'`）而不触发 `afterEnd`，重新提交再次运行 `beforeStart`/`afterStart`；点击**撤销申请**结束单据并触发一次 `afterEnd`（`outcome: 'withdrawn'`）。
- **数据库访问**：`ctx.db.repository(<表>)` 支持 `findOne`、`findMany`、`count`、`exists`，后置型还支持 `createOne`、`updateMany`、`upsertOne`、`deleteMany`（含 `{ increment }` / `{ decrement }`）和 `ctx.writeBack(...)`。批量写入必须带过滤条件且最多匹配 200 行；审批插件自有表禁止读写；尽量使用固定表名，动态表名在专业版启用确认弹窗中会显示为 `*`。专业版可通过 `nocobase-app approvals data options --json` 查看可访问的连接、表与字段。

## 跨库写回与外部调用

涉及跨库写回或调用外部系统（需由开发者在应用服务端预先注册函数）时，应根据业务容错要求明确告知 Agent 采用哪种策略：

| 业务要求 | 联动方式 | 外部失败时的表现 | 适用版本 |
| --- | --- | --- | --- |
| 读写应用主库业务表 | 事务内直接读写 | 随当前审批操作整体回滚 | 社区版 |
| 外部服务必须成功，审批才能继续 | 同步调用服务端函数 | 阻断并回滚本次审批操作，操作人看到错误 | 社区版 |
| 写外部数据库，或消息不能丢失 | 跨库写回 / 异步队列 | 审批正常完成；后台自动重试 3 次，仍失败时在动态中标记“外部同步失败”，待恢复后由管理员点击 **重试外部同步** | 专业版 |
| 通知类外部消息，允许丢失 | 异步可选调用 | 审批正常完成；仅尝试一次并留失败记录，不提供重试按钮 | 专业版 |

启用包含业务联动的新版本前，务必在专业版确认弹窗（或本地 Agent 的差异报告）中核对增减的连接、数据表与操作类型；若数据访问中出现 `*`（动态表名），需由开发者人工复核对应钩子代码，实际写入记录以[审计日志](../server/audit-logs.md)为准。

- **跨库写回（专业版）**：后置型钩子可通过 `ctx.db.connection(...).outbox(...)` 在审批事务提交后写入外部数据源。启用前需确认：① 目标库已预建并注册回执表 `approvalHookReceipts`（字符串主键 `id` 至少 64 字符，整数字段 `affectedRows`）；② 应用数据库账号对回执表有增删改查权限、对业务表仅保留最小权限，且回执与业务写入在同一事务提交；③ 已启用并发服务（多实例共享锁）且后台作业与审计传输正常。每次外部写入最多自动尝试 3 次（1 秒、2 秒退避），确认回执满 30 天由后台每轮清理最多 100 条。连接的声明方式和配套文件见[外部连接目录](definition.md#外部连接目录)。
- **在钩子中调用已注册函数**：同步调用用 `ctx.fn(...)`（社区版/专业版，失败或超时以 `HOOK_FAILED` 回滚，`try/catch` 无法抑制）；异步投递用 `ctx.enqueue(...)`（专业版，仅限后置型钩子且参数须为纯 JSON、不含密钥，失败自动重试 3 次，用尽后可由管理员点击 **重试外部同步** 或运行 `nocobase-app approvals documents retry-external-sync <审批单 ID> <retryId>`；加 `{ optional: true }` 仅尝试一次且不提供重试）。拦截型钩子只能调用 `readOnly: true` 的函数。
- **超时与测试桩**：单次审批操作内全部同步钩子（含 `ctx.fn`）共用 **3 秒**，读取外部库每次限 1 秒（专业版）；`ctx.enqueue` 不占用这 3 秒。`pnpm nocobase approvals test` 通过 `tests/fixtures/functions.json` 提供函数桩（如 `{ "finance.reserveBudget": { "result": null } }` 或 `{ "error": "Unavailable" }`），并用 `calls` 和 `writes` 断言验证。

```ts
// approvals/expense-claim/hooks/afterEnd.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'settle-claim',
  title: 'hook.settle.title',
  description: 'hook.settle.description',
  kind: 'function',
  when: { outcome: ['approved'] },
  async run(ctx) {
    const claim = { documentId: ctx.document.id, amount: Number(ctx.values.amount) };
    await ctx.fn('finance.reserveBudget', claim);
    await ctx.enqueue('finance.recordClaim', claim); // 专业版
    await ctx.enqueue('chat.announce', { text: `${ctx.values.title}: approved` }, { optional: true }); // 专业版
  },
});
```

## 注册事件服务端函数

通过 `defineApprovalFunction` 定义函数，并在服务端 `ServiceProvider.register()` 中注册到 `approvalFunctionsToken`：

- `name` 采用 `<命名空间>.<名称>` 全局唯一命名；`args` 与 `result` 使用 Zod 声明，既用于运行时校验，也用于构建期生成钩子类型。
- `delivery` 声明调用模式：`'sync'`（默认，供钩子 `ctx.fn` 调用）、`'async'`（专业版，供后置钩子 `ctx.enqueue` 异步投递）或 `'both'`（通过 `context.delivery` 区分）。
- 拦截型钩子只能调用 `readOnly: true` 的函数；写数据函数设 `readOnly: false`，从第一个参数读取 `transaction` 纳入审批事务。
- 必须在 **`register()`** 而非 `boot()` 中注册：构建检查仅执行到 `register()`，放在 `boot()` 会报 `HOOKS_UNKNOWN_FUNCTION`。

```ts
// server/providers/expense-policy.ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const limits: Record<string, number> = { travel: 5000, meals: 2000, office: 1000 };

const limitFor = defineApprovalFunction({
  name: 'expense.limitFor',
  title: 'Expense limit',
  readOnly: true,
  args: z.object({ expenseType: z.string() }),
  result: z.object({ limit: z.number() }),
  run: (_context, { expenseType }) => ({ limit: limits[expenseType] ?? 0 }),
});

export default class ExpensePolicyProvider extends ServiceProvider<Application> {
  readonly name = 'app/expense-policy';

  override register(): void {
    this.app.container.resolve(approvalFunctionsToken).register(limitFor);
  }
}
```

将该 Provider 加入 `server/providers/index.ts` 后，审批钩子即可通过 `await ctx.fn('expense.limitFor', { expenseType })` 调用。修改函数参数或返回类型后需重新构建应用。

### 调用外部服务与幂等处理

对接外部 HTTP 服务时，在 `run` 的上下文中使用 `idempotencyKey` 和 `signal`：

```ts
// server/providers/finance-service.ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const claimSchema = z.object({ documentId: z.string(), amount: z.number() });

async function post(path: string, body: unknown, key: string, signal: AbortSignal): Promise<null> {
  const res = await fetch(new URL(path, process.env.FINANCE_URL), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw Object.assign(new Error('Service refused'), { status: res.status });
  return null;
}

export default class FinanceServiceProvider extends ServiceProvider<Application> {
  readonly name = 'app/finance-service';

  override register(): void {
    const functions = this.app.container.resolve(approvalFunctionsToken);
    functions.register(
      defineApprovalFunction({
        name: 'finance.reserveBudget',
        title: 'Reserve budget',
        readOnly: false,
        timeoutMs: 1500,
        args: claimSchema,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) => post('/reservations', args, idempotencyKey, signal),
      }),
    );
    functions.register(
      defineApprovalFunction({
        name: 'finance.recordClaim',
        title: 'Record claim',
        delivery: 'async',
        readOnly: false,
        args: claimSchema,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) =>
          post('/claims', args, idempotencyKey, AbortSignal.any([signal, AbortSignal.timeout(20_000)])),
      }),
    );
  }
}
```

- **超时与取消**：`timeoutMs` 范围为 1–3000 毫秒；始终将 `signal` 传给 `fetch` 或下游客户端。`delivery: 'async'` 函数在事务提交后执行，无法读取 `db`、`transaction`、`setRefKey` 和 `afterCommit`，如需访问数据库请从容器取新连接；需要超过 3 秒的服务应自行组合 `AbortSignal.timeout(...)` 并控制在 5 分钟以内。
- **幂等键**：将 `idempotencyKey` 传给外部服务并在同一事务中去重。同一钩子内多次 `ctx.fn` 共用同一个键，循环调用时需在参数里附带行号；`afterStart` 失败重提场景建议叠加业务单号去重。
- **错误日志**：抛出错误对象附带 `status` 属性时，失败日志会记录 HTTP 状态码（不记录响应正文）。社区版 `ctx.fn` 可使用 `afterCommit(...)` 登记提交后动作，但不支持自动重试，不可用于不能丢失的消息。
