---
title: 应用配置
metaDescription: 了解如何在 NocoBase 3 中初始化和填写 config.yml、配置常用部署参数、配合环境变量覆盖与在线配置开关、执行 config check 体检及保护和轮换 secrets.keys 主密钥。
---

NocoBase 3 的部署参数集中保存在应用根目录的 `config.yml` 中。本页说明如何初始化和填写 `config.yml`、处理环境变量覆盖与在线配置开关，以及在修改前后做好校验与密钥保护。

## 初始化 config.yml

创建并初始化应用后，应用根目录会生成一份 `config.yml`（以及带完整注释的模板 `config.example.yml`）。如果部署目录还没有配置文件，可直接按模板初始化：

```bash
pnpm nocobase config init
```

也可以指定数据库方言快速生成初始连接与密钥（例如 `pnpm nocobase config init --dialect sqlite` 或 `--dialect postgres`）。

编辑 `config.yml` 时牢记三条基本规则：

- **不要提交到 Git**：`config.yml` 通常包含数据库密码与加密主密钥，只保留在对应环境的部署目录中，仓库内只提交 `config.example.yml`。
- **YAML 不会展开 `${VAR}`**：在 `config.yml` 里写 `${DB_PASSWORD}` 会被当作普通字符串读取。需要通过环境注入时，直接设置对应的环境变量即可。
- **支持指定替代路径**：若文件不在根目录或需要按环境切换，可通过环境变量 `APP_CONFIG_FILE` 指定路径（相对路径按部署根目录解析）；未设置时按顺序自动探测 `config.yml`、`config.yaml`、`config.toml`、`config.json`。

## 常用配置项

日常部署最常调整的配置分区如下：

| 配置分区 | 用途说明 |
| --- | --- |
| `server` | 监听地址（`host`，默认 `127.0.0.1`）与端口（`port`，默认 `13000`） |
| `app.publicOrigin` | 浏览器实际访问的协议、域名与端口（不含 `/main` 等挂载路径），用于登录回调与来源校验；不匹配会导致登录返回 `403 INVALID_ORIGIN` |
| `database` | 默认数据库连接与方言（SQLite、PostgreSQL、MySQL 等），首次启动前必配 |
| `secrets.keys` | 带版本的主密钥列表（`version:key`，当前密钥排首位），用于派生会话密钥并加密存储敏感凭据 |
| `users.initialAdmin` | 首次启动且用户表为空时创建的初始管理员账号与密码（之后改这里不会重置已有账号） |
| `drive` | 文件存储磁盘，默认本地 `storage/`，生产可切换为 S3 或阿里云 OSS（见[文件存储](../foundation/file-storage.md)） |
| `logging` / `api` | 日志级别与轮换、接口请求体上限、超时与限流保护 |
| `config` | 运行时配置库开关（`config.store.type`）、运维锁定（`config.locked`）与多实例同步参数 |

## 环境变量覆盖与在线配置开关

配置合并遵循从低到高顺序：`代码默认值` < `config.yml` < `在线保存的配置（Store）` < `环境变量`。运维日常只需记住三件事：

- **环境变量优先级高于 `config.yml` 与在线设置**：容器或 CI 注入已声明的环境变量（如 `DB_PASSWORD`、`SECRETS_KEYS`、`APP_PUBLIC_ORIGIN`）会强制覆盖文件与后台修改。运行 `pnpm nocobase config env` 可列出当前应用识别的全部变量名。
- **在线配置开关与锁定**：官方模板默认开启数据库配置库（`config.store.type: database`），管理员可在各模块系统设置页在线调整外观、认证、通知、API 密钥等可写项并跨实例同步。若需要纯静态部署（禁止后台改参数），将 `config.store.type` 设为 `none`（或设 `APP_CONFIG_STORE=none`）；若只想冻结个别可写项，加入 `config.locked` 即可：

```yaml
config:
  store:
    type: database # 改为 none 关闭在线修改
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

- **多实例部署保持文件一致**：集群内所有实例共享同一份 `config.yml`（或同一组静态环境变量），仅按节点单独注入实例标识（`APP_CONFIG_NODE_ID` 与 `SNOWFLAKE_WORKER_ID`）。

## 校验配置与保护主密钥

修改 `config.yml` 后需重启应用生效（生产构建产物目录下将 `pnpm nocobase` 替换为 `node dist/cli/index.js`）。重启前建议先做一次体检，定位异常或覆盖来源时配合以下三条命令：

```bash
# 1. 启动前全量体检（校验格式、必填项、密钥与数据库连接）
pnpm nocobase config check

# 2. 查看某个路径在各层的值及最终生效来源（排查“改了 config.yml 没生效”）
pnpm nocobase config get logging.level --explain

# 3. 检查是否遗漏必填环境变量
pnpm nocobase config env --missing-required
```

> [!IMPORTANT]
> **妥善备份并按步骤轮换 `secrets.keys`**：升级或迁移环境时必须保留原有主密钥，不要重复执行 `config init` 覆盖它。需要轮换密钥时，把新生成的高版本密钥（例如 `openssl rand -hex 32`）放到列表首位并**保留旧密钥**（环境变量写法：`SECRETS_KEYS=2:<新密钥>,1:<旧密钥>`），依次运行 `pnpm nocobase secrets rotate --dry-run` → `pnpm nocobase secrets rotate`，用 `pnpm nocobase secrets status` 确认无旧密钥依赖后再移除旧密钥。更换主密钥会使现有登录会话失效。

若还原数据库到新环境后出现 `CONFIG_STORE_UNSEALABLE` 告警，说明新环境的 `secrets.keys` 无法解密原库密文——补回原密钥后按上述步骤轮换，或在对应设置页重新保存即可恢复。

## 相关文档

- 在线修改外观与默认语言：[外观](../foundation/appearance.md)
- 配置本地磁盘与对象存储：[文件存储](../foundation/file-storage.md)
- 生产上线与集群同步：[生产部署](deployment/overview.md)、[集群部署](cluster/overview.md)
- 完整配置分区字典、环境变量清单与错误码：[配置项参考](../../develop/reference/configuration.md)、[命令行参考](../../develop/reference/cli.md)
- 五层配置加载原理与自定义配置开发：[配置加载机制](../../develop/framework/configuration-loading.md)、[自定义配置](../../develop/app/configuration.md)
