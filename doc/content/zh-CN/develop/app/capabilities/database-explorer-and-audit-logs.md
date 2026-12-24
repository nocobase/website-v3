---
title: 数据库浏览与审计日志
metaDescription: 在 NocoBase 3 应用中集成 @nocobase/app-plugin-database-explorer 只读结构浏览，以及基于 @nocobase/audit 和企业版 @nocobase/app-plugin-audit 的业务审计日志。
---

NocoBase 3 为应用开发与系统运维提供两项核心检查与追踪能力：

- **`@nocobase/app-plugin-database-explorer`**（社区版）：提供只读 HTTP 接口与类型化客户端，用于检查应用配置的数据库连接、逻辑 Collection、字段定义与物理表结构。
- **`@nocobase/audit`** 与 **`@nocobase/app-plugin-audit`**（**企业版**）：记录业务操作的操作人、时间、受影响记录以及成功、失败或被拒绝的结果。基于本地 JSON Lines 文件的输出（`driver: file`）来自默认模板已内置的 `@nocobase/audit`；数据库持久化存储（`driver: database`）、**系统设置 › 审计日志** 管理页面、保留策略与 Excel 导出由企业版商业插件 `@nocobase/app-plugin-audit` 提供。

关于管理员在 **系统设置 › 数据与文件 › 数据库** 和 **系统设置 › 审计日志** 中的操作指南，请参阅[数据库](../../../manual/foundation/database.md)和[审计日志](../../../manual/foundation/audit-logs.md)。

## 数据库浏览（`@nocobase/app-plugin-database-explorer`）

### 注册与保护只读结构接口

在 Authentication 与 Authorization 之后注册 `@nocobase/app-plugin-database-explorer/server` 和 `@nocobase/app-plugin-database-explorer/client`。插件仅提供 API 与客户端工具，不自带路由页面（默认模板已在应用中提供数据库浏览页）。

页面与全部四个接口共享 `DATABASE_EXPLORER_ACCESS`（`page:database-explorer/access`）。系统管理员默认持有 `page:*/access`；为其他角色开放时授予 `{ resource: { type: 'page', id: 'database-explorer' }, actions: [{ action: 'access' }] }` 即可。

| 查询内容 | 接口（`Cache-Control: private, no-store`） |
| --- | --- |
| 已配置数据库连接 | `GET /api/databaseExplorer/connections` |
| 分页 Collection 列表（`pageSize` 1 至 500、不透明 `pageToken`、可选 `refresh=true`） | `GET /api/databaseExplorer/connections/:connection/collections` |
| 逻辑 Collection 定义、字段与解析警告 | `GET /api/databaseExplorer/connections/:connection/collections/:collection` |
| 物理列、索引、键与约束 | `GET /api/databaseExplorer/connections/:connection/collections/:collection/physicalSchema` |

应用页面使用 `@nocobase/app-plugin-database-explorer/client` 导出的 `DatabaseExplorerClient`（`allCollections()` 自动翻页并在触达遍历上限时返回 `truncated`）；服务端可直接使用 `@nocobase/app-plugin-database-explorer/server` 导出的 `listConnections`、`listCollections`、`readCollection`、`readPhysicalCollection` 与 `DATABASE_EXPLORER_PAGE`。四个接口均可通过 `pnpm nocobase plugin eject database-explorer --list` 弹出定制（见[插件弹出与源码覆盖](plugin-eject.md)）。

### 安全与只读边界

- 连接摘要采用严格白名单（仅含名称、方言与管理模式），绝不返回密码、用户名、主机、端口、套接字路径、SQLite 文件路径或 TLS 凭据，切勿放宽该白名单。
- 插件不提供任何写入接口，表结构修改应始终通过[迁移与种子数据](../database/migrations-and-seeds.md)完成。在托管连接上首次读取 Collection 时，数据库框架可能初始化内部 `__nocobase_collection_metadata` 元数据表，不会改动业务表与业务行。

## 审计日志（`@nocobase/audit` 与企业版 `@nocobase/app-plugin-audit`）

### 使用 `describeAudit` 记录业务操作

在服务端业务路由中接入 `@nocobase/audit` 的 `describeAudit(...)`，并保留原有的认证、授权与输入校验中间件（见[HTTP 路由与 API](../server/routes-and-apis.md)）：

```ts
import { describeAudit } from '@nocobase/audit';

const auditProductUpdate = describeAudit({
  action: 'products.update',
  resource: 'products',
  operationName: {
    ns: 'my-app',
    key: 'audit.products.update',
    defaultValue: 'Update a product',
  },
  target: (context) => ({
    collection: 'products',
    key: context.req.param('id'),
  }),
  captureBody: false,
});

router.patch('/products/:id', auditProductUpdate, ...productUpdateHandlers);
```

- `target` 应仅返回受影响表名与记录主键（不返回整条业务记录）；新建场景中主键在写入后才生成时使用 `resolveTargets`。
- 使用 `describeAudit(false)` 显式排除无需重复审计的路由（例如动态配置写入接口，配置存储本身会写不含明文值的审计记录）。
- `operationName` 的翻译键需同时添加到 `client/locales/`（列表与详情页展示）和 `server/locales/`（服务端导出 Excel），`ns` 填写应用的 `package.json` `name`（插件路由填写插件包名）。

### 在 `config.yml` 中配置多目标与脱敏规则

`audit.transports` 支持同时输出到多个目标：

```yaml
audit:
  enabled: true
  autoDetect: false
  captureBody: false
  retentionDays: 180
  transports:
    history:
      driver: database
    localFile:
      driver: file
      options:
        path: audit/events.jsonl
        maxFileSizeMB: 50
        retentionDays: 180
  redact:
    fields: [identityNumber, appSecret]
    paths:
      - payload.profile.mobile
      - data.payload.profile.mobile
```

- **`driver: database`**（企业版 `@nocobase/app-plugin-audit`）：写入应用默认数据库以支持界面查询、筛选和 Excel（`.xlsx`）导出。单个应用只配置一个数据库目标以避免重复入库。日志保留天数由 `audit.retentionDays`（`AUDIT_RETENTION_DAYS` 或动态配置）控制，不再读取旧 `auditSettings` 表。
- **`driver: file`**（`@nocobase/audit` 内置，无需商业插件）：按 UTC 日期与文件体积轮转 JSON Lines 归档，独立配置 `maxFileSizeMB`（默认 `50`）与 `retentionDays`（默认 `180`）；多实例部署需使用独立输出目录或前缀。
- **敏感数据脱敏**：捕获请求体与响应体时，内置规则会将密码、令牌替换为 `******`。仅对确实需要正文的路由开启 `captureBody: true`（需先移除全局 `captureBody: false`），并可叠加路由级 `redact: { fields, paths }` 与应用级 `audit.redact`。

![审计详情中已对敏感字段做脱敏处理同时保留普通业务字段](https://static-docs.nocobase.com/v3/core/audit-logs/redacted-detail.png)

### 权限、导出与弹出定制（企业版 `@nocobase/app-plugin-audit`）

确认具备企业版授权后，安装注册 `@nocobase/app-plugin-audit/client` 与 `@nocobase/app-plugin-audit/server` 并执行迁移，即可启用 **系统设置 › 审计日志**：

![审计日志列表展示筛选条件、受影响对象与操作结果](https://static-docs.nocobase.com/v3/core/audit-logs/list.png)

![审计日志详情展示操作者、受影响记录、结果与请求 ID](https://static-docs.nocobase.com/v3/core/audit-logs/detail.png)

- **权限控制**：页面权限为 `pageAccess('settings.auditLogs')`，操作权限为 `actionAccess('audit.logs', 'read' | 'manage' | 'export')`。其中 `manage`（保留期配置）为仅限人工会话（`humanOnly`），拒绝 API 密钥，保存保留期必须携带非空配置 `revision`。导出文件仅限发起人下载（链接 24 小时有效，Excel 不含请求和响应正文）。
- **弹出页面与接口**：运行 `pnpm nocobase plugin eject audit --list` 可弹出 `auditLogs`、`auditLogsList`、`auditLogDetail`、`auditLogsSettings`、`auditExportDownload` 及 8 个 `/api/audit*` 路由单元，基于 `@nocobase/app-plugin-audit/client/page-kit` 与 `@nocobase/app-plugin-audit/server/route-kit` 定制（扩展筛选 Schema 时使用 `safeExtend()` 保留日期范围校验）。

## 使用场景与 Coding Agent 提示词

### 示例：接入商品操作审计脱敏并校验只读数据库浏览

```text
1. 检查 @nocobase/app-plugin-database-explorer 已注册在 Authentication 与
   Authorization 之后，确认使用 DatabaseExplorerClient 的页面复用
   DATABASE_EXPLORER_ACCESS、正确处理 pageToken 与 truncated 标记，且不暴露
   连接凭据或任何写入操作。
2. 使用 @nocobase/audit 的 describeAudit 为商品创建、修改、删除路由补齐审计声明
   （创建路由使用 resolveTargets，敏感字段配置脱敏），并在 client/locales/ 与
   server/locales/ 中补齐多语言 operationName。在 config.yml 中配置
   audit.transports（若已授权注册企业版 @nocobase/app-plugin-audit 则启用
   driver: database，并按需叠加 driver: file），非必要不开启 captureBody。
请验证普通用户访问两项能力返回 403、脱敏详情生效以及多语言操作名切换一致。
```

## 开发约束与验证

- **严守数据库浏览的只读与脱敏原则**：分别测试无权限（`403 DATABASE_EXPLORER_FORBIDDEN`）、连接不可用（`503`）、表不存在（`404`）和跨页翻页。
- **避免重复审计与记录敏感凭据**：不要记录普通查询或密码/密钥原文，测试成功、失败和被拒绝三类结果均能按预期记录。
- **区分文件审计与企业版数据库审计**：明确当前应用仅使用内置 `@nocobase/audit` 文件输出还是完整企业版 `@nocobase/app-plugin-audit`；若有弹出单元，执行 `pnpm nocobase plugin eject --check` 确认注册一致。

相关文档：[数据库引擎](../../framework/database-engine.md)、[迁移与种子数据](../database/migrations-and-seeds.md)、[HTTP 路由与 API](../server/routes-and-apis.md)、[动态配置、外观与多语言](config-appearance-and-i18n.md)、[管理插件](plugin-management.md)、[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)、[测试与验收检查](../engineering/testing-and-checks.md)。
