---
title: 升级与备份
metaDescription: 备份 Studio 数据库、配置、密钥与存储文件，安全升级 Studio 服务端、执行机与 CLI，并在异常时执行一致回滚与验证。
---

定期备份并按规范升级，可以在获取 Studio 新能力与安全修复的同时，保证任务数据、加密凭据和附件产物在任何异常下都能完整恢复。每次升级前都建议先完成一次一致性备份。

## 备份策略

完整备份必须同时覆盖数据库、配置文件、加密密钥和持久化文件四类数据，缺一不可：

| 备份内容 | 包含范围 | 说明 |
| --- | --- | --- |
| 数据库 | PostgreSQL 导出文件或托管数据库快照 | 保存项目、任务、权限、运行记录与元数据 |
| 配置文件 | `config.yml`、Compose 文件及反向代理配置 | 还原实例运行参数与集成入口 |
| 加密密钥 | `config.yml` 中的 `secrets.keys` 及 `push.privateKey` | 丢失密钥会导致已保存凭据无法解密、推送订阅失效 |
| 文件与产物 | 本地 `storage` 目录，或 S3 / OSS 中的附件、技能与制品 | 业务应用自身的数据需按业务库方案另行备份 |

以[部署 Studio](../setup/install.md) 中的 Docker Compose 与 PostgreSQL 为例，在部署目录执行数据库逻辑导出：

```bash
mkdir -p backup
BACKUP_FILE="backup/studio-$(date +%F-%H%M%S).dump"
docker compose exec -T postgres pg_dump -U studio -Fc studio > "$BACKUP_FILE"
printf '%s\n' "$BACKUP_FILE"
```

请按实际环境替换数据库用户名和库名。为保证数据库记录与文件存储一致，建议在备份窗口暂停写入，或使用支持一致性快照的存储服务。

## 升级 Studio

Compose 文件默认使用 `latest` 标签（见[部署 Studio](../setup/install.md)），升级时重新拉取镜像即可：

1. 完成数据库、配置、密钥和持久化文件的完整备份，并记下当前的 Studio 版本号，回滚时要用。
2. 确认部署目录中 Compose 文件的 `services.studio.image` 使用 `latest` 标签。只有需要指定版本时才改用版本号标签，例如商业授权的升级有效期已过。
3. 拉取新镜像并重建 Studio 容器：

```bash
docker compose pull studio
docker compose up -d studio
docker compose ps
docker compose logs --tail=100 studio
```

Studio 启动时会自动执行所需的数据库迁移。容器状态变为健康后，依次验证账号登录、项目任务列表、附件下载、Git 连接和运行环境在线状态。

## 更新执行机与 CLI

Studio 服务端升级后，执行机和本地 CLI 均直接从当前连接的 Studio 实例获取匹配版本，无需额外配置外部镜像源：

- **执行机（`nocobase-runner`）**：通过安装脚本部署的执行机默认开启自动更新，会在两次任务间隙自动升级；也可在执行机上手动执行 `nocobase-runner update`（多实例连接时用 `--server` 指定来源），完整选项见[nocobase-runner 命令参考](../reference/runner.md)。
- **本地 CLI（`nb-studio`）**：运行 `nb-studio update` 会同步升级 CLI 并自动刷新已注册的本地编码工具技能，完整说明见[nb-studio 命令参考](../reference/cli.md)。

当执行机或 CLI 版本与服务端不兼容时，Studio 的运行环境页面和 CLI 终端输出会主动提示升级。

## 回滚验证

当升级后出现不可预期的兼容性问题或需要灾难恢复时，请严格按同一时间点的备份执行回滚：

1. 停止当前 Studio 服务，并先为现有异常状态保留一份独立副本。
2. 恢复同一备份时间点的 `config.yml`（特别是完整的 `secrets.keys` 与 `push.privateKey`）、存储文件和数据库。
3. 使用与该备份时间点对应的 Studio 镜像版本启动服务。
4. 逐项验证登录、任务详情、附件下载、Git 连接和执行机心跳是否恢复正常。

以 PostgreSQL 逻辑备份为例，向**空数据库**导入备份文件（请替换实际备份路径、用户名和库名）：

```bash
BACKUP_FILE="backup/studio-2026-12-18-093000.dump"
docker compose exec -T postgres pg_restore -U studio -d studio < "$BACKUP_FILE"
```

> [!WARNING] 回滚版本与迁移限制
> - 已有数据的数据库切勿直接覆盖导入，需先按团队恢复流程清空或切换到全新空库，避免数据叠加冲突。
> - 如果新版本包含不可逆的数据库结构或数据迁移，切勿仅把镜像标签改回旧版本；必须先恢复升级前的数据库与文件备份，再启动旧版本镜像。
> - 恢复时必须保留原有 `secrets.keys`，否则已加密存储的 Git 凭据、运行变量和推送订阅将无法解密。
