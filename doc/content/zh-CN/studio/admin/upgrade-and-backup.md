---
title: 升级与备份
description: 备份并恢复 Studio 数据，升级服务端、执行机和 CLI。
---

## 备份

同时保存数据库、配置、加密密钥和文件。下面以[部署指南](../setup/install.md)中的 Compose 与 PostgreSQL 为例。

| 内容 | 保存什么 |
| --- | --- |
| 数据库 | PostgreSQL 导出或数据库服务提供的备份 |
| 配置 | `config.yml`、Compose 文件及其他实际使用的配置文件 |
| 密钥 | `config.yml` 中的 `secrets.keys`，以及推送私钥 |
| 文件 | `storage` 目录及对象存储中的文件、技能和制品 |

在部署目录执行：

```bash
mkdir -p backup
BACKUP_FILE="backup/studio-$(date +%F-%H%M%S).dump"
docker compose exec -T postgres pg_dump -U studio -Fc studio > "$BACKUP_FILE"
printf '%s\n' "$BACKUP_FILE"
```

数据库用户名和名称按实际配置调整。备份期间暂停写入，或使用能保持数据库与文件一致的快照方案。业务应用的数据库需要另行备份。

## 恢复

1. 停止 Studio，保留当前数据副本。
2. 恢复同一备份时间点的配置、密钥、文件和数据库。
3. 使用备份对应的镜像版本启动。
4. 检查登录、项目任务、文件下载和 Git 连接。

恢复前，核对备份时间和目标数据库。将下例的文件名换成备份命令输出的路径，用户名和数据库名按实际配置填写。目标数据库应为空。

```bash
BACKUP_FILE="backup/studio-2026-12-18-093000.dump"
docker compose exec -T postgres pg_restore -U studio -d studio < "$BACKUP_FILE"
```

已有数据的数据库应先按团队的恢复流程处理，避免把备份叠加到现有记录。恢复时必须保留 `config.yml` 中原有的 `secrets.keys`。

## 升级 Studio

专业版和企业版升级前，先在[设置 › 授权](../setup/license.md)中点「检查更新」，确认目标版本在可升级范围内。

1. 完成备份，选择当前版本类型对应的新镜像标签。社区版使用[部署指南](../setup/install.md)中的公开仓库，专业版和企业版使用交付的镜像仓库。
2. 更新 Compose 文件中的 `services.studio.image`。
3. 拉取并重建 Studio 容器。

```bash
docker compose pull studio
docker compose up -d studio
docker compose ps
docker compose logs --tail=100 studio
```

数据库迁移随启动执行。确认服务健康，并检查登录、任务和运行环境。

回退到旧镜像前，确认数据库兼容；需要回滚迁移时，恢复升级前的数据库和文件备份，再启动对应旧版本。

## 更新执行机和 CLI

执行机可自动更新，也可在机器上运行：

```bash
nocobase-runner update
nb-studio update
```

`nb-studio update` 同步更新已安装的技能。版本不兼容时，运行环境页面会提示升级。
