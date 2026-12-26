---
title: 生产环境部署
metaDescription: 在团队自有服务器上优先使用本地 Coding Agent 或通过 Docker Compose 部署 NocoBase Studio，配置反向代理与 HTTPS 并完成首次登录验证。
---

团队正式使用时，建议将 Studio 主服务与 Runner 执行机部署在各自独立的服务器上，并配合反向代理提供 HTTPS 访问。你可以优先交给本地 Coding Agent 自动完成安装与验证，也可以在服务器终端手动执行 Docker Compose 部署。

如果只是个人电脑先行试用，请查看[本机快速体验](quick-try.md)；已收到团队邀请的成员无需部署，直接查看[成员与角色](../admin/members-and-roles.md#接受邀请与个人设置)。

## 部署前准备

- **服务器资源**：Studio 服务器建议 4 核 CPU、16 GB 内存、100 GB 以上磁盘起步；Runner 执行机建议 16 核 CPU、32 GB 内存、200 GB 以上磁盘起步，详见[硬件与容量规划](hardware.md)。
- **基础软件**：目标服务器已安装 Docker 与 Docker Compose（镜像支持 Linux `amd64` 与 `arm64`，单实例无需 Redis；如团队已有 PostgreSQL、反向代理、对象存储或邮件服务可直接复用）。
- **域名与 HTTPS**：准备团队访问域名，并确保反向代理支持 WebSocket 透传。
- **默认镜像**：社区版镜像为 `registry.cn-shanghai.aliyuncs.com/nocobase/studio-ce:latest`（离线环境可先用 `docker load -i <镜像包>` 导入）。

<span id="启动服务"></span>

## 安装并启动

任选下面一种方式在服务器上部署并启动 Studio。

### 用本地 Coding Agent 自动部署（推荐）

如果你的本地 Coding Agent 能通过 SSH 连接目标服务器，直接把部署目标交给它完成：

```prompt
请阅读 https://docs.nocobase.com/zh-CN/studio/setup/install/ ，帮我在服务器 <SSH 别名或地址> 上用 Docker Compose 部署 NocoBase Studio：
1. 检查 Docker 与 Compose 环境，创建部署目录并提取 config.yml 模板；
2. 生成随机加密密钥与数据库密码，按文档关闭 PostgreSQL JIT 并设置目录权限；
3. 域名使用 https://<你的域名>，配置反向代理支持 WebSocket 与 HTTPS；
4. 启动后校验健康检查与登录页，执行修改前先给我确认配置摘要。
```

### 用命令行手动部署

以下以新建 PostgreSQL 容器为例手动部署社区版。

**1. 准备目录与配置**

```bash
mkdir -p studio/storage
cd studio

docker run --rm --entrypoint cat registry.cn-shanghai.aliyuncs.com/nocobase/studio-ce:latest \
  /app/config.example.yml > config.yml

openssl rand -hex 32
```

编辑 `config.yml`，将以下关键节点合并到模板对应位置（不要重复声明同名节点，保留模板其余默认项）：

```yaml
app:
  publicOrigin: http://localhost:13000
  sampleData: false

i18n:
  defaultLocale: zh-CN

users:
  initialAdmin:
    username: admin
    email: admin@example.com
    password: replace-with-admin-password

secrets:
  keys:
    - version: 1
      key: replace-with-generated-key

auth:
  passwordReset:
    enabled: false
  emailAndPassword:
    enabled: true
    autoSignIn: false
    disableSignUp: true

database:
  default: main
  connections:
    main:
      dialect: postgres
      host: postgres
      port: 5432
      database: replace-with-database-name
      username: replace-with-database-user
      password: replace-with-database-password
      schemaManagement: managed
      migrations:
        autoRun: true
      seeds:
        autoRun: true
```

- `app.publicOrigin` 填写浏览器访问 Studio 的协议、域名和端口（末尾不带 `/main`）。
- `users.initialAdmin` 仅在空数据库首次启动时生效。
- 接入已有 PostgreSQL 时，修改数据库连接并在下方 Compose 中移除 `postgres` 服务、依赖与卷。

> [!NOTE] 妥善备份加密密钥
> `secrets.keys` 用于加密 Studio 保存的各类凭据，升级与迁移时必须保留，并与数据库一同备份。

本地存储默认开箱可用（单个附件默认上限 20 MiB）；改用 S3 或阿里云 OSS 见[存储配置](../reference/storage.md)，邮件邀请与密码重置见[通知配置](../admin/notifications.md#邀请邮件)，完整字典见[配置项参考](../reference/config.md)。

**2. 编写 Compose 并启动**

在 `studio/` 目录创建 `docker-compose.yml`，确保数据库变量与 `config.yml` 一致：

```yaml
services:
  studio:
    image: registry.cn-shanghai.aliyuncs.com/nocobase/studio-ce:latest
    init: true
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    ports:
      - "127.0.0.1:13000:13000"
    volumes:
      - ./config.yml:/app/config.yml:ro
      - ./storage:/app/storage

  postgres:
    image: postgres:16
    command: ["postgres", "-c", "jit=off"]
    restart: unless-stopped
    environment:
      POSTGRES_DB: replace-with-database-name
      POSTGRES_USER: replace-with-database-user
      POSTGRES_PASSWORD: replace-with-database-password
    volumes:
      - postgres-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $$POSTGRES_USER -d $$POSTGRES_DB"]
      interval: 5s
      timeout: 5s
      retries: 10

volumes:
  postgres-data:
```

> [!TIP] 为 PostgreSQL 关闭 JIT
> Studio 以高频短查询为主，开启 PostgreSQL JIT 编译会拉高延迟。上方 `command` 已关闭 JIT；若连接已有 PostgreSQL，请执行 `ALTER DATABASE "your_studio_database" SET jit = off;`，重启后用 `SHOW jit;` 确认返回 `off`。

Studio 容器以 **UID 1000** 运行，启动前须调整属主与权限并校验启动：

```bash
sudo chown 1000:1000 config.yml storage
sudo chmod 600 config.yml

docker compose config --quiet
docker compose up -d
docker compose ps
curl -fsS http://localhost:13000/main/api/healthz
```

等待容器状态变为 `healthy` 且健康检查返回 `"ok": true`。

## 反向代理与 HTTPS

上述端口映射仅对本机回环地址开放 13000 端口。团队正式访问需配置域名、HTTPS 及 **WebSocket** 透传（如调大附件上限，需同步调大代理的请求体限制）。以 Caddy 同机部署为例：

```text
studio.example.com {
    reverse_proxy 127.0.0.1:13000
}
```

配置域名后，将 `config.yml` 中的 `app.publicOrigin` 更新为 `https://studio.example.com` 并重建容器：

```bash
docker compose up -d --force-recreate studio
```

## 首次登录验证

打开 `https://<你的域名>/main/`，使用 `users.initialAdmin` 凭据登录。

![使用初始管理员账号登录 Studio](https://static-docs.nocobase.com/studio-zh-login-20261111-normal-2x.webp)

登录成功后进入空白项目列表且登录页无开放注册入口，即表明基础部署完成。后续接入执行机与 `nb-studio` CLI 时，请填写包含 `/main` 的完整地址。

![首次登录后的空白项目列表](https://static-docs.nocobase.com/studio-zh-ce-empty-projects-20261119-1348a767f8.webp)

交付团队前建议顺手验证：

- 在任务或评论中上传附件，刷新后可正常下载；
- 已配置邮件服务时，发送一封测试邀请邮件并打开链接；
- 已开启密码重置时，验证「忘记密码」流程。

部署完成后，先按[用本地 Agent 运维 Studio](../admin/local-agent-ops.md)搭好本地运维入口，再前往[准备首个项目](new-project.md)连接 Git 平台、接入共享运行环境并初始化第一个项目（也可以直接到[Git 平台集成](../configure/git.md)连接 GitHub、GitLab、Gitea 或 Gitee）。日常维护见[升级与备份](../admin/upgrade-and-backup.md)。

## 常见启动问题

| 现象 | 排查与处理方式 |
| --- | --- |
| 镜像拉取超时或无权访问 | 检查 Docker 代理设置、网络连通性及仓库认证凭据 |
| 容器反复重启 | 执行 `docker compose logs --tail=100 studio` 排查数据库连接与配置格式 |
| 配置文件不可读或存储目录无写入权限 | 确认 `./config.yml` 是文件而非目录，并执行 `sudo chown 1000:1000 config.yml storage` |
| 页面无法打开或登录回调失败 | 核对访问路径是否包含 `/main/`、`app.publicOrigin` 是否与浏览器地址一致，以及反向代理是否透传 WebSocket |
