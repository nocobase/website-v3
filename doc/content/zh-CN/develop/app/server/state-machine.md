---
title: 状态机
metaDescription: "在 NocoBase 3 中通过 @nocobase/lifecycle 与专业版 @nocobase/app-plugin-lifecycle-coordination 声明业务记录状态机、事务钩子、异步副作用、定时触发、版本参数快照、管理员在途处置与多流程协调。"
---

`@nocobase/lifecycle` 是代码优先（code-first）的业务记录状态机引擎，用于管理跨越多次请求、由人工动作、外部回调和定时条件共同推进的长周期流程（例如订单支付履约、报销审核或工单处置）。等待期间只需持久化业务表上的状态字段，无需占用常驻任务。

## 定位与核心概念

- **与人工审批流的区别**：`@nocobase/lifecycle` 面向由代码声明规则、直接驱动业务表状态的领域状态机；如果需要面向业务管理员的可视化表单审批、多级会签与加签，使用审批插件（`@nocobase/app-plugin-approvals` 及专业版 `approvals-pro`，见 [审批概览](../../../manual/foundation/approvals/overview.md)；旧包 `@nocobase/app-plugin-approval` 已废弃）。
- **包结构与模块入口**：`@nocobase/lifecycle` 不内置核心 `ServiceToken`，由业务应用或插件自行组装，提供四个子入口：
  - `@nocobase/lifecycle`：定义、运行时、仓库存储适配器、错误映射与参数存储。
  - `@nocobase/lifecycle/jobs`：`createLifecycleJobs`，把异步副作用与定时巡检接入 [后台任务](jobs.md)。
  - `@nocobase/lifecycle/react`：`createLifecycleClient`、`useLifecycle`、`createLifecycleHook`。
  - `@nocobase/lifecycle/testing`：`createLifecycleTestKit`、`MemoryLifecycleStore`、`InProcessDispatcher`。
- **插件依赖约束**：商业或应用插件使用状态机时，必须将 `@nocobase/lifecycle` 声明在 **`peerDependencies`** 中，保证整个进程只加载一份类定义，避免 `instanceof LifecycleError` 或 `instanceof EffectFailure` 跨包失效。

## 声明状态、流转与钩子

### 状态图、条件守卫与多路分支

使用 `defineLifecycle()` 声明业务集合、状态集合、流转与条件。框架在**加载定义时**立即执行静态图校验：

- 标识符（状态名、流转名、生命周期名）必须匹配 `/^[A-Za-z][A-Za-z0-9_.:-]*$/`。
- 所有状态必须从 `initial`（或 `initialStates`）可达；`final: true` 的终态禁止声明出边流转或 `onLeaveState`；非终态至少要有一条出边流转。
- 当 `to` 传入多个目标状态数组时，必须提供 `route()` 动态路由函数决定目标状态。
- **硬性约束**：如果同一个定义同时声明了 `parameterConfiguration` 与 `triggers`，**必须声明 `dueAtField`**，否则加载即抛出 `INVALID_DEFINITION`。

`guard` 可返回 `boolean`、拒绝说明字符串，或结构化 `GuardVerdict`（`{ code, message, kind: 'permission' | 'precondition' }`）。其他插件也可以在运行时通过 `runtime.addGuard(lifecycle, transitions, guard)` 追加横向守卫。

```ts
import {
  defineLifecycle,
  describeLifecycle,
  toMermaid,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderRecord {
  id: string;
  status: 'pending' | 'paying' | 'paid' | 'cancelled' | 'shipped';
  statusChangedAt: string;
  lifecycleVersion: number;
  lifecycleDefinition: string | null;
  paymentDueAt: string | null;
  amountCents: number;
  paidAmountCents?: number;
  cancelReason?: string;
}

export interface OrderLifecycleTypes extends LifecycleTypes {
  state: OrderRecord['status'];
  record: OrderRecord;
  services: {
    paymentGateway: {
      createCharge(orderId: string, amountCents: number): Promise<{ chargeId: string }>;
    };
  };
  parameters: {
    paymentTimeoutMinutes: number;
    autoCancelMinAmountCents: number;
  };
}

export const orderPaymentV1 = defineLifecycle<OrderLifecycleTypes>({
  name: 'order_payment_v1',
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  definitionField: 'lifecycleDefinition',
  dueAtField: 'paymentDueAt',
  parameters: {
    paymentTimeoutMinutes: 30,
    autoCancelMinAmountCents: 0,
  },
  states: {
    pending: { label: '待支付' },
    paying: { label: '支付中', onEnter: ['createPaymentCharge'] },
    paid: { label: '已支付' },
    shipped: { label: '已发货', final: true },
    cancelled: { label: '已取消', final: true },
  },
  transitions: {
    startPayment: {
      from: 'pending',
      to: 'paying',
      guard: ({ record }) =>
        record.amountCents > 0
          ? true
          : {
              code: 'ZERO_AMOUNT',
              message: '订单金额必须大于 0',
              kind: 'precondition',
            },
    },
    confirmPayment: {
      from: 'paying',
      to: ['paid', 'cancelled'],
      manual: false,
      accept: { paidAmountCents: { type: 'number', required: true } },
      route: ({ record, input }) =>
        Number(input.paidAmountCents) >= record.amountCents ? 'paid' : 'cancelled',
      set: ({ input }) => ({ paidAmountCents: Number(input.paidAmountCents) }),
    },
    ship: {
      from: 'paid',
      to: 'shipped',
    },
    cancel: {
      from: ['pending', 'paying'],
      to: 'cancelled',
      accept: { cancelReason: { type: 'string', maxLength: 200 } },
      set: ({ input }) => ({
        cancelReason: typeof input.cancelReason === 'string' ? input.cancelReason : undefined,
      }),
    },
  },
});

// 导出描述视图或 Mermaid 状态图供管理界面与文档渲染
const mermaidSource = toMermaid(describeLifecycle(orderPaymentV1));
```

### 事务内状态钩子与流转钩子

所有状态钩子与流转钩子都在推进事务内部同步执行，任一钩子抛错都会回滚本次流转。完整执行顺序如下：

1. `onLeaveState`（先执行源状态上的钩子，再执行生命周期级钩子）。
2. `onEnterState`（先执行目标状态上的钩子，再执行生命周期级钩子；可通过上下文注册 `afterEntry()` 回调）。
3. `onTransition`（当前流转声明的钩子）。
4. 写入目标状态声明的 `onEnter` 异步副作用队列记录。
5. 执行第 2 步中注册的所有 `afterEntry()` 回调。

### 输入校验、字段约束与内置校验规则

- `accept` 定义流转入参的字段类型与基础约束；`validate` 用于跨字段业务校验，返回 `InputProblem[]` 时会以 `INVALID_INPUT` 拒绝。
- `set` 计算本次流转需要同步写回业务表的字段值。
- **生命周期自有字段保护**：`accept`、`set`、`create` 初始值以及管理员 `management.set` 均禁止改写生命周期自有字段（`stateField`、`changedAtField`、`versionField`、`definitionField`、`dueAtField` 及管理态字段），任何尝试都会在定义校验或执行期被拦截。

## 数据存储与接入应用

### 必需数据表、索引与存储适配器

`@nocobase/lifecycle` 是纯领域库，**不附带数据库迁移文件**，应用或插件需在自己的迁移中创建业务表列与配套表。配套集合名常量导出自 `LIFECYCLE_COLLECTIONS` 与 `LIFECYCLE_PARAMETER_COLLECTIONS`。

| 表 / 集合 | 必需字段与索引说明 |
| --- | --- |
| 业务主表（如 `orders`） | `stateField`（默认 `status`）、`changedAtField`（`datetimeTz`）、`versionField`（整型，默认 `0`）；按需增加 `definitionField`（可空字符串）、`dueAtField`（可空 `datetimeTz`，建联合索引 `(stateField, dueAtField)`）、管理态 JSON 字段与 `<field>Revision` 整型列 |
| `lifecycleTransitions` | 不可空 `requestKey`（由 `requestId ?? '$v:' + version` 填充）；唯一索引 `(lifecycle, recordId, version)`（开启 `management` 时须为 `(lifecycle, recordId, version, journalRevision)`，并增加 `management` JSON 与 `journalRevision` 默认 `0`）；唯一索引 `(lifecycle, recordId, requestKey)` |
| `lifecycleEffectRuns` | 记录副作用状态 `status`（`queued`、`running`、`succeeded`、`failed`、`dead`、`cancelled`）、`stayBound`、`continuation`、`continuationDueAt`（索引）与 `continuationAbandonedAt`（索引） |
| `lifecycleCreationRequests` | 调用 `runtime.create(..., { requestId })` 实现创建幂等时必需（表名可通过 `creationRequestsCollection` 覆盖） |
| 参数配置表（6 张表） | 使用 `StoredLifecycleParameters` 时需创建 `LIFECYCLE_PARAMETER_COLLECTIONS` 中的 6 张参数表 |

应用通过 `createRepositoryLifecycleStore(database, { connection?, collections? })` 接入 `@nocobase/db`；测试环境使用 `MemoryLifecycleStore`。

### 运行时注册、服务注入与权限映射

将 `LifecycleRuntime` 封装在服务提供者或插件中，并把依赖服务注入 `runtime.register()`：

```ts
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
  lifecycleErrorFields,
} from '@nocobase/lifecycle';

const store = createRepositoryLifecycleStore(database);
const runtime = new LifecycleRuntime({ store, dispatcher });

runtime.register(orderPaymentV1, {
  // 务必使用工厂函数，从当前事务句柄构造依赖服务，避免 SQLite 死锁
  services: (txHandle) => ({
    paymentGateway: createPaymentGateway(txHandle),
  }),
});
```

接入应用时须注意三项运行时细节：

1. **SQLite 死锁陷阱**：注册 `services` 时**务必传入工厂函数 `(transactionHandle) => ...`**，让守卫与事务钩子内的数据库查询全部复用该事务连接；若在 SQLite 下于事务内部直接使用外层 `database` 连接查询或写入，会导致连接争用死锁。
2. **错误码与 HTTP 状态映射**：在路由错误处理中调用 `lifecycleErrorFields(error)` 即可生成标准错误体。其中 `GUARD_REJECTED` 默认映射为 `PERMISSION_DENIED`（`403`）；只有当全部阻塞项的 `kind` 均为 `'precondition'` 时，才映射为 `FAILED_PRECONDITION`（`400`）。
3. **幂等 `requestId` 规则**：调用方传入的 `requestId` 不能以 `'$'` 开头（保留给内部版本号键）。同一 `requestId` 以不同载荷重放时，`fire()` 与 `create()` 抛出 `REQUEST_REUSED`（`400`），而 `management.manage()` 抛出 `CONFLICT`（`409`）。

## 异步副作用与定时触发

### 定义 Effect、租约与 EffectFailure

需要调用外部支付网关、发邮件或执行耗时计算时，用 `defineEffect()` 声明异步副作用并挂到目标状态的 `onEnter`。副作用在事务提交后由调度器异步执行，不阻塞状态流转响应：

```ts
import { defineEffect, EffectFailure } from '@nocobase/lifecycle';

const createPaymentCharge = defineEffect<OrderLifecycleTypes>({
  name: 'createPaymentCharge',
  leaseMs: 300_000, // 默认 5 分钟租约
  retry: { attempts: 3, delayMs: 2_000, factor: 2 },
  onSuccess: 'confirmPayment',
  onFailure: 'cancel',
  async run({ record, services }) {
    if (record.amountCents > 50_000_000) {
      // EffectFailure 默认 retry: false，立即终止重试并触发 onFailure
      throw new EffectFailure('AMOUNT_LIMIT_EXCEEDED', '超出单笔支付限额');
    }
    const charge = await services.paymentGateway.createCharge(
      record.id,
      record.amountCents,
    );
    return { paidAmountCents: record.amountCents, chargeId: charge.chargeId };
  },
});
```

- **普通 `Error` 与 `EffectFailure` 的关键差异**：抛出普通 `Error` 时，框架按 `retry` 策略退避重试；抛出 `EffectFailure(code, message, { details?, retry? })` 时，**`retry` 默认为 `false`**，适合业务级明确拒付或参数非法，直接落入 `onFailure`（若需重试须显式传入 `{ retry: true }`）。
- **租约回收**：单次执行默认持有 `300,000` ms（5 分钟）租约。若执行进程异常退出，租约到期后会被周期巡检 `reclaim()` 回收并重新投递。

### 待续流转补偿与历史清理

副作用本身的外部调用成功后，框架会立即触发 `onSuccess`（或失败后的 `onFailure`）流转。如果这一步续接流转因短暂锁冲突或数据库抖动未能提交，框架会将其持久化为 `PendingContinuation`，避免重复调用外部接口：

- 周期巡检 `reclaim()` 会自动重试待续流转（默认从 1 分钟起按 2 倍指数退避，上限 1 小时，最多 10 次；超过上限后标记 `continuationAbandonedAt`，管理员仍可通过 `runtime.continueRun(lifecycle, recordId, runId)` 人工恢复）。
- 运维可使用 `runtime.cancelRun()` 取消排队或执行中的副作用；使用 `runtime.prune({ olderThan, statuses? })` 清理旧运行记录——`statuses` 默认为 `['succeeded', 'cancelled']`，且**绝不会删除仍持有待续流转的记录**。

使用 `@nocobase/lifecycle/jobs` 的 `createLifecycleJobs` 将副作用与巡检接入应用后台任务系统：

```ts
import { createLifecycleJobs } from '@nocobase/lifecycle/jobs';
import { jobExecutorsToken } from '@nocobase/app-server/jobs';

const executors = container.resolve(jobExecutorsToken);
const lifecycleJobs = createLifecycleJobs({
  jobs: executors.getJobExecutor('orders-lifecycle'),
  schedule: executors.getScheduleExecutor('orders-lifecycle'),
  jobName: 'orders/lifecycle-effect',
  sweepEveryMs: 60_000, // 默认 60 秒执行一次：reclaim -> runTriggers -> onSweep
  onSweep: async () => {
    const cutoff = new Date(Date.now() - 30 * 86_400_000);
    await runtime.prune({ olderThan: cutoff });
  },
});

const runtime = new LifecycleRuntime({ store, dispatcher: lifecycleJobs });
// 注册全部定义后调用 start()：先注册 Job 再 setup，并执行 runtime.recover()
await lifecycleJobs.start(runtime);
```

重试退避期间由进程内 `setTimeout` 等待下一次派发；进程若在等待期内重启，已入库的运行记录会在下次启动时由 `recover()` 与 `reclaim()` 自动接管。

### 定时触发器与 dueAtField

超时取消、逾期升级等基于时间的自动推进通过 `triggers` 声明，由 `runtime.runTriggers()`（默认每批 `batchSize: 100`）按周期扫描执行：

```ts
triggers: [
  {
    name: 'expireUnpaidOrder',
    state: 'pending',
    after: ({ parameters }) => parameters.paymentTimeoutMinutes * 60_000,
    transition: 'cancel',
    input: { cancelReason: '支付超时自动取消' },
  },
],
```

定时触发在两类配置模式下的行为不同：

- **未启用 `parameterConfiguration`**：`runTriggers()` 仅读取同步参数覆盖（**忽略异步 `parameterProvider`**），按 `changedAtField` 计算到期时间。
- **已启用 `parameterConfiguration`**：必须在定义中声明 `dueAtField`。记录进入状态时即按该记录冻结的参数快照计算并写入 `dueAtField`，`runTriggers()` 直接走 `(stateField, dueAtField)` 索引批量扫描到期记录。

## 版本演进与参数快照

### 多版本定义与记录绑定

业务规则需要不兼容升级（例如新增审核节点或改写流转条件）时，不要原地修改已在线流转的旧定义，而是新增版本定义（如 `order_payment_v2`），并让新旧定义共享同一业务表与 `definitionField`：

- 新建记录自动绑定到最新定义名称（写入 `definitionField`）。
- 历史在途记录继续按 `definitionField` 绑定的旧版本规则推进，直至流转至终态。
- 前端与接口通过 `lifecycleDescriptionView()` 或 `lifecycleDescriptionViewAsync()` 获取当前记录所绑定版本的完整元数据与可执行操作。

### 参数配置存储与创建幂等

超时时长、审批金额阈值或评审人列表经常需要运营调整，但**不希望修改参数影响已在途的旧单据**。此时在定义中声明 `parameterConfiguration`（并在存在 `triggers` 时提供 `dueAtField`），通过 `StoredLifecycleParameters` 绑定参数存储：

```ts
import { StoredLifecycleParameters } from '@nocobase/lifecycle';

const paramStore = new StoredLifecycleParameters(store);
runtime.register(orderPaymentV2, {
  parameterConfiguration: {
    store: paramStore,
    scope: (context) => String(context.record?.tenantId ?? 'default'),
  },
});

// 使用 requestId 创建记录，网络重试时返回同一条记录且不重复写入历史
const created = await runtime.create(
  'order_payment_v2',
  { amountCents: 19_900 },
  { actor: { id: userId }, requestId: idempotencyKey },
);
```

记录创建时会冻结一份参数版本快照，同时 `lifecycleCreationRequests` 表确保同一 `requestId` 即使因超时重发也只会创建一次。

## 管理员在途处置与实时联动

### 策略声明、暂停恢复与重置重入

对运行中出现异常或外部阻塞的记录，可在定义中声明 `management` 策略，开放受权限控制的四类在途操作：

- `suspend` / `resume`：暂停在途记录推进，恢复时若声明了 `onResume` 钩子，钩子内禁止调用 `tx.fire()`，且抛出异常会回滚恢复操作。
- `reset` / `restartAt`：将记录重置到初始状态或指定中间状态，并通过 `onReenter` 钩子执行清理或重建子流程。

查询审计与监听变动时需注意两项实现细节：

1. **`runtime.history()` 自动过滤 `$manage` 记录**：常规业务时间线仅返回业务流转；管理员在途操作日志需通过 `runtime.managementDetails(lifecycle, recordId).history` 读取。
2. **行锁空更新触发仓库变异事件**：引擎内部 `lockInstance` 会执行一次不改业务字段的空 `UPDATE` 以在事务内锁定记录，这会触发 `@nocobase/db` 的 `onRepositoryMutation` `updated` 事件（见 [事件与生命周期钩子](../database/events.md)）。业务监听器应比对关键字段是否真实变化后再触发下游逻辑。

### 变更事件与客户端 Hook 接入

`LifecycleRuntime` 提供进程内尽力而为事件监听：`runtime.on('completed' | 'entered' | 'announce', listener)` 以及 `runtime.onChange(filter, listener)`。在单进程或多实例应用中，推荐将 `runtime.onChange()` 桥接到 [实时通信](realtime.md) 主题，让前端页面在状态推进后立即刷新，而不必只依赖轮询。

客户端集成通过 `@nocobase/lifecycle/react` 实现：

- 服务端插件按约定提供接口：`GET <basePath>/<lifecycle>/lifecycle`、`GET .../:id`、`POST .../:id/fire`、`POST .../:id/effectRuns/:runId/{retry,continue,cancel}`。
- 前端使用 `createLifecycleClient`、`useLifecycle`（默认轮询间隔 `refreshMs: 4_000` ms，可与实时刷新配合调大或关闭）和 `createLifecycleHook` 驱动操作按钮与错误展示。
- 流程图渲染可直接复用默认模板提供的 `#components/lifecycle-diagram` 组件（支持 `presentation="process"` 与 `configuration` 视图，用户端功能说明见 [生命周期管理](../../../manual/foundation/lifecycles.md)）。

## 专业版多流程协调

当父记录在某个等待状态需要派生多个子流程（例如主订单进入 `fulfilling` 后同时派发仓库拣货子单与风控复核子单），并在子流程汇总达标后自动推进父记录时，使用专业版插件 **`@nocobase/app-plugin-lifecycle-coordination`**（`edition: "pro"`，`pluginPolicy: "preinstall-only"`）。

该插件为纯服务端插件，自带 `lifecycleCoordinations` 表迁移，导出 `LifecycleCoordinator`、`CoordinationConflict`、`COORDINATION_COLLECTION` 与 `createRepositoryCoordinationStorage`：

- **等待状态与子记录绑定**：在父生命周期中使用 `LifecycleCoordinator.waitingState(resolveCoordinator, stateName, key, planner)` 声明等待态，计划中必须使用子流程的精确定义名；子记录需预留 JSON 字段 `coordination` 存放父子绑定信息，最大嵌套深度为 `16` 层。
- **保护汇总结论流转**：父流程的汇总出口流转必须声明 `manual: false`，并在注册定义后调用 `coordinator.protect(parentLifecycle, ['allFulfilled', 'fulfillmentFailed'])`。插件通过 `AsyncLocalStorage` 发放一次性通行令牌，禁止业务接口或人工绕过协调器直接触发结论流转。
- **汇聚策略与剩余分支处置**：支持简单的 `required` 成功阈值，或通过 `coordinator.registerStrategy({ name, version, ... })` 注册带版本号的自定义汇聚策略。子流程到达终态时在终态钩子调用 `coordinator.complete()`，父流程在事务提交后完成结算；未结束的剩余子分支按 `remaining: 'retain' | 'cancel'` 保留或自动取消（取消失败时按 `1s` 至 `5m` 退避重试）。
- **重入、恢复与冲突重试**：若父流程在 `management` 中开放了 `reset` 或 `restartAt`，**必须**将 `waitingState.onReenter` 接入 `management.onReenter`，否则 `protect()` 启动即报错。宿主应用须在启动阶段及 `createLifecycleJobs` 的 `onSweep` 回调中调用 `coordinator.recover()`；涉及协调账本的业务事务应通过 `coordinator.transaction()` 包裹，自动对乐观锁冲突与数据库死锁重试最多 `5` 次。

## 验证与测试

`@nocobase/lifecycle/testing` 内置内存存储、虚拟时钟与进程内同步派发器，无需真实数据库或队列即可完整测试流转守卫、副作用失败重试、退避计时与超时触发：

```ts
import { describe, expect, it } from 'vitest';
import { createLifecycleTestKit } from '@nocobase/lifecycle/testing';

describe('order payment lifecycle', () => {
  it('retries failed payment charge and expires unpaid orders', async () => {
    const kit = createLifecycleTestKit(orderPaymentV1, {
      now: '2026-06-01T00:00:00Z',
      services: {
        paymentGateway: {
          createCharge: async (orderId) => ({ chargeId: `chg_${orderId}` }),
        },
      },
      parameters: { paymentTimeoutMinutes: 15 },
    });

    // 通过 start() 走完整创建路径并绑定版本
    const order = await kit.start({ amountCents: 12_000 }, { actor: 'customer-1' });

    // 模拟前 1 次外部支付调用抛错，验证退避重试
    kit.failEffect('createPaymentCharge', { times: 1 });
    await kit.fire(order, 'startPayment', {}, { actor: 'customer-1' });

    // 推进虚拟时钟并执行到期重试
    kit.advance({ seconds: 5 });
    expect(await kit.runDue()).toBe(1);
    expect(kit.get(order).status).toBe('paid');

    // 验证超时触发器
    const unpaid = await kit.start({ amountCents: 8_000 }, { actor: 'customer-2' });
    kit.advance({ minutes: 16 });
    expect(await kit.runTriggers()).toBe(1);
    expect(kit.get(unpaid).status).toBe('cancelled');
  });
});
```
