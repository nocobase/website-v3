---
title: 审计日志
metaDescription: "在 NocoBase 3 服务端通过社区版 @nocobase/audit（describeAudit、脱敏截断、背压保护、JSONL 文件传输与自定义驱动）和企业版 @nocobase/app-plugin-audit（数据库存储、risk: high 管理权限、作用域 API 密钥与私有磁盘异步 Excel 导出）记录与治理业务审计日志。"
---

NocoBase 3 的业务审计日志记录关键写操作与敏感管理动作的操作人、时间、受影响目标记录以及成功（`success`）、失败（`failure`）或被拒绝（`denied`）的结果。

管理员在 **系统设置 › 审计日志** 中查询记录、调整保留期与下载导出文件的操作指南，见 [审计日志](../../../manual/foundation/audit-logs.md)。

## 社区版与企业版能力分工

| 包名 | 版本与策略 | 核心能力 |
| --- | --- | --- |
| `@nocobase/audit`（`.`、`./runtime`、`./locales`） | 社区版（默认 `server/app.ts` 装配 `AuditProvider`，`server/config/index.ts` 注册 `defineAuditConfig()`） | `describeAudit`、`auditRecordKey`、`auditServiceToken`、内置 `file` JSON Lines 轮转归档、两级脱敏截断、背压保护与自定义传输驱动扩展 |
| `@nocobase/app-plugin-audit` | **企业版**（`edition: "enterprise"`，`pluginPolicy: "do-not-preinstall"`） | 数据库存储驱动（`driver: 'database'`）、`auditStoreToken` / `auditExportsToken`、8 个可弹出管理与查询接口、每日保留期清理调度、私有磁盘异步 Excel 导出与 `audit.storage` 集群检查 |

注意：`@nocobase/audit` 是独立核心库，不存在 `@nocobase/app-server/audit` 子路径。

## 记录业务审计事件（@nocobase/audit）

### 使用 describeAudit 声明路由审计与目标解析

在自定义 HTTP 路由上挂载 `describeAudit()` 中间件即可记录结构化 `AuditEvent`。`describeAudit` 既接受静态配置对象，也支持动态函数 `(ctx) => AuditRouteOptions`：

```ts
import { Hono } from 'hono';
import { auditRecordKey, describeAudit } from '@nocobase/audit';
import { defineApiRoutes } from '@nocobase/app-server/router';

export default defineApiRoutes(() =>
  new Hono().post(
    '/orders/:id/refund',
    describeAudit({
      resource: 'orders',
      action: 'refund',
      operationName: 'Refund order',
      operationNameI18n: { ns: 'orders', key: 'audit.refundOrder' },
      resolveTargets: (c, result) => [
        {
          collection: 'orders',
          key: auditRecordKey(c.req.param('id') ?? result.body?.data?.id),
        },
      ],
      captureBody: false,
    }),
    async (c) => {
      // 执行退款业务逻辑
      return c.json({ data: { id: c.req.param('id'), status: 'refunded' } });
    },
  ),
);
```

- 新增类路由（创建前尚无记录 ID）可通过 `resolveTargets(c, result)` 从响应结果中提取目标主键。
- 多语言操作名通过 `operationNameI18n: { ns, key }` 声明，并在 `server/locales/` 与 `client/locales/` 中维护对应译文。
- 客户端真实 IP 解析遵循应用统一信任代理配置：`auth.advanced.ipAddress.trustedProxies` 与 `auth.advanced.ipAddress.ipAddressHeaders`。

### 自动审计范围、认证失败标记与幂等重放跳过

除了显式使用 `describeAudit()` 声明的路由，框架还会自动处理以下场景：

- **自动覆盖范围**：由 Repository 自动生成的变更接口（`createOne`、`updateOne`、`deleteOne`，默认 `captureBody: false`）以及动态配置存储写入都会自动记入审计事件；普通只读查询不产生审计噪声。
- **幂等重放跳过**：当请求命中幂等缓存返回 `Idempotency-Replayed: true` 时，审计中间件会自动跳过重复记录，避免一次业务动作出现多条审计日志。
- **认证尝试专用标记**：登录或凭证校验路由可传入 `authenticationAttempt: true`。认证失败时结果记为 `outcome: 'failure'`（而非 `'denied'`），同时强制省略操作人身份细节与请求/响应快照，防止在审计记录中泄露口令或枚举信息。

### 脱敏规则、载荷截断与背压上限

审计通道内置严格的安全脱敏与稳定性护栏，防止审计写入拖慢主业务或泄露凭据：

- **内置字符串清洗与自定义规则**：自动擦除 `Bearer` / `Basic` 令牌、JWT、URL 中的用户名密码、查询串、片段与 Webhook 令牌，并支持在配置中追加 `audit.redact` 规则。
- **JSON 正文捕获边界**：仅当请求/响应为 JSON 内容类型且显式开启 `captureBody: true` 时才捕获快照；原始读取上限 `256 KiB`、快照上限 `16 KiB`、读取超时 `1` 秒、最大嵌套深度 `32` 层，超出时自动截断并标记 `$auditTruncated: true`。非必要场景请保持 `captureBody: false`。
- **目标与角色上限**：单条事件最多记录 `64` 个 `targets` 与 `256` 个 `roles`。
- **异步投递背压**：每个传输目标单次写入超时 `1` 秒、最大待写队列长度为 `64` 条；若下游存储阻塞导致队列溢出，超额事件会被丢弃并按每 `60` 秒节流输出告警日志，确保主业务接口不被审计存储拖垮。

### 配置文件传输与自定义传输驱动

社区版内置 `file` 传输驱动，在 `config/config.yaml` 中可叠加多个目标：

```yaml
audit:
  retentionDays: 180 # 全局默认 180 天（合法范围 7..3650，文件传输在启动时读取）
  transports:
    - name: localArchive
      driver: file
      options:
        path: storage/audit/audit.jsonl
        maxFileSizeMB: 50
        retentionDays: 180
```

- **文件轮转与权限**：`file` 驱动按 UTC 日期与 `maxFileSizeMB`（默认 `50`）轮转，文件命名为 `<stem>.<YYYY-MM-DD>.<000000>.jsonl`，目录权限 `0o700`、文件权限 `0o600`。相对路径必须位于 `storage/` 目录内，禁止越出应用存储根路径。
- **自定义驱动与操作人解析**：从 `@nocobase/audit` 解析 `auditServiceToken`，通过 `registerDriver(driver)` 接入外部 SIEM / 对象存储，或通过 `registerActorResolver(resolver)` 扩展自定义调用方身份解析。

## 企业版数据库审计与导出（@nocobase/app-plugin-audit）

### 启用 database 驱动、保留期与定时清理

需要在线检索、筛选、动态调整保留期以及 Excel 导出时，启用企业版商业插件 **`@nocobase/app-plugin-audit`**（`edition: "enterprise"`，`pluginPolicy: "do-not-preinstall"`）。

在 `server/plugins.ts` 中注册插件，并在 `config/config.yaml` 中添加 `driver: database`（可与 `driver: file` 并行双写）：

```ts
// server/plugins.ts
import auditPlugin from '@nocobase/app-plugin-audit/server';

export default [
  // ...其他插件
  auditPlugin,
];
```

```yaml
audit:
  retentionDays: 180
  transports:
    - name: primaryDb
      driver: database
    - name: localArchive
      driver: file
      options:
        path: storage/audit/audit.jsonl
```

- **`database` 驱动禁止传入 `options`**：如果给 `driver: database` 配置了任何 `options` 字段，启动时会直接报错拒绝。
- **每日定时清理**：插件注册 UTC `0 3 * * *` 周期调度任务，自动清理超过保留期的数据库审计行与过期导出文件。
- **服务令牌**：`@nocobase/app-plugin-audit/server/tokens` 导出 `auditStoreToken` 与 `auditExportsToken` 供内部扩展或弹出路由使用。

### 管理接口、risk: high 权限与作用域 API 密钥

插件注册页面权限 `pageAccess('settings.auditLogs')` 以及设置面资源 `audit.logs`（`surface: 'settings'`）下的三个动作：`read`、`export`（`risk: 'sensitive'`）与 **`manage`（`risk: 'high'`）**。

全部 8 个服务端接口均可通过 `pnpm nocobase plugin eject audit` 弹出定制，统一返回 `Cache-Control: private, no-store`，并使用 `authenticationToken.required({ scopedKeys: true })`：

| 权限动作 | 接口 | 说明 |
| --- | --- | --- |
| `audit.logs/read` | `GET /api/audit/logs`、`GET /api/audit/logs/:id`、`GET /api/audit/filterOptions` | 分页窗口受限于 `page × pageSize <= 10_000`（`AUDIT_LIST_WINDOW`），`pageSize` 范围 `1..100`（默认 `20`） |
| `audit.logs/manage`（`risk: 'high'`） | `GET /api/audit/settings`、`PATCH /api/audit/settings` | 两个接口均要求 `manage` 权限且启用 `credentialRouteSecurity`；`PATCH` 支持修改 `retentionDays` 或传 `restore: true` 恢复默认，必须携带当前 `revision`（版本冲突返回 `409 CONFIG_REVISION_CONFLICT`） |
| `audit.logs/export`（`risk: 'sensitive'`） | `POST /api/audit/exports`、`GET /api/audit/exports/:id/meta`、`GET /api/audit/exports/:id` | 发起异步导出任务、检查就绪状态与下载文件 |

> **API 密钥与 Agent 权限边界**：运行期 `audit.logs/manage` 标记为 `risk: 'high'`（并非 `humanOnly`）。显式勾选了 `audit.logs/manage` 的作用域 API 密钥及「与我相同」个人密钥均可调用设置接口；跟随调用方权限的 Agent 默认排除所有 `risk: 'high'` 动作。

### 私有磁盘异步 Excel 导出与集群就绪检查

- **异步导出流程**：`POST /api/audit/exports` 受限流保护，提交后立即返回 HTTP `202` 并交由 [后台任务](jobs.md) 异步生成 `.xlsx` 文件（导出内容**不包含**原始请求/响应快照），完成后通过站内收件箱通知发起人。导出文件有效期 `24` 小时，且仅发起者本人可查询元信息与下载。
- **强制私有磁盘**：导出目标必须是 `@nocobase/drive` 中未配置公开 `url` 的**私有磁盘**；在多实例集群中应指向共享对象存储（S3 / OSS），插件内置的 `audit.storage` 集群就绪检查会在检测到多实例使用本地磁盘时发出告警。

## 验证与测试

验证审计能力时，建议围绕以下四点编写测试：

1. 验证成功、失败（`5xx` / 业务抛错）与被拒绝（`403`）三类请求均正确记录对应 `outcome`，且带 `Idempotency-Replayed: true` 的重放请求不产生重复审计。
2. 验证未授权用户访问审计查询、设置与导出接口均返回 `403`，且 `PATCH /api/audit/settings` 在 `revision` 过期时返回 `409 CONFIG_REVISION_CONFLICT`。
3. 核验自定义 `redact` 与内置清洗生效，确认密钥、Authorization 令牌与 `authenticationAttempt` 请求体均未落盘。
4. 若弹出过企业版审计单元，执行 `pnpm nocobase plugin eject --check` 确认覆盖注册一致。
