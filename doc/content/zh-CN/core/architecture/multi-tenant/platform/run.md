---
title: 部署平台端
metaDescription: 使用交付的平台端镜像，通过 Docker Compose 部署平台端，填写 License Key、确认平台时区和部署节点，接入外部监控，以及升级平台端。
deprecated: true
---

## 部署前准备

多租户平台属于企业版能力。平台端镜像和 License Key 请[联系我们](https://www.nocobase.com/zh-CN/contact/)获取。

请准备：

- **一台装有 Docker 和 Docker Compose 的服务器**，能访问交付的镜像仓库。离线安装时，先用 `docker load -i <镜像包>` 导入镜像。平台托管的租户实例也运行在这台服务器上，内存和磁盘的估算见[规划服务器资源](#规划服务器资源)。
- **平台端的访问地址**。正式使用需要 HTTPS 地址，例如 `https://tenants.example.com`：租户管理员用平台账号登录租户应用时会经过统一登录（SSO，一处登录、多个应用通用），这一步要求 HTTPS。只想先看界面时，可以暂时用 `http://<服务器 IP>:13000`。

下文用 `<平台端镜像>` 表示交付的镜像名称和版本标签，替换为实际值。

> [!NOTE]
> 请在开通第一个租户前确定平台端的访问地址，部署后保持不变。租户的访问地址、统一登录和授权同步均基于该地址配置；如需变更，需同步调整已有租户实例、应用入口和统一登录配置。

## 规划服务器资源

平台托管的租户和平台端运行在同一台服务器上，接入[远程节点](remote-nodes.md)后才会分到其他服务器。内存主要看托管的租户数，而不是用户数：每个租户都是一套独立运行的租户应用。

- **内存**：每个租户按约 320 MB 估算。这是平台判断能不能再启动一个租户时使用的预留值，租户的实际占用会随用户数、数据量和使用频率变化。休眠的租户平时不占内存，但有人访问时会启动，平台也会为它预留，所以按全部托管租户数估算更稳妥。在此基础上，再为平台端、操作系统以及同机的数据库留出余量。

  | 托管租户数 | 租户预留的内存 |
  | --- | --- |
  | 10 | 约 3.2 GB |
  | 50 | 约 16 GB |
  | 100 | 约 32 GB |

- **磁盘**：`storage/` 保存平台数据库、版本包、使用 SQLite 的租户数据、上传的文件和备份。租户备份默认每天一份、保留 30 天，备份占用的空间会比租户数据本身多得多，请留足余量。
- **上线后**：在**运维监控**的「部署节点」中查看可用内存、磁盘还能用几天和容量提示，见[管理部署节点与实例](nodes.md)。资源不够时，平台会拒绝新建和启动租户；可以给服务器加内存或磁盘，或者接入远程节点分担。

## 创建部署目录

在服务器上创建部署目录。镜像以 UID `1000` 的用户运行，需要能写入部署目录和 `storage/`：

```bash
mkdir -p /srv/multi-tenant/storage
cd /srv/multi-tenant
sudo chown 1000:1000 . storage
```

## 初始化配置并设置管理员密码

用镜像中的命令生成 `config.yml`：

```bash
docker run --rm \
  --mount "type=bind,src=$PWD,dst=/config" \
  <平台端镜像> \
  node dist/cli/index.js config init \
  --dialect sqlite \
  --config /config/config.yml
```

设置第一个管理员的密码：

```bash
read -r -s -p 'Initial admin password: ' ADMIN_PASSWORD
export ADMIN_PASSWORD

docker run --rm \
  -e ADMIN_PASSWORD \
  -e APP_CONFIG_FILE=/config/config.yml \
  --mount "type=bind,src=$PWD,dst=/config" \
  <平台端镜像> \
  node dist/cli/index.js config set \
  --from-env users.initialAdmin.password=ADMIN_PASSWORD

unset ADMIN_PASSWORD
```

默认管理员用户名为 `nocobase`。初始管理员只在第一次启动、用户表为空时创建，之后修改配置不会重置已有账号。

`config.yml` 中的密钥要和数据库一起备份，并限制访问。以后重启或升级时沿用这份配置，不要重新生成。

示例使用 SQLite，数据保存在 `storage/` 中。使用 PostgreSQL 等外部数据库时，生成配置时把 `--dialect` 换成对应的数据库，再在 `config.yml` 中填写连接信息。

## 创建 Docker Compose 文件

在部署目录创建 `docker-compose.yml`，把镜像名和访问地址替换为实际值：

```yaml
services:
  platform:
    image: <平台端镜像>
    init: true
    restart: unless-stopped
    ports:
      - '13000:13000'
    environment:
      APP_BASE_PATH: /main
      APP_PUBLIC_ORIGIN: https://tenants.example.com
    volumes:
      - type: bind
        source: ./config.yml
        target: /app/config.yml
        read_only: true
      - type: bind
        source: ./storage
        target: /app/storage
```

- `APP_PUBLIC_ORIGIN` 是用户访问平台的协议、域名和端口，不包含 `/main`。
- `storage/` 保存平台的数据库、上传的版本包和平台托管的租户实例；使用 SQLite 的租户，数据也保存在这里。必须持久保存并定期备份。
- 使用 HTTPS 时，在反向代理上把请求转发到服务器的 `13000` 端口，保留完整路径，并支持 WebSocket 和 Cookie。代理在同一台服务器时，可以把端口映射改为 `127.0.0.1:13000:13000`。

## 检查配置并启动

在部署目录执行：

```bash
docker compose -p multi-tenant run --rm --no-deps platform \
  node dist/cli/index.js config check --connect

docker compose -p multi-tenant up -d --wait --wait-timeout 180
```

第一条命令检查配置和数据库连接，第二条启动平台端并等待健康检查通过。第一次启动会自动建表并创建管理员。超时或启动失败时，用 `docker compose -p multi-tenant logs --tail=100 platform` 查看日志。

打开 `<访问地址>/main/`，用 `nocobase` 和刚才设置的密码登录。第一次登录时，租户列表为空，系统不会创建示例租户或账号。下图是开通了一个租户之后的租户管理页。

![平台端的租户管理页，左侧是运营和管理两组菜单。](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-tenants.png)

左侧菜单分「运营」和「管理」两组：

| 菜单 | 用途 |
| --- | --- |
| 平台总览 | 今日简报和待办事项，例如实例离线、开通失败、即将到期的租户 |
| 租户管理 | 开通、查看和管理租户 |
| 应用与版本 | 上传版本包、发布版本、升级租户 |
| 门户目录 | 查看版本包中登记的门户，编辑门户的展示名称和简介，维护常用门户组合 |
| 运维监控 | 部署节点、实例和告警 |
| 账号 | 平台人员和租户管理员的账号 |
| 角色与权限 | 平台人员能做的事和能运维的租户 |
| 日志 | 登录日志和操作日志 |
| 系统设置 | 基本信息（含平台时区）、登录与安全、消息通知、备份、AI 与模型、API 密钥和授权 |

## 填写 License Key

平台端使用交付的 License Key 授权。管理员可在**系统设置 → 授权**中填写，并查看授权状态和可用的新版本。

## 确认平台时区

打开**系统设置 → 基本信息**，在「时区」中确认平台时区，例如 `Asia/Shanghai`。平台和租户的每日备份都按这个时区执行。平台时区第一次取自服务器；服务器是 UTC 时，这里会提示确认，平台主要在其他地区使用时改成当地时区。详见[备份与恢复](backups.md#确认平台时区)。

## 确认部署节点就绪

平台托管的租户实例运行在**部署节点**上。平台端启动时会自动启动默认的 `Local Host` 节点，它和平台端运行在同一个容器中，不需要另外开放端口：浏览器通过平台地址访问各个租户。

打开**运维监控**的「部署节点」页签，确认 `Local Host` 的状态为运行中。点击它可以查看资源、容量和应用服务状态，见[管理部署节点与实例](nodes.md)。需要更多服务器时，可以[接入远程节点](remote-nodes.md)。

**完成的标志**：管理员可以登录，License Key 已生效，平台时区已确认，`Local Host` 节点运行中。接下来[发布租户应用版本](publish-versions.md)。

## 接入外部监控

平台端提供两个健康检查地址，用途不同：

| 地址 | 检查什么 | 适合谁用 | 失败时 |
| --- | --- | --- | --- |
| `/api/healthz` | 进程是否仍在服务，不检查依赖 | Docker、进程管理器 | 重启进程 |
| `/api/platformHealth` | 平台能否正常工作：数据库可用、平台存储可写、告警检测在 5 分钟内运行过 | 负载均衡、云监控、拨测 | 通知运维，不要重启进程 |

地址包含平台路径，例如 `https://tenants.example.com/main/api/platformHealth`。不需要登录，正常时返回 200，异常时返回 503，监控只需判断状态码。建议每 30 到 60 秒探测一次，连续 2 到 3 次返回 503 再告警。不要把 `/api/platformHealth` 配成 Docker 的存活检查：数据库短暂不可用时它也会返回 503，重启平台端解决不了问题。

平台自己的运维告警见[配置告警与通知](alerts.md)。

## 升级平台端

平台端发布新版本时，服务商会提供新的镜像版本标签。升级步骤：

1. 备份部署目录中的 `storage/` 和 `config.yml`。`storage/` 里有平台数据库、版本包和平台托管的所有租户实例，务必完整备份。
2. 把 `docker-compose.yml` 中的镜像换成新的版本标签，然后在部署目录执行：

   ```bash
   docker compose -p multi-tenant up -d --wait --wait-timeout 180
   ```

3. 登录平台端，确认左下角的版本号已更新，`Local Host` 节点运行中，租户列表中的租户正常运行。
4. 有远程节点时，在每个节点上[升级 nocobase-daemon](remote-nodes.md#升级-nocobase-daemon)。

沿用原来的 `config.yml` 和 `storage/`，不要重新生成配置。新版本启动时会自动完成数据库升级。升级平台端不会升级租户应用，租户的升级见[升级租户](upgrade.md)。

