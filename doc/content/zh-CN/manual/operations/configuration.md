---
title: 应用配置
metaDescription: 了解 NocoBase 3 中必须在 config.yml 或环境变量中配置的部署参数与初始化规则、可以直接在后台系统设置修改的日常配置，以及运维锁定、常用命令与 secrets.keys 主密钥轮换。
---

NocoBase 3 默认开启数据库配置存储（`config.store.type: database`）。上线部署和调整底层基础设施时，只需在部署目录的 `config.yml`（或环境变量）中配置必需的启动与基础参数；其余日常运营设置（外观、登录方式、通知、邮箱等）都**直接在后台「系统设置」修改即可**，无需手动编辑配置文件。

## 必须在 `config.yml`（或环境变量）中配置的内容

以下属于启动前必须就绪的参数或底层基础设施，无法在后台页面修改，需写入 `config.yml`（或通过环境变量注入）并在修改后**重启应用生效**。

### 1. 首次上线必配

| 配置项 | 用途说明 | 对应环境变量 |
| --- | --- | --- |
| `server` | HTTP 监听地址（`host`，默认 `127.0.0.1`）与端口（`port`，默认 `13000`） | `APP_SERVER_HOST`、`APP_SERVER_PORT` |
| `app.publicOrigin` | 浏览器对外访问的协议、域名与端口（**不含 `/main` 等挂载路径**），用于登录回调与来源校验；不匹配会导致登录返回 `403 INVALID_ORIGIN` | `APP_PUBLIC_ORIGIN`（挂载路径用 `APP_BASE_PATH`） |
| `database` | 默认数据库连接与方言（SQLite、PostgreSQL、MySQL、SQL Server、Oracle） | `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME`、`DB_PASSWORD`、`DB_SSL` |
| `secrets.keys` | 带版本的加密主密钥列表（当前密钥排首位），用于派生登录会话密钥与加密落库凭据 | `SECRETS_KEYS` |
| `users.initialAdmin` | 首次启动且用户表为空时创建的初始管理员（上线后修改不会重置已有账号） | `INITIAL_ADMIN_USERNAME`、`INITIAL_ADMIN_EMAIL`、`INITIAL_ADMIN_PASSWORD` |

一份典型的最小生产 `config.yml` 核心片段如下（密码建议通过环境变量注入，不要直接明文写进文件）：

```yaml
server:
  host: 127.0.0.1
  port: 13000

app:
  publicOrigin: https://apps.example.com

database:
  default: main
  connections:
    main:
      dialect: postgres
      host: 127.0.0.1
      port: 5432
      database: nocobase
      username: nocobase
      # 密码通过环境变量 DB_PASSWORD 注入

secrets:
  keys:
    - version: 1
      key: "<使用 openssl rand -hex 32 生成的 64 位十六进制密钥>"

users:
  initialAdmin:
    username: nocobase
    email: admin@example.com
    # 初始密码通过环境变量 INITIAL_ADMIN_PASSWORD 注入
```

> [!CAUTION] 区分 `secrets.keys` 在 YAML 与环境变量中的写法
> 在 `config.yml` 中，`secrets.keys` 必须写成上方的对象数组（`- version` / `key`），不能写成 `version:key` 字符串；只有在环境变量 `SECRETS_KEYS` 中才使用逗号分隔的 `version:key` 格式（例如 `SECRETS_KEYS=2:<新密钥>,1:<旧密钥>`）。

### 2. 按需配置的基础设施

单机默认开箱可用；生产环境按实际需求在 `config.yml` 中补充以下配置：

| 配置分区 | 什么时候需要配 | 说明 |
| --- | --- | --- |
| `drive` | 需要把附件存到 S3 或阿里云 OSS 时 | 默认使用本地 `storage/` 磁盘；[文件存储](../foundation/file-storage.md)后台页仅提供只读巡检与连通性测试，磁盘增改在 `config.yml` 完成 |
| `logging` | 调整日志文件保留天数、单文件上限或控制台格式时 | `logging.level` 可通过 CLI 在线调整，文件轮换与输出格式需在 `config.yml` 修改后重启 |
| `api` | 需要限制全局请求体大小、超时或接口限流时 | 对应 `bodyLimit`、`timeout` 与 `rateLimit`（环境变量 `API_BODY_LIMIT`、`API_TIMEOUT`） |
| `audit.transports` | 需要开启操作审计采集时 | 默认未开启采集；可配置本地 `.jsonl` 文件（`driver: file`）或企业版数据库审计台（`driver: database`，见[审计日志](../foundation/audit-logs.md)） |
| **集群共享后端** | 需要多实例高可用部署时 | 包含多节点 `snowflake.workerId` 分配，以及企业版共享 Redis / RabbitMQ 后端（`caching`、`concurrency`、`jobs`、`queue`、`realtime`、`messageBroker`），详见[集群部署](cluster/overview.md) |

## 初始化与编辑 `config.yml`

创建并初始化应用后，根目录会生成 `config.yml` 与带完整注释的参考模板 `config.example.yml`。若部署目录还没有配置文件，直接运行初始化向导：

```bash
# 交互式选择数据库方言、测试连通性并自动生成第一把 secrets.keys 主密钥
pnpm nocobase config init

# 无交互环境（容器或脚本）直接指定方言
pnpm nocobase config init --dialect sqlite
pnpm nocobase config init --dialect postgres
```

维护配置文件时牢记四条规则：

- **不要将 `config.yml` 或 `.env` 提交到 Git**：它们通常包含数据库密码与主密钥，只保留在对应环境的部署目录中，仓库内只提交 `config.example.yml`。
- **YAML 不会展开 `${VAR}`**：在 `config.yml` 里写 `${DB_PASSWORD}` 会被当作普通字面字符串读取（`config check` 会告警）。需要通过环境变量注入时，直接写入部署目录的 `.env` / `.env.local` 或进程环境变量即可（系统按 `.env < .env.local < 进程环境变量` 自动加载，且 `.env` 支持 `$VAR` / `${VAR}` 展开）。
- **支持指定替代路径**：设置 `APP_CONFIG_FILE` 可加载指定路径的配置文件（相对路径按部署根目录解析）；未设置时按顺序自动探测 `config.yml`、`config.yaml`、`config.toml`、`config.json`。在极简容器或 PaaS 场景中，也可以不放 `config.yml`，全部通过环境变量启动。
- **修改文件需重启生效**：修改 `config.yml`、`.env` 或环境变量后，需重启应用使其生效。

## 可以直接在后台修改的配置（无需碰 `config.yml`）

应用启动后，以下模块的日常设置都默认保存在数据库配置存储中。管理员直接在后台对应「系统设置」页面修改即可，凭据会自动加密保存、支持单项 **恢复默认**，并在多实例集群中自动同步（默认每 30 秒轮询，无需逐台改文件）：

| 系统设置入口 | 可直接在线配置的内容 | 生效方式 |
| --- | --- | --- |
| [外观](../foundation/appearance.md)（`/settings/appearance`） | 应用名称、默认语言、Logo / Favicon / 水印、默认色彩模式与主题、侧栏样式与页脚 | 即时生效 |
| [身份认证](../foundation/authentication.md)（`/settings/authentication`） | 自助注册、密码策略与邮件找回、会话策略、OAuth / SSO / LDAP 等登录方式 | 常用项即时生效，底层项需重启 |
| [API 密钥](../foundation/api-keys.md)（`/settings/api-keys`） | 个人密钥最长与默认有效期、是否允许「与本人权限相同」、闲置自动停用天数 | 即时生效 |
| [通知](../foundation/notifications.md)（`/settings/notifications`） | 站内信、邮件通道与共享发信服务、Webhook、短信、浏览器推送渠道 | 即时生效 |
| [邮箱](../foundation/mail.md)（`/settings/mail`） | Gmail / Microsoft 365 / IMAP / SMTP 服务商、同步策略与账号配置 | 即时生效 |
| [定时任务](../foundation/schedules.md)（`/settings/automation/schedules`） | 执行历史保留天数、单任务最大保留条数等运行策略 | 即时生效（调度后端切换需重启） |
| [CLI 与 MCP](../foundation/cli-and-mcp.md)（`/settings/mcp`） | MCP Server 总开关、全局只读模式与开放模块范围 | 即时生效 |
| [审计日志](../foundation/audit-logs.md)（`/settings/system/audit-logs`，企业版） | 数据库审计日志保留天数 | 即时生效 |

## 进阶管控、常用命令与主密钥保护

### 优先级与运维锁定

当同一项配置在多处同时存在时，生效优先级始终为：

```text
代码默认值  <  config.yml  <  后台在线修改（数据库）  <  环境变量
```

日常运维只需记住三件事：

- **环境变量会锁住后台选项**：如果容器或 `.env` 注入了某个已声明环境变量，它会强制覆盖 `config.yml` 与后台修改，后台对应输入框会自动变为只读。
- **禁止后台修改个别项或全部项**：不想让管理员在页面修改某些合规基线时，在 `config.yml` 加入 `config.locked`；若是严格 GitOps 场景希望彻底禁止后台修改，将 `config.store.type` 设为 `none`（或 `APP_CONFIG_STORE=none`）：

```yaml
config:
  store:
    type: database # 改为 none 关闭全部后台在线修改（不清空库内历史记录）
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

*(关闭 `store` 不会删除数据库里已保存的覆盖值，重新切回 `database` 后会再次生效；需要彻底清除请执行 `pnpm nocobase config store clear`。)*

- **多实例保持静态文件一致**：集群内所有实例共享同一份 `config.yml`（或同一组静态环境变量）及同一套 `secrets.keys`，仅按节点单独注入 `APP_CONFIG_NODE_ID`（和手动模式下的 `SNOWFLAKE_WORKER_ID`）。

### 常用运维命令

在源码目录使用 `pnpm nocobase ...`；在生产构建产物目录（`dist/`）下将前缀替换为 `node dist/cli/index.js ...`。

```bash
# 1. 重启前体检（默认校验格式、必填项、密钥与非 SQLite 数据库连通性）
pnpm nocobase config check
pnpm nocobase config check --connect      # 同时校验 SQLite 连接
pnpm nocobase config check --no-connect   # 离线静态校验，不连数据库
pnpm nocobase config check --strict       # 存在告警时也返回失败

# 2. 排查“改了 config.yml 没生效”及核对环境变量
pnpm nocobase config get logging.level --explain
pnpm nocobase config list --status customized     # 列出所有被后台在线改过的项
pnpm nocobase config env --missing-required       # 检查是否遗漏必填环境变量

# 3. 安全写入配置或清除后台覆盖退回 config.yml 基线
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config unset logging.level --target store

# 4. 多实例配置同步与漂移巡检
pnpm nocobase config status

# 5. 导出、导入或清空数据库配置存储（克隆数据库到其他环境后建议先 clear）
pnpm nocobase config store export --file config-store.json
pnpm nocobase config store import config-store.json --dry-run
pnpm nocobase config store clear
```

### 保护与轮换 `secrets.keys` 主密钥

> [!IMPORTANT] 升级与迁移务必保留原有主密钥
> 升级版本或迁移服务器时，必须保留原有的 `secrets.keys`，切勿重新执行 `config init --force` 覆盖。需要定期轮换主密钥时，严格按四步执行：
>
> 1. 生成一把新的 32 字节十六进制密钥（`openssl rand -hex 32`），以更高版本号放在 `secrets.keys` 列表**首位**，同时**保留旧密钥在后面**；
> 2. 运行 `pnpm nocobase secrets rotate --dry-run` 预检待重加密条目；
> 3. 运行 `pnpm nocobase secrets rotate` 将存量密文重新用新密钥加密（支持在应用运行时安全执行，中断可重跑）；
> 4. 运行 `pnpm nocobase secrets status` 确认无旧密钥残留后，再移除旧密钥。
>
> 更换当前主密钥会使现有登录会话失效，成员需重新登录。

若将数据库备份还原到新环境后启动日志报 `CONFIG_STORE_UNSEALABLE`，说明新环境的 `secrets.keys` 解不开原环境加密的后台设置：

- **需要保留原环境的后台密文**：将原环境的旧密钥追加回 `secrets.keys` 后按上述步骤轮换；
- **不需要保留原环境的后台覆盖**：运行 `pnpm nocobase config store clear` 清空旧覆盖，或在对应系统设置页重新保存即可。

## 用 Coding Agent 协助配置与排查

在应用源码或部署目录中，可以直接让本地 Coding Agent 做只读体检或生成配置修改方案（密码与密钥请通过环境变量注入，不要贴进提示词）：

```prompt
请先只读检查当前应用的配置现状：运行 config check、config list --status customized 和 config env --missing-required，汇总是否存在告警、缺失变量或待重启项，不要直接修改 config.yml 或数据库。
```

```prompt
我要把生产环境的数据库切到 PostgreSQL，并锁定 audit.retentionDays 与 apiKeys.personalMaxDays 禁止后台修改。请给我最小化的 config.yml 改动方案和校验步骤，密码通过环境变量注入，不要把明文密码写入文件。
```

## 相关文档

- 在后台直接管理品牌外观与默认语言：[外观](../foundation/appearance.md)
- 配置对象存储与后台连通性巡检：[文件存储](../foundation/file-storage.md)
- 生产上线与集群共享后端配置：[生产部署概览](deployment/overview.md)、[集群部署概览](cluster/overview.md)
- 完整 29 个内置配置分区、环境变量与错误码字典：[开发手册 › 配置项参考](../../develop/reference/configuration.md)、[CLI 命令参考](../../develop/reference/cli.md)
- 深入了解五层加载原理与自定义配置开发：[开发手册 › 配置加载机制](../../develop/framework/configuration-loading.md)、[配置](../../develop/app/server/configuration.md)
