---
title: 使用 Docker 部署
metaDescription: 在开发机构建 NocoBase 3 Docker 镜像，通过镜像仓库或镜像文件传到服务器，用 Docker Compose 完成首次部署、数据持久化验证、发布新版本与故障回退。
---

使用 Docker 部署时，开发机（或 CI）负责把应用源码构建为生产镜像，服务器只需通过 Docker Compose 挂载独立的 `config.yml` 和持久化存储目录运行。以下示例默认你已在应用源码目录中完成开发与测试（若尚未创建应用，请先参阅[创建并启动应用](../../start/create-and-start.md)）。

## 部署前准备

> [!WARNING]
> 下文使用服务器 IP 和 HTTP 访问的示例仅用于内网或可信环境验证。面向公网部署时，请先按[配置反向代理与 HTTPS](reverse-proxy.md) 备好域名、HTTPS 与反向代理，再登录管理员账号。

- **开发机**：Node.js 24+、pnpm 11、Docker，且应用目录保留模板自带的 `Dockerfile`、`Dockerfile.dockerignore`、`config.example.yml` 与 `pnpm-lock.yaml`。
- **目标服务器**：Docker 以及支持 `--wait` 的 Docker Compose 插件。

在开发机与服务器分别确认环境就绪：

```bash
docker version
docker compose version
```

下文以 **Linux x64、SQLite 单实例**、应用与 Compose 项目名 `my-app`、端口 `13000` 为例。如果生产使用 PostgreSQL、MySQL 等外部数据库，先在应用中安装对应驱动（如 `pnpm add @nocobase/db-postgres`）再构建镜像；同机部署多个应用时，请使用各自独立的项目名、部署目录与端口。

## 使用 Agent 部署

如果你使用本地 Coding Agent（如 Codex、Claude Code 等）协助上线，先确保 Agent 能通过 SSH 连接目标服务器并具备 Docker 权限（使用镜像仓库时提前登录仓库）。密码和凭据请通过安全渠道或环境变量提供，不要直接写进提示词。应用自带的 `AGENTS.md` 和部署 Skill 会自动引导 Agent 遵循对应版本的检查流程。

### 首次部署

将尖括号内的环境信息替换为实际值后交给本地 Agent：

```prompt
请把当前应用用 Docker 部署到我的服务器，这是首次部署。

服务器：<SSH 用户和地址>
部署目录：<服务器上的绝对路径，例如 /srv/nocobase/my-app>
访问地址：<包含应用路径的完整 URL，例如 https://apps.example.com/main/>
数据库：新建 SQLite 数据库，不导入开发数据或示例数据
镜像传输：导出镜像文件后通过 SSH 传到服务器

请初始化生产 config.yml 并安全设置初始管理员密码，挂载独立的配置和持久化目录，确保重建容器后数据不丢失。
部署后检查登录、主要业务读写并重建一次容器验证持久化，完成后告诉我访问地址和检查结果。
```

使用镜像仓库时，将“镜像传输”改为“推送到 `<镜像仓库地址>` 后在服务器拉取”。

### 部署新版本

在已更新并通过测试的应用源码目录中执行：

```prompt
请将当前应用的新版本通过 Docker 部署到原服务器，替换正在运行的版本。

服务器：<SSH 用户和地址>
原部署目录：<服务器上的绝对路径>
Compose 项目名：<原项目名>
新镜像标签：<例如 my-app:2>
允许停机时间：<维护窗口>

沿用现有的镜像传输方式、访问地址、config.yml、secrets.keys 和业务数据，不要重新初始化。
先检查数据库迁移变化并完成停机备份，再切换镜像并验证旧数据、权限与新功能；若部署失败，说明能否安全回退及对数据的影响。
```

## 手动首次部署

### 构建并传输镜像

在开发机的应用源码根目录构建生产镜像（Dockerfile 会自动安装依赖并编译，无需先手工跑 `pnpm build`）：

```bash
docker build --platform linux/amd64 -t my-app:1 .
```

ARM64 服务器将平台改为 `linux/arm64`。如果你希望先在本地构建好 `dist/` 再打轻量镜像，也可以先运行 `pnpm build --target linux-x64`，再加 `--build-arg DIST=prebuilt` 构建。

> 镜像只包含运行代码与生产依赖，不含开发配置、开发数据库或上传文件；`Dockerfile.dockerignore` 负责排除这些本地文件，请勿删除。

构建与运行在同一台机器上时可跳过传输，否则任选一种方式将镜像送到服务器：

**方式 A：通过镜像仓库（推荐）**

```bash
# 开发机推送
docker tag my-app:1 registry.example.com/team/my-app:1
docker login registry.example.com
docker push registry.example.com/team/my-app:1

# 服务器拉取并打上统一的本地标签
docker login registry.example.com
docker pull registry.example.com/team/my-app:1
docker tag registry.example.com/team/my-app:1 my-app:1
```

**方式 B：导出镜像文件并通过 SSH 传输**

```bash
# 开发机导出并上传
docker save -o my-app-1.tar my-app:1
scp my-app-1.tar deploy@server:/tmp/my-app-1.tar

# 服务器导入
docker load -i /tmp/my-app-1.tar
```

### 准备部署目录与初始化配置

以下命令均在**服务器**执行。新建独立部署目录并将属主设为容器内默认运行用户（UID `1000`）：

```bash
mkdir -p "$HOME/my-app-deploy/storage"
cd "$HOME/my-app-deploy"
sudo chown 1000:1000 . storage
```

利用镜像内置的 CLI 生成 `config.yml` 并安全写入初始管理员密码（不把密码留在命令历史中）：

```bash
docker run --rm \
  --mount "type=bind,src=$PWD,dst=/config" \
  my-app:1 \
  node dist/cli/index.js config init \
  --dialect sqlite \
  --config /config/config.yml

read -r -s -p 'Initial admin password: ' MY_APP_ADMIN_PASSWORD
export MY_APP_ADMIN_PASSWORD

docker run --rm \
  -e MY_APP_ADMIN_PASSWORD \
  -e APP_CONFIG_FILE=/config/config.yml \
  --mount "type=bind,src=$PWD,dst=/config" \
  my-app:1 \
  node dist/cli/index.js config set \
  --from-env users.initialAdmin.password=MY_APP_ADMIN_PASSWORD

unset MY_APP_ADMIN_PASSWORD
```

默认管理员用户名为 `nocobase`，仅在首次空库初始化时创建。请妥善保管并限制访问 `config.yml`（内含加密主密钥 `secrets.keys`），后续更新版本切勿重新执行 `config init`。

### 配置 Docker Compose 并启动

在部署目录创建 `docker-compose.yml`（将 `YOUR_SERVER_IP` 替换为实际访问地址）：

```bash
sudo tee docker-compose.yml > /dev/null <<'YAML'
services:
  app:
    image: my-app:1
    init: true
    restart: unless-stopped
    ports:
      - '13000:13000'
    environment:
      APP_BASE_PATH: /main
      APP_PUBLIC_ORIGIN: http://YOUR_SERVER_IP:13000
      APP_SAMPLE_DATA: 'false'
    volumes:
      - type: bind
        source: ./config.yml
        target: /app/config.yml
        read_only: true
        bind:
          create_host_path: false
      - type: bind
        source: ./storage
        target: /app/storage
        bind:
          create_host_path: false
YAML
```

- `config.yml` 以只读挂载，`storage/` 用来持久化 SQLite 数据库和上传文件；`create_host_path: false` 可防止路径写错时 Docker 静默创建空目录。
- `APP_PUBLIC_ORIGIN` 填写浏览器访问的协议、域名与端口，不含 `/main` 等路径；使用同机 Nginx 反向代理时，可将 `ports` 改为 `127.0.0.1:13000:13000` 并参照[配置反向代理与 HTTPS](reverse-proxy.md)。

先校验配置与数据库连接，再启动并等待健康检查通过：

```bash
docker compose -p my-app config --quiet

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect

docker compose -p my-app up -d --wait --wait-timeout 180
docker compose -p my-app ps
```

### 验证访问与数据持久化

检查健康接口返回 `ok: true`：

```bash
curl --fail http://YOUR_SERVER_IP:13000/main/api/healthz
```

打开 `http://YOUR_SERVER_IP:13000/main/` 用 `nocobase` 登录，测试创建一条业务记录与上传文件，然后强制重建容器确认数据不会丢失：

```bash
docker compose -p my-app up -d --force-recreate --wait --wait-timeout 180
```

重新登录并核对刚才的数据、附件和权限依然完整。

## 手动部署新版本

### 构建新镜像并备份数据

在开发机验证完新代码后，构建新标签镜像（如 `my-app:2`）并按同样方式传到服务器。在服务器停机并备份当前配置与数据（使用外部数据库或对象存储时，按对应工具在同时间点备份）：

```bash
cd "$HOME/my-app-deploy"
docker compose -p my-app stop

mkdir -p "$HOME/my-app-backups"
chmod 700 "$HOME/my-app-backups"

sudo tar -czf \
  "$HOME/my-app-backups/my-app-$(date +%Y%m%d-%H%M%S).tar.gz" \
  config.yml storage docker-compose.yml
```

### 检查迁移并切换版本

编辑 `docker-compose.yml` 将 `image: my-app:1` 改为 `image: my-app:2`（保留原挂载与原 `config.yml`），先用新镜像预演配置与数据库迁移：

```bash
docker compose -p my-app config --quiet

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db apply --dry-run --json

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db repair --dry-run --json
```

确认待执行迁移符合预期后（若提示历史迁移校验值变化，先核对版本升级说明，切勿盲目去掉 `--dry-run`），启动新版本并检查日志与业务功能：

```bash
docker compose -p my-app up -d --wait --wait-timeout 180
docker compose -p my-app ps
docker compose -p my-app logs --tail=100 app
```

### 回退与数据恢复

仅把 `image` 改回 `my-app:1` 只会回退程序代码，不会撤销已执行的数据库迁移。如果新版本已改动表结构或写入了不兼容数据，请先 `docker compose -p my-app stop`，再将发布前备份的数据库、文件、配置与旧镜像版本配套恢复（会丢失备份之后的新写入）。

## 日常启停与常见问题

```bash
# 停止并移除容器（保留宿主机上的 config.yml 与 storage/）
docker compose -p my-app down

# 启动应用
docker compose -p my-app up -d --wait --wait-timeout 180

# 修改 config.yml 或 Compose 环境变量后重建容器生效
docker compose -p my-app up -d --force-recreate --wait --wait-timeout 180
```

> 单独执行 `docker restart` 不会加载新环境变量，且单文件绑定挂载在宿主机文件被替换后可能仍指向旧 inode，修改配置后请使用 `up -d --force-recreate`。

| 常见现象 | 排查方向 |
| --- | --- |
| `permission denied` / `EACCES` | 确保宿主机部署目录与 `storage/` 对容器 UID `1000` 可读/可写 |
| 配置文件或挂载目录不存在 | 确认已在部署目录生成 `config.yml` 并创建 `storage/` |
| 容器 unhealthy 或启动超时 | 查看 `docker compose -p my-app logs --tail=100 app`，检查数据库连通性、驱动与迁移错误 |
| 登录后跳到内网地址或报来源错误 | 核对 `APP_PUBLIC_ORIGIN` 和 `APP_BASE_PATH` 是否与浏览器实际访问地址一致，然后重建容器 |
| 宿主机端口被占用 | 调整 `ports` 左侧端口，直接访问时同步更新 `APP_PUBLIC_ORIGIN` |

## 相关文档

- 返回部署总览与方式对比：[生产部署概览](overview.md)
- 配置域名、HTTPS 与 WebSocket 转发：[配置反向代理与 HTTPS](reverse-proxy.md)
- 了解配置分层、运行时配置库与主密钥管理：[应用配置](../configuration.md)
- 多实例扩容与 Kubernetes 部署：[集群部署概览](../cluster/overview.md)
