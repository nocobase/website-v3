---
title: 钩子与通知事件
description: 在审批的各个时机用钩子校验、计算和读写业务数据，了解内置通知事件及其变量，并用插件代码注册自定义通知事件。
---

## 钩子

钩子写在审批目录的 `hooks/<时机>.ts` 中，每个时机一个文件，默认导出一个从 `@nocobase/app-plugin-approvals/hooks` 引入的 `defineHook(...)`。钩子在当前操作的数据库事务里执行，失败时整次操作回滚，并把错误返回给操作人。

> [!NOTE]
> 社区版会导入并执行随应用仓库交付的钩子，但不提供钩子的编写入口：没有事件编辑器，社区版 Skill 也不包含钩子的编写指南。要让 Agent 编写或修改钩子，需要专业版的 Skill（`nocobase-app-plugin-approvals-pro`）；写入外部数据库、提交后再调用外部服务（`ctx.enqueue`）也只有专业版提供。

下面的钩子在费用报销通过后，为申请人写一条报销记录，供财务对账：

```ts
// hooks/afterEnd.ts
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

`expenseRecords` 是应用里已有的业务表。`id` 在审批包内唯一且保持稳定；`title`、`description` 是文案 key，在设计器的“事件”视图里展示；`kind` 为 `validate`、`compute`、`write`、`function` 或 `custom`。`Values` 和节点 key 的类型由检查根据 `model.json` 和 `flow.json` 生成。共用的函数放在 `lib/*.ts`。

### 时机

| 时机 | 类型 | 何时运行 |
| --- | --- | --- |
| `beforeStart` | 拦截 | 提交和重新提交，保存本轮内容之前 |
| `afterStart` | 后置 | 提交和重新提交，保存本轮内容之后 |
| `node.<key>.afterEnter` | 后置 | 到达节点、待办已生成时（抄送节点：抄送已发出时），每轮一次 |
| `node.<key>.beforeAct` | 拦截 | 处理人处理自己的待办、写入改动之前 |
| `node.<key>.afterAct` | 后置 | 一条待办处理完成之后，包括自动同意、转交、加签和指定处理人 |
| `node.<key>.afterLeave` | 后置 | 节点得出结论或被退回、拒绝、撤回、终止打断时，每轮一次 |
| `afterEnd` | 后置 | 审批单结束时：通过、拒绝、撤销申请或终止 |

- `when` 用来过滤：`afterLeave` 和 `afterEnd` 按结果（`outcome`，例如 `approved`、`rejected`），`beforeAct` 和 `afterAct` 按操作（`action`，例如 `return`）。只想在整张审批单被拒绝时执行一次，用 `afterEnd` 加 `when: { outcome: ['rejected'] }`。
- 申请人撤回后，审批单没有结束，而是等待修改：当前节点的 `afterLeave` 以 `cancelled` 运行，`afterEnd` 不运行；重新提交时再次运行 `beforeStart` 和 `afterStart`。申请人点“撤销申请”才算结束，这时 `afterEnd` 以 `withdrawn` 运行一次。提交时占用的预算或库存，在 `afterEnd` 里按 `rejected`、`withdrawn` 和 `terminated` 释放；`afterStart` 可能运行多次，不要重复占用。
- **拦截型**可以拒绝本次操作（`ctx.reject({ field, message })`），或计算并返回本环节不可编辑的字段，计算结果可以参与后续条件分支。
- **后置型**用于和业务表联动：用 `ctx.db.repository(...)` 读写业务表，用 `ctx.writeBack(...)` 把审批单的值写回业务表，或用 `ctx.fn(...)` 调用注册过的[服务端函数](#调用服务端函数)。要通知或调用外部系统，见[调用外部服务](#调用外部服务)。
- 钩子不能改变流程走向、处理人或审批单状态。条件分支节点没有钩子，抄送节点只有 `afterEnter` 和 `afterLeave`。

### 读写业务数据

钩子可以读写的连接、业务表和字段，专业版用应用 CLI 的 `approvals data options --json` 查看，社区版对照应用里的数据表定义。`ctx.db.repository(<表>)` 提供 `findOne`、`findMany`、`count`、`exists`；后置型钩子还可以用 `createOne`、`updateMany`、`upsertOne`、`deleteMany`，用 `{ increment }`、`{ decrement }` 做原子增减。批量写入必须带过滤条件，匹配超过 200 行时操作失败。审批自己的表不能读写。

钩子在服务端沙箱里运行，不能访问服务器或发网络请求，但它以系统级数据库权限执行，可以读写审批自有表以外的任意表，包括操作人自己无权访问的记录。所以编写钩子需要“管理审批流程”权限（`approvalFlows.flows/manage`），只授予系统管理员。

写入外部数据库见[跨库写回](#跨库写回)，调用外部服务的接口见[调用外部服务](#调用外部服务)。

### 跨库写回

<span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span>

钩子可以在审批结束等时机把数据写到外部数据库（外部数据源），这项能力由专业版提供；社区版的钩子只写应用的主数据库。这类写入在审批的事务提交之后才执行，需要先满足下面的前提，否则不要启用。

#### 前提

1. 每个要写入的目标库都要预建并注册回执表 `approvalHookReceipts`：字符串主键 `id`，至少能容纳 64 个字符；整数字段 `affectedRows`。
2. 应用账号对回执表有读取、插入、更新和删除权限，对业务表只有需要的最小权限。用回滚测试确认回执和业务写入在同一事务里提交。
3. 启用并发服务；多实例时共用同一个锁后端。确认应用的后台作业能正常执行、审计传输正常。
4. 对照钩子代码核对连接、表、操作、字段和过滤条件，启用前在确认弹窗里核对数据访问。

#### 自动重试与手动重试

每次写入最多尝试三次，第一次重试等待一秒，之后每次翻倍。仍然失败时，审批单详情的动态里会显示“外部同步失败”和连接名。管理员用 `approvals documents events list <审批单 ID> --json` 可以查到目标表和同步编号（`retryId`）。

1. 先恢复目标库的连接和权限。
2. 由同时有“查看全部审批”和“管理审批”权限的管理员，在原审批单上点 **重试外部同步**，重新获得三次机会。只会重试这张审批单失败的同步，不要手工再建一条写回任务，也不要删除回执。
3. 请求被拒或等锁超时时，刷新后再试。提示已接受只代表重试已开始，要按原同步编号核对目标库里的回执、影响行数和业务记录，并确认动态里显示已完成。

管理员可以用 `approvals documents events list` 查看自动重试事件 `hook_outbox_retry`；开启审计后，手动重试记为 `approvalFlows.retryExternalSync`，写明操作人、同步编号和结果。

#### 回执清理

同步成功满 30 天后，回执由后台按批清理，每轮最多 100 条，未确认的回执会保留。核对时检查清理告警和目标库的删除权限，不要手工修改同步状态。

### 调用服务端函数

需要复用应用已有的业务逻辑，或做钩子沙箱里做不了的计算时，把它注册成服务端函数，在钩子里用 `ctx.fn(<名称>, <参数>)` 调用。`defineApprovalFunction` 只返回定义，还要在服务端 Provider 的 `register()` 中，调用 `approvalFunctionsToken` 对应服务的 `register()`：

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

把 `ExpensePolicyProvider` 加进 `server/providers/index.ts` 的列表，然后在提交前调用它，超过限额就拒绝提交：

```ts
// approvals/expense-claim/hooks/beforeStart.ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export default defineHook<Values, 'beforeStart'>({
  id: 'check-limit',
  title: 'hook.limit.title',
  description: 'hook.limit.description',
  kind: 'validate',
  async run(ctx) {
    const { expenseType, amount } = ctx.values;
    if (!expenseType) return;
    const { limit } = await ctx.fn('expense.limitFor', { expenseType });
    if (Number(amount) > limit)
      ctx.reject({ field: 'amount', message: `The limit is ${limit}.` });
  },
});
```

`hook.limit.title` 和 `hook.limit.description` 要写进 `locales/` 的语言文件。提交一张 6000 美元的差旅报销会被拒绝，金额下方提示 `The limit is 5000.`；4000 美元可以提交。

- `name` 写成 `<命名空间>.<名称>`，全局唯一，重复注册会报错。`args` 和 `result` 用 zod 描述，调用时校验，也用来生成钩子里的类型。
- 拦截型钩子只能调用 `readOnly: true` 的函数。会写数据的函数设为 `readOnly: false`，在 `run` 的第一个参数里取 `transaction`，和审批在同一个事务里写入。
- 要在 `register()` 里注册：构建只执行到这一步，放在 `boot()` 里时，构建会报 `HOOKS_UNKNOWN_FUNCTION`。
- `check --offline` 不加载应用，不知道函数的返回类型，用到返回值的钩子会报 `HOOKS_TYPE`。这类审批用不带 `--offline` 的 `approvals check` 或 `approvals build` 检查。修改函数的参数或返回类型后要重新构建。
- `approvals test` 不执行真实函数，在 `tests/fixtures/functions.json` 里给出返回值，例如 `{ "expense.limitFor": { "result": { "limit": 5000 } } }`；用 `calls` 断言核对调用。

### 调用外部服务

#### 选择调用方式

先确定数据写到哪里，再确定外部服务不可用时审批能不能通过。需求没写清时，先问业务方：“这个服务停了，审批要停下来还是继续？继续的话，消息能不能丢？”

| 业务要求 | 写法 | 失败时 | 版本 |
| --- | --- | --- | --- |
| 写应用主数据库的业务表 | `ctx.db.repository(...)` | 和审批一起回滚 | 社区版 |
| 写外部数据库 | `ctx.db.connection(...).outbox(...)`，见[跨库写回](#跨库写回) | 审批已提交，自动重试 | 专业版 |
| 外部服务必须成功，审批才能继续 | `ctx.fn(...)` | 本次操作回滚，操作人看到错误 | 社区版 |
| 审批可以先继续，但消息不能丢 | `ctx.enqueue(...)` | 审批已提交，自动重试，用尽后由人重试 | 专业版 |
| 消息丢了也可以 | `ctx.enqueue(..., { optional: true })` | 审批已提交，只留一条失败记录 | 专业版 |

审批可以先继续时，优先用 `ctx.enqueue`：慢服务不会拖住操作人，也不占用钩子的执行时间。

社区版检查到 `ctx.enqueue` 时报 `FEATURE_UNAVAILABLE`，审批包不会导入。社区版的 `ctx.fn` 函数可以在 `run` 的第一个参数里用 `afterCommit(...)` 登记提交后的工作，但它不重试，应用退出时可能丢失，不要用来发送不能丢的消息。

#### 注册函数并调用

用 `delivery` 声明函数支持哪种调用：`'sync'`（默认，只能用 `ctx.fn`）、`'async'`（只能用 `ctx.enqueue`）或 `'both'`。下面的 Provider 注册三个函数，分别占用预算、登记报销和发群消息：

```ts
// server/providers/finance-service.ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const claim = z.object({ documentId: z.string(), amount: z.number() });

async function post(
  path: string,
  body: unknown,
  key: string,
  signal: AbortSignal,
): Promise<null> {
  const response = await fetch(new URL(path, process.env.FINANCE_URL), {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok)
    throw Object.assign(new Error('The service refused the request.'), {
      status: response.status,
    });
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
        args: claim,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) =>
          post('/reservations', args, idempotencyKey, signal),
      }),
    );
    functions.register(
      defineApprovalFunction({
        name: 'finance.recordClaim',
        title: 'Record the claim',
        delivery: 'async',
        readOnly: false,
        args: claim,
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) =>
          post(
            '/claims',
            args,
            idempotencyKey,
            AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
          ),
      }),
    );
    functions.register(
      defineApprovalFunction({
        name: 'chat.announce',
        title: 'Announce in the group chat',
        delivery: 'async',
        readOnly: false,
        timeoutMs: 3000,
        args: z.object({ text: z.string() }),
        result: z.null(),
        run: ({ idempotencyKey, signal }, args) =>
          post('/messages', args, idempotencyKey, signal),
      }),
    );
  }
}
```

把 `FinanceServiceProvider` 加进 `server/providers/index.ts` 的列表，把 `FINANCE_URL` 设为服务地址，然后在报销通过时调用它们：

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
    const claim = {
      documentId: ctx.document.id,
      amount: Number(ctx.values.amount),
    };
    // 占不到预算，审批就不能通过。
    await ctx.fn('finance.reserveBudget', claim);
    // 登记可以晚一点到，但不能丢。
    await ctx.enqueue('finance.recordClaim', claim);
    // 这条消息丢了也没关系。
    await ctx.enqueue(
      'chat.announce',
      { text: `${ctx.values.title}: approved` },
      { optional: true },
    );
  },
});
```

`hook.settle.title` 和 `hook.settle.description` 要写进 `locales/` 的语言文件。社区版去掉两处 `ctx.enqueue`。

- `ctx.enqueue` 只能用在后置型钩子里。它在审批的事务里登记这次调用，提交后才发送；事务回滚时，登记也一起取消。
- 参数只能是普通 JSON 值，不能有 `undefined`、`NaN` 或循环引用，也不要放密钥。参数不合法或登记失败时，本次操作回滚，加了 `optional: true` 也一样。
- 提交后执行的函数拿不到 `db`、`transaction`、`setRefKey` 和 `afterCommit`，要读写数据库时从 `container` 取新的连接。`'both'` 的函数用第一个参数里的 `delivery` 区分这次是哪种调用。

测试不会访问真实服务，在 `tests/fixtures/functions.json` 里给出每个函数的返回值：

```json
{
  "finance.reserveBudget": { "result": null },
  "finance.recordClaim": { "result": null },
  "chat.announce": { "result": null }
}
```

再用 `calls` 断言调用的顺序和参数：

```json
{
  "title": "An approved claim is settled",
  "steps": [
    {
      "action": "submit",
      "values": {
        "title": "Client dinner",
        "expenseType": "meals",
        "amount": 320,
        "expenseDate": "2026-12-18"
      }
    },
    { "action": "approve", "as": "mike" },
    {
      "expect": "calls",
      "calls": [
        { "name": "finance.reserveBudget", "args": { "amount": 320 } },
        { "name": "finance.recordClaim", "args": { "amount": 320 } },
        { "name": "chat.announce", "args": { "text": "Client dinner: approved" } }
      ]
    }
  ]
}
```

要测试服务不可用，把返回值换成 `{ "error": "Unavailable" }`，并在 `approve` 这一步加上 `"expectError": { "reason": "HOOK_FAILED" }`。自动重试和去重要在运行的应用里验证。

#### 超时

| 范围 | 限制 |
| --- | --- |
| 一次审批操作里的全部钩子 | 共用 3 秒，包括其中的 `ctx.fn`。退回、同意等操作可能触发多个钩子 |
| 单个函数的 `timeoutMs` | 1 到 3000 的整数，单位毫秒。用于 `ctx.fn` 时不会延长剩余的 3 秒；用于 `ctx.enqueue` 时限制每次尝试 |
| 钩子读取外部数据库（专业版） | 每次 1 秒 |

把 `signal` 传给请求，超时后请求才会真正取消。提交后执行的函数不占用这 3 秒；没有设置 `timeoutMs` 时没有默认的超时，需要超过 3 秒的服务要像上面的 `finance.recordClaim` 那样自己设定，并控制在 5 分钟以内，超过后这次投递会被视为中断，可能再次发送。

#### 失败与重试

**`ctx.fn` 失败或超时**：本次操作以 `HOOK_FAILED` 回滚，操作人看到“审批关联的业务逻辑执行失败，请重试。”，待办保留。在钩子里用 `try/catch` 捕获错误也不能让审批继续；允许失败的调用改用 `ctx.enqueue`。审批回滚不会撤销外部服务已经完成的处理。

**`ctx.enqueue` 失败**（专业版）：审批照常完成。

- 每次调用最多尝试三次，第一次重试等待 1 秒，第二次等待 2 秒。
- 三次都失败后，审批单的动态里显示“外部同步失败”和函数名。恢复服务后，由同时有“查看全部审批”和“管理审批”权限的人点 **重试外部同步**，或执行 `approvals documents retry-external-sync <审批单 ID> <同步编号>`。同步编号是 `approvals documents events list <审批单 ID> --json` 里的 `retryId`。每次手动重试重新获得三次机会，Agent 不能执行。
- 加了 `optional: true` 的调用只尝试一次，失败后同样显示“外部同步失败”，但没有重试按钮，也不需要处理。

![审批单的动态：finance.recordClaim 三次失败后可以点 Retry external sync（重试外部同步）；允许丢失的 chat.announce 只留下失败记录](https://static-docs.nocobase.com/v3/manual/foundation/approvals/external-sync-failed.webp)

失败日志只记录函数名、第几次尝试、HTTP 状态码和常见的网络错误码，不记录服务返回的内容。让抛出的错误带上 `status`，日志里才有 HTTP 状态码。

#### 防止重复处理

外部服务可能收到同一条消息多次，例如它已经处理完，但响应在途中丢失。把 `idempotencyKey` 随请求发给对方，对方要在同一个事务里保存这个键和业务结果；收到相同的键时，直接返回上次的结果。

- **`ctx.enqueue`**：每次调用有自己的键，自动重试和手动重试都不变。
- **`ctx.fn`**：处理人对同一个待办再次操作时，键不变。同一个钩子里的多次 `ctx.fn` 共用一个键，逐行调用时，要在参数里带上行号，让对方按“键加行号”去重。
- **提交时的 `ctx.fn`**：在 `afterStart` 里失败后，新的审批单没有保存，再次提交时键可能改变。这时按业务编号去重，例如发票号。

### 审核数据访问

尽量用固定的表名，便于对比。使用版本前的确认弹窗（专业版）列出钩子相对当前版本新增和减少的连接、数据表与操作，名称动态确定的表显示为星号，需要复核钩子代码，实际写入以审计记录为准。用测试用例的 `writes` 和 `calls` 断言覆盖符合条件和不符合条件的两种情况，见[测试用例](files.md#测试用例)。

## 通知事件

| 事件 | 何时发送 | 接收人 | 节点可覆盖 |
| --- | --- | --- | --- |
| `todo` | 出现可以处理的待办，包括顺序审批轮到下一人、转交或指定处理人后 | 任务的处理人 | 审批、办理 |
| `urge` | 催办登记成功（专业版） | 被催办的处理人 | 审批、办理 |
| `unassigned` | 找不到处理人，转给管理员指定（专业版的 `onEmpty: "admin"`） | 审批管理员 | 审批、办理 |
| `cc` | 抄送节点发出抄送 | 抄送人 | 抄送 |
| `approved` | 审批单通过 | 申请人 | — |
| `rejected` | 审批单被拒绝 | 申请人 | — |
| `returned` | 审批单被退回给申请人修改 | 申请人 | — |
| `terminated` | 管理员终止审批单 | 申请人 | — |

应用默认文案在 **系统设置 › 通知 › 通知模板** 的审批分组里按语言设置，之后每次发送都读取它，包括进行中的审批单。专业版里，`notifications.json` 的 `events` 和 `flow.json` 节点上的 `notifications` 可以覆盖应用默认值；节点改名或移动时保留它的文案 key。文案可用 `{{document.title}}`、`{{values.<字段>}}`、`{{node.name}}`、`{{action.comment}}` 等变量，只能引用接收人可见的字段。申请人主动撤回或撤销申请不发结果通知。

## 自定义通知事件

插件可以注册自己的通知事件，例如“报销逾期”，或[自定义操作](actions.md)要发的通知。在服务端 Provider 的 `boot()` 中调用：

```ts
import { registerApprovalNoticeEvent } from '@nocobase/app-plugin-approvals/server';

this.handle = await registerApprovalNoticeEvent(this.app, {
  // 带命名空间的事件 key（如 expense.overdue）、接收人身份（沿用一个内置事件）、
  // 名称、多语言默认标题和正文、变量说明，以及可选的预览示例值
});
```

注册后，这个事件出现在系统通知设置里；专业版的设计器和支持这种接收人身份的节点里也会出现。业务事务提交后调用 `handle.notify({ documentId, taskId, factId, variables })` 发送：面向任务的事件传任务 ID，面向申请人的事件省略 `taskId`；同一次事件重试时使用相同的 `factId`。接收人、锁定的版本、文案覆盖、语言、可见字段和启用的渠道由审批插件确定。在 `shutdown()` 中调用 `handle.unregister()`。
