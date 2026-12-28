---
title: 使用 PM2 部署（app-installer）
metaDescription: 在开发机构建 NocoBase 3 部署归档并上传，在 Linux 服务器通过 @nocobase/app-installer 完成安装、PM2 进程托管、开机自启、安全升级与一键回退。
---

使用 PM2 部署时，官方工具 `@nocobase/app-installer` 会把构建好的部署包安装到独立目录中，自动管理配置、数据库迁移、版本目录切换、停机备份与回退，并交由 PM2 托管运行。应用源码留在开发机，服务器的配置与业务数据保存在版本目录之外，升级和回退互不污染。

## 部署前准备

> [!WARNING]
> 下文直接使用服务器 IP 和 HTTP 访问仅用于内网验证。面向公网开放前，请先按[配置反向代理与 HTTPS](reverse-proxy.md) 完成域名、HTTPS 与反向代理配置。

- **开发机**：Node.js 24+、pnpm 11，应用已通过测试（尚未创建应用请先参阅[创建并启动应用](../../start/create-and-start.md)）。
- **目标服务器**：Linux（或 macOS；Windows 请使用 WSL）、Node.js 24+、全局安装的 PM2 4.3+（`npm install -g pm2`；不要用 `npx pm2`，否则 `pm2 startup` 无法正确生成开机服务）。

下文以 **Linux x64/glibc、SQLite 单实例**为例：SSH 目标 `deploy@server`、安装目录 `/srv/nocobase/my-app`、PM2 进程名 `nocobase-my-app`、端口 `13000`、挂载路径 `/main`。如使用 PostgreSQL / MySQL 等外部数据库，先在源码中安装对应驱动（如 `pnpm add @nocobase/db-postgres`）再打包。

> **除了本地打包归档（`--archive`），`app-installer` 也支持 `--app <包名>`**：如果应用已发布到私有或公共 npm 仓库，可以直接在服务器执行 `npx --yes @nocobase/app-installer install /srv/nocobase/crm --app @acme/crm --origin https://crm.example.com`（需服务器安装 pnpm 11+ 并具备构建所需内存与磁盘），后续同样用 `upgrade` 升级。

## 使用 Agent 部署

让本地 Agent 连接目标服务器并提前准备好服务账号权限，密码和凭据通过安全方式提供，不写入提示词。

### 首次部署

```prompt
请在开发机构建、打包并上传当前应用，再在服务器运行 @nocobase/app-installer 完成首次安装，并交由 PM2 托管。

服务器：<SSH 用户和地址>
安装目录：<服务器上的绝对路径，例如 /srv/nocobase/my-app>
访问地址：<包含应用路径的完整 URL，例如 https://apps.example.com/main/>
数据库：新建 SQLite 数据库，不导入开发数据或示例数据

请安全设置初始管理员密码，保持配置与业务数据独立于版本目录。
部署后检查登录、主要业务读写并重启一次应用确认持久化，告诉我访问地址、状态检查结果，以及开机自启是否已配好。
```

### 部署新版本

```prompt
请在开发机构建、打包并上传当前项目的新版本，再在原服务器使用 @nocobase/app-installer upgrade 完成更新。

服务器：<SSH 用户和地址>
原安装目录：<服务器上的绝对路径>
允许停机时间：<维护窗口>

保留原来的访问地址、config.yml、secrets.keys、数据库和上传文件，不要重新初始化。
先查看更新计划并确认备份范围，再执行升级并验证旧数据、权限与新功能；若失败，说明自动回退结果及对数据的影响。
```

## 手动首次安装

分工建议保留两个终端：**开发机终端**负责构建、打包和上传；**服务器终端**（始终使用同一服务账号）负责执行全部 `@nocobase/app-installer` 与 `pm2` 命令。

### 构建部署包并准备服务器

在**开发机**的应用源码目录构建面向目标服务器的部署包：

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

产物位于 `storage/exports/dist.tar.gz`，内含编译产物、生产依赖和配置模板，不含开发数据与密钥，服务器无需再跑 `pnpm install`。ARM64 服务器将 `--target` 改为 `linux-arm64`，Alpine 等 musl 环境改用对应的 musl 目标。

上传部署包到服务器：

```bash
scp storage/exports/dist.tar.gz deploy@server:/tmp/my-app.tar.gz
```

登录**服务器**检查 Node 与 PM2，并准备一个全新空目录：

```bash
node --version
node -p "process.platform + '-' + process.arch"
command -v pm2 || npm install -g pm2

sudo mkdir -p /srv/nocobase/my-app
sudo chown "$(id -u):$(id -g)" /srv/nocobase/my-app
```

### 运行 app-installer 安装与配置访问地址

在**服务器**同一终端中设置初始管理员密码变量、运行安装并立即清除环境变量（将 `YOUR_SERVER_IP` 换为实际地址）：

```bash
read -r -s -p 'Initial admin password: ' MY_APP_ADMIN_PASSWORD
export MY_APP_ADMIN_PASSWORD

npx --yes @nocobase/app-installer install /srv/nocobase/my-app \
  --archive /tmp/my-app.tar.gz \
  --origin http://YOUR_SERVER_IP:13000 \
  --base-path /main \
  --host 0.0.0.0 \
  --port 13000 \
  --name nocobase-my-app \
  --dialect sqlite \
  --set app.sampleData=false \
  --set-from-env users.initialAdmin.password=MY_APP_ADMIN_PASSWORD \
  --json

unset MY_APP_ADMIN_PASSWORD
```

*(测试预览期如需指定预发布标签，可将 `@nocobase/app-installer` 写为 `@nocobase/app-installer@beta` 或固定版本号；密码一律走 `--set-from-env`，不要直接写进 `--set`。)*

- **连接外部数据库（如 PostgreSQL）**：把 `--dialect` 改为 `postgres`，配合 `--set database.connections.main.host=...`、`--set database.connections.main.username=...` 和 `--set-from-env database.connections.main.password=...` 传入连接参数。
- **配合同机反向代理与 HTTPS**：将安装参数中的地址改为 `--origin https://apps.example.com --base-path /main --host 127.0.0.1 --port 13000`，再按[配置反向代理与 HTTPS](reverse-proxy.md) 配置 Nginx。

### 检查状态、配置开机自启与验证持久化

查看安装器状态与健康接口：

```bash
npx --yes @nocobase/app-installer status --dir /srv/nocobase/my-app --json
curl --fail http://127.0.0.1:13000/main/api/healthz
```

确认 `result.health.ok` 为 `true`、`result.process.status` 为 `online`、`result.pending` 为 `null`。接着配置服务器开机自启（先执行 `pm2 startup` 打印出来的系统命令，再保存进程列表）：

```bash
pm2 startup
pm2 save
```

安装完成后目录结构清晰分离了配置、数据与发布版本：

```text
/srv/nocobase/my-app/
├── installer.json    # 安装元数据与来源记录
├── app.env           # 端口、origin 与挂载路径等运行环境变量
├── config.yml        # 应用配置与 secrets.keys
├── storage/          # SQLite 数据库与上传文件
├── logs/             # 运行日志
├── backups/          # 升级前的自动备份
├── current -> releases/<release>/app
└── releases/
```

打开浏览器登录，创建一条业务记录并测试上传文件，然后执行 `pm2 restart nocobase-my-app`，重新登录确认记录、文件与权限完好保留。

## 手动部署新版本

### 构建上传与查看更新计划

在**开发机**重新构建部署包并上传到服务器（注意重新构建会覆盖本地 `storage/exports/dist.tar.gz`，需要保留旧包请先另存）：

```bash
pnpm build --target linux-x64 --node-version 24 --tar
scp storage/exports/dist.tar.gz deploy@server:/tmp/my-app-new.tar.gz
```

在**服务器**先查状态，再运行不带末尾 `--yes` 的 `upgrade` 预览更新计划（无需再传 `--origin`、`--port`、`--set` 等首次安装参数）：

```bash
npx --yes @nocobase/app-installer status --dir /srv/nocobase/my-app --json

npx --yes @nocobase/app-installer upgrade \
  --dir /srv/nocobase/my-app \
  --archive /tmp/my-app-new.tar.gz --json
```

有变更时预检会返回 `CONFIRMATION_REQUIRED`，清晰列出预计停机、备份范围与待执行迁移；此时旧版本仍在正常运行，尚未切换。

### 确认备份范围并执行升级

- **自动备份范围**：安装器停机后会自动备份配置中可识别的 SQLite 数据库、`config.yml` 和 `app.env`。
- **需另行备份的范围**：上传文件（`storage/`）、外部数据库（PostgreSQL / MySQL 等）与对象存储需提前手动备份；使用外部数据库时，备份完成后在升级命令末尾加上 `--backup-done`。
- **历史迁移校验值提醒**：如果预检返回 `CHECKSUM_REPAIR_REQUIRED`，说明历史迁移或种子内容有变动——请先核对版本升级说明确认合理，再按预检结果传入对应的 `--repair-checksums <token>`（普通 `--yes` 不会自动跳过该检查）。

确认无误后在末尾加上 `--yes` 执行升级（注意：开头的 `npx --yes` 仅确认下载安装器，末尾的 `--yes` 才真正确认执行升级）：

```bash
npx --yes @nocobase/app-installer upgrade \
  --dir /srv/nocobase/my-app \
  --archive /tmp/my-app-new.tar.gz --yes --json
```

升级完成后再执行一次 `status`，并登录业务界面核对旧数据、权限与新功能。安装器默认保留最近 3 个 release（可通过 `--keep` 调整）。

### 更新失败与回退

升级若中途失败，先执行 `status` 查看当前运行版本和 `pending` 状态，不要盲目重新初始化：退出码 `3` 表示失败后已自动回退到旧版，退出码 `4` 表示回退也失败且应用处于停机状态，请结合输出中的 `error.suggestions` 处理。

需要主动回退到上一个 release 时，先预演再确认执行：

```bash
# 1. 查看回退计划与数据影响
npx --yes @nocobase/app-installer rollback --dir /srv/nocobase/my-app --json

# 2. 确认后执行回退
npx --yes @nocobase/app-installer rollback --dir /srv/nocobase/my-app --yes --json
```

> 执行过数据库迁移的升级在回退时会恢复停机前的 SQLite 备份，备份之后的新增写入会丢失；外部数据库和上传文件需走各自恢复流程。仅在确认旧版代码兼容当前数据库结构时，才考虑加 `--no-restore`。

## 日常管理与常见问题

以下常用 PM2 命令在**服务器**使用原服务账号执行：

```bash
pm2 status nocobase-my-app
pm2 logs nocobase-my-app --lines 100
pm2 restart nocobase-my-app
pm2 stop nocobase-my-app
```

需要调整监听端口、挂载路径或 `APP_PUBLIC_ORIGIN` 时，直接编辑安装目录中的 `app.env`（不要手工覆盖 `current` 软链或改动 `releases/` 内的文件），再重启进程并核对反向代理。

| 常见现象 | 处理方式 |
| --- | --- |
| `PORT_IN_USE` | 为当前应用更换空闲端口，并同步更新 `--origin` 与反向代理配置 |
| `DRIVER_MISSING` | 在应用源码的 `dependencies` 中安装目标数据库驱动后重新打包 |
| `START_FAILED` | 查看返回结果中的日志路径或安装目录 `logs/`，排查配置、数据库与迁移报错 |
| `status` 正常但浏览器无法访问 | 检查监听地址、端口防火墙、DNS、反向代理以及入口路径（如 `/main/`） |

## 相关文档

- 返回部署总览与方式对比：[生产部署概览](overview.md)
- 配置域名、HTTPS 与 WebSocket 转发：[配置反向代理与 HTTPS](reverse-proxy.md)
- 了解 `config.yml`、运行时配置库与主密钥管理：[应用配置](../configuration.md)
- 升级框架依赖与多实例部署：[版本升级](../upgrade.md)与[集群部署概览](../cluster/overview.md)
