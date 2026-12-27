---
title: 状态机
metaDescription: "由浅入深在 NocoBase 3 服务端使用 @nocobase/lifecycle 与专业版多流程协调：三步跑通最小状态机、按需叠加异步副作用与定时触发、版本演进与参数快照、管理员在途处置及虚拟时钟单元测试。"
---

当业务记录需要跨越多次请求、由人工操作、外部回调和超时条件共同推进（例如订单支付履约、报销流转或工单处置）时，可以使用 NocoBase 3 的代码优先状态机引擎 `@nocobase/lifecycle`。等待期间只需持久化业务表上的状态字段，无需占用常驻任务。

> [!TIP]
> 需要面向业务管理员的可视化表单审批、会签与加签，使用审批插件（`@nocobase/app-plugin-approvals`，见 [概览](../../../manual/foundation/approvals/overview.md)）；在后台界面查看流程图与在途记录，见 [业务流转](../../../manual/foundation/lifecycles.md)。

`@nocobase/lifecycle` 不内置核心 `ServiceToken`，由应用或插件按需组装，提供四个子入口：

- `@nocobase/lifecycle`：状态机定义、运行时、`@nocobase/db` 存储适配器、标准错误映射与参数存储；
- `@nocobase/lifecycle/jobs`：`createLifecycleJobs`，把异步副作用与定时巡检接入 [后台任务](jobs.md)；
- `@nocobase/lifecycle/react`：`createLifecycleClient`、`useLifecycle`、`createLifecycleHook`；
- `@nocobase/lifecycle/testing`：`createLifecycleTestKit`、`MemoryLifecycleStore`、`InProcessDispatcher`。

开发插件时，务必将 `@nocobase/lifecycle` 声明在 `peerDependencies` 中，避免跨包加载多份类定义导致 `instanceof LifecycleError` 或 `instanceof EffectFailure` 失效。

## 快速上手：三步跑通第一个状态机

先用最简同步订单流程跑通完整闭环：**声明状态机 → 接入数据库与运行时 → 在接口中创建并推进状态**。

### 第一步：声明最小状态机（`defineLifecycle`）

使用 `defineLifecycle()` 声明业务表、状态数组与流转规则。加载定义时框架会立即执行静态图校验（所有状态须从 `initial` 可达、`final: true` 终态不可有出边、非终态至少有一条出边、标识符匹配 `/^[A-Za-z][A-Za-z0-9_.:-]*$/`）：

```ts
// server/lifecycles/order.ts
import {
  defineLifecycle,
  type LifecycleRecord,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderRecord extends LifecycleRecord {
  id: string;
  status: 'pending' | 'paid' | 'shipped' | 'cancelled';
  statusChangedAt: string;
  lifecycleVersion: number;
  amountCents: number;
  cancelReason?: string;
  cancelledBy?: string;
}

export interface OrderLifecycleTypes extends LifecycleTypes {
  state: OrderRecord['status'];
  record: OrderRecord;
}

export const orderLifecycleV1 = defineLifecycle<OrderLifecycleTypes>({
  name: 'order_v1',
  key: 'order',
  version: 1,
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  states: [
    { name: 'pending', title: '待支付' },
    { name: 'paid', title: '已支付' },
    { name: 'shipped', title: '已发货', final: true },
    { name: 'cancelled', title: '已取消', final: true },
  ],
  transitions: {
    pay: {
      from: 'pending',
      to: 'paid',
      guard: ({ record }) =>
        record.amountCents > 0
          ? true
          : {
              code: 'ZERO_AMOUNT',
              message: '订单金额必须大于 0',
              kind: 'precondition',
            },
    },
    ship: { from: 'paid', to: 'shipped' },
    cancel: {
      from: ['pending', 'paid'],
      to: 'cancelled',
      accept: ['cancelReason'], // 直接从 input 复制到记录的字段名数组
      validate: (input) =>
        typeof input.cancelReason === 'string' && input.cancelReason.length > 200
          ? [{ field: 'cancelReason', message: '取消原因不能超过 200 字' }]
          : null,
      set: ({ actor }) => ({ cancelledBy: actor.id }), // 写入服务端派生字段
    },
  },
});
```

- **`accept`、`validate` 与 `set` 分工**：`accept` 仅列允许从 `input` 直接复制的字段名字符串数组；入参校验写在 `validate(input)`；服务端派生字段写在 `set()`（若与 `accept` 同名，`set` 覆盖前者）。三者及 `create` 初始值均禁止改写生命周期自有字段（`stateField`、`changedAtField`、`versionField`、`definitionField`、`dueAtField` 等）。
- 需要导出流程图时，可调用 `toMermaid(describeLifecycle(orderLifecycleV1))`。

### 第二步：接入数据库并注册运行时

`@nocobase/lifecycle` 不附带数据库迁移文件，应用需在迁移中为业务表准备 `stateField`、`changedAtField`、`versionField`（以及按需的 `definitionField`、`dueAtField`），并创建配套表：

- `LIFECYCLE_COLLECTIONS` 导出的两张核心表：`lifecycleTransitions`（流转历史）与 `lifecycleEffectRuns`（异步副作用记录）；
- 若使用 `runtime.create(..., { requestId })` 做创建幂等，另建 `lifecycleCreationRequests` 表（可通过 `new LifecycleRuntime({ creationRequestsCollection })` 指定自定义表名）。

在 `ServiceProvider` 中装配 `LifecycleRuntime` 并注册到容器：

```ts
// server/providers/order-lifecycle.ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
} from '@nocobase/lifecycle';
import { ServiceProvider, createServiceToken } from '@nocobase/service-provider';
import { orderLifecycleV1 } from '../lifecycles/order.js';

export const orderLifecycleRuntimeToken = createServiceToken<LifecycleRuntime>(
  'app/order-lifecycle-runtime',
);

export default class OrderLifecycleProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-lifecycle';

  override boot(): void {
    const database = this.app.container.resolve(databaseManagerToken);
    const store = createRepositoryLifecycleStore(database);
    const runtime = new LifecycleRuntime({ store });

    runtime.register(orderLifecycleV1);
    this.app.container.instance(orderLifecycleRuntimeToken, runtime);
  }
}
```

- **SQLite 死锁注意**：若守卫或事务钩子需要通过 `services` 查询数据库，注册时务必传入工厂函数 `services: (txHandle) => ({ ... })`，复用当前事务连接；直接用外层 `database` 连接在 SQLite 事务内重入查询会引发死锁。

### 第三步：在接口中创建记录并推进流转

在业务路由或服务中调用 `runtime.create()` 与 `runtime.fire()`，并配合 `lifecycleErrorFields(error)` 将业务拒绝转为标准 `ApiError`（见 [路由](routes.md)）：

```ts
import { ApiError } from '@nocobase/app-server/router';
import {
  LifecycleError,
  lifecycleErrorFields,
  type LifecycleRuntime,
} from '@nocobase/lifecycle';

export async function createAndPayOrder(
  runtime: LifecycleRuntime,
  userId: string,
  createKey: string,
  payKey: string,
) {
  try {
    // 1. 创建记录并进入初始状态（带 requestId 实现创建幂等）
    const { record } = await runtime.create(
      'order_v1',
      { amountCents: 19_900 },
      { actor: { id: userId }, requestId: createKey },
    );

    // 2. 推进流转（manual: true 会拒绝 manual: false 的系统专用流转）
    const moved = await runtime.fire('order_v1', record.id, 'pay', {
      actor: { id: userId },
      manual: true,
      requestId: payKey,
    });
    return moved.record;
  } catch (error) {
    if (error instanceof LifecycleError) {
      // 服务端自身错误（如定义或 set 越权）返回 undefined，应继续抛出交由框架返回 500
      const fields = lifecycleErrorFields(error);
      if (fields) {
        throw new ApiError({ ...fields, domain: 'orders' });
      }
    }
    throw error;
  }
}
```

- **错误码映射**：`GUARD_REJECTED` 默认映射为 `PERMISSION_DENIED`（`403`）；当全部阻塞项的 `kind` 均为 `'precondition'` 时，映射为 `FAILED_PRECONDITION`（`400`）。
- **幂等 `requestId` 约束**：禁止以 `'$'` 开头（保留给内部版本号键）。同一 `requestId` 以不同载荷重放时，`create()` / `fire()` 抛 `REQUEST_REUSED`（`400`），`management.manage()` 抛 `CONFLICT`（`409`）。

## 按需叠加核心能力

### 多路分支、横向守卫与事务钩子

- **多路分支与系统流转**：当 `to` 为目标状态数组时（如 `to: ['paid', 'cancelled']`），须提供 `route({ record, input })` 动态选择目标状态；仅由服务端或副作用回调推进的流转可标记 `manual: false`，禁止人工直接触发。其他插件可在运行期通过 `runtime.addGuard(lifecycle, transitions, guard)` 追加横向守卫。
- **事务内钩子执行顺序**：需要在同事务中写入关联表时使用状态或流转钩子（任一钩子抛错都会回滚本次流转；不要在事务钩子内发起外部网络请求）：
  1. `onLeaveState`（先状态自身钩子，再生命周期级钩子）；
  2. `onEnterState`（先状态自身钩子，再生命周期级钩子，可注册 `afterEntry()`）；
  3. `onTransition`（当前流转钩子）；
  4. 写入目标状态 `onEnter` 声明的异步副作用记录；
  5. 执行第 2 步注册的 `afterEntry()` 回调。

### 异步副作用、定时触发与后台调度

调用外部支付网关或发邮件时，用 `defineEffect()` 声明异步副作用，并通过 `defineLifecycle` 顶层的 `onEnter`（或流转级 `effects`）绑定；超时自动推进则通过顶层 `triggers` **对象映射**声明：

```ts
// server/lifecycles/order-payment.ts
import {
  EffectFailure,
  defineEffect,
  defineLifecycle,
  type LifecycleRecord,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderPaymentRecord extends LifecycleRecord {
  id: string;
  status: 'pending' | 'paying' | 'paid' | 'shipped' | 'cancelled';
  statusChangedAt: string;
  lifecycleVersion: number;
  amountCents: number;
  paidAmountCents?: number;
}

export interface OrderPaymentTypes extends LifecycleTypes {
  state: OrderPaymentRecord['status'];
  record: OrderPaymentRecord;
  services: {
    paymentGateway: {
      createCharge(orderId: string, amountCents: number): Promise<{ chargeId: string }>;
    };
  };
  parameters: { paymentTimeoutMinutes: number };
}

export const createPaymentCharge = defineEffect<OrderPaymentTypes>({
  name: 'createPaymentCharge',
  timeoutMs: 30_000, // 单次尝试超时；并发租约 leaseMs 在 LifecycleRuntimeOptions 中配置（默认 5 分钟）
  retry: { attempts: 3, backoffMs: 2_000, factor: 2 },
  onSuccess: 'confirmPayment',
  onFailure: 'cancel',
  async run({ record, services }) {
    if (record.amountCents > 50_000_000) {
      // EffectFailure 默认 retry: false，立即终止重试并落入 onFailure
      throw new EffectFailure('AMOUNT_LIMIT_EXCEEDED', '超出单笔支付限额');
    }
    const charge = await services.paymentGateway.createCharge(
      record.id,
      record.amountCents,
    );
    return { paidAmountCents: record.amountCents, chargeId: charge.chargeId };
  },
});

export const orderPaymentV1 = defineLifecycle<OrderPaymentTypes>({
  name: 'order_payment_v1',
  key: 'order_payment',
  version: 1,
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  parameters: { paymentTimeoutMinutes: 30 },
  states: [
    { name: 'pending', title: '待支付' },
    { name: 'paying', title: '支付中' },
    { name: 'paid', title: '已支付' },
    { name: 'shipped', title: '已发货', final: true },
    { name: 'cancelled', title: '已取消', final: true },
  ],
  onEnter: {
    paying: [createPaymentCharge],
  },
  transitions: {
    startPayment: { from: 'pending', to: 'paying' },
    confirmPayment: {
      from: 'paying',
      to: ['paid', 'cancelled'],
      manual: false,
      route: ({ record, input }) =>
        Number(input.paidAmountCents) >= record.amountCents ? 'paid' : 'cancelled',
      set: ({ input }) => ({ paidAmountCents: Number(input.paidAmountCents) }),
    },
    ship: { from: 'paid', to: 'shipped' },
    cancel: { from: ['pending', 'paying'], to: 'cancelled' },
  },
  triggers: {
    expireUnpaidOrder: {
      when: 'pending',
      after: (parameters) => parameters.paymentTimeoutMinutes * 60_000,
      transition: 'cancel',
    },
  },
});
```

在 `ServiceProvider` 中通过 `@nocobase/lifecycle/jobs` 的 `createLifecycleJobs` 接入 [后台任务](jobs.md)，完成副作用异步派发与 60 秒周期巡检（租约回收 `reclaim` → 定时触发 `runTriggers` → 清理 `onSweep`）：

```ts
// server/providers/order-payment-lifecycle.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { databaseManagerToken } from '@nocobase/db';
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
} from '@nocobase/lifecycle';
import {
  createLifecycleJobs,
  type LifecycleJobs,
} from '@nocobase/lifecycle/jobs';
import { ServiceProvider } from '@nocobase/service-provider';
import { orderPaymentV1 } from '../lifecycles/order-payment.js';

export default class OrderPaymentLifecycleProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-payment-lifecycle';
  private runtime?: LifecycleRuntime;
  private lifecycleJobs?: LifecycleJobs;

  override boot(): void {
    const database = this.app.container.resolve(databaseManagerToken);
    const jobsService = this.app.container.resolve(jobExecutorServiceToken);
    const store = createRepositoryLifecycleStore(database);

    this.lifecycleJobs = createLifecycleJobs({
      jobs: jobsService.getJobExecutor('@my-app/orders-lifecycle'),
      schedule: jobsService.getScheduleExecutor('@my-app/orders-lifecycle'),
      jobName: 'orders/lifecycle-effect',
      sweepEveryMs: 60_000,
      onSweep: async () => {
        const cutoff = new Date(Date.now() - 30 * 86_400_000);
        await this.runtime?.prune({ olderThan: cutoff });
      },
    });

    this.runtime = new LifecycleRuntime({
      store,
      dispatcher: this.lifecycleJobs,
    });
    this.runtime.register(orderPaymentV1, {
      services: (txHandle) => ({
        paymentGateway: createPaymentGateway(txHandle),
      }),
    });
  }

  override async start(): Promise<void> {
    if (this.runtime && this.lifecycleJobs) {
      await this.lifecycleJobs.start(this.runtime);
    }
  }

  override async shutdown(): Promise<void> {
    await this.lifecycleJobs?.shutdown();
  }
}
```

- **普通 `Error` vs `EffectFailure`**：普通异常按 `retry` 策略退避重试；`EffectFailure` 默认 `retry: false`，立即结束重试并触发 `onFailure`（需重试时显式传 `{ retry: true }`）。
- **待续流转补偿**：若副作用成功后续接 `onSuccess` / `onFailure` 因锁冲突失败，引擎会持久化为待续流转并自动退避重试（默认最多 10 次，超限后仍可通过 `runtime.continueRun()` 人工恢复）；`runtime.prune()` 默认仅清理 `succeeded` / `cancelled` 且绝不删除持有待续流转的记录。

## 进阶：版本演进、在途治理与多流程协调

### 多版本定义与参数快照

规则发生不兼容升级时，不要原地改动旧定义，而是新增同 `key`、递增 `version` 的定义（如 `order_payment_v2`），并与旧定义共享同一业务表和 `definitionField`。新记录绑定最新版，在途旧记录继续按原版本流转至终态。

需要运营动态调整参数、且**不影响已在途旧单据**时，在定义中声明 `parameterConfiguration`（同时存在 `triggers` 时**必须声明 `dueAtField`**，否则加载抛 `INVALID_DEFINITION`，扫描走 `(stateField, dueAtField)` 索引；未启用 `parameterConfiguration` 时 `runTriggers()` 仅读同步参数并按 `changedAtField` 计算）。在迁移中建好 `LIFECYCLE_PARAMETER_COLLECTIONS` 6 张参数表后，通过 `StoredLifecycleParameters` 注册：

```ts
import { StoredLifecycleParameters } from '@nocobase/lifecycle';

const paramStore = new StoredLifecycleParameters(store);
runtime.register(orderPaymentV2, {
  parameterConfiguration: {
    store: paramStore,
    scope: (context) => String(context.record?.tenantId ?? 'default'),
  },
});
```

### 管理员在途处置与前端实时联动

- **在途处置（`management`）**：声明 `management` 策略可按权限开放 `suspend` / `resume`（`onResume` 内禁止调 `tx.fire()`）与 `reset` / `restartAt`（配合 `onReenter` 清理重建）。`runtime.history()` 会自动过滤管理员 `$manage` 记录；管理详情与历史需通过 `await runtime.managementDetails(key, recordId, actor, authorize)` 读取。
- **空更新事件注意**：引擎在事务内加行锁时会执行一次不改业务字段的空 `UPDATE`，从而触发 [数据变更事件](../database/events.md) 的 `updated` 回调；业务监听器应先比对关键字段是否真实变化再执行下游逻辑。
- **实时刷新与前端接入**：推荐将 `runtime.onChange(filter, listener)` 桥接到 [实时通信](realtime.md) 主题以即时刷新前端；前端通过 `@nocobase/lifecycle/react`（`createLifecycleClient`、`useLifecycle`、`createLifecycleHook`）接入标准接口，流程图可直接复用默认模板的 `#components/lifecycle-diagram`。

### 专业版多流程协调

当父记录在某个等待状态需要派生多个子流程（例如主订单进入 `fulfilling` 后同时派发仓库拣货与风控复核子单），并在子流程达标后自动推进父记录时，使用专业版插件 `@nocobase/app-plugin-lifecycle-coordination`（专业版及企业版模板默认预装但未启用，使用前须显式注册到 `server/plugins.ts`）：

- **等待态与子记录绑定**：用 `LifecycleCoordinator.waitingState(resolveCoordinator, stateName, key, planner)` 声明父流程等待态，子记录需预留 JSON 字段 `coordination`。
- **保护结论流转**：父流程汇总流转须声明 `manual: false`，注册后调用 `coordinator.protect(parentLifecycle, [...])` 防止外部绕过协调器直接触发。
- **汇聚与剩余分支**：支持 `required` 成功阈值或 `coordinator.registerStrategy(...)` 自定义策略；子流程终态调用 `coordinator.complete()`，剩余未完结子分支按 `remaining: 'retain' | 'cancel'` 保留或自动取消。
- **重入与恢复**：父流程开放 `reset` / `restartAt` 时必须把 `waitingState.onReenter` 接入 `management.onReenter`；在应用启动及 `createLifecycleJobs` 的 `onSweep` 中调用 `coordinator.recover()`，涉及协调账本的业务事务用 `coordinator.transaction()` 包裹以自动重试并发冲突。

## 单元测试

`@nocobase/lifecycle/testing` 内置内存存储、虚拟时钟与进程内同步派发器，无需真实数据库或后台队列即可测试上文 `orderPaymentV1` 的副作用重试退避与超时自动取消：

```ts
import { createLifecycleTestKit } from '@nocobase/lifecycle/testing';
import { describe, expect, it } from 'vitest';
import { orderPaymentV1 } from '../server/lifecycles/order-payment.js';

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

    const order = await kit.start({ amountCents: 12_000 }, { actor: 'customer-1' });

    // 模拟前 1 次外部支付失败，验证退避重试
    kit.failEffect('createPaymentCharge', { times: 1 });
    await kit.fire(order, 'startPayment', {}, { actor: 'customer-1' });

    kit.advance({ seconds: 5 });
    expect(await kit.runDue()).toBe(1);
    expect(kit.get(order).status).toBe('paid');

    // 验证超时自动取消
    const unpaid = await kit.start({ amountCents: 8_000 }, { actor: 'customer-2' });
    kit.advance({ minutes: 16 });
    expect(await kit.runTriggers()).toBe(1);
    expect(kit.get(unpaid).status).toBe('cancelled');
  });
});
```

## 相关文档

- [后台任务](jobs.md)：`jobExecutorServiceToken`、`JobExecutor` 与 `ScheduleExecutor` 用法
- [实时通信](realtime.md)：将 `runtime.onChange()` 桥接到前端实时订阅
- [路由](routes.md)：`ApiError` 标准错误返回与幂等写接口规范
- [事务](../database/transactions.md) 与 [数据变更事件](../database/events.md)：数据库事务边界与仓库变更监听注意事项
- [业务流转](../../../manual/foundation/lifecycles.md) 与 [概览](../../../manual/foundation/approvals/overview.md)：管理员界面中的流程查看与审批插件选型
- [测试](../testing.md)：应用隔离测试环境的组织方式
