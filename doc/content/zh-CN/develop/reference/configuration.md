---
title: 配置项参考
metaDescription: 查阅 NocoBase 3 默认模板全部内置配置分区、config.* 存储与锁定参数、client.* 外观键、环境变量映射、各运行端能力矩阵及 CONFIG_* 错误与告警码字典。
---

本页为 NocoBase 3 默认模板（`@nocobase/app-template-default`）配置系统的速查参考，汇总全部内置配置分区、外观键、环境变量、各运行端能力边界以及错误与告警码。查看已安装应用的实时完整元数据，可运行 `pnpm nocobase config manifest --json` 与 `pnpm nocobase config variables --json`。

| 你的目标 | 阅读文档 |
| --- | --- |
| 部署时填写 `config.yml`、环境变量与轮换密钥 | [使用手册 › 应用配置](../../manual/operations/configuration.md) |
| 在服务端声明、读取与开放运行时热更新配置 | [服务端 › 配置](../app/server/configuration.md) |
| 在客户端声明 `client/config/` 默认值与双通道读取配置 | [客户端 › 配置](../app/client/configuration.md) |
| 在插件中自带双端零模板配置、动态变体与升级迁移 | [开发插件 › 配置扩展](../plugins/extensions/configuration.md) |
| 在企业版门户中声明配置边界与卸载保留规则 | [开发门户 › 配置扩展](../portal/extensions/configuration.md) |
| 理解五层合并、对账引擎与多实例同步原理 | [框架机制 › 配置加载机制](../framework/configuration-loading.md) |
| 速查默认模板 29 个内置配置分区与错误码 | **配置项参考（本页）** |

## 运行时配置存储与锁定（`config.*`）

`config` 分区由运行时通过 `defineConfigStoreSettings` 自动注册（`bootstrap: true`，始终只读），无需在 `server/config/index.ts` 中重复声明。当注册了 `@nocobase/app-plugin-config` 且存在默认数据库连接时，默认启用 `database` 存储，否则降级为 `none`。

| 路径 | 默认值 | 环境变量 | 说明 |
| --- | --- | --- | --- |
| `config.store.type` | `database` | `APP_CONFIG_STORE` | 存储驱动类型：`database`、其他已注册外部驱动名或 `none`（切换不删除旧库记录） |
| `config.locked` | `[]` | — | 运维锁定的点分路径或通配模式数组；命中路径在页面与 `store` 写入中均只读 |
| `config.notifier.adapter` | `inProcess` | — | 实例间变更通知适配器名（`inProcess` 仅单进程；集群需注册共享适配器） |
| `config.sync.pollIntervalMs` | `30000` | `APP_CONFIG_SYNC_POLL_MS` | 轮询存储修订号的兜底间隔（毫秒，`0` 表示关闭） |
| `config.node.id` | 自动生成 | `APP_CONFIG_NODE_ID` | `configNodes` 与 `config status` 中显示的实例唯一标识（1–100 位 `[\w.:-]`） |

## 默认模板内置配置分区

默认模板 `server/config/index.ts` 注册了以下 28 个分区（加上运行时自动注册的 `config` 共 29 个分区）：

| 分区 | 引导（`bootstrap`） | 运行时可写范围 | 用途说明 |
| --- | --- | --- | --- |
| `config` | 是 | 无 | 运行时配置存储、路径锁定、通知适配器与多实例同步 |
| `server` | 是 | 无 | HTTP 监听 `host`（`127.0.0.1`）、`port`（`13000`）与 `startLog`（`true`） |
| `database` | 是 | 无 | `default`（`main`）与 `connections.<name>` 方言、凭据、连接池及 `schemaManagement`（`managed` / `external`） |
| `secrets` | 是 | 无 | `keys`（版本化主密钥 `version:key`，首位为当前密钥），用于 AES-256-GCM 加密与模块密钥派生 |
| `snowflake` | 是 | 无 | 53 位安全整数 Snowflake ID 的 `workerId`（`0` 至 `31`）与 `epoch` |
| `app` | 否 | 无 | `publicOrigin`（对外源地址，不含挂载路径）、`sampleData`（示例数据开关）、`testData` |
| `api` | 否 | 可写（`restart`） | 全局 `/api` 的 `bodyLimit`、`timeout` 与 `rateLimit`（`max`、`window`），默认关闭 |
| `apiKeys` | 否 | 可写（`live`） | `allowSameAsMe`、`personalMaxDays`、`personalDefaultDays`、`idleDisableDays` |
| `auth` | 否 | 部分可写 | 认证密钥、`emailAndPassword.disableSignUp`、`passwordReset.*`、动态认证器 `authenticators.*` |
| `authorization` | 否 | 无 | 权限集（`rootSet`、`defaultSet`）与数据规则插件配置 |
| `session` | 否 | 无 | 会话密钥、Cookie 选项与会话后端（`memory`、`fs`、`redis`、`null`） |
| `users` | 否 | 无 | `initialAdmin`（`username`、`email`、`password`），仅用户表为空时生效 |
| `client` | 否 | 全部可写（`live`） | 嵌入页面的应用外观、导航入口与侧栏布局配置（详见下节） |
| `i18n` | 否 | `defaultLocale`（`live`） | 应用默认语言（默认 `en-US`）与支持语言列表 |
| `spa` | 否 | 无 | `viteDevUrl`（开发期 Vite 代理地址，设为 `false` 或 `0` 直接提供构建产物） |
| `logging` | 否 | `level`（`live`）；控制台与文件项（`restart`） | 日志级别、控制台格式化与文件轮换（`retentionDays`、`maxFileSizeMB`、`maxTotalSizeMB`） |
| `audit` | 否 | `retentionDays`（`live`） | 审计日志传输驱动、脱敏策略与企业版数据库审计保留天数 |
| `drive` | 否 | `default`（`live`）；`disks.*`（动态条目，`live`；`local` 受保护，仅 `maxFileSizeMb` 可改） | 文件存储磁盘（`fs`、`s3`、`oss` 及插件提供的类型）与默认磁盘选择 |
| `caching` | 否 | 无 | 缓存命名空间默认提供者（内存或企业版 Redis） |
| `concurrency` | 否 | `default`（`live`） | 并发锁默认后端（本地 `mutex` 或企业版 Redis） |
| `queue` | 否 | 无 | 消息队列后端（`inMemory` 或企业版 Redis）与通道配置 |
| `jobs` | 否 | 无 | 后台任务执行后端（`memory` 或企业版 Redis）与并发参数 |
| `scheduler` | 否 | 保留策略（`live`）；`jobs` / `autoPrune`（`restart`） | 定时任务历史保留策略、自动清理与执行开关 |
| `messageBroker` | 否 | 无 | 消息代理后端、逻辑绑定、Outbox / Inbox 轮询与企业版 RabbitMQ 连接 |
| `realtime` | 否 | 无 | WebSocket 实时通信后端、连接限额、心跳与企业版 Redis 广播 |
| `mailers` | 否 | 动态条目（`live`） | 共享发信服务（`default` 与各命名发信器，供通知与认证找回密码共用） |
| `notification` | 否 | `channels.*`（动态条目，`live`） | 通知渠道（邮件、短信、Webhook、企业微信、飞书/钉钉及专业版扩展渠道） |
| `push` | 否 | 无 | Web Push 浏览器推送 VAPID 密钥与主题配置 |
| `agents` | 否 | 部分可写 | 应用内 Agent 运行限制、会话策略、MCP 服务与 CLI 暴露策略 |

> [!NOTE]
> 可选预装插件（例如 `@nocobase/app-plugin-mail` 的 `mail` 分区）在通过 `pnpm nocobase plugin register` 启用后，由插件自带的 `config` 声明自动注册生效，宿主仅在需要定制默认值或规则时才需新建 `server/config/<name>.ts`。数据库多连接与方言细节见 [数据库连接与方言](../app/database/connections-and-dialects.md)。

## 外观与导航配置（`client.*`）

`client.*` 定义于 `server/config/client.ts`，随页面 HTML 注入浏览器，全部叶子均支持运行时 `live` 修改，并与 `i18n.defaultLocale` 一同在 **系统设置 › 外观**（`/settings/appearance`，对应 `/api/config/appearance`）中管理。详见[外观配置](../../manual/foundation/appearance.md)。

| 配置键 | 允许取值 / 格式 | 说明 |
| --- | --- | --- |
| `client.app.title` | 非空字符串 | 浏览器标签页与界面显示的应用名称 |
| `client.app.logo` | 图片路径 / URL 或 `{ light, dark, mark, markDark }` | 品牌 Logo 变体；支持根相对路径（`/assets/...`）、HTTP(S) URL 或在线上传资产（`/api/config/appearance/assets/<name>`） |
| `client.app.favicon` | 根相对路径、HTTP(S) URL 或内联图片 | 浏览器标签页图标 |
| `client.app.watermark` | 图片路径 / URL 或 `''`（关闭），兼容 `true` / `false` | 页面背景水印；未设置时显示默认水印 |
| `client.app.defaultColorScheme` | `light`、`dark`、`system` | 未保存个人偏好时的默认配色模式 |
| `client.app.defaultTheme` | `client/theme/theme-presets.ts` 中的预设 ID（如 `default`、`compact`） | 未保存个人偏好时的默认主题预设 |
| `client.systemSettings.entry` | `sidebar`（默认）、`header`、`none` | 系统设置入口在应用外壳中的展示位置 |
| `client.personalSettings.openMode` | `page`（默认）、`dialog` | 个人设置以独立页面或弹窗打开 |
| `client.layout.sidebarVariant` | `sidebar`（默认）、`floating`、`inset` | 侧边栏容器样式 |
| `client.layout.sidebarFooter` | `default`、`compact`、`false` 或 `{ title, subtitle?, href? }` | 侧边栏页脚样式；自定义文本字段在专业版与企业版中声明为可写 |

代码级导航编排（`client/config/app-menu.ts`、`settings-menu.ts`、`header-menu.ts`、`menu-icons.ts` 以及 `client/config/shell.ts` 中的 `systemSettings.enabled`）不由 `config.yml` 控制。

## 环境变量

运行 `pnpm nocobase config env` 可列出当前应用与已启用插件识别的全部环境变量。

### 内置分区映射变量

| 环境变量 | 映射配置路径 |
| --- | --- |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` / `APP_SERVER_START_LOG` | `server.host` / `server.port` / `server.startLog` |
| `APP_PUBLIC_ORIGIN` / `APP_SAMPLE_DATA` / `APP_TEST_DATA` | `app.publicOrigin` / `app.sampleData` / `app.testData` |
| `APP_CONFIG_STORE` / `APP_CONFIG_SYNC_POLL_MS` / `APP_CONFIG_NODE_ID` | `config.store.type` / `config.sync.pollIntervalMs` / `config.node.id` |
| `APP_LOG_LEVEL` | `logging.level` |
| `APP_DEFAULT_LOCALE` | `i18n.defaultLocale` |
| `APP_VITE_DEV_URL` | `spa.viteDevUrl` |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_FILENAME` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` | `database.connections.main.*`（新增连接需用 `connectionEnvironment()` 显式映射） |
| `SECRETS_KEYS` | `secrets.keys`（逗号分隔 `version:key`，当前密钥在前） |
| `AUTH_SECRET` / `SESSION_SECRET` / `CLI_CLIENT_IDS` | `auth.secret` / `session.secret` / `auth` CLI 客户端列表 |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.*` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `API_KEYS_ALLOW_SAME_AS_ME` / `API_KEYS_PERSONAL_MAX_DAYS` / `API_KEYS_PERSONAL_DEFAULT_DAYS` / `API_KEYS_IDLE_DISABLE_DAYS` | `apiKeys.*` |
| `SNOWFLAKE_WORKER_ID` | `snowflake.workerId`（有效范围 `0` 至 `31`） |
| `MAILERS_DEFAULT` / `MAILERS_SYSTEM_*` | `mailers.default` / `mailers.system.*` |
| `SCHEDULER_JOBS` | `scheduler.jobs` |

### 运行时与构建期直读变量

以下变量不由具体业务分区的 `env` 声明，而是由框架运行时或前端构建直接读取：

| 环境变量 | 读取时机 | 说明 |
| --- | --- | --- |
| `APP_BASE_PATH` | 服务端运行时 | 应用挂载基础路径（如 `/main` 或 `/crm`），同一份 `dist/` 可按此变量重挂载 |
| `APP_CONFIG_FILE` | 服务端运行时 | 替代部署根目录 `config.yml` 的配置文件路径 |
| `NOCOBASE_STRICT_STARTUP` | 服务端运行时 | 设为 `true` 时关闭开发期热重载监听，并在启动失败时立即非零退出 |
| `APP_STORAGE_DIR` | 独立进程运行时 | 指定独立部署数据存储根目录，替代默认 `storage/` |
| `NOCOBASE_DEV_ISOLATED` | 开发 / 测试运行时 | 设为 `true` 时跳过本地 `.env` 与 `.env.local` 加载，仅使用显式传入环境 |
| `CDN_BASE_URL` | 生产构建期（`pnpm build`） | 前端静态资源的绝对 HTTPS 前缀（以 `/` 结尾），写入 Vite `base`，修改需重新构建 |

## 各运行端配置能力矩阵

| 能力 | 服务端（`app.config`） | 客户端（`app.config` / `app.config.public`） | CLI（`pnpm nocobase config`） |
| --- | --- | --- | --- |
| 读取配置值 | `app.config.get(path)`（含明文凭据） | `app.config.get()`（插件与宿主客户端 `config` 及外壳 `client.*`，支持 `ClientAppConfig`）与 `app.config.public.get()`（服务端 `public` 白名单） | `config get <path> [--explain]`、`config list`（自动脱敏） |
| 读取层级与元数据 | `items()`、`layers()`、`provenance()`、`revisions()`、`status()`、`manifest()` | 不可访问服务端分层与源码规则 | `config manifest`、`config env`、`config variables`、`config status` |
| 修改部署文件（`config.yml`） | 不直接写文件 | 不可写 | `config init`、`config set --target file`、`config unset --target file` |
| 修改运行时存储（`store`） | 模块自有路由调用 `sectionSettings()`、`namedEntryConfig()` 或底层 `update()` / `planLeafPatch()` | 仅通过各模块受权限保护的设置 API 间接修改（如 `/api/config/appearance`） | `config set --target store`、`config unset --target store`、`config store export/import/clear` |
| 响应热更新 | `subscribe(namespace, listener)` 或 `read-on-use` | 页面刷新读取最新 HTML 注入或随各模块接口刷新 | 单次命令执行（配合 `AppCommand.withApp()`） |
| 触发重启编排 | `app.config.requestRestart()`（依赖 `restartOrchestratorToken`） | 通过模块设置接口触发 | 手动或交由进程管理器重启 |

## 错误码与告警码

### 写入、校验与接口错误码

通过 `app.config.toApiError()` 映射为标准 `ApiError` 或由 `ConfigStoreError` / `AppConfigInvalidError` / `ConfigRestartError` 抛出：

| 代码 | 映射 HTTP 状态 | 触发原因与处理方向 |
| --- | --- | --- |
| `CONFIG_INVALID` | `400 INVALID_ARGUMENT` | 配置值未通过字段规则、过渡双检或自定义 `validate()`；按 `metadata.paths` 逐项修正 |
| `CONFIG_PATH_INVALID` | `400 INVALID_ARGUMENT` | 路径不符合 `/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){0,15}$/u`、超过 `300` 字符或动态条目名非法 |
| `CONFIG_PATH_NOT_WRITABLE` | `400 INVALID_ARGUMENT` | 路径未声明 `writable`、属于 `bootstrap` 分区、被 `config.locked` 锁定或属于受保护鉴别字段 |
| `CONFIG_TYPE_MISMATCH` | `400 INVALID_ARGUMENT` | 写入值类型与目标路径或字段声明不匹配 |
| `CONFIG_VALUE_NOT_LEAF` | `400 INVALID_ARGUMENT` | 向非 `dynamicEntries` 路径写入了对象映射而非叶子值 |
| `CONFIG_VALUE_TOO_LARGE` | `400 INVALID_ARGUMENT` | 单条值 JSON 序列化后超过 `64 KiB`（65,536 字节） |
| `CONFIG_STORE_FULL` | `400 INVALID_ARGUMENT` | 运行时配置存储条目数达到上限 `2000`（`maxConfigStoreEntries`） |
| `CONFIG_SECRET_REQUIRES_SEALED_STORE` | `400 INVALID_ARGUMENT` | 写入或读取需加密路径时未配置就绪的 `secrets.keys`，或当前存储声明 `supportsSecrets: false` |
| `CONFIG_STORE_DISABLED` | `412 FAILED_PRECONDITION` | `config.store.type` 为 `none` 或未注册配置存储插件；改用 `config.yml` 或开启存储 |
| `CONFIG_REVISION_CONFLICT` | `409 ABORTED` | 传入的 `expectedRevision` 已过时（并发写入或迁移推进了版本）；重新读取后重试 |
| `CONFIG_STORE_UNAVAILABLE` | `503 UNAVAILABLE` | 底层数据库或外部配置中心暂不可达 |
| `CONFIG_RESTART_UNAVAILABLE` | `412 FAILED_PRECONDITION` | 未注册 `restartOrchestratorToken`，需人工通过进程管理器重启实例 |
| `CONFIG_RESTART_NOT_NEEDED` | `409 ABORTED` | 当前没有待重启变更且未传 `force: true` |

### 启动、对账与运维告警码

由 `app.config.status().warnings`、`pnpm nocobase config check` 或 `pnpm nocobase config status` 输出：

| 告警码 | 触发场景与处理方向 |
| --- | --- |
| `CONFIG_READ_BEFORE_STORE` | 某 `ServiceProvider.register()` 提前读取了含 `writable` 规则的分区；将读取移至 `boot()` 或调用期 |
| `CONFIG_STORE_ORPHAN` | 存储中存在未对应有效可写声明、落入引导分区或指向非叶节点的历史孤立项；已自动忽略，可用 `config unset --target store` 清理 |
| `CONFIG_STORE_UNSEALABLE` | 数据库密文因密钥不匹配（`keyMismatch`）、损坏（`corrupted`）或误存明文（`plaintext`）无法解封；已退回下层值，需恢复对应 `secrets.keys` 或重新写入 |
| `CONFIG_NOTIFIER_LOCAL` | 集群中检测到多个在线节点但仍使用单进程 `inProcess` 通知器；多实例实时同步建议接入共享通知适配器 |
| `CONFIG_STORE_DISABLED` / `CONFIG_STORE_UNAVAILABLE` | `config check` 检测到运行时存储被关闭或当前无法连通 |
| `CONFIG_SHADOWED` / `CONFIG_MIXED_TARGET` | CLI `config set` 检测到目标路径被更高层环境变量遮蔽，或单次命令混写了分别归属 `file` 与 `store` 的路径 |

## 相关文档

- 日常部署 `config.yml` 与密钥轮换：[使用手册 › 应用配置](../../manual/operations/configuration.md)
- 自定义应用配置与受保护设置接口：[服务端 › 配置](../app/server/configuration.md)、[客户端 › 配置](../app/client/configuration.md)
- 插件双端零模板配置、动态变体与升级迁移：[开发插件 › 配置扩展](../plugins/extensions/configuration.md)
- 五层模型、对账引擎与扩展点：[配置加载机制](../framework/configuration-loading.md)
- 全部配置命令行选项：[CLI 命令参考](cli.md)
