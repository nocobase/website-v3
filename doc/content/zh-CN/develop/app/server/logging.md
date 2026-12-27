---
title: 日志
metaDescription: "由浅入深在 NocoBase 3 服务端使用 @nocobase/logging 与 loggingToken：获取具名 Logger 与子日志、关联 requestId、理解两层敏感信息脱敏、在线热调 logging.level，以及 config.yml 文件轮转与自定义 Pino transport。"
---

NocoBase 3 服务端基于 Pino 封装了 `@nocobase/logging`，由 `LoggingProvider` 装配为容器单例 `loggingToken`，统一负责结构化 JSON Lines 文件日志、终端输出、HTTP 访问日志与敏感字段脱敏。

默认模板已在 `server/app.ts` 注册 `LoggingProvider` 与 `requestLoggingMiddleware`，并在 `server/config/logging.ts` 预置了滚动文件与控制台输出——**开发阶段无需额外配置，直接解析 `loggingToken` 即可记录结构化日志**。

> [!TIP]
> 本文面向研发与运维排障使用的**应用运行日志**。用于安全合规、操作人追责与数据变更留痕的业务记录，请使用 [审计日志](audit-logs.md)；自定义配置分区与热更新机制见 [配置](configuration.md)。

## 快速上手：记录结构化日志并关联请求

### 1. 获取具名 Logger 与派生子日志

调用 `logging.getLogger(source)` 获取并缓存具名 Pino `Logger`（自动写入 `logger: source`，省略参数默认为 `'system'`）。遵循 Pino 约定：**结构化字段对象在前，简短静态文案在后**，异常对象统一放在 `err` 键下以便自动提取堆栈与脱敏：

```ts
// server/services/pay-order.ts
import type { Logger } from '@nocobase/logging';

export async function payOrder(
  ordersLog: Logger,
  orderId: string,
  amountCents: number,
  requestId?: string,
): Promise<{ orderId: string; status: 'paid' }> {
  // 针对单次业务操作派生子日志，避免在每条日志中重复传参
  const log = ordersLog.child({
    orderId,
    ...(requestId ? { requestId } : {}),
  });

  log.info({ amountCents }, 'Processing order payment');

  try {
    // 执行扣款与订单状态更新
    log.info({ status: 'paid' }, 'Order payment completed');
    return { orderId, status: 'paid' };
  } catch (err) {
    log.error({ err, amountCents }, 'Order payment failed');
    throw err;
  }
}
```

### 2. 在 HTTP 路由中透传 `requestId`

框架不会把 `Logger` 实例挂到 Hono 的 `c.var` 上。在自定义路由中，从容器解析 `loggingToken` 获取具名 `Logger`，并用 `@nocobase/app-server/router` 导出的 `getRequestId(c)` 取出当前请求 ID，即可把业务日志与框架自动记录的 HTTP 访问日志串联起来：

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
import { loggingToken } from '@nocobase/app-server/logging';
import { defineApiRoutes, getRequestId } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { payOrder } from '../services/pay-order.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const ordersLog = app.container.resolve(loggingToken).getLogger('orders');
  const router = new Hono();

  router.post('/orders/:id/pay', async (c) => {
    const requestId = getRequestId(c);
    const orderId = c.req.param('id');
    const { amountCents } = await c.req.json<{ amountCents: number }>();

    const result = await payOrder(ordersLog, orderId, amountCents, requestId);
    return c.json({ data: result });
  });

  return router;
});
```

生产接口的认证、授权与参数校验完整写法见 [路由](routes.md)；在 `ServiceProvider` 中通过构造函数注入 `Logger` 见 [服务与容器](services-and-container.md)。

## 核心机制与安全边界

### 日志级别与单行体积上限

内置级别按严重度从高到低为 `fatal`、`error`、`warn`、`info`（默认）、`debug`、`trace` 与 `silent`（关闭），支持通过 `logging.customLevels` 扩展自定义级别。

- **不要把动态值拼进消息字符串**：ID、状态与耗时应放进结构化字段对象，方便检索与聚合；基础字段（`time`、`level`、`logger`、`service`、`appId`）由框架自动注入。
- **单行 `32 KiB` 超长保护**：内置文件与终端输出在序列化超过 `32 KiB` 的单条记录时会自动压缩并标记 `truncated: true`（仅保留核心元信息、精简错误堆栈与关键关联字段）。切勿把整段请求体或大数组直接打进日志。

### 自动 HTTP 访问日志与 `requestId`

框架会在 `/api` 路由器自动挂载 `requestIdMiddleware()`，默认模板同时在 `server/app.ts` 的根路由器上注册了 `requestLoggingMiddleware`（仅记录 `/api` 与 `/api/*`）：

- **`requestId` 透传**：若请求头携带合法 `x-request-id` 则沿用，否则自动生成 UUID；该值同时写入访问日志、回显到 `x-request-id` 响应头并附带在 `ApiError` 错误体的 `error.requestId` 中。
- **按状态码分级记录**：自动记录 `/api` 与 `/api/*` 请求（跳过非 API 路径与 `/api/healthz`，来源名 `'request'`）：请求开始记 `debug`，`< 400` 记 `info`，`400..499` 记 `warn`，`>= 500` 或抛异常记 `error`。
- **路径与参数保护**：`req.path` 仅记录 Hono 路由模板（如 `/api/orders/:id`），不记录可能含令牌的原始 URL；路由与查询参数经白名单与敏感名校验，不合规的 `req.params` 替换为 `'[REDACTED]'`，`req.query` 直接丢弃；仅在 `debug` 或 `>= 400` 时记录受控请求头白名单。

### 两层自动敏感信息脱敏

服务端日志默认启用两层独立脱敏，避免误打凭据造成泄漏：

1. **第一层：Pino `redact`**（内置 26 条默认路径）：覆盖顶层及一层嵌套的 `password`、`password_confirmation`、`token`、`accessToken`、`refreshToken`、`apiKey`、`secret`，以及顶层和请求头中的 `authorization` / `cookie`（大小写均覆盖）。配置自定义 `redact` 时会自动与内置路径合并，不会覆盖默认规则。
2. **第二层：内置输出与 `err` 序列化器的强制脱敏（`sanitizeLog()`）**：在内置文件 / 终端写入及错误序列化边界强制执行，即便配置 `logging.redact: false` 仍保持生效。它会递归清理敏感键名（同时放行 `inputTokens`、`maxTokens`、`tokensUsed` 等用量统计键）、PEM 私钥、`Bearer` / `Basic` 令牌、URL 凭据与常见 API Token 前缀。

> [!WARNING]
> 若配置了自定义 Pino `transport`，日志不再经过内置文件 / 终端输出链路（仅保留第一层 Pino `redact` 与 `err` 序列化器脱敏）。使用自定义 `transport` 时切勿设置 `logging.redact: false`，并确保下游日志收集链路做好脱敏。

## 生产配置与在线调优

### `config.yml` 配置与默认模板差异

默认模板的 `server/config/logging.ts` 已预设 `level: 'info'`、开启滚动文件日志（`storage/logs`，前缀 `app`，保留 7 天，单文件 10 MB，总容量 500 MB），并将 `request` 访问日志拆到独立文件前缀；其中 `console.pretty` 在代码中默认按 `NODE_ENV !== 'production'` 自动切换。

> [!NOTE]
> 模板自带的 `config.example.yml` 面向生产部署，显式写了 `console.pretty: false`。本地开发若直接复制它为 `config.yml`，控制台也会输出 JSON 行；把 `console.pretty` 改为 `true` 或删去该项即可恢复易读格式。

生产环境按需在 `config.yml` 中覆盖配置或为高频模块拆分独立日志文件：

```yaml
# config.yml 生产覆盖示例
logging:
  level: info
  console:
    enabled: true
    pretty: false
  file:
    enabled: true
    name: app
    retentionDays: 14
    maxFileSizeMB: 20
    maxTotalSizeMB: 1000
  loggers:
    request:
      file:
        name: request
    orders:
      level: info
      file:
        name: orders
```

| 配置项 | 默认值 | 生效方式 | 说明 |
| --- | --- | --- | --- |
| `level` | `'info'` | 在线热生效（`live`） | 映射自环境变量 `APP_LOG_LEVEL` |
| `console.enabled` / `pretty` | `true` / 开发环境 `true` | 需重启 | `pretty: true` 时 `request` 的 `INFO` 日志自动精简详情（文件日志仍完整） |
| `console.color` | 自动（`FORCE_COLOR` > `NO_COLOR` > `isTTY`） | 需重启 | 仅在 `console.pretty: true` 时生效 |
| `file.enabled` | `true` | 需重启 | 全局设为 `false` 后，子来源的 `loggers.<source>.file.enabled: true` 无法重新开启 |
| `file.directory` / `name` | `storage/logs` / `'app'` | 需重启 | 托管多应用环境目录锁定为 `storage/logs`；`name` 仅允许 `[a-zA-Z0-9_-]+` |
| `file.retentionDays` | `7` | 需重启 | 历史文件保留天数（正整数） |
| `file.maxFileSizeMB` / `maxTotalSizeMB` | `10` / `500` | 需重启 | 单文件上限与目录总容量上限（前者须 `<=` 后者） |
| `loggers.<source>` | 默认仅拆分 `request` | 需重启 | 按来源名覆盖 `level`、`enabled`、`base`、`redact` 与 `file`（子来源 `file` 仅支持 `enabled`、`name`、`directory`，支持多来源共享同一 `file.name`） |

- **CLI 输出隔离**：通过应用 CLI 运行命令时，终端日志自动切到 `stderr`，避免污染 `--json` 标准输出。
- **已废弃字段**：旧版 `logging.default`、`logging.pretty` 与 `logging.file.maxSizeMB` 已废弃并会输出告警，请分别改用 `getLogger(name)`、`logging.console.pretty` 与 `logging.file.maxTotalSizeMB`。

### 在线临时调整日志级别

仅 `logging.level` 支持在线热更新（修改后立即作用于已创建与后续创建的启用状态 Logger），线上排查时可直接通过配置 CLI 临时开启 `debug`（命令说明见 [CLI 命令参考](../../reference/cli.md)）：

```bash
# 查看当前生效来源，确认是否被 APP_LOG_LEVEL 或托管宿主策略遮蔽
pnpm nocobase config get logging.level --explain --json

# 临时调高为 debug（立即生效，无需重启）
pnpm nocobase config set logging.level=debug --target store

# 排查完成后撤销覆盖，恢复基线级别
pnpm nocobase config unset logging.level --target store
```

若环境变量设置了 `APP_LOG_LEVEL` 或托管多应用宿主下发了日志策略，运行时存储中的修改会被更高优先级来源遮蔽。

## 进阶：文件轮转、自定义 Transport 与程序化控制

### 内置文件轮转与程序化控制

- **内置滚动归档**：文件按 `<name>.<YYYY-MM-DD>.<000000>.log` 命名，重启自动续写当日最新文件，写入前校验体积防超限截断，并异步按修改时间清理超出 `retentionDays` 或 `maxTotalSizeMB` 的旧文件（始终保留当前活跃文件）。
- **程序化调级与单元测试**：运行时可通过 `logging.setLevel(level, loggerName?)` 动态调级（应用停机时 `LoggingProvider.shutdown()` 自动冲刷并关闭文件流）；单元测试可直接用 `@nocobase/logging` 导出的 `createSilentLoggingConfig()` 保持测试输出安静（见 [测试](../testing.md)）。

### 自定义 Pino transport

如需将日志转发至 OpenTelemetry、Loki 等外部收集目标，可在 `logging.transport` 或 `logging.loggers.<source>.transport` 中配置标准 Pino transport（`destination` / `file` 支持 `{logger}` 占位符）：

```yaml
# config.yml 自定义 Pino transport 示例（仅独立部署生效）
logging:
  level: info
  transport:
    target: pino/file
    options:
      destination: ./storage/logs/{logger}.jsonl
      mkdir: true
```

使用自定义 `transport` 时注意三条限制：

- 会接管并忽略当前 Logger 的内置 `file` 与 `console` 输出；
- 底层流必须可关闭（实现 `end()` 与 `once()`）；
- **托管多应用环境下会被宿主策略自动剥离**，统一回落到内置输出。

## 相关文档

- [审计日志](audit-logs.md)：业务写操作合规留痕、脱敏截断与企业版数据库审计
- [配置](configuration.md)：配置文件优先级、环境变量映射与在线热更新
- [配置项参考](../../reference/configuration.md)：`logging` 及全量配置段索引
- [路由](routes.md)：`getRequestId`、`ApiError` 与自定义业务接口写法
- [服务与容器](services-and-container.md)：业务服务注入 `Logger` 与 `ServiceProvider` 生命周期
- [服务 Token 索引](../../reference/service-tokens.md)：`loggingToken` 及核心服务 Token 导入路径
- [测试](../testing.md)：隔离测试环境与服务端单测组织方式
