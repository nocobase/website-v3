---
title: 配置项参考
metaDescription: 查阅 NocoBase 3 的五层配置覆盖优先级、运行时数据库配置存储与 config.locked 锁定机制、secrets.keys、app.publicOrigin、外观与导航配置项、环境变量映射以及自定义 defineAppConfig 分区规则。
---

应用配置由应用自身与已注册插件共同定义。本页说明默认模板的五层配置合并模型、核心配置分区、外观与导航项、环境变量映射及自定义校验规则。已安装应用的完整元数据可通过 `pnpm nocobase config manifest --json` 与 `pnpm nocobase config variables --json` 查询。开发与运维流程见[配置与密钥管理](../app/engineering/configuration-and-secrets.md)。

## 五层覆盖优先级

配置值按以下五个层级从低到高合并，高层覆盖低层：

```text
1. defaults    （server/config/*.ts 中的代码默认值）
2. deployment  （config.yml 或 APP_CONFIG_FILE 及自定义部署配置源）
3. store       （运行时配置存储，例如 @nocobase/app-plugin-config 提供的数据库存储）
4. env         （各分区 env 中显式声明映射的环境变量）
5. runtime     （应用启动前通过 config.overrideRuntimeValues() 注入的单进程内存覆盖）
```

普通对象递归合并，数组和标量整体替换。环境变量仅作用于分区 `env` 中显式声明的路径，不会按变量名自动推导配置路径。YAML 中的 `${NAME}` 按普通字符串读取，不会自动插值。

- **引导分区（`bootstrap: true`）**（如 `server`、`database`、`secrets`、`snowflake`、`config`）以及未列入 `writable` 的路径不可写入运行时存储，只能在 `config.yml` 或环境变量中配置。
- **环境变量遮蔽：** 已映射的环境变量始终高于 `config.yml` 与 `store`；只要该变量已设置，对应配置项就会被标记为 `lockedByEnv`。
- **单进程运行时覆盖：** `config.overrideRuntimeValues()` 仅在当前进程生效且优先级最高（常用于宿主进程或测试框架），必须在启动挂载配置存储之前调用，不修改文件或数据库存储。

| 位置 | 用途 |
| --- | --- |
| `server/config/` | 分区默认值、环境变量映射、字段元数据、可写规则与校验器 |
| `config.example.yml` | 可提交的配置示例，供 `pnpm nocobase config init` 初始化使用 |
| `config.yml` | 环境本地配置，可能包含敏感信息，禁止提交到 Git |
| `APP_CONFIG_FILE` | 指定替代配置文件，相对路径按应用根目录解析 |
| `dist/variables.json` | 构建生成的部署变量清单（不包含真实密钥备份） |
| `dist/config-manifest.json` | 生成的分区规则、路径类型、枚举与可写策略清单（`pnpm nocobase config manifest`） |

在全新检出中运行 `pnpm nocobase config init --dialect sqlite` 可基于示例生成 `config.yml` 与初始密钥。升级时应保留现有密钥，切勿通过重新初始化覆盖。

## 运行时配置存储与锁定（`config.*`）

当应用注册了 `@nocobase/app-plugin-config` 且配置了默认数据库连接时，运行时配置存储默认启用 `database`。在插件设置页或通过 `pnpm nocobase config set --target store` 修改的可写配置会持久化到存储中，并同步给运行中的实例。

| 字段 | 默认值 | 含义 |
| --- | --- | --- |
| `config.store.type` | `database` | 启用的配置存储类型：`database`、其他已注册存储或 `none`（`APP_CONFIG_STORE=none` 可关闭） |
| `config.locked` | `[]` | 部署运维人员锁定的点分路径或路径模式数组（如 `['audit.retentionDays', 'apiKeys.personalMaxDays']`）；被锁定路径既不能在设置页修改，也不能通过 `--target store` 写入 |
| `config.notifier.adapter` | `inProcess` | 实例间变更通知适配器（`inProcess` 仅通知当前进程；多实例集群需注册共享通知适配器以实时同步） |
| `config.sync.pollIntervalMs` | `30000` | 各实例轮询存储版本的兜底间隔（毫秒，`0` 表示关闭；环境变量 `APP_CONFIG_SYNC_POLL_MS`） |
| `config.node.id` | 自动生成 | 在 `pnpm nocobase config status` 中显示的实例唯一标识（环境变量 `APP_CONFIG_NODE_ID`） |

```yaml
config:
  store:
    type: database
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
  sync:
    pollIntervalMs: 30000
```

切换 `config.store.type` 不会删除旧存储中已保存的覆盖值，切回后可能重新生效。不要直接读写内部表（`configEntries`、`configMeta`、`configNodes`），应通过插件设置接口或 `pnpm nocobase config` 操作。

## 核心与模块配置分区

| 字段 / 分区 | 含义 |
| --- | --- |
| `server.host` / `server.port` / `server.startLog` | 监听地址、端口与启动日志开关；默认分别为 `127.0.0.1`、`13000` 与 `true` |
| `app.publicOrigin` | 浏览器实际访问的协议、主机与端口（不含应用基础路径，如 `https://apps.example.com`），用于回调、跳转与来源校验；不匹配会导致登录返回 `403 INVALID_ORIGIN`。显式设置的 `APP_PUBLIC_ORIGIN`（含 `.env` / `.env.local`）优先级高于配置文件 |
| `app.sampleData` | 启动时加载尚未执行的示例种子与 `sampleDataToken` 注册项（`APP_SAMPLE_DATA`） |
| `database.default` | 默认数据库连接名（默认模板中为 `main`） |
| `database.connections.<name>` | 数据库方言、连接凭据及 `schemaManagement`（`managed` 或 `external`） |
| `secrets.keys` | 带版本的主密钥列表（`version:key`，当前密钥排首位），以 AES-256-GCM 加密数据库与运行时配置存储中的敏感值并派生模块密钥；多实例须保持一致并在升级中妥善保留 |
| `api.bodyLimit` / `api.timeout` / `api.rateLimit` | 全局 `/api` 请求体上限、请求超时与按客户端限流（`max`、`window`），默认均关闭 |
| `auth` / `session` / `apiKeys` | 认证提供方、找回密码、Cookie/会话存储（`memory`、`fs`、`redis`、`null`）与 API Key 有效期/闲置规则 |
| `authorization` | 权限集配置（`rootSet`、`defaultSet`）与数据规则插件 |
| `users.initialAdmin` | 初始管理员 `username`、`email` 与 `password`，仅在用户表为空时生效，不会重置已有账号 |
| `i18n.defaultLocale` | 默认语言（默认 `en-US`，支持实时修改），在用户未保存个人语言偏好时生效 |
| `logging` | `level`（支持实时修改，可被 `APP_LOG_LEVEL` 覆盖）、`console.enabled`、`console.pretty`、`file.enabled`、`file.retentionDays`、`file.maxFileSizeMB`、`file.maxTotalSizeMB` |
| `audit` | 审计传输器与保留天数（如 `audit.retentionDays`） |
| `snowflake.workerId` / `snowflake.epoch` | 每个并发运行实例的唯一节点 ID（`0` 至 `1023`，`SNOWFLAKE_WORKER_ID`） |
| `spa.viteDevUrl` | `pnpm dev` 代理的 Vite 开发服务器地址（设为 `false` 或 `0` 则直接提供构建后的前端） |
| `caching` / `concurrency` / `drive` / `jobs` / `queue` / `messageBroker` / `realtime` | 缓存、分布式锁/并发、文件存储、定时任务、队列、消息代理与实时通信的后端配置 |
| `mailers` / `mail` / `notification` / `push` / `scheduler` / `agents` / `knowledge` | 发信服务、邮箱服务商、通知渠道、Web Push VAPID 密钥、调度历史保留、Agent 与知识库向量索引 |

## 外观与导航配置（`client.*`）

`client.*` 分区定义于 `server/config/client.ts`，会嵌入应用页面供浏览器读取，且全部支持运行时实时修改。该分区与 `i18n.defaultLocale` 一同在 **系统设置 › 外观**（`/settings/appearance`，对应 `/api/config/appearance`）或 `pnpm nocobase config set` 中管理。详见[外观配置](../../manual/foundation/appearance.md)。

| 配置键 | 允许取值 / 格式 | 说明 |
| --- | --- | --- |
| `client.app.title` | 非空字符串 | 浏览器中显示的应用名称 |
| `client.app.logo` | 图片路径/URL 或 `{ light, dark, mark, markDark }` | 品牌 Logo 变体（`light`/`dark` 用于展开侧栏，`mark`/`markDark` 方形徽标用于折叠侧栏与登录页）；支持站内根相对路径（`/assets/...`）、HTTP(S) URL 或内联图片，在线上传的品牌图片通过 `/api/config/appearance/assets/<name>` 提供 |
| `client.app.favicon` | 根相对路径、HTTP(S) URL 或内联图片 | 浏览器标签页图标 |
| `client.app.watermark` | 图片路径/URL、`''`（关闭），兼容旧版 `true` / `false` | 页面背景水印；未设置时显示默认 NocoBase 水印 |
| `client.app.defaultColorScheme` | `light`、`dark`、`system` | 用户未设置个人偏好时的默认配色模式 |
| `client.app.defaultTheme` | `client/theme/theme-presets.ts` 中的主题预设 ID（如 `default`、`compact`） | 用户未设置个人偏好时的默认主题预设 |
| `client.systemSettings.entry` | `sidebar`（默认）、`header`、`none` | **系统设置**入口在应用外壳中的展示位置 |
| `client.personalSettings.openMode` | `page`（默认）、`dialog` | **个人设置**以独立页面还是弹窗打开 |
| `client.layout.sidebarVariant` | `sidebar`（默认）、`floating`、`inset` | 侧边栏容器样式 |
| `client.layout.sidebarFooter` | `default`、`compact`、`false` 或 `{ title, subtitle?, href? }` | 侧边栏页脚样式；自定义页脚文本字段（`title`、`subtitle`、`href`）在专业版和企业版中声明为可写 |

```yaml
client:
  app:
    title: Acme 工作台
    defaultColorScheme: system
    defaultTheme: default
    logo:
      light: /assets/logo-light.svg
      dark: /assets/logo-dark.svg
  systemSettings:
    entry: sidebar
  personalSettings:
    openMode: page
  layout:
    sidebarVariant: sidebar
```

用户已保存的个人偏好（配色、主题、语言）始终优先于应用默认值。代码级的导航结构定制（侧栏菜单编排、提升系统设置项、或通过 `systemSettings.enabled` 彻底关闭 `/settings`）位于 `client/config/app-menu.ts`、`client/config/settings-menu.ts` 与 `client/config/shell.ts`，不由 `config.yml` 控制。

## 数据库配置

数据库连接定义在 `database.connections.<name>`，`database.default` 指定默认连接（`main`）。SQLite 使用 `filename`，网络数据库使用 `host`、`port`、`database`、`username`、`password` 及各自方言的 TLS/连接池选项。见[数据库配置与版本兼容性](../app/database/database-configuration-and-compatibility.md)。

- `schemaManagement: managed` 允许框架迁移管理表结构；`external` 禁止框架修改外部数据库结构（业务读写仍受授权策略控制）。
- SQLite 同时兼容 `database` 写法，且两者共存时 `database` 优先；修改文件路径时请统一使用同一字段名，避免旧 `database` 值覆盖 `DB_FILENAME`。
- 默认 `DB_*` 环境变量仅映射到 `main` 连接；新增连接需在 `server/config/database.ts` 中使用 `@nocobase/app-server/database` 的 `connectionEnvironment('<name>', '<PREFIX>')` 声明。
- 切换连接的 `dialect` 时，建议使用 `pnpm nocobase config init` 生成干净的连接配置块，不要逐字段修改以免残留旧方言字段（如 SQLite 的 `filename`）。

## 环境变量

运行 `pnpm nocobase config env` 可列出当前应用与已安装插件识别的全部环境变量。默认模板常用映射如下：

| 环境变量 | 配置路径 |
| --- | --- |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` / `APP_SERVER_START_LOG` | `server.host` / `server.port` / `server.startLog` |
| `APP_PUBLIC_ORIGIN` / `APP_SAMPLE_DATA` | `app.publicOrigin` / `app.sampleData` |
| `APP_CONFIG_STORE` / `APP_CONFIG_SYNC_POLL_MS` / `APP_CONFIG_NODE_ID` | `config.store.type` / `config.sync.pollIntervalMs` / `config.node.id` |
| `APP_LOG_LEVEL` | `logging.level` |
| `APP_DEFAULT_LOCALE` | `i18n.defaultLocale` |
| `APP_VITE_DEV_URL` | `spa.viteDevUrl` |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_FILENAME` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` | `database.connections.main.*` |
| `SECRETS_KEYS` | `secrets.keys`（逗号分隔的 `version:key`，当前密钥在前） |
| `AUTH_SECRET` / `SESSION_SECRET` | `auth.secret` / `session.secret` |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.*` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `API_KEYS_ALLOW_SAME_AS_ME` / `API_KEYS_PERSONAL_MAX_DAYS` / `API_KEYS_PERSONAL_DEFAULT_DAYS` / `API_KEYS_IDLE_DISABLE_DAYS` | `apiKeys.*` |
| `SNOWFLAKE_WORKER_ID` | `snowflake.workerId` |
| `MAILERS_DEFAULT` / `MAILERS_SYSTEM_*` | `mailers.default` / `mailers.system.*` |
| `MAIL_JOBS` / `MAIL_SYNC_BATCH_SIZE` / `MAIL_AUTOMATIC_SYNC_INTERVAL_MS` / `MAIL_OAUTH_*` / `MAIL_PUSH_WEBHOOK_*` | `mail.*` |
| `SCHEDULER_JOBS` | `scheduler.jobs` |

另有三个环境变量由运行时直接读取：

| 环境变量 | 用途 |
| --- | --- |
| `APP_BASE_PATH` | 应用挂载基础路径（如 `/main` 或 `/crm`） |
| `APP_CONFIG_FILE` | 替代部署根目录 `config.yml` 的配置文件路径 |
| `NOCOBASE_STRICT_STARTUP` | 设为 `true` 时启动失败立即非零退出，便于进程管理器感知 |

在运行 `pnpm nocobase secrets rotate` 完成历史密文轮换之前，请保留 `SECRETS_KEYS` 中的旧版本密钥；变更签名密钥或主密钥可能导致现有会话失效。

## 浏览器公开配置与自定义分区

`client` 分区会整体暴露给浏览器；其他服务端分区仅公开在 `defineAppConfig()` 的 `public` 选项中显式列出的叶子路径。切勿将数据库密码、签名密钥或服务凭据放入 `client` 或 `public`。

在 `server/config/announcements.ts` 中定义自定义分区示例：

```ts
import { defineAppConfig, envInteger } from '@nocobase/app-server/config';

export default defineAppConfig({
  defaults: { pageSize: 20 },
  fields: {
    pageSize: {
      type: 'number',
      description: 'Default number of announcements per page.',
      examples: [10, 20],
    },
  },
  writable: ['pageSize'],
  apply: 'live',
  env: {
    ANNOUNCEMENTS_PAGE_SIZE: envInteger('pageSize', {
      description: 'Default number of announcements per page.',
    }),
  },
  public: ['pageSize'],
  validate(value, context) {
    if (!Number.isInteger(value.pageSize) || value.pageSize < 1 || value.pageSize > 100) {
      context.error('pageSize', 'Expected an integer between 1 and 100.');
    }
  },
});
```

随后在 `server/config/index.ts` 的 `defaultAppConfigs({ ... })` 中注册 `announcements`。依赖某个配置分区的插件应在 `defineServerPlugin()` 上声明 `requiredConfigSections: ['announcements']`（或在 `ServiceProvider` 上声明静态属性 `requiredConfigSections`），以便 `pnpm nocobase config check` 在启动前发现缺失注册。

校验器在启动、重载与 `config check` 时运行，应保持纯逻辑（不做网络请求与写入），且错误信息中绝不输出敏感值。

## 查询、修改与校验

```bash
pnpm nocobase config get client.app.title --explain --json
pnpm nocobase config list --section client --editable true
pnpm nocobase config set --from-env database.connections.main.password=MAIN_DB_PASSWORD
pnpm nocobase config set --json-value 'config.locked=["audit.retentionDays"]' --target file
pnpm nocobase config set logging.level=debug --target store --dry-run
pnpm nocobase config status --json
pnpm nocobase config check --no-connect --strict
```

修改前先执行 `config get <path> --explain` 确认生效来源与推荐写入目标（`file`、`store` 或 `env`）。敏感路径、连接串中的内嵌凭据以及与敏感值相同的副本在 CLI 输出中均会自动脱敏为 `[redacted]`。完整命令选项及存储导出/导入见[命令行参考](cli.md)。
