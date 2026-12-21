---
title: 日志与调试
metaDescription: 配置 @nocobase/logging 结构化日志（logging.level、APP_LOG_LEVEL、子 logger、请求日志与脱敏），掌握 pnpm dev 本地调试模式（局域网调试与 403 INVALID_ORIGIN 排查、PROXY_TARGET_URL 代理、NOCOBASE_STRICT_STARTUP）、CLI 诊断命令及安全停止进程规范。
---

NocoBase 3 应用使用基于 Pino 的 `@nocobase/logging` 输出结构化 JSON Lines 文件日志与可读终端日志，配合 `pnpm dev` 的多模式热重载能力以及离线诊断 CLI 命令，覆盖日常排错与发布前检查。

## 使用 `@nocobase/logging` 输出结构化日志

### 解析 Logger 与派生子 Logger

在服务端代码中从 `@nocobase/app-server/logging` 解析 `loggingToken`，通过 `getLogger(source)` 获取具名来源 logger（写入日志的 `logger` 字段；省略参数时默认来源为 `'system'`），并用 `.child(...)` 绑定单次请求或任务上下文：

```ts
import { loggingToken } from '@nocobase/app-server/logging';
import { getRequestId } from '@nocobase/app-server/router';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrdersProvider extends ServiceProvider {
  public readonly name = 'app/orders';

  public override async boot(): Promise<void> {
    const logging = this.app.container.resolve(loggingToken);
    const ordersLog = logging.getLogger('orders');

    ordersLog.info({ worker: 'orders' }, 'Orders provider initialized');

    // 在请求处理器或后台任务中派生携带关联 ID 的子 logger：
    // const reqLog = ordersLog.child({ requestId: getRequestId(context), orderId });
    // reqLog.info({ total }, 'Order approved');
  }
}
```

### 配置日志级别、文件轮转、控制台输出与分源路由

应用默认日志配置位于 `server/config/logging.ts`，可在 `config.yml` 中调整或通过环境变量覆盖：

```yaml
logging:
  level: info
  file:
    enabled: true
    name: app
    retentionDays: 7
    maxFileSizeMB: 10
    maxTotalSizeMB: 500
  console:
    enabled: true
    pretty: false
    color: false
  loggers:
    request:
      file:
        name: request
    scheduler:
      level: debug
      file:
        name: scheduler
```

关键行为说明：

- **日志级别与热生效**：内置级别包括 `fatal`、`error`、`warn`、`info`、`debug`、`trace`、`silent`（默认 `info`），可通过 `APP_LOG_LEVEL=debug` 覆盖。`server/config/logging.ts` 中 `logging.level` 支持在线热更新（`apply: { '*': 'restart', level: 'live' }`），文件和控制台输出变更则需要重启生效。
- **持久化 JSON Lines 文件**：应用始终将结构化日志写入 `storage/logs/`，按 UTC 日期和 `maxFileSizeMB` 自动切片轮转，单条记录上限 `32 KiB`，并在整个日志目录内统一执行 `retentionDays` 与 `maxTotalSizeMB` 清理。默认模板将 `request` 来源路由到 `request.<UTC日期>.<序号>.log`，其余来源写入 `app.<UTC日期>.<序号>.log`。
- **控制台输出**：默认开启，开发环境默认 `console.pretty: true`，生产环境默认 `false`（纯 JSON）。终端配色优先级依次为 `console.color`、`FORCE_COLOR` 和 `NO_COLOR`。
- **托管约束与废弃配置项**：托管运行的应用服从宿主平台的日志级别、目录和输出策略（自定义 transport 不能绕过宿主策略）。不要再使用已废弃的 `logging.default`、顶层 `logging.pretty` 和 `logging.file.maxSizeMB`，请分别改用 `getLogger(name)`、`console.pretty` 和 `file.maxTotalSizeMB`。

配置分层与生效规则见[配置管理与密钥管理](configuration-and-secrets.md)及[配置参考](../../reference/configuration.md)。

### HTTP 请求日志与敏感字段脱敏

`requestLoggingMiddleware` 会记录 `/api` 与 `/api/*`（跳过 `/api/healthz`）的请求到 `request` logger，并附加与响应头 `x-request-id` 一致的 `requestId`：

- **请求开始与输入请求头**：记录在 `DEBUG` 级别（配置加载与 AI 注册诊断也在 `DEBUG` 级别）。排查请求头或启动加载细节时，将 `APP_LOG_LEVEL=debug` 或 `logging.level: debug` 打开即可。
- **请求完成摘要**：`2xx`/`3xx` 记录为 `INFO`，`4xx` 记录为 `WARN`，`5xx` 或未捕获异常记录为 `ERROR`。状态码 `>= 400` 的失败记录即使在 `INFO` 级别下也会附带白名单请求头（如 `x-role`、`x-locale`、`x-timezone`、`user-agent`、仅保留 origin 的 `referer`）和安全查询参数。
- **内置脱敏**：`@nocobase/logging` 默认将常见敏感字段替换为 `[REDACTED]`（包括 `password`、`password_confirmation`、`token`、`accessToken`、`refreshToken`、`apiKey`、`secret`、`authorization`、`Authorization`、`cookie`、`Cookie` 及其 `*.<字段>`、`headers.*`、`req.headers.*` 路径），并对序列化后的 `err` 对象及敏感查询、路径参数做自动清理。切勿主动打印凭据；如业务引入新的敏感字段，可追加到 `logging.redact` 中。

## 本地调试模式

### 全栈监听模式（`pnpm dev`）

常规开发下，`pnpm dev` 同时启动 Hono 服务端（默认 `APP_SERVER_PORT=13000`）和 Vite（默认从 `5173` 起步），并由 Hono 代理 Vite。访问应用时请始终使用终端打印的 `Local:` 完整地址（包含 `APP_BASE_PATH`，默认 `/main`），不要直接访问 Vite 端口或写死默认端口（端口被占用时会自动顺延）。

开发期重启与热更新机制如下：

- **修改 `.env` / `.env.local`**：停止旧进程并重启整套开发服务（命令行显式环境变量优先级更高）。
- **修改 `config.yml`**：仅重启本地服务端。
- **变更 `package.json` 或 lockfile**：等待文件写入静默数秒后再触发一次服务端重启，避免在 `node_modules` 半安装状态下反复重启。
- **平滑重启代理**：后端在私有回环端口重启期间，公共入口端口会保持监听并将新连接挂起最多 `30` 秒，前端 HMR 不受影响（已发往旧后端的在途请求和 WebSocket 不会重放）。
- **单应用实例锁**：同一应用目录默认只允许运行一个 `pnpm dev`，防止重复实例争抢数据库迁移锁；确需多开时设置 `NOCOBASE_DEV_ALLOW_MULTIPLE=true`。
- **监听回退与日志精简**：当系统文件监听配额耗尽时会自动回退到轮询模式（也可显式设置 `CHOKIDAR_USEPOLLING=true`）。保持 `dist/` 被 Vite 监听排除。`pnpm dev` 默认设置 `APP_SERVER_START_LOG=false`，避免重复打印监听地址。

### 局域网调试与 `403 INVALID_ORIGIN` 排查

`pnpm dev` 默认仅绑定 `127.0.0.1`。若要在受信任的局域网中从其他设备联调，需同时放开两个监听地址并设置受信任的浏览器源：

```bash
APP_VITE_DEV_HOST=0.0.0.0 \
APP_SERVER_HOST=0.0.0.0 \
APP_PUBLIC_ORIGIN=http://192.168.1.20:13000 \
pnpm dev
```

将 `192.168.1.20` 与 `13000` 替换为本机局域网 IP 及终端输出的 `Local:` 端口，并确保访问设备也能连通 Vite 端口以使用 HMR。

遇到登录或写请求返回 **`403 INVALID_ORIGIN`** 时，按以下三步排查：

1. 检查 `app.publicOrigin`（或 `APP_PUBLIC_ORIGIN`）：必须与浏览器地址栏中的 `协议://主机:端口` 完全一致，且**不能包含基础路径**（例如填 `http://192.168.1.20:13000`，不要填 `http://192.168.1.20:13000/main`）。
2. 检查 `.env` 或 `.env.local` 中是否残留了旧的 `APP_PUBLIC_ORIGIN`，环境变量会覆盖 `config.yml`。
3. 用携带真实浏览器 `Origin` 请求头的登录 `POST` 请求验证（仅访问 `GET` 页面或 `/api/healthz` 不会暴露源校验失败）。应修正源配置，切勿关闭源校验。

### 远程后端代理模式（`PROXY_TARGET_URL`）

只需本地调试前端代码并直连已运行的远程后端时，无需启动本地服务端和数据库：

```bash
PROXY_TARGET_URL=https://backend.example.com/main pnpm dev
```

- `PROXY_TARGET_URL` 须包含远程应用的实际挂载路径且不带 `/api`。本地 `APP_BASE_PATH` 可以与远程路径不同（例如 `APP_BASE_PATH=/local PROXY_TARGET_URL=http://127.0.0.1:13000/crm pnpm dev`）。
- 此模式下跳过本地 Hono 服务，由 Vite 直接作为入口（使用 `APP_SERVER_PORT`，默认 `5173`），代理 API 与 WebSocket 请求，并将同源 HTTP 和 WebSocket 的 `Origin`、`Referer` 映射为目标站点源。
- 若需局域网访问该纯前端代理，只需设置 `APP_VITE_DEV_HOST=0.0.0.0`。注意该模式下的全部读写请求都会直接作用于远程环境数据与权限。

### 严格启动模式（`NOCOBASE_STRICT_STARTUP=true`）

定位启动期致命错误或做确定性调试时，运行 `NOCOBASE_STRICT_STARTUP=true pnpm dev`。该模式会关闭 `.env` 与 `config.yml` 自动重启，同时关闭 30 秒重启连接代理，让启动异常第一时间暴露退出。

## 诊断 CLI 命令

在应用根目录运行下列命令，无需启动完整服务或翻找内部实现即可核查关键状态：

| 命令 | 诊断内容 |
| --- | --- |
| `pnpm nocobase config get <path> --explain` | 逐层展示代码默认值、部署配置、配置存储、环境变量及最终生效值（自动脱敏密钥） |
| `pnpm nocobase config manifest --section logging` | 查看指定配置段已声明的字段路径、类型与合法枚举值 |
| `pnpm nocobase commands --json` | 输出内置命令、应用 `app` 命令和插件命令的机器可读清单（含参数、标志与 dev-only 标记） |
| `pnpm nocobase openapi check` | 使用临时 SQLite 离线启动应用，校验路由声明、Schema、`cliRoute` 分组以及 Agent `runToken` / `'x-agent-read-opt-out'` 标记（`--all` 检查插件与框架路由，`--verbose` 输出详细日志） |
| `pnpm nocobase authorization check` | 静态扫描页面、动作、资源权限绑定、翻译键与授权声明的一致性，无需启动服务 |
| `pnpm nocobase plugin inspect <plugin> --json` | 只读检查插件安装状态、依赖字段、Client/Server/CLI 注册顺序及已同步的 Skills |

常用排错组合：

```bash
pnpm nocobase config get logging.level app.publicOrigin --explain
pnpm nocobase plugin inspect agents --json
pnpm nocobase openapi check --verbose
pnpm nocobase authorization check
```

更多测试与命令说明见[测试与检查](testing-and-checks.md)和[CLI 参考](../../reference/cli.md)。

## 安全停止开发进程

- **前台运行**：在启动 `pnpm dev` 的终端中按 `Ctrl+C`。
- **后台运行**：在启动时记录精确 PID，停止时只向该 PID 发送 `SIGTERM`。若仅掌握监听端口，应先确认监听进程 PID 及其工作目录确属当前项目后再发送 `SIGTERM`；无法确认归属时保持进程运行。
- **禁止按名称或模式批量查杀**：严禁使用 `pkill -f`、`pgrep | kill`、`killall` 等模糊匹配杀进程方式。开发机与 Runner 宿主上可能同时运行着其他任务的开发服务与代理进程，强制杀进程还会打断优雅退出（`APP_SHUTDOWN_TIMEOUT_MS`）导致数据库迁移锁残留。
