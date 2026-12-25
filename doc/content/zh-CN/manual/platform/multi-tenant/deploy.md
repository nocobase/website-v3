---
title: 部署与初始化
metaDescription: "上线 NocoBase 多租户平台端：规划服务器资源与公开 HTTPS 域名、初始化配置并使用 Docker Compose 启动、完成 License、品牌白标与平台时区设置，以及接入外部健康探测和升级平台端。"
minimumEdition: enterprise
---

把多租户平台投入运营前，系统管理员与运维人员需要完成三件事：**规划服务器资源与公开地址**、**部署并启动平台端**、以及**完成 License Key、品牌白标与平台时区初始化**。

多租户平台端容器镜像与 License Key 属于企业版交付物，请[联系 NocoBase 团队](https://www.nocobase.com/zh-CN/contact/)获取。下文用 `<平台端镜像>` 代指实际镜像名称与版本标签。

## 部署前规划

### 公开域名与反向代理

上线前请先确定稳定的 HTTPS 公开地址（如 `https://tenants.example.com`），并参考[配置反向代理与 HTTPS](../../operations/deployment/reverse-proxy.md)完成反向代理配置（需保留完整路径、Cookie 与 WebSocket）。

- 租户统一登录（SSO）、访问路由与授权同步都依赖平台公开地址，建议在开通第一个租户前定好正式域名。
- 如仅作本机体验，可暂时使用 `http://<服务器 IP>:13000`，正式上线时仍需切换为 HTTPS。

### 服务器内存与磁盘规划

平台托管的租户默认运行在平台同机的 `Local Host` 节点上，接入[远程节点](nodes.md#接入远程节点)后才会分摊到其他服务器。内存主要取决于托管租户数量，而非单一租户的用户数：

- **内存**：每个托管租户是独立的应用进程，平台默认按**每租户约 320 MB** 预留内存评估是否还能启动新租户。休眠租户平时不占内存，但有人访问时会自动唤醒，因此建议按全部托管租户估算，并额外为平台端、操作系统和同机数据库留出余量。

  | 托管租户数 | 租户预留内存参考 |
  | --- | --- |
  | 10 个 | 约 3.2 GB |
  | 50 个 | 约 16 GB |
  | 100 个 | 约 32 GB |

- **磁盘**：`storage/` 保存平台数据库、上传的版本包、SQLite 租户数据、上传文件以及默认保留 30 天的每日备份。请按业务数据量与 30 天备份保留周期留足空间。

## 部署平台端

### 准备目录与初始化配置

准备一台已安装 Docker 与 Docker Compose 的 Linux 服务器（离线环境先执行 `docker load -i <镜像包>`）。容器默认以 UID `1000` 运行，需确保目录可写：

```bash
mkdir -p /srv/multi-tenant/storage
cd /srv/multi-tenant
sudo chown 1000:1000 . storage
```

生成 `config.yml` 并设置首个平台管理员密码（默认管理员用户名为 `nocobase`，仅在首次启动且用户表为空时创建）：

```bash
docker run --rm \
  --mount "type=bind,src=$PWD,dst=/config" \
  <平台端镜像> \
  node dist/cli/index.js config init \
  --dialect sqlite \
  --config /config/config.yml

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

> [!NOTE] 妥善保管 `config.yml`
> `config.yml` 中包含应用主密钥，请与数据库一并备份并限制访问权限。后续重启或升级平台端时沿用同一份配置，不要重新生成。若使用 PostgreSQL 等外部数据库，初始化时把 `--dialect` 改为对应方言并在 `config.yml` 中填写连接参数。

### 使用 Docker Compose 启动

在部署目录新建 `docker-compose.yml`，替换为实际镜像与公开地址：

```yaml
services:
  platform:
    image: <平台端镜像>
    init: true
    restart: unless-stopped
    ports:
      - '127.0.0.1:13000:13000'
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

- `APP_PUBLIC_ORIGIN` 填写浏览器访问的协议、域名与端口，不含 `/main`。如未使用本机反向代理，可将端口映射改为 `'13000:13000'`。
- 启动前先检查配置与数据库连通性，再后台启动并等待健康检查通过：

```bash
docker compose -p multi-tenant run --rm --no-deps platform \
  node dist/cli/index.js config check --connect

docker compose -p multi-tenant up -d --wait --wait-timeout 180
```

若启动超时或失败，运行 `docker compose -p multi-tenant logs --tail=100 platform` 查看日志。成功后打开 `<公开地址>/main/`，使用 `nocobase` 和刚才设置的密码登录。

### 确认默认节点就绪

平台启动时会自动拉起默认本地节点 `Local Host`（与平台端运行在同一容器内，浏览器通过平台统一地址访问租户，无需额外开放租户端口）。

登录后打开 **运维监控 › 部署节点**，确认 `Local Host` 状态为 **运行中**。如需把租户扩展到更多服务器，参见[部署节点](nodes.md)。

## 首次初始化

进入 **系统设置**，界面包含 **基本信息、登录与安全、消息通知、备份、AI 与模型、API 密钥、授权、更多设置** 八个页签：

![多租户平台系统设置 › 基本信息：查看平台访问地址与变更一键同步入口、配置平台品牌全称/简称/Logo/主色、客服联系方式及平台时区](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-settings-zh.webp)

开通第一个租户前，请依次确认以下三项设置：

### 填写授权 License Key

打开 **系统设置 › 授权**，填入交付的 License Key 并确认状态生效。后续也可在此查看当前授权状态和平台可用更新。

### 品牌白标与客服邮箱

打开 **系统设置 › 基本信息**，配置平台全称、简称、Logo（支持图片或短文字）和主色。这些品牌信息会同步显示在平台登录页、浏览器标题以及各租户登录页的「使用平台账号登录」按钮上。

同时填写**客服邮箱**，系统会向该邮箱发送客户授权即将到期的提醒。

### 平台时区与地址变更同步

- **平台时区**：授权到期日、测试租户有效期、续期提醒、每日运营简报及所有定时备份**全部按平台时区计算**。如果服务器默认是 UTC，务必改为业务所在时区（如 `Asia/Shanghai`），避免自动备份落在白天业务高峰。
- **平台地址变更同步**：如果后续确需修改平台公开地址，基本信息页顶部会自动检出仍绑定旧地址的租户并提供 **全部更新** 入口，一键同步避免 SSO 登录失效。

## 外部健康探测与平台升级

### 进程存活与平台健康探测接口

平台提供两个免登录探测接口（正常返回 `200`，异常返回 `503`），地址需包含平台路径（如 `https://tenants.example.com/main/api/platformHealth`），配置监控时请区分用途：

| 接口 | 检查内容 | 适用工具 | 异常时动作 |
| --- | --- | --- | --- |
| `/main/api/healthz` | 进程是否存活（不查外部依赖） | Docker、进程管理器 | 自动重启进程 |
| `/main/api/platformHealth` | 数据库可用、平台存储可写、告警检测近 5 分钟正常运行 | 云监控、外部拨测、负载均衡 | 通知运维排查，**不要**配成容器存活探针 |

> [!NOTE] 不要把 `/main/api/platformHealth` 配成容器存活探针
> 数据库短暂抖动时该接口也会返回 `503`，如果触发容器自动重启，反而会导致平台反复重启。

### 升级平台端

1. 先在 **系统设置 › 备份** 执行一次平台立即备份，并完整备份部署目录下的 `storage/` 与 `config.yml`。
2. 修改 `docker-compose.yml` 中的平台镜像标签为目标新版本，然后执行：

   ```bash
   docker compose -p multi-tenant up -d --wait --wait-timeout 180
   ```

3. 启动时会自动完成平台数据库迁移。登录平台确认左下角版本号已更新、`Local Host` 节点运行中且现有租户正常。
4. 如接入了远程节点，依次让节点进入维护模式并升级节点上的 `nocobase-daemon`（见[部署节点](nodes.md#维护远程节点)）。

> 升级平台端**不会**自动升级已开通的租户应用；租户版本升级请在[版本与升级](releases.md)中按批次推进。

## 相关文档

- 准备并打包租户应用：[开发租户应用](tenant-app.md)
- 配置平台登录安全与团队角色：[安全与权限](security-and-permissions.md)
- 配置反向代理与 HTTPS：[配置反向代理与 HTTPS](../../operations/deployment/reverse-proxy.md)
