---
title: PM2 集群与 Docker Compose 多实例
metaDescription: "在完成共享数据库、Redis、对象存储与企业版分布式插件适配后，使用 PM2 cluster 模式或 Docker Compose 多副本运行 NocoBase 3 应用、执行单次迁移并在线扩缩容。"
minimumEdition: enterprise
---

在已按[集群部署总览](index.md)完成共享数据库、Redis（及按需 RabbitMQ）、对象存储、企业版分布式插件注册，并在生产 `config.yml` 中关闭 `migrations.autoRun` 与 `seeds.autoRun` 之后，可以通过 **PM2 集群模式** 或 **Docker Compose 多副本** 运行多个应用实例。

> [!NOTE]
> 在单台服务器上运行 PM2 多 worker 或 Docker Compose 多副本可以充分利用多核 CPU 并在单个进程重启时保持可用，但不能抵御整台服务器宕机。如需跨物理节点容灾，请在多台主机部署并前置高可用负载均衡器，或采用 [Kubernetes 与 Helm 部署](kubernetes.md)。

## 多实例共享与独立内容对照

两种方式只是进程托管形态不同，底层共享边界完全一致（以下均以双实例、对外地址 `https://apps.example.com/main/` 为例）：

| 项目 | 多个实例之间的关系 |
| --- | --- |
| **应用代码与构建产物** | 运行同一版本的构建产物或镜像，插件与业务逻辑完全一致 |
| **数据库、Redis 与 RabbitMQ** | 全部连接同一套共享服务；同一应用的命名空间、`keyPrefix` 与 vhost 保持一致 |
| **业务文件** | 统一使用对象存储（如 S3、OSS）或共享文件系统；各实例本地 `storage/` 不是共享上传目录 |
| **生产配置与密钥** | 共用同一份 `config.yml`（含 `secrets.keys`、`app.publicOrigin`、`APP_BASE_PATH`） |
| **实例独立参数** | 每个实例拥有独立的本地工作目录（`APP_STORAGE_DIR`）与节点标识；Snowflake 采用自动分配（`mode: auto`）或为每个实例单独指定 `SNOWFLAKE_WORKER_ID` |

## 使用 PM2 集群模式部署

目标 Linux 服务器需安装 Node.js 24+ 与全局 PM2（`npm install -g pm2`），以下操作始终由同一个服务账号执行。PM2 `cluster` 模式让多个 worker 共用同一个本机监听端口（如 `127.0.0.1:13000`），反向代理只需转发到该端口即可，扩缩容时无需修改代理配置。

### 准备目录、启动入口与进程配置

在开发机构建匹配服务器平台的部署包并上传后（基础构建步骤见[使用 PM2 部署](../deployment/pm2.md)），在服务器创建部署目录并解压：

```bash
mkdir -p /srv/my-app
cd /srv/my-app
tar -xzf /tmp/my-app.tar.gz
mkdir -p storage/cli logs
```

将已配置好共享后端且关闭了自动迁移的生产 `config.yml` 放入 `/srv/my-app/config.yml`，并限制权限为仅服务账号可读（`chmod 600 config.yml`）。

在部署目录创建 `pm2-entry.cjs`，按 PM2 注入的 `NODE_APP_INSTANCE` 为每个 worker 分配独立的本地工作目录与节点标识，再启动服务：

```js title="pm2-entry.cjs"
const { mkdirSync } = require('node:fs');
const path = require('node:path');

const worker = process.env.NODE_APP_INSTANCE ?? '0';
process.env.APP_STORAGE_DIR = path.join(__dirname, 'storage', `worker-${worker}`);
process.env.APP_CONFIG_NODE_ID = process.env.APP_CONFIG_NODE_ID || `worker-${worker}`;
mkdirSync(process.env.APP_STORAGE_DIR, { recursive: true });

import('./dist/server/standalone.js')
  .then(({ startServer }) => startServer())
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

创建 `ecosystem.config.cjs`（将域名与路径替换为实际值）：

```js title="ecosystem.config.cjs"
module.exports = {
  apps: [
    {
      name: 'my-app',
      cwd: __dirname,
      script: './pm2-entry.cjs',
      exec_mode: 'cluster',
      instances: 2,
      autorestart: true,
      kill_timeout: 60000,
      time: true,
      out_file: './logs/app.out.log',
      error_file: './logs/app.err.log',
      env: {
        NODE_ENV: 'production',
        NOCOBASE_STRICT_STARTUP: 'true',
        APP_CONFIG_FILE: `${__dirname}/config.yml`,
        APP_SERVER_HOST: '127.0.0.1',
        APP_SERVER_PORT: '13000',
        APP_PUBLIC_ORIGIN: 'https://apps.example.com',
        APP_BASE_PATH: '/main',
        APP_SAMPLE_DATA: 'false',
      },
    },
  ],
};
```

> [!TIP]
> PM2 的 `NODE_APP_INSTANCE` 只用来区分本地临时目录和节点日志标识，**不会**自动成为 Snowflake `workerId`。推荐启用 `@nocobase/app-plugin-snowflake-worker` 自动分配；若使用手动模式，须避免多个 worker 共用同一个 `workerId`。

### 校验配置、单次执行迁移与启动

在部署目录设置与运行环境一致的变量，先检查配置连通性，再在维护窗口单次执行数据库更新：

```bash
export NODE_ENV=production
export APP_CONFIG_FILE="$PWD/config.yml"
export APP_STORAGE_DIR="$PWD/storage/cli"
export APP_PUBLIC_ORIGIN=https://apps.example.com
export APP_BASE_PATH=/main
export APP_SAMPLE_DATA=false

node dist/cli/index.js config check --connect
node dist/cli/index.js db apply --connection main --json
```

数据库更新成功后启动集群并核对状态与健康接口：

```bash
pm2 start ecosystem.config.cjs
pm2 status
curl --fail http://127.0.0.1:13000/main/api/healthz
```

确认两个 `my-app` worker 均为 `online` 且健康检查返回 `ok: true` 后，接入反向代理验证业务。

### 在线扩缩容与开机恢复

使用 `pm2 scale` 调整 worker 数量（例如扩容到 4 个或缩回 2 个）：

```bash
pm2 scale my-app 4
pm2 status
```

调整后同步修改 `ecosystem.config.cjs` 中的 `instances` 字段并执行 `pm2 save` 保存进程快照；首次配置服务器重启自动拉起时，先运行 `pm2 startup` 并执行其输出的系统命令，再执行 `pm2 save`。缩容会断开被停止 worker 上的 WebSocket 连接，浏览器客户端应能自动重连并刷新最新状态。

## 使用 Docker Compose 运行多副本

目标服务器需安装 Docker 及支持 `--wait` 的 Docker Compose 插件。通过 `--scale` 从同一镜像启动多个副本，所有副本只读挂载同一份生产 `config.yml`。

### 准备镜像、生产配置与共享文件存储

在开发机（或 CI）完成企业版分布式插件注册后构建并传输镜像（构建与传输方式见[使用 Docker 部署](../deployment/docker.md)）：

```bash
pnpm build --target linux-x64 --node-version 24
docker build --platform linux/amd64 --build-arg DIST=prebuilt -t my-app:cluster .
```

在服务器准备部署目录，放置生产 `config.yml` 并赋权给镜像默认用户（UID `1000`）：

```bash
mkdir -p /srv/my-app
cd /srv/my-app
sudo chown 1000:1000 config.yml
sudo chmod 600 config.yml
```

容器内 `/app/storage` 属于每个副本的临时目录，重建容器即销毁。上传文件、审计导出与任务附件必须使用对象存储（或额外挂载多节点共享文件系统目录）。

### 编写可扩展的 Compose 定义

在 `/srv/my-app` 中创建 `compose.yml`：

```yaml title="compose.yml"
services:
  app:
    image: my-app:cluster
    init: true
    restart: unless-stopped
    stop_grace_period: 60s
    environment:
      APP_CONFIG_FILE: /app/config.yml
      APP_STORAGE_DIR: /app/storage
      APP_SERVER_HOST: 0.0.0.0
      APP_SERVER_PORT: '13000'
      APP_PUBLIC_ORIGIN: https://apps.example.com
      APP_BASE_PATH: /main
      APP_SAMPLE_DATA: 'false'
      NOCOBASE_STRICT_STARTUP: 'true'
    ports:
      - target: 13000
        host_ip: 127.0.0.1
    volumes:
      - ./config.yml:/app/config.yml:ro
```

未固定宿主机端口时，Docker 会为每个副本自动分配不同的本机端口（仅监听 `127.0.0.1`），便于同机反向代理做 upstream 负载均衡。验证配置语法：

```bash
docker compose -p my-app config --quiet
```

### 单次执行迁移、按副本启动与扩缩容

使用临时一次性容器执行配置检查与单次数据库更新（完成后自动销毁容器）：

```bash
docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect
docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db apply --connection main --json
```

迁移成功后按目标副本数启动并等待全部通过健康检查：

```bash
docker compose -p my-app up -d --scale app=2 --wait --wait-timeout 180
docker compose -p my-app ps
```

`docker compose ps` 的 `PORTS` 列会列出每个健康副本映射的本机端口。需要扩容到 4 个副本或缩回 2 个副本时，调整 `--scale app=<数量>` 重新执行 `up -d` 即可。

## 对接反向代理与验证

- **配置负载均衡入口**：PM2 `cluster` 模式将反向代理指向上游 `127.0.0.1:13000`；Docker Compose 多副本在 Nginx `upstream` 中列出各副本映射端口（或将反向代理接入同一 Docker 网络并按服务名转发）。每次 Compose 扩缩容或重建容器端口变化后，同步更新反向代理上游列表并重载。反向代理需保留 `/main` 路径前缀并开启 WebSocket 升级（详见[配置反向代理与 HTTPS](../deployment/reverse-proxy.md)）。
- **完成双实例验收**：打开 `https://apps.example.com/main/settings/distributed` 确认 **集群就绪检查** 无阻断项，再按[双实例上线前验收清单](index.md#双实例上线前验收清单)逐项验证跨实例登录、文件读写、任务调度、实时消息与单实例故障切换。

## 相关文档

- 检查就绪状态、选择分布式插件与双实例验收清单：[集群部署总览](index.md)
- 在 Kubernetes 集群中部署、滚动升级与管理 Helm Chart：[Kubernetes 与 Helm 部署](kubernetes.md)
- 单机部署基础与反向代理配置：[使用 PM2 部署](../deployment/pm2.md)、[使用 Docker 部署](../deployment/docker.md)、[配置反向代理与 HTTPS](../deployment/reverse-proxy.md)
