---
title: 定时任务
metaDescription: "在 NocoBase 3 服务端通过 @nocobase/app-plugin-scheduler 将 @nocobase/jobs 定时任务接入后台管理界面：meta 自动发现、重型任务转交 JobExecutor、在线配置保留策略、分布式租约防重入、摘要脱敏、HTTP 管理接口与集群就绪探针。"
---

[后台任务](jobs.md) 的 `ScheduleExecutor` 负责让代码声明的定时任务「按时间跑起来」，而默认预装启用的 `@nocobase/app-plugin-scheduler` 负责把选定的任务「管起来」——自动同步到后台管理页、记录每次执行历史、通过分布式租约防止多实例重入，并提供启停与手动触发控制，而不是另一套独立调度引擎。

> [!TIP]
> 管理员在后台界面查看任务、启停或手动运行的操作指南，见 [定时任务](../../../manual/foundation/schedules.md)；定时规则基础选项（`cron`、`every`、`tz`、`triggerNow`）与一次性后台任务写法，见 [后台任务](jobs.md)。

## 把定时任务接入管理界面

### 通过 meta 自动发现可见任务

应用或任意插件只需照常通过 `@nocobase/app-server/jobs` 的 `jobExecutorServiceToken` 注册定时任务，并在 `meta.visibility` 中声明 `'business'` 或 `'system'`，`@nocobase/app-plugin-scheduler` 就会自动将其同步到 **系统设置 › 自动化 › 定时任务**（`/settings/automation/schedules`）并记录运行历史：

```ts
// server/providers/daily-summary.ts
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
    this.schedule = jobs.getScheduleExecutor('@my-app/reports');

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

声明 `meta` 时需了解三条默认行为：

- **可见性与频率边界**：`meta.visibility` 默认为 `'internal'`（不入管理页，也不记录执行历史）；设为 `'business'` 或 `'system'` 才会纳入管理。间隔小于 60 秒的高频轮询不建议暴露为可见任务，以免历史记录表膨胀（注册时会打印告警日志）。
- **操作开关默认关闭**：`meta.pausable` 与 `meta.manualTrigger` 默认均为 `false`，未显式开启时，启停或手动运行接口返回 `403 SCHEDULE_OPERATION_DISABLED`。若代码后续把 `pausable` 从 `true` 改回 `false`，下次启动同步会自动将任务强制恢复为启用状态。
- **执行摘要返回**：`execute` 可选返回一个普通对象（如 `{ processedOrders: processed }`），插件会自动脱敏后写入执行记录并在界面展示。

### 推荐模式：重型任务转交 JobExecutor

定时处理函数运行在数据库租约心跳周期内，不适合长时间独占执行或做重型分片计算。推荐由定时任务只负责「校验条件 → 投递一次性后台任务 → 返回投递回执摘要」，将实际长耗时工作交给 [后台任务](jobs.md#一次性后台任务)：

```ts
// 在同一 Provider 的 boot() 中获取业务任务执行器
const reportJobs = jobs.getJobExecutor('@my-app/reports');

await this.schedule.addJob({
  name: 'dispatch-daily-export',
  options: { cron: '0 3 * * *', tz: 'UTC' },
  payload: {},
  meta: {
    visibility: 'business',
    title: { key: 'schedules.dailyExport.title', ns: APP_NS },
    overlap: 'skip',
    pausable: true,
    manualTrigger: true,
  },
  execute: async (context) => {
    const receipt = await reportJobs.addJob(
      new ExportOrdersJob({ reportId: `daily-${context.jobId}`, branch: 'all' }),
    );
    return { queuedJobId: receipt.jobId };
  },
});
```

## 配置、页面权限与定制

### server/config/scheduler.ts 与环境变量

默认模板已在 `server/config/scheduler.ts` 中调用 `defineSchedulerConfig()`（来自 `@nocobase/app-plugin-scheduler/server`）。其中两个保留策略项支持在线热生效，另外两个部署项需重启生效：

| 配置键 | 环境变量 | 默认值与范围 | 生效方式与说明 |
| --- | --- | --- | --- |
| `scheduler.retentionDays` | `SCHEDULER_RETENTION_DAYS` | `90`（整数 `1..3650`） | 在线热生效（`read-on-use`），下次清理时生效 |
| `scheduler.maxOccurrencesPerSchedule` | `SCHEDULER_MAX_OCCURRENCES_PER_SCHEDULE` | `1000`（整数 `100..50000`） | 在线热生效（`read-on-use`），下次清理时生效 |
| `scheduler.jobs` | `SCHEDULER_JOBS` | 未设置（跟随 `jobs.default`） | 需重启，界面只读；仅控制插件自身维护任务（`prune-occurrences`）选用的后端，传入 `jobs.backends` 不存在的名称会阻断启动 |
| `scheduler.autoPrune` | `SCHEDULER_AUTO_PRUNE` | `true` | 需重启，界面只读；控制启动期是否归档未注册 `scope` 的遗留任务 |

通过界面 **配置** 页签或 `PATCH /api/scheduler/config` 修改 `retentionDays`、`maxOccurrencesPerSchedule`（或传入 `restore: true` 恢复默认）时，必须携带从 `GET /api/scheduler/schedules` 的 `settings.revision` 读取的修订号；并发冲突返回 `409 CONFIG_REVISION_CONFLICT`。

### 管理页面、权限边界与源码定制

客户端插件自动注册 **系统设置 › 自动化 › 定时任务**（`/settings/automation/schedules`，路由 ID `@nocobase/app-plugin-scheduler:schedules`），包含 **任务**、**执行记录** 与 **配置** 三个页签：

- **页面权限**：`page:settings.schedules/access`（`pageAccess('settings.schedules')`）。
- **API 操作权限（彼此独立，先于参数校验执行）**：
  - `scheduler.schedules/read`：查询任务列表与执行历史（缺失返回 `403 SCHEDULE_ACCESS_REQUIRED`）；
  - `scheduler.schedules/manage`（`risk: 'high'`）：启停、手动触发、重试与修改保留配置（缺失返回 `403 SCHEDULE_MANAGE_REQUIRED`）。
- **定制页面与路由**：可通过 `routeComponentOverrides` 替换 `@nocobase/app-plugin-scheduler:schedules`，或运行 `pnpm nocobase plugin eject scheduler --list` 弹出前端页 `schedules` 及全部 9 个服务端路由单元（见 [开放源码定制](../../plugins/delivery/source-customization.md)）。

## 进阶：分布式治理与运维保障

### 跨实例租约防重入与次数上限

- **60 秒租约 + 20 秒心跳**：对 `overlap: 'skip'`（默认）的任务，触发时先通过条件原子更新抢占 `schedule_definitions.activeLeaseToken`（同时校验 `enabled = true`），运行期间每 20 秒续期。若已有实例正在执行或任务已暂停，直接跳过并发出 `ScheduleSkipped`；若持租约节点崩溃超过 60 秒未续期，下一实例接管并将上次运行标记为 `interrupted`（`reason: 'lease-expired'`），过期实例后续迟到的状态写入会被条件租约令牌拦截。
- **并发与重试语义**：`overlap: 'allow'` 改为记录级租约允许并发执行；后端 `attempts > 1` 触发重试时复用同一 `jobId` 并按 `attempt` 递增更新记录。分布式租约不能替代业务幂等，请结合 `context.jobId` 做幂等防护。
- **`limit` 计算**：仅有计划触发（`trigger: 'scheduled'`）消耗 `options.limit`，管理员手动触发不计入剩余次数。

### 自动同步、归档与滚动升级注意

`SchedulerProvider` 在启动阶段将治理器挂载到框架内部调度服务，自动维护 `schedule_definitions` 与 `schedule_occurrences` 两张表：

- **Fail-Closed 安全保护**：治理器读写 `schedule_definitions` 前会重试 3 次；若数据库不可达，抛出 `SchedulerUnavailableError`，既不写入也不执行可见任务，避免误将管理员已暂停的任务重新开启。
- **自动归档状态**：同一 `scope` 下曾经可见的任务在代码中去掉 `meta.visibility` 后，会被归档为 `definition_hidden`（底层规则仍照常运行）；从代码中彻底删除的任务会被归档为 `definition_removed` 并自动移除后端持久化规则。
- **滚动升级务必关闭 `autoPrune`**：`scheduler.autoPrune` 默认 `true`，启动就绪后会归档未加载插件遗留的 `scope`（`plugin_removed`）并打开 `{ consume: false }` 执行器清理孤立规则。**多版本灰度或异构节点部署期间，务必设置 `SCHEDULER_AUTO_PRUNE=false`**，防止旧节点或子集节点误归档其他节点的任务；待全集群升级一致后再重新开启。

### 摘要脱敏与每日自动清理

- **自动脱敏与大小截断**：失败 `reason` 会折叠为单行、清理 `Bearer` / `Basic` / `password=` / `token:` 及 URL 凭据并截断至 **255 字符**；`execute` 返回的 `resultSummary` 会递归屏蔽含 `password` / `passwd` / `secret` / `token` / `key` / `authorization` / `cookie` 语义词的字段为 `'[redacted]'`（最大深度 8、数组上限 100 项、JSON UTF-8 上限 **16,384 字节**，超限替换为 `{ truncated: true, bytes, limit }`）。
- **每日自动清理**：插件内置系统任务 `prune-occurrences`（每日 UTC `04:00` 执行），自动关闭租约已过期的遗留 `running` 记录与超过 24 小时未开始的 `pending` 手动任务（`never-started`），删除早于 `retentionDays` 的已完成记录，并按 `maxOccurrencesPerSchedule` 裁剪单任务超量历史（保留窗口内的 `failed` 与 `interrupted` 记录会被优先保留）。

## 参考：HTTP 管理接口与集群就绪探针

所有管理接口均返回 `Cache-Control: private, no-store`，所有写接口均接入审计日志：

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

- **常见领域错误码**：`400 SCHEDULE_INACTIVE` / `INVALID_SETTINGS`、`403 SCHEDULE_OPERATION_DISABLED`、`404 SCHEDULE_NOT_FOUND` / `OCCURRENCE_NOT_FOUND`、`409 SCHEDULE_ALREADY_RUNNING` / `OCCURRENCE_NOT_RETRYABLE` / `CONFIG_REVISION_CONFLICT`、`503 SCHEDULER_UNAVAILABLE`。
- **集群就绪探针**：需要检查调度后端连通性时，可从 `@nocobase/app-plugin-scheduler/server` 解析 `schedulerReadinessToken` 并调用 `await readiness.probe()`（3 秒超时），返回 `{ status: 'reachable' | 'unreachable' | 'unverified', evidence, configuration, adapter, multiInstance, checkedAt }`。

> [!NOTE]
> **旧版接口迁移提示**：早期版本中 `@nocobase/app-plugin-scheduler/server/tokens` 的 `schedulerServiceToken`、`registerTarget()`、`defineSchedule()` 以及 `pnpm nocobase scheduler sync` 均已废弃。新代码请统一通过 `jobExecutorServiceToken.getScheduleExecutor(scope).addJob({ ..., meta })` 注册定时任务。

## 相关文档

- [后台任务](jobs.md)：一次性任务（`JobExecutor`）、`ScheduleExecutor` 规则选项、工作线程、Redis 后端与单元测试
- [定时任务](../../../manual/foundation/schedules.md)：管理员在后台界面查看、启停与手动运行定时任务的操作指南
- [开放源码定制](../../plugins/delivery/source-customization.md)：弹出定时任务管理页面与服务端路由进行源码定制
- [服务 Token 索引](../../reference/service-tokens.md)：核心与插件服务 Token 导入路径速查
- [测试](../testing.md)：隔离测试环境与应用集成测试组织方式
