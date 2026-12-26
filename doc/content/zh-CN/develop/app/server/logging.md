---
title: 日志
metaDescription: "在 NocoBase 3 服务端使用 @nocobase/logging 与 loggingToken 输出结构化日志，配置级别热更新、文件轮转与权限约束，并理解 HTTP 请求日志记录范围与 Pino + sanitizeLog 两层脱敏机制。"
---

NocoBase 3 服务端基于 Pino 封装 `@nocobase/logging`，由 `@nocobase/app-server/logging` 的 `LoggingProvider` 装配为容器单例 `loggingToken`，统一负责结构化 JSON Lines 文件日志、终端输出、HTTP 请求日志与敏感信息脱敏。

## 核心架构与默认配置

### 解析 loggingToken 与派生子 Logger

在服务提供者、路由处理器或后台任务中从 `@nocobase/app-server/logging` 解析 `loggingToken`，通过 `getLogger(source)` 获取具名来源 logger（写入日志的 `logger` 字段；省略参数时默认来源为 `'system'`），并用 `.child(...)` 绑定请求或业务关联上下文：

```ts
import { loggingToken } from '@nocobase/app-server/logging';
import { getRequestId } from '@nocobase/app-server/router';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrdersProvider extends ServiceProvider {
  public readonly name = 'app/orders';

  public override async boot(): Promise<void> {
    const logging = this.app.container.resolve(loggingToken);
    const ordersLog = logging.getLogger('orders');

    ordersLog.info({ stage: 'boot' }, 'Orders provider initialized');

    // 在请求处理器或后台任务中派生携带关联 ID 的子 logger：
    // const reqLog = ordersLog.child({ requestId: getRequestId(c), orderId });
    // reqLog.info({ amountCents }, 'Order paid');
  }
}
```

`LoggingProvider` 启动时会自动为所有日志注入基础绑定（`service: 'app'`、`appId: app.appName` 及宿主策略绑定），并将 `logging.getLogger('config')` 挂载到应用配置存储上，在 `shutdown()` 时自动 flush 并关闭文件流。

### 配置级别、文件轮转、控制台输出与热更新

默认模板在 `server/config/logging.ts` 中通过 `defineAppConfig` 声明日志配置与校验规则：

```yaml
logging:
  level: info
  console:
    enabled: true
    pretty: true # 默认在 NODE_ENV !== 'production' 时为 true
  file:
    enabled: true
    name: app
    retentionDays: 7
    maxFileSizeMB: 10
    maxTotalSizeMB: 500
  loggers:
    request:
      file:
        name: request
```

关键配置行为如下：

- **环境变量与热更新**：环境变量 `APP_LOG_LEVEL` 映射到 `logging.level`。配置声明了 `apply: { '*': 'restart', level: 'live' }` 与 `liveMode: 'subscribe'`——在线修改 `logging.level` 会通过订阅机制**立即生效**（若处于托管多应用环境且宿主锁定了 `runtimeLogging.level`，则忽略在线修改）；修改 `console.*`、`file.*` 等其余可写项需重启生效。
- **合法日志级别**：接受内置 `loggerLevels`（`fatal`、`error`、`warn`、`info`、`debug`、`trace`、`silent`）以及在 `logging.customLevels` 中声明的自定义级别。
- **文件开关与路径**：在独立部署应用中，`logging.file.enabled` 默认 `true` 且允许在配置中设为 `false` 关闭文件写入，也可自定义 `file.directory`（仅托管多应用的 `runtimeLogging` 会强制锁定目录为 `storage/logs` 并由宿主策略决定开关）。
- **分源路由与 CLI 流隔离**：通过 `logging.loggers.<source>` 可为特定来源（如默认已拆分的 `request`）指定独立文件名前缀或级别。在 CLI 命令执行场景下，`console.stream` 会自动切到 `stderr`，保证 `--json` 命令的标准输出不被日志污染。
- **Pretty 控制台精简**：终端启用 `console.pretty: true` 时，`logger === 'request'` 的 `INFO` 日志会隐藏 `req`、`res`、`requestId` 详细对象以保持可读性；这些字段仍完整保存在 JSON Lines 文件日志中，且在 `DEBUG`、`WARN`、`ERROR` 级别下会照常打印到控制台。

### 文件权限、体积上限与长行截断

`@nocobase/logging` 内置了日志目录安全与防撑爆机制：

- **文件命名与权限**：日志文件默认写入 `storage/logs/`，按 UTC 日期与 6 位序号命名，格式为 `<name>.<YYYY-MM-DD>.<000000>.log`。创建目录权限为 `0o700`、文件权限为 `0o600`，并**拒绝符号链接目录**以防越权写入。
- **整数与上限校验**：`file.retentionDays`、`file.maxFileSizeMB` 与 `file.maxTotalSizeMB` 必须为正安全整数，且强制满足 `maxFileSizeMB <= maxTotalSizeMB`。
- **超长日志行压缩**：单条序列化后超过 `32 KiB` 的日志会被自动压缩截断并标记 `truncated: true`，同时保留关键关联字段（如 `requestId`、`logger`、`appId`、`workflowId` 等），避免大对象日志击穿磁盘配额。

## HTTP 请求日志与两层脱敏

### requestLoggingMiddleware 记录范围与白名单

`@nocobase/app-server/logging` 导出 `requestLoggingMiddleware` 与 `requestLogger(options)`，在请求生命周期中记录结构化访问日志：

- **记录范围**：跳过非 `/api` 路径以及健康检查 `/api/healthz`。
- **安全路径与调用方识别**：日志记录路由匹配模式 `safePath`（绝不直接写入可能含密钥参数的原始 URL），并附带调用方提示 `caller`（`runner`、`agentRun`、`cli`、`mcp`、`apiKey`、`browser` 或 `anonymous`）、`res.status`、`res.contentLength` 与 `durationMs`。
- **受控参数与请求头白名单**：
  - `req.params` 在校验失败时自动脱敏；`req.query` 仅保留通过安全白名单的键（最多 20 个键、单值不超过 100 字符，放行分页、短值与 ID 规则，未通过白名单的参数直接丢弃）。
  - 仅在 `DEBUG` 请求开始日志及状态码 `>= 400` 的完成日志中记录请求头白名单：`x-role`、`x-hostname`、`x-timezone`、`x-locale`、`x-authenticator`、`x-data-source`、`x-request-source`、`referer`（仅保留 origin）与 `user-agent`。

### Pino 默认脱敏与不可关闭的 sanitizeLog

服务端日志采用**两层独立脱敏**，即使业务误把凭据写入错误对象或嵌套上下文也能拦截：

1. **第一层：Pino `defaultRedactPaths`**
   - 顶层及一层嵌套通配 `*.<field>` 仅覆盖 7 个字段：`password`、`password_confirmation`、`token`、`accessToken`、`refreshToken`、`apiKey`、`secret`。
   - 请求头使用**精确路径**脱敏，并非通配 `headers.*`：`headers.authorization`、`headers.Authorization`、`headers.cookie`、`headers.Cookie`、`req.headers.authorization`、`req.headers.Authorization`、`req.headers.cookie`、`req.headers.Cookie`。
2. **第二层：不可关闭的 `sanitizeLog()`**
   - 在异常 `err` 序列化器与 `serializeJournalEntry()` 写入每条文件/控制台日志前强制执行。
   - 自动清洗匹配密钥正则的键名、PEM 私钥块、`Bearer` / `Basic` 令牌、URL 中的用户名密码，以及常见凭据前缀（`sk-`、`ghp_`、`github_pat_`、`glpat-`、`xox*-`、`npm_`、`fg*_`）。
   - 即使在配置中显式设置 `logging.redact: false`，也仅关闭第一层 Pino `redact`，**第二层 `sanitizeLog()` 始终生效且无法关闭**。

## 程序化控制、自定义 Transport 与验证测试

`Logging` 实例还提供程序化控制与诊断辅助：

- `logging.setLevel(level, loggerName?)`：在运行时动态调整全局或指定来源 logger 的级别。
- `logging.flush()` / `logging.close()`：冲刷缓冲并关闭底层输出流。
- `@nocobase/logging` 还导出 `createDiagnosticLogger()`（轻量诊断日志）与 `readJournal()`（基于游标读取日志文件，游标 5 分钟有效，单次读取预算 256 KiB）。
- **自定义 Pino `transport` 注意事项**：配置 `logging.transport` 后，框架会忽略 `logging.file` 与 `logging.console` 并在 `stderr` 打印告警；在托管多应用 `runtimeLogging` 环境下，自定义 `transport` 会被宿主直接剥离。

单元测试中使用 `createSilentLoggingConfig()` 或临时目录配合 `createLogging()`，即可验证子 logger 字段绑定、动态调级与两层脱敏行为：

```ts
import { describe, expect, it } from 'vitest';
import { sanitizeLog } from '@nocobase/logging';

describe('log sanitization', () => {
  it('scrubs bearer tokens and secret prefixes unconditionally', () => {
    const sanitized = sanitizeLog({
      headers: { authorization: 'Bearer secret-token-123' },
      note: 'leaked key sk-live-abcdef123456',
    });

    const text = JSON.stringify(sanitized);
    expect(text).not.toContain('secret-token-123');
    expect(text).not.toContain('sk-live-abcdef123456');
  });
});
```
