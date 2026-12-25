---
title: 部署与初始化
metaDescription: "上线 NocoBase 多租户平台端：规划服务器资源与公开 HTTPS 地址、初始化配置并用 Docker Compose 启动、完成授权/品牌白标/平台时区初始化，以及外部健康探测与平台升级。"
minimumEdition: enterprise
---

把多租户平台正式投入运营前，系统管理员需要完成：**规划服务器资源与公开地址**、**部署并启动平台端**，以及**完成授权、品牌白标与平台时区初始化**。平台端容器镜像与 License Key 请[联系 NocoBase 团队](https://www.nocobase.com/zh-CN/contact/)获取。

## 部署前规划

准备一台安装好 Docker 与 Docker Compose 的 Linux 服务器（离线环境先执行 `docker load -i <镜像包>`），并提前规划两项基础：

- **确定稳定的 HTTPS 公开地址**：租户统一登录（SSO）、访问路由与授权同步都依赖平台公开地址。上线前先定好正式域名（如 `https://tenants.example.com`）并配好[反向代理与 HTTPS](../../operations/deployment/reverse-proxy.md)（需透传完整路径、Cookie 与 WebSocket），避免开通客户后再迁移域名。
- **按托管租户数规划内存与磁盘**：每个托管租户都是独立运行的应用进程，平台默认按**每租户约 320 MB** 预留内存评估是否还能启动新租户（休眠租户被访问时会唤醒，建议按全部托管租户规划，并额外留出平台端、操作系统和数据库余量）；磁盘需为版本包、租户文件以及默认保留 30 天的每日备份留足空间。

  | 托管租户数 | 租户预留内存参考 |
  | --- | --- |
  | 10 个 | 约 3.2 GB |
  | 50 个 | 约 16 GB |
  | 100 个 | 约 32 GB |

## 部署平台端

### 初始化配置并启动

容器以 UID `1000` 运行，先准备目录并生成 `config.yml`（默认管理员用户名为 `nocobase`，仅在首次启动、用户表为空时创建；如需使用 PostgreSQL 等外部库，把 `--dialect` 改为对应方言并在 `config.yml` 填写连接信息）：

```bash
mkdir -p /srv/multi-tenant/storage && cd /srv/multi-tenant
sudo chown 1000:1000 . storage

docker run --rm --mount "type=bind,src=$PWD,dst=/config" <平台端镜像> \
  node dist/cli/index.js config init --dialect sqlite --config /config/config.yml

read -r -s -p 'Initial admin password: ' ADMIN_PASSWORD && export ADMIN_PASSWORD
docker run --rm -e ADMIN_PASSWORD -e APP_CONFIG_FILE=/config/config.yml \
  --mount "type=bind,src=$PWD,dst=/config" <平台端镜像> \
  node dist/cli/index.js config set --from-env users.initialAdmin.password=ADMIN_PASSWORD
unset ADMIN_PASSWORD
```

> `config.yml` 包含主密钥，务必与数据库一并备份；后续重启或升级沿用原配置，不要重新生成。

在部署目录创建 `docker-compose.yml`（`APP_PUBLIC_ORIGIN` 不含 `/main`；无本机反代时端口改为 `'13000:13000'`）：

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

检查配置并启动（异常时用 `docker compose -p multi-tenant logs --tail=100 platform` 排查）：

```bash
docker compose -p multi-tenant run --rm --no-deps platform node dist/cli/index.js config check --connect
docker compose -p multi-tenant up -d --wait --wait-timeout 180
```

打开 `<公开地址>/main/` 登录控制台，进入 **运维监控 › 部署节点** 确认默认本机节点 `Local Host` 状态为 **运行中**（浏览器通过平台域名访问租户，无需额外开放租户端口）。

## 首次初始化

登录后进入 **系统设置**，界面分为 **基本信息、登录与安全、消息通知、备份、AI 与模型、API 密钥、授权、更多设置** 八个页签：

![多租户平台系统设置 › 基本信息：查看平台访问地址与变更一键同步入口、配置平台品牌全称/简称/Logo/主色、客服联系方式及平台时区](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-settings-zh.webp)

上线前务必依次确认以下四项：

1. **填写授权 License Key**（**授权** 页签）：填入交付的 License Key 并确认状态生效。
2. **设置品牌白标与客服邮箱**（**基本信息** 页签）：自定义平台全称、简称、Logo（支持上传图片或短文字）与主色——这些信息会同步展示在平台登录页、浏览器标题以及各租户登录页的「使用平台账号登录」按钮上；填写**客服邮箱**后，系统会自动向该邮箱发送客户授权到期提醒。
3. **确认平台时区**（**基本信息** 页签）：授权到期日、测试租户有效期、续期提醒、每日运营简报以及所有自动备份时间**全部按平台时区计算**，务必在开通租户前设为业务所在时区（如 `Asia/Shanghai`），避免默认 UTC 导致备份落在白天高峰。
4. **平台地址变更同步**：若后续确需调整平台公开访问地址，基本信息页顶部会自动检测出仍在使用旧地址的租户并提供 **全部更新**，避免 SSO 登录失败。

## 外部健康探测与平台升级

### 接入外部监控的两个探测接口

平台提供两个免登录探测接口（正常返回 `200`，异常返回 `503`），配置时**切勿混用**：

- **进程存活探针**（`/main/api/healthz`）：仅检测进程是否存活、不查外部依赖——配置给 Docker 或进程守护工具，失败时自动重启。
- **平台健康拨测**（`/main/api/platformHealth`）：综合检查数据库可用、存储可写以及告警巡检近 5 分钟正常运行——配置给云监控或外部拨测用于**通知运维**，不要配成容器存活探针避免连环误重启。

### 升级多租户平台端

1. 先做一次平台立即备份，并完整备份部署目录中的 `storage/` 与 `config.yml`。
2. 将 `docker-compose.yml` 中的平台镜像更新为目标新版本并执行 `docker compose -p multi-tenant up -d --wait --wait-timeout 180`（启动时自动完成平台数据库迁移）。
3. 若接入了远程节点，依次让节点进入维护模式、执行守护进程更新命令后再退出维护（见[部署节点](nodes.md#维护远程节点)）。

> 升级平台端**不会**自动升级已开通的租户应用；租户版本升级请在[版本与升级](releases.md)中按批次推进。
