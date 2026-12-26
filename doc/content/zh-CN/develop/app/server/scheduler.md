---
title: 定时任务
metaDescription: "在 NocoBase 3 中通过 @nocobase/app-plugin-scheduler 对 @nocobase/jobs 定时任务进行自动发现、分布式租约防重入、摘要脱敏、历史自动清理、在线配置保留策略与界面管理。"
---

`@nocobase/app-plugin-scheduler`（社区版，默认模板预装启用）是建立在 [后台任务](jobs.md)（`@nocobase/jobs` `ScheduleExecutor`）之上的**定时任务治理控制面与管理界面**，而不是另一套独立调度引擎。管理员界面操作见 [定时任务](../../../manual/foundation/schedules.md)。

## 定位与自动发现机制

`SchedulerProvider` 在 `register()` 阶段将 `SchedulerGovernor` 挂载到框架内部的 `managedJobExecutorServiceToken`。此后，应用或任意插件只要通过 `jobExecutorServiceToken.getScheduleExecutor(scope).addJob(...)` 注册定时任务并在 `meta.visibility` 中声明 `'business'` 或 `'system'`，插件就会自动完成：

- 同步任务元数据与调度规则到数据库表 `schedule_definitions`；
- 每次触发时记录执行明细到 `schedule_occurrences`（含耗时、触发方式、脱敏后的结果摘要或失败原因）；
- 为 `overlap: 'skip'` 的任务施加跨实例数据库租约锁，防止多实例并发重入；
- 在 **系统设置 › 自动化 › 定时任务**（`/settings/automation/schedules`）自动展示任务列表、执行历史与配置面板。

> [!IMPORTANT]
> **切勿再导入 `@nocobase/app-plugin-scheduler/server/tokens`**：旧版 `schedulerServiceToken`、`registerTarget()` 与 `defineSchedule()` 均已废弃（在 NocoBase 源码工作区中，`pnpm plugins:check` 会显式拒绝引用 `/server/tokens` 的插件）。

## 编写可见的业务定时任务

### 通过 ScheduleExecutor 与 meta 注册

在应用或插件的 `ServiceProvider` 中通过 `@nocobase/app-server/jobs` 的 `jobExecutorServiceToken` 注册任务：

```ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { APP_NS } from '@nocobase/i18n';
import type { ScheduleExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export default class DailySummaryProvider extends ServiceProvider<Application> {
  readonly name = 'app/daily-summary';
  private schedule?: ScheduleExecutor;

  override async boot(): Promise<void> {
    if (!this.app.container.has(jobExecutorServiceToken)) return;
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.schedule = jobs.getScheduleExecutor('app.daily-summary');

    await this.schedule.addJob({
      name: 'generate-summary',
      options: { cron: '0 2 * * *', tz: 'UTC' },
      payload: {},
      meta: {
        visibility: 'business',
        title: { key: 'schedules.dailySummary.title', ns: APP_NS },
        description: { key: 'schedules.dailySummary.description', ns: APP_NS },
        overlap: 'skip',
        pausable: true,
        manualTrigger: true,
      },
      execute: async (context) => {
        context.signal.throwIfAborted();
        const processed = await runDailySummary(context.signal);
        return { processedOrders: processed };
      },
    });
  }

  override async start(): Promise<void> {
    await this.schedule?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.schedule?.shutdown();
  }
}
```

- `meta.visibility` 默认为 `'internal'`（不出现在管理页）；设为 `'business'` 或 `'system'` 才会纳入管理。频率高于每 60 秒的高频轮询不建议暴露为可见任务，以免历史记录膨胀。
- `meta.pausable` 默认 `false`、`meta.manualTrigger` 默认 `false`：未显式开启时，启用/停用或手动运行接口会返回 `403 SCHEDULE_OPERATION_DISABLED`。若代码后续把 `pausable` 从 `true` 改为 `false`，下次启动同步会自动强制恢复为启用状态。

### 重型任务转交 JobExecutor 模式

定时处理函数运行在租约心跳周期内，不适合长时间独占执行或做重型分片计算。推荐由定时任务只做「校验条件 → 投递 `JobExecutor` 任务 → 返回投递回执摘要」，将实际长耗时工作交给 [后台任务](jobs.md#一次性后台任务)：

```ts
execute: async (context) => {
  const receipt = await reportJobs.addJob(
    new ExportOrdersJob({ reportId: `daily-${context.jobId}`, branch: 'all' }),
  );
  return { queuedJobId: receipt.jobId };
}
```

## 分布式治理与运行保障

### 自动同步、归档与 autoPrune

- **Fail-Closed 安全保护**：治理器读写 `schedule_definitions` 前会重试 3 次；若数据库不可达，抛出 `SchedulerUnavailableError`，既不写入也不执行可见任务，避免误把管理员已暂停的任务重新开启。
- **自动归档状态**：当同一 `scope` 下曾经可见的任务在代码中去掉 `meta.visibility` 时，记录会被归档为 `definition_hidden`（底层规则仍照常运行）；从代码中彻底删除的任务被归档为 `definition_removed` 并自动移除后端持久化规则。
- **`autoPrune` 与滚动升级**：`scheduler.autoPrune` 默认 `true`，在 `SchedulerProvider.ready()` 中归档未加载插件遗留的 `scope`（`plugin_removed`）并打开 `{ consume: false }` 执行器清理孤立规则。多版本灰度或异构节点部署期间，务必将 `scheduler.autoPrune` 设为 `false`（`SCHEDULER_AUTO_PRUNE=false`），防止旧节点或子集节点误归档其他节点的任务。

### 跨实例租约防重入与次数上限

- **60 秒租约 + 20 秒心跳**：对 `overlap: 'skip'`（默认）的任务，触发时先通过条件原子更新抢占 `schedule_definitions.activeLeaseToken`（同时校验 `enabled = true`），运行期间每 20 秒续期。若已有实例在执行或任务已暂停，直接跳过并发出 `ScheduleSkipped`；若持有租约的节点崩溃超过 60 秒未续期，下一实例接管并将上次运行标记为 `interrupted`（`reason: 'lease-expired'`），过期实例后续迟到的状态写入会被条件租约令牌拦截。
- **并发与重试语义**：`overlap: 'allow'` 改为记录级租约允许并发执行；后端 `attempts > 1` 触发重试时复用同一 `jobId` 并按 `attempt` 递增更新记录。分布式租约仍不能替代业务幂等，请结合 `context.jobId` 做幂等防护。
- **`limit` 计算**：仅有计划触发（`trigger: 'scheduled'`）消耗 `options.limit`，管理员手动运行不计入剩余次数。

### 摘要脱敏与历史自动清理

- **自动脱敏与大小截断**：失败 `reason` 会折叠为单行、清理 `Bearer`/`Basic`/`password=`/`token:` 及 URL 凭据并截断至 **255 字符**；`execute` 返回的 `resultSummary` 会递归屏蔽含 `password`/`passwd`/`secret`/`token`/`key`/`authorization`/`cookie` 语义词的字段为 `'[redacted]'`（最大深度 8、数组上限 100 项、JSON UTF-8 上限 **16,384 字节**，超限替换为 `{ truncated: true, bytes, limit }`）。
- **每日自动清理**：插件内置系统任务 `prune-occurrences`（每日 UTC `04:00` 执行），自动关闭租约已过期的遗留 `running` 记录与超过 24 小时未开始的 `pending` 手动任务（`never-started`），删除早于 `retentionDays` 的已完成记录，并按 `maxOccurrencesPerSchedule` 裁剪单任务超量历史（保留窗口内的 `failed` 与 `interrupted` 记录会被优先保留）。

## 配置与运行时参数

### server/config/scheduler.ts 与环境变量

默认模板已在 `server/config/scheduler.ts` 中调用 `defineSchedulerConfig()`（来自 `@nocobase/app-plugin-scheduler/server`）：

| 配置键 | 环境变量 | 默认值与范围 | 生效方式与说明 |
| --- | --- | --- | --- |
| `scheduler.jobs` | `SCHEDULER_JOBS` | 未设置（跟随 `jobs.default`） | 需重启，界面只读；仅控制插件自身维护任务（`prune-occurrences`）选用的后端，传入 `jobs.backends` 不存在的名称会直接阻断启动 |
| `scheduler.retentionDays` | `SCHEDULER_RETENTION_DAYS` | `90`（整数 `1..3650`） | 在线热生效（`read-on-use`），下次清理时生效 |
| `scheduler.maxOccurrencesPerSchedule` | `SCHEDULER_MAX_OCCURRENCES_PER_SCHEDULE` | `1000`（整数 `100..50000`） | 在线热生效（`read-on-use`），下次清理时生效 |
| `scheduler.autoPrune` | `SCHEDULER_AUTO_PRUNE` | `true` | 需重启，界面只读；控制启动期是否归档未注册 `scope` 的旧任务 |

### 在线修改保留策略与并发修订号

通过界面配置标签或 `PATCH /api/scheduler/config` 修改 `retentionDays`、`maxOccurrencesPerSchedule`（或传入 `restore: true` 恢复默认）时，必须携带从 `GET /api/scheduler/schedules` 读取的 `revision`；并发冲突返回 `409 CONFIG_REVISION_CONFLICT`。

## 管理页面、权限与接口

### 界面权限与弹出定制

客户端插件自动注册 **系统设置 › 自动化 › 定时任务**（`/settings/automation/schedules`，路由 ID `@nocobase/app-plugin-scheduler:schedules`），包含 **任务**、**执行记录** 与 **配置** 三个页签：

- **页面权限**：`page:settings.schedules/access`（`pageAccess('settings.schedules')`）。
- **API 操作权限（彼此独立，先于参数校验执行）**：
  - `scheduler.schedules/read`：查询任务与历史（缺失返回 `403 SCHEDULE_ACCESS_REQUIRED`）；
  - `scheduler.schedules/manage`（`risk: 'high'`）：启停、手动触发、重试与修改保留配置（缺失返回 `403 SCHEDULE_MANAGE_REQUIRED`）。
- **定制页面与路由**：可通过 `routeComponentOverrides` 覆盖 `@nocobase/app-plugin-scheduler:schedules`，或运行 `pnpm nocobase plugin eject scheduler --list` 弹出前端页 `schedules` 及全部 9 个服务端路由单元（见 [插件弹出与源码覆盖](../../plugins/delivery/source-customization.md)）。

### HTTP 管理接口与错误码

所有接口均返回 `Cache-Control: private, no-store`，所有写接口均接入审计日志：

| 操作 | 接口（`operationId`） | 所需权限 |
| --- | --- | --- |
| 任务列表与概览 | `GET /api/scheduler/schedules`（`schedulerListSchedules`） | `read` |
| 任务详情与近 3 次计划 | `GET /api/scheduler/schedules/:scheduleId`（`schedulerGetSchedule`） | `read` |
| 单任务执行历史（游标分页） | `GET /api/scheduler/schedules/:scheduleId/occurrences`（`schedulerListOccurrences`） | `read` |
| 全应用执行历史 | `GET /api/scheduler/occurrences`（`schedulerListAllOccurrences`） | `read` |
| 启用 / 停用任务 | `POST /api/scheduler/schedules/:scheduleId/enable`、`.../disable`（`schedulerEnableSchedule` / `schedulerDisableSchedule`） | `manage` |
| 立即手动触发 | `POST /api/scheduler/schedules/:scheduleId/run`（`schedulerRunSchedule`） | `manage` |
| 重试失败或中断记录 | `POST /api/scheduler/occurrences/:occurrenceId/retry`（`schedulerRetryOccurrence`） | `manage` |
| 更新保留策略配置 | `PATCH /api/scheduler/config`（`schedulerUpdateConfig`） | `manage` |

常见领域错误码：`400 SCHEDULE_INACTIVE` / `INVALID_SETTINGS`、`403 SCHEDULE_OPERATION_DISABLED`、`404 SCHEDULE_NOT_FOUND` / `OCCURRENCE_NOT_FOUND`、`409 SCHEDULE_ALREADY_RUNNING` / `OCCURRENCE_NOT_RETRYABLE` / `CONFIG_REVISION_CONFLICT`、`503 SCHEDULER_UNAVAILABLE`。

### 集群就绪探针

需要检查调度后端连通性时，可从 `@nocobase/app-plugin-scheduler/server` 解析 `schedulerReadinessToken` 并调用 `await readiness.probe()`（3 秒超时），返回 `{ status: 'reachable' | 'unreachable' | 'unverified', evidence, configuration, adapter, multiInstance, checkedAt }`。

## 验证、测试与旧接口迁移说明

- **功能验证**：用 `createTestJobExecutorService()` + `triggerNow()` 测试业务逻辑，并在完整应用集成测试中验证：① 带 `meta.visibility: 'business'` 的任务出现在 `GET /api/scheduler/schedules`；② 停用后计划触发被跳过且 `pausable: false` 返回 `403 SCHEDULE_OPERATION_DISABLED`；③ `overlap: 'skip'` 在并发触发时返回 `409 SCHEDULE_ALREADY_RUNNING` 或记为跳过；④ 失败摘要中的敏感字段已被替换为 `'[redacted]'`。
- **旧版废弃项**：`@nocobase/app-plugin-scheduler/server/tokens` 中的 `schedulerServiceToken`、`registerTarget()`、`defineSchedule()` 以及 CLI 入口 `pnpm nocobase scheduler sync`（已标记 `deprecatedEntries: ["cli"]` 且为空操作）均已废弃；新代码一律改用 `jobExecutorServiceToken.getScheduleExecutor(scope).addJob({ ..., meta })`。
