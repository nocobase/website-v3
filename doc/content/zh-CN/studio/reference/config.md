---
title: 配置项参考
metaDescription: 查询 Studio 的 config.yml 配置结构与环境变量覆盖规则，涵盖应用与数据库、认证与邮件推送、文件存储与托管环境、HTML 附件沙箱预览及定时维护任务。
---

Studio 通过部署目录下的 `config.yml` 和可选环境变量统一控制应用入口、数据库、加密密钥、通知推送、文件存储、HTML 附件沙箱预览以及后台维护策略。本页汇总全部常用服务端配置项及环境变量覆盖规则，可作为生产部署与运维排错的权威参考。

## 配置文件与环境变量

Docker 部署默认将宿主机部署目录下的 `config.yml` 挂载到容器内 `/app/config.yml`。从 Studio 镜像提取最新配置模板的方法见[部署 Studio](../setup/install.md)。

- **合并写入**：将新增配置合并到已有顶层节点下，避免在同一文件内重复声明同名键。
- **不展开变量语法**：`config.yml` 中的值为字面量，不会展开 `${NAME}`；请将敏感凭据通过受保护的环境变量注入，或限制 `config.yml` 的文件读取权限。
- **修改生效方式**：变更配置后需重建 Studio 容器（如使用 Docker Compose）：

```bash
docker compose up -d --force-recreate studio
```

### 环境变量覆盖映射

部署平台注入的已声明环境变量会覆盖 `config.yml` 中的对应字段；未映射环境变量的字段继续写在 `config.yml` 中。注意 Docker Compose 的 `.env` 仅用于替换 Compose 文件变量，需在 `services.studio.environment` 或 `env_file` 中显式传入容器。

| 环境变量 | 对应配置项或用途 |
| --- | --- |
| `APP_CONFIG_FILE` | 配置文件路径，镜像默认 `/app/config.yml` |
| `APP_BASE_PATH` | 应用挂载路径，镜像默认 `/main` |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` | 监听地址与端口，镜像默认 `0.0.0.0` / `13000` |
| `APP_PUBLIC_ORIGIN` | `app.publicOrigin` |
| `APP_SAMPLE_DATA` | `app.sampleData` |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.username` / `email` / `password` |
| `SECRETS_KEYS` | `secrets.keys`，格式如 `2:<new-key>,1:<old-key>` |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` / `DB_FILENAME` | `database.connections.main.*` 主数据库连接参数 |
| `MAILERS_DEFAULT` | `mailers.default` |
| `MAILERS_SYSTEM_PROVIDER` / `MAILERS_SYSTEM_HOST` / `MAILERS_SYSTEM_PORT` / `MAILERS_SYSTEM_SECURE` | `mailers.system.provider` / `host` / `port` / `secure` |
| `MAILERS_SYSTEM_USER` / `MAILERS_SYSTEM_PASSWORD` / `MAILERS_SYSTEM_API_KEY` | `mailers.system.auth.user` / `auth.pass` / `apiKey` |
| `MAILERS_SYSTEM_FROM` / `MAILERS_SYSTEM_REPLY_TO` / `MAILERS_SYSTEM_ENABLED` | `mailers.system.from` / `replyTo` / `enabled` |
| `WEB_PUSH_PRIVATE_KEY` / `WEB_PUSH_CONTACT` / `WEB_PUSH_PROXY_URL` | `push.privateKey` / `push.contact` / `push.proxyUrl` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `STUDIO_HTML_PREVIEW_ORIGIN` / `STUDIO_HTML_PREVIEW_ALLOW_EXTERNAL` | `studio.htmlPreview.origin` / `studio.htmlPreview.allowExternalResources` |
| `STUDIO_MANAGER_IDLE_MINUTES` / `STUDIO_MANAGER_IDLE_SWEEP_MINUTES` | `studio.agents.managerIdleMinutes` / `managerIdleSweepMinutes` |
| `RELEASES_HOST_ENABLED` / `RELEASES_HOST_ARTIFACT_EXTRACT_TIMEOUT_MS` | `releases.host.enabled` / `releases.host.artifactWorker.timeoutMs` |
| `LOG_LEVEL` / `LOG_RETENTION_DAYS` / `LOG_MAX_TOTAL_MB` | `logging.level` / `logging.file.retentionDays` / `logging.file.maxTotalSizeMB` |

## 应用与数据库

### 应用地址、界面与请求保护

| 字段 | 说明 |
| --- | --- |
| `app.publicOrigin` | 对外浏览器访问地址，不含 `/main`（例如 `https://studio.example.com`）；用于回调、邮件链接、推送与 HTML 预览嵌入策略 |
| `app.sampleData` | 首次初始化时是否写入示例数据；空白生产部署设为 `false` |
| `client.app.title` | 页面显示名称；`client` 下所有配置都会下发到浏览器，严禁存放密钥 |
| `client.app.defaultColorScheme` / `defaultTheme` | 未保存浏览器本地偏好时的默认配色（`light` / `dark` / `system`）与主题预设 |
| `i18n.defaultLocale` | 默认界面语言，如 `zh-CN`；未设置时默认英文 |
| `api.bodyLimit` | API 请求体上限（如 `60mb`）；默认关闭，单路由可有更小上限 |
| `api.timeout` | 接口响应超时（如 `30s`）；默认关闭，已开始的流式响应不会被截断 |
| `api.rateLimit` | 限流配置（`max` 与 `window`，如每 `1m` 最多 `600` 次，`/api/healthz` 豁免）；按进程与客户端 IP 计数，反向代理后需按代理共享 IP 评估额度 |
| `snowflake.workerId` | 并发多实例部署时为每个实例分配唯一整数 ID（默认 `0`） |

### 数据库连接

Studio 生产环境推荐 **PostgreSQL**（建议关闭服务端 JIT，配置见[部署 Studio](../setup/install.md#启动服务)）；本机快速试用可使用模板默认的 **SQLite**；同时也支持 **KingbaseES**（必须使用 PostgreSQL 兼容模式 `DB_MODE=pg`，不支持 Oracle 模式，`dialect: kingbase`）、**Oracle**（`dialect: oracle` 与 `serviceName`）及 **SQL Server**（`dialect: mssql`）。

| 字段 | 说明 |
| --- | --- |
| `database.default` | 默认连接名，通常为 `main` |
| `database.connections.main.dialect` | 数据库类型：`postgres`、`sqlite`、`kingbase`、`oracle`、`mssql` |
| `database.connections.main` | 按数据库类型填写 `host`、`port`、`database`、`schema`、`username`、`password`、`ssl` |
| `database.connections.main.schemaManagement` | Studio 主库固定为 `managed` |
| `database.connections.main.migrations.autoRun` | 设为 `true`，启动时自动执行数据库迁移 |
| `database.connections.main.seeds.autoRun` | 设为 `true`，启动时自动执行初始化种子任务 |

### 加密主密钥与轮换

| 字段 | 说明 |
| --- | --- |
| `secrets.keys` | 按版本降序排列的密钥列表（每项含 `version` 与 `key`）；首项作为当前主密钥用于新加密和会话派生，其余旧项用于解密历史数据 |

使用 `openssl rand -hex 32` 生成 64 位十六进制密钥。请始终完整备份整个 `secrets.keys` 列表，否则已加密存储的 Git 凭据、运行变量与推送订阅将无法解密。

**密钥轮换步骤**：将更高版本号的新密钥放在 `secrets.keys` 列表首位，保留旧密钥在后，执行 `pnpm nocobase secrets rotate` 将历史密文重新加密，完成后再移除旧密钥。注意更换当前主密钥会使所有在线登录会话失效，成员需重新登录。

## 认证与邮件推送

| 字段 | 说明 |
| --- | --- |
| `users.initialAdmin` | 初始管理员的 `username`、`email` 与 `password`；仅在用户表为空时生效，修改后不会重置已有账号 |
| `users.invitations.mailer` | 邀请邮件使用的发件服务名，省略时跟随 `mailers.default` |
| `auth.emailAndPassword` | `enabled` 启用邮箱密码登录；团队部署建议 `disableSignUp: true` 关闭自助注册，`autoSignIn: false` |
| `auth.passwordReset` | `enabled: true` 启用找回密码，`mailer` 可选指定发件服务；同时依赖 `app.publicOrigin` 与有效 `mailers` |
| `auth.session.storeSessionInDatabase` | 设为 `true`，在数据库中持久化登录会话 |
| `mailers.default` / `mailers.<name>` | 配置 SMTP（`provider: smtp`、`host`、`port`、`secure`、`auth.user`、`auth.pass`、`from`）或 Resend（`provider: resend`、`apiKey`、`from`） |
| `notification.channels` | 声明通知通道，内置站内 `type: in-app`，可选 `type: email`、`feishu-webhook`、`dingtalk-webhook`；仅配置 `mailers` 不会自动创建邮件通知通道 |
| `push.privateKey` / `push.contact` / `push.proxyUrl` | Web Push 所需的 32 字节 P-256 VAPID 私钥、运维联系地址（`mailto:` 或 `https://`）及可选 HTTP/HTTPS/SOCKS5 代理 |

SMTP、Resend 和 Web Push 的完整可运行配置示例及验证方法见[通知配置](../admin/notifications.md)。

## 文件存储与托管环境

### 文件与产物存储

| 字段 | 说明 |
| --- | --- |
| `drive.default` / `drive.disks.<name>` | 文件上传默认磁盘（默认 `local`）与驱动配置，支持 `fs`、`s3`、`oss` |
| `drive.disks.<name>.maxFileSizeMb` | 该磁盘的单文件上传上限（正整数，单位 MiB，默认 `20`），作用于任务、评论与会话附件 |
| `agents.skills.disk` | 技能库文件使用的磁盘，默认跟随 `drive.default`；切换前需先手工复制 `skills/blobs/` |
| `releases.artifact` | 构建产物存储位置，默认 `/app/storage/releases/artifacts`，独立于 `drive.default`；支持引用 `fs` 或 `s3` 私有磁盘 |
| `releases.maxArtifactSizeMB` | 单个发布构建产物的大小上限，默认 `256` MiB |

各存储驱动的详细配置示例与对象存储切换注意事项见[存储配置](storage.md)。

### 预览与托管环境

| 字段 | 说明 |
| --- | --- |
| `releases.host.enabled` | 启用本机托管预览服务 |
| `releases.host.memoryBudget` | 准入与冷启动内存预算：`targetRatio`（默认 `0.85`）、`appMemoryMb`（默认 `320`）、`reserveMb`（默认 `0`）；`restartHeapRatio` 控制主动轮转阈值（默认 `0.7`） |
| `releases.host.artifactRead` | 读取构建包超时：`idleTimeoutMs`（默认 `60000` 毫秒）、`timeoutMs`（默认 `600000` 毫秒） |
| `releases.host.artifactWorker.timeoutMs` | 压缩包校验与解压 worker 超时，默认 `120000` 毫秒 |
| `releases.host.maxActiveApps` | 可选的运行中应用数量上限（仍受内存预算约束） |
| `releases.host.launchPrefix` | 启动预览进程的命令前缀，可用于切换到无法读取 Studio 配置文件的隔离系统用户 |
| `releases.docker` | `enabled: true` 启用 Docker 托管模式，适合需要固定入口端口与容器隔离的测试环境 |
| `studio.releases.previewPublicUrl` | 预览应用的独立访问域名模板，例如 `https://studio-preview.example.com/{appId}/` |
| `studio.releases.previewEnvironment` | 设为 `false` 时，初始化后不自动创建默认预览环境 |

托管预览与 Docker 环境的运维实践见[托管环境](../admin/environments.md)。

<span id="html-附件沙箱预览"></span>

## HTML 附件沙箱预览

任务、评论、会话与知识库中上传的 `.html` / `.htm` 文件支持在线查看「页面」与「源码」两种视图（超过 10 MB 的文件不提供在线预览，仅提供下载）。

- **未配置独立域名时的默认降级**：当 `studio.htmlPreview.origin` 未设置时，Studio 仅以**静态页面**模式渲染 HTML——页面内所有脚本均被禁用，仅保留内联样式与 `data:`/`blob:` 媒体资源，点击链接不会跳转。
- **配置独立沙箱域名以运行脚本**：为了让原型或交互式 HTML 报告在隔离沙箱中正常执行内联脚本，同时完全隔离 Studio 的登录 Cookie、本地存储与接口权限，需为预览分配一个与 `app.publicOrigin` 主机名不同的独立域名（推荐使用独立根域名，例如 `https://preview.studio-usercontent.com`；也可使用同根域下的独立子域名，但须确保主域名下无全站共享 Cookie）：

```yaml
studio:
  htmlPreview:
    origin: https://preview.studio-usercontent.com   # 对应环境变量 STUDIO_HTML_PREVIEW_ORIGIN
    ticketTtlSeconds: 300                            # 预览票据有效期，默认 300 秒
    allowExternalResources: false                    # 对应环境变量 STUDIO_HTML_PREVIEW_ALLOW_EXTERNAL
```

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `studio.htmlPreview.origin` | 空（静态降级） | 独立沙箱预览源，仅填协议、域名和可选端口，主机名必须与 `app.publicOrigin` 不同 |
| `studio.htmlPreview.ticketTtlSeconds` | `300` | 单次签名预览票据的有效秒数；通过「新标签页打开」或「复制链接」分享的是 Studio 文件地址，每次打开都会按访问者权限重新签发票据 |
| `studio.htmlPreview.allowExternalResources` | `false` | 设为 `true` 时允许沙箱页面通过 `https:` 加载外部 CDN 脚本、样式、图片、字体和音视频；`http:` 资源、接口请求（`fetch`/XHR/WebSocket）与表单提交仍被严格阻止 |

### 反向代理要求

将独立预览域名指向同一个 Studio 服务进程，并满足以下代理规则：

1. **保留原始 `Host` 请求头**，让 Studio 在入口层按主机名区分预览流量与主站流量。
2. **转发根路径及全部路径**（预览路径固定为根路径 `GET /preview/<ticket>`，不带 `/main` 前缀）。Studio 在该域名下**只响应 `GET /preview/<ticket>`**，其他所有路径及 WebSocket 升级请求一律返回 404 且不写入 Cookie。

以 Nginx 为例（假设 Studio 监听在 `127.0.0.1:13000`）：

```nginx
server {
  listen 443 ssl;
  server_name preview.studio-usercontent.com;
  # ssl_certificate ...;
  location / {
    proxy_pass http://127.0.0.1:13000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

## 定时维护任务

### Agent 运行、调度与 Git 覆盖

| 字段 | 说明 |
| --- | --- |
| `studio.agents.queuedExpiryHours` | 任务排队超时时长，默认 `24` 小时；设为 `0` 表示持续等待 |
| `studio.agents.managerIdleMinutes` | 调度 Agent 空闲恢复阈值，默认 `15` 分钟；设为 `0` 关闭自动恢复 |
| `studio.agents.managerIdleSweepMinutes` | 调度空闲巡检间隔，默认 `5` 分钟（必须为正数） |
| `agents.runs.retentionDays` | 已结束运行的过程事件与提示词快照保留天数，默认 `14`；`0` 表示永久保留 |
| `agents.conversations.archivedRetentionDays` | 已归档会话保留天数，默认 `30`；`0` 表示永久保留 |
| `studio.git.apiBaseUrls` | 按主机名覆盖自建代码平台 REST API 地址，默认路径适用时无需配置 |

### 定时任务、实时事件与日志

- **内部定时任务（`jobs`）**：未配置时默认使用单进程内存后端（`memory`），状态在启动/停止时与 `storage/jobs` 同步；多实例部署时需切换到 Redis 后端（`jobs.default: redis` 并在 `jobs.backends.redis` 中显式声明 `adapter: redis`、连接参数与 `namespace`，同时要求 Redis 开启 AOF/RDB 持久化且 `maxmemory-policy` 为 `noeviction`）。
- **实时事件广播（`realtime`）**：单实例默认进程内广播；多实例部署需配置 `realtime.broker`（`adapter: redis`）并确保各实例共享同一 `namespace`。
- **服务端日志（`logging`）**：控制日志落盘与诊断导出范围，包含 `logging.level`（默认 `info`）、`logging.file`（`enabled: true`、`retentionDays: 7`、`maxFileSizeMB: 10`、`maxTotalSizeMB: 500`）、`logging.loggers.request.file.name`（默认 `request`）与 `logging.console`（`enabled`、`pretty`）。日志导出与脱敏用法见[诊断日志](../admin/logs.md)。
