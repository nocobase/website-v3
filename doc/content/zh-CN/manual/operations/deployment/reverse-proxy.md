---
title: 配置反向代理与 HTTPS
metaDescription: 为 NocoBase 3 生产应用配置公开访问地址、Nginx HTTPS 反向代理与 WebSocket 转发，处理多层代理头透传，并快速排查登录跳转、403/426 握手与 404 路径错误。
---

面向公网或正式团队使用 NocoBase 3 时，应通过 Nginx、Caddy 或云负载均衡器提供域名与 HTTPS，再将请求转发给后端应用。这一层配置同时适用于 [Docker 部署](docker.md) 和 [PM2 部署](pm2.md)。

## 访问地址与三处关键配置

假设用户通过 `https://apps.example.com/main/` 访问应用（若使用非标准端口如 `:8443`，下文同步保留端口号），同机 Nginx 通过 HTTP 连接本机 `13000` 端口。这个访问地址直接决定三处配置必须对齐：

| 配置项 | 示例值 | 说明 |
| --- | --- | --- |
| `app.publicOrigin`（`config.yml`）或 `APP_PUBLIC_ORIGIN` | `https://apps.example.com` | 浏览器实际使用的协议、域名与非默认端口（标准 HTTPS 443 省略端口），用于回调、跳转与来源校验 |
| `APP_BASE_PATH` | `/main` | 应用挂载路径（默认 `/main`），页面、API 与实时连接分别位于 `/main/`、`/main/api/…` 和 `/main/ws` |
| 反向代理上游地址 | `http://127.0.0.1:13000` | 代理到应用的地址；若代理与应用在同一 Docker 网络中，则使用服务名（如 `http://app:13000`） |

- **Docker 部署**：在 `docker-compose.yml` 的 `environment` 中设置 `APP_PUBLIC_ORIGIN` 和 `APP_BASE_PATH`，同机 Nginx 可将端口映射收紧为 `127.0.0.1:13000:13000`，改完重建容器生效。
- **PM2 部署**：首次安装传 `--origin https://apps.example.com --base-path /main --host 127.0.0.1 --port 13000`；已安装应用可直接修改安装目录里的 `app.env` 并重启进程。

## Nginx HTTPS 与 WebSocket 配置模板

将域名解析到服务器并准备好证书后，把以下配置放入 Nginx 站点配置文件中（按实际替换域名、证书路径与上游地址；若同机多个站点共用 `$connection_upgrade`，`map` 块只定义一次）：

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 443 ssl;
    server_name apps.example.com;

    ssl_certificate     /etc/nginx/tls/apps.example.com.fullchain.pem;
    ssl_certificate_key /etc/nginx/tls/apps.example.com.key;

    # 需上传大文件时，调到不低于文件存储磁盘的 maxFileSizeMb（默认 20M）
    client_max_body_size 50m;

    location /main/ {
        proxy_pass http://127.0.0.1:13000;
        proxy_http_version 1.1;

        proxy_set_header Host $http_host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_read_timeout 300s;
    }
}
```

几个最容易出错的细节：

- **`proxy_pass` 末尾不要加 `/`**（保持 `http://127.0.0.1:13000`），这样应用收到的路径仍完整保留 `/main/api/…` 与 `/main/ws`。如果挂载路径改为 `/crm`，同步把 `APP_BASE_PATH` 设为 `/crm`、`location` 改为 `/crm/`。
- **保留原始主机端口与协议**：`$http_host` 保留浏览器访问的域名和非默认端口，`$scheme` 传递 HTTPS 协议，避免登录回调或 WebSocket 来源校验报错。
- **同步放宽上传体积限制**：`client_max_body_size` 应不小于应用[文件存储](../../foundation/file-storage.md)的 `maxFileSizeMb`，否则大文件会在到达应用前被 Nginx 直接拒绝。

校验并重新加载 Nginx：

```bash
nginx -t && nginx -s reload
```

## 多层代理与负载均衡器

如果在云负载均衡器（ALB / SLB）或 Kubernetes Ingress 后又串了一层内网 Nginx：

- **公网入口层**：终止 HTTPS，按路径前缀同时转发页面、API 与 WebSocket，覆盖客户端伪造的 `X-Forwarded-Proto` 为真实协议，并保持空闲超时大于心跳间隔。
- **内层 Nginx**：此时内层收到的 `$scheme` 是 `http`，应改为透传上层负载均衡器写入的协议头（同时限制内层端口仅允许可信负载均衡器访问）：

```nginx
proxy_set_header X-Forwarded-Proto $http_x_forwarded_proto;
```

多应用平台需要一并转发各子应用的挂载路径，详情参见[多应用](../../platform/multi-app.md)。

## 验证与常见故障排查

代理生效后，按三步验收：

1. **健康检查**：分别请求本机上游 `http://127.0.0.1:13000/main/api/healthz` 与公网地址 `https://apps.example.com/main/api/healthz`，均应返回包含 `"ok": true` 的 JSON。
2. **登录与刷新**：通过正式域名登录并刷新页面，在浏览器开发者工具 **Network** 中确认所有 API 请求均走相同的协议、域名和挂载路径，且刷新后不会掉登录。
3. **WebSocket 实时连接**：在 **Network → WS** 中查看 `wss://apps.example.com/main/ws` 握手返回 `101 Switching Protocols`（可开两个标签页测试站内信已读同步）。

| 常见现象 | 定位与修复 |
| --- | --- |
| WebSocket 握手返回 `403`（`WebSocket origin is not allowed`） | 检查 `X-Forwarded-Proto` 与 `Host` 是否与浏览器 `Origin` 一致；使用非 443 端口时确认用 `$http_host` 而非 `$host`，多层代理下内层改用 `$http_x_forwarded_proto` |
| WebSocket 握手返回 `426` | 确认命中的 `location` 配置了 `proxy_http_version 1.1` 以及 `Upgrade` / `Connection` 转发（直接用普通 HTTP GET 访问 `/main/ws` 返回 426 属正常，请以浏览器 WS 请求为准） |
| 登录后跳到内网地址，或刷新又回登录页 | 对照浏览器地址核对 `app.publicOrigin` / `APP_PUBLIC_ORIGIN` 与 `APP_BASE_PATH`，并确认 HTTPS 与 Cookie 域名/路径一致 |
| 页面能打开，但 API 或静态资源报 `404` | 检查代理是否剥离或重复拼接了 `/main` 前缀，重点确认 `proxy_pass` 末尾没有多余的 `/` |
| 上传文件报 `413` | 同步调大每一层反向代理的 `client_max_body_size` 与应用磁盘的 `maxFileSizeMb` |
| WebSocket 连上后定时断开 | 逐层检查代理的读取或空闲超时（如 `proxy_read_timeout`）是否过短 |

## 相关文档

- 返回部署总览：[生产部署概览](overview.md)
- 具体部署步骤：[使用 Docker 部署](docker.md)与[使用 PM2 部署（app-installer）](pm2.md)
- 调整 `app.publicOrigin` 与配置校验：[应用配置](../configuration.md)
- 调整单文件上传上限：[文件存储](../../foundation/file-storage.md)
