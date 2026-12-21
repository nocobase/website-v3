---
title: 应用配置
metaDescription: 从安装应用生成的 config.yml 出发，了解开启运行时配置库（config.store.type=database）、当前支持在线修改的系统设置、四层配置分层与覆盖关系、运维锁定、常用命令行与 secrets.keys 密钥轮换。
---

应用配置用于管理 NocoBase 3 的运行参数，例如数据库连接、加密主密钥、文件存储、外观、身份认证与通知渠道。下面从安装应用开始，按日常使用顺序理清配置文件、在线修改与分层覆盖规则。

## 安装应用与 config.yml

创建并初始化应用后，应用根目录会自动生成一份 `config.yml`（同时附带完整注释的模板 `config.example.yml`）。如果没有生成，也可随时运行 `pnpm nocobase config init` 按模板创建。

日常部署最常调整的配置分区都在 `config.yml` 中：

| 配置分区 | 用途说明 |
| --- | --- |
| `app.publicOrigin` | 浏览器实际访问的协议、域名与端口（不含 `/main` 等挂载路径），用于登录回调与对外链接 |
| `database` | 默认数据库连接与方言（SQLite、PostgreSQL、MySQL 等），首次启动前必配 |
| `secrets.keys` | 加密主密钥，用于派生登录会话密钥并加密存储敏感凭据 |
| `users.initialAdmin` | 空用户表首次初始化时创建的管理员账号与密码（之后改这里不会重置已有账号） |
| `drive` | 文件存储磁盘，默认本地 `storage/`，生产可切换为 S3 或阿里云 OSS（详见[文件存储](../foundation/file-storage.md)） |
| `logging` / `api` | 日志级别与轮换、接口请求体上限、超时与限流保护 |
| `config` | 运行时配置库、运维锁定 `config.locked`、多实例通知与同步设置 |

编辑 `config.yml` 时记住三条基本规则：

- **不要提交到 Git**：`config.yml` 通常包含数据库密码和主密钥，只保留在对应环境的部署目录中。
- **YAML 不会展开 `${VAR}`**：在 `config.yml` 里写 `${DB_PASSWORD}` 会被当作普通字面字符串；要从环境变量注入，直接设置对应的环境变量即可（运行 `pnpm nocobase config env` 可查看支持的变量名）。
- **改完先体检**：修改部署配置后需重启应用生效，重启前可跑一次 `pnpm nocobase config check` 验证格式与连通性。

## 开启运行时配置库

如果只靠 `config.yml`，每次改应用名称、调登录开关或配通知渠道都得登录服务器改文件再重启。为了让管理员直接在网页后台（或通过命令行）**在线修改配置**，并且重启不丢、多实例自动同步，需要启用运行时配置库（Store）。

官方模板已注册 `@nocobase/app-plugin-config` 并连接默认数据库，因此**默认已开启 `database` 配置库**。在自定义应用或显式声明时，可在 `config.yml` 中配置：

```yaml
config:
  store:
    type: database # 默认开启；改为 none 可关闭在线修改
```

也可以用环境变量 `APP_CONFIG_STORE=database`（或 `APP_CONFIG_STORE=none`）控制开关。几点注意事项：

- **敏感值自动加密**：在线保存的 SMTP 密码、OAuth Secret、推送私钥等会自动使用 `secrets.keys` 加密后写入数据库，页面和命令输出中均脱敏显示，因此必须配置并妥善保存 `secrets.keys`。
- **多实例自动同步**：任意实例保存修改后，其他实例默认每 30 秒轮询拉取新版本（`config.sync.pollIntervalMs`）；若接入了共享通知适配器（`config.notifier.adapter`），可即时广播同步。
- **支持扩展外部配置中心**：除内置 `database` 外，也可以通过自定义插件接入 Nacos、Consul 等外部配置中心。
- **关闭不会清空历史覆盖**：把 `config.store.type` 改为 `none` 会停用在线修改并退回 `config.yml`，但数据库中已保存的覆盖记录仍在，重新打开后会再次生效；若要彻底清除，执行 `pnpm nocobase config store clear`。

## 目前支持在线修改的配置

开启 Store 后，每个业务模块都在自己的系统设置页里独立管理在线配置，按各自页面和操作权限生效，不需要也不提供把所有配置堆在一起的单一总表：

| 系统设置入口 | 支持在线修改的内容 | 生效方式 |
| --- | --- | --- |
| [外观](../foundation/appearance.md)（`/settings/appearance`） | 应用名称、默认语言、Logo / Favicon / 水印、默认配色与主题、侧栏样式与页脚 | 即时生效 |
| [身份认证](../foundation/authentication.md)（`/settings/authentication`） | 账号密码注册与登录开关、密码重置、OAuth / SSO / LDAP 等认证方式 | 常用项即时生效，底层项需重启 |
| [API 密钥](../foundation/api-keys.md)（`/settings/api-keys`） | 个人密钥最长/默认有效期、是否允许「与本人权限相同」、闲置自动停用天数 | 即时生效 |
| [通知](../foundation/notifications.md)（`/settings/notifications`） | 站内信、邮件通道与发件服务、Webhook、短信、浏览器推送渠道 | 即时生效 |
| [邮箱](../foundation/mail/overview.md)（`/settings/mail`） | 邮箱服务商（OAuth / IMAP / SMTP）、同步间隔与批次等设置 | 即时生效 |
| [定时任务](../foundation/schedules.md)（`/settings/schedules`） | 执行历史保留天数、单任务最大保留记录数等 | 即时生效（后端切换需重启） |
| [AI › MCP](../foundation/agents/cli-and-mcp.md)（`/settings/mcp`） | 应用作为 MCP 服务的开关、请求限制与允许暴露的工具 | 即时生效 |
| [审计日志](../foundation/audit-logs.md)（`/settings/system/audit-logs`，企业版） | 审计日志保留天数 | 即时生效 |

另外，少数未做独立页面的可写项（例如日志级别 `logging.level`、并发默认设置 `concurrency.default`）也可以直接用 `pnpm nocobase config set` 在线修改。任何在线修改过的项，都可以随时在对应页面点击 **恢复默认**，或用 `pnpm nocobase config unset <路径>` 清除 Store 覆盖并自动回退到下层值（**不要通过写入空字符串来清空**）。

## 配置分层与覆盖关系

当一个应用同时有代码默认值、`config.yml`、运行时 Store 和环境变量时，可以用下面这张图一次看清它们的归属与覆盖顺序：

::figure config-layers | NocoBase 3 配置分层与归属示意图

### 四层配置来源与三类权限

配置按**从左到右（优先级由低到高）**逐层合并，后一层覆盖前一层：

1. **代码里的 config（`server/config/*.ts`）**：定义出厂默认值，并预先划定三类权限（运维只能进一步收紧，不能放宽）：
   - **启动项（`bootstrap`）**：启动连库前必须就绪的基础参数（如 `database`、`secrets`、`server`、`config`、`snowflake`），**永远不能在线修改**；
   - **普通项（默认只读）**：常规静态部署参数（如 `app.publicOrigin`、`drive`、`api`），仅在 `config.yml` 或环境变量中修改；
   - **可写项（`writable`）**：显式开放运行期修改的配置，启用 Store 后可在界面或 CLI 在线修改。
2. **`config.yml`**：部署配置文件，由运维管理。必放启动项和只读项，也可以为可写项留一份基线值。
3. **Store（默认 `database`，可扩展外部配置中心）**：运行时覆盖层，**只保存实际在线改过的可写项**。删除覆盖值后自动回退到 `config.yml` 或代码默认值。
4. **环境变量（`ENV`）**：优先级最高，强制覆盖 `config.yml` 和 Store（适合容器注入密码、密钥或临时接管）。只有模块显式声明映射的变量才会被读取，被环境变量接管的项在页面上会显示为只读。

*(补充：离线命令行在单次执行过程中还可能使用仅在本次进程内生效、不落盘的临时 `runtime` 覆盖。)*

### 两种落地方式：动静分离与纯静态

- **动静分离（默认，推荐）**：保持 `config.store.type: database`。运维在 `config.yml`（或容器环境变量）中管好数据库、密钥、存储和启动参数；管理员日常在各系统设置页里在线改外观、登录方式、通知和邮箱，修改自动加密落库并同步给集群内所有实例。
- **纯静态模式（可选）**：在 `config.yml` 中设为 `config.store.type: none`（或设 `APP_CONFIG_STORE=none`）。适合严格 GitOps 或禁止后台改参数的场景——所有自定义配置都集中在 `config.yml` 与环境变量中，改完重启生效，零运行期漂移。

在极简容器或 PaaS 场景中，也可以不放置 `config.yml`，直接靠环境变量提供启动引导参数，再配合 Store 管理可写配置。

### 运维锁定、环境变量覆盖与排查

- **运维锁定（`config.locked`）**：如果不想让管理员在页面修改某个原本可写的配置，可以在 `config.yml` 中锁定路径，例如：

```yaml
config:
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

被锁定的项在页面上和配置库写入时都会变为只读。

- **为什么改了 `config.yml` 却没生效？** 常见原因有两个：数据库 Store 里已经保存过在线覆盖值，或者环境变量压住了它。跑一次下面的探针命令，就能一目了然看到每一层的值以及最终生效层：

```bash
pnpm nocobase config get logging.level --explain
```

如果确认是被 Store 覆盖，执行 `pnpm nocobase config unset logging.level --target store` 即可退回 `config.yml` 基线。

- **多实例集群配置提醒**：不要给每台机器各维护一份不同的 `config.yml`——全集群共享同一份静态 `config.yml`（或同一组环境变量），只为每个实例单独注入实例独有变量（如 `APP_CONFIG_NODE_ID` 和 `SNOWFLAKE_WORKER_ID`），动态配置交给共享 Store 同步。

## 常用配置命令与密钥轮换

在源码目录使用 `pnpm nocobase ...`（生产构建产物目录下使用 `node dist/cli/index.js ...`），日常记住这几条高频命令即可：

```bash
# 1. 启动前全量体检（校验配置格式、必填项与数据库连接）
pnpm nocobase config check

# 2. 查看生效值与各层来源，以及支持哪些环境变量
pnpm nocobase config get <路径> --explain
pnpm nocobase config env --missing-required

# 3. 安全写入或重置（默认 --target auto：可写项走 Store，只读项写 config.yml）
pnpm nocobase config set logging.level=debug --dry-run
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config unset logging.level

# 4. 多实例同步巡检（查看各节点在线状态、版本号、待重启项与配置漂移）
pnpm nocobase config status

# 5. 导出、导入或清空运行时配置库（跨环境复制数据库后建议先 clear）
pnpm nocobase config store export --file config-store.json
pnpm nocobase config store import config-store.json --dry-run
pnpm nocobase config store clear
```

> [!IMPORTANT]
> **轮换 `secrets.keys` 主密钥**：把新生成的高版本密钥（如 `openssl rand -hex 32`）放到 `secrets.keys` 列表首位并**保留旧密钥**（环境变量写法：`SECRETS_KEYS=2:<新密钥>,1:<旧密钥>`），依次运行 `pnpm nocobase secrets rotate --dry-run` → `pnpm nocobase secrets rotate` 重加密存量密文，再用 `pnpm nocobase secrets status` 确认已无旧密钥依赖后再删除旧密钥。更换主密钥会使现有登录会话失效，成员需重新登录。

如果还原数据库到另一套环境后启动告警 `CONFIG_STORE_UNSEALABLE`，说明新环境的 `secrets.keys` 解不开原环境加密的 Store 条目——补回原密钥后按上面流程轮换，或用 `config set --target store --from-env` / `config store clear` 覆盖或清除即可恢复。

## 相关文档

- 在线修改外观与默认语言：[外观](../foundation/appearance.md)
- 配置本地磁盘与对象存储：[文件存储](../foundation/file-storage.md)
- 生产上线与多实例部署：[生产部署](deployment/overview.md)与[集群部署](cluster/overview.md)
- 完整配置字段字典、环境变量清单与 CLI 参考：[配置项参考](../../core/reference/configuration.md)与[命令行参考](../../core/reference/cli.md)
- 为应用和插件新增配置段或扩展外部配置中心：[应用配置开发](../../core/developing-apps/configuration-and-settings.md)
