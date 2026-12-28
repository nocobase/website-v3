---
title: 配置反向代理
description: 配置 NocoBase 的公开地址和 Nginx HTTPS 入口，并验证登录、路径转发和 WebSocket 连接。
deprecated: true
---

## 应用访问地址

假设用户打开 `https://apps.example.com:8443/main/`，Nginx 在同一台服务器上通过 HTTP 连接应用。这个地址决定了三处配置：

| 配置 | 示例值 | 用途 |
| --- | --- | --- |
| `app.publicOrigin`（`config.yml`）或环境变量 `APP_PUBLIC_ORIGIN` | `https://apps.example.com:8443` | 浏览器使用的协议、主机和非默认端口。应用用它生成回调和跳转地址。使用标准 HTTPS 端口时可省略 `:443`。 |
| 环境变量 `APP_BASE_PATH` | `/main` | 应用的挂载路径，默认是 `/main`。此处的页面、API 和实时连接分别位于 `/main/`、`/main/api/…` 和 `/main/ws`。 |
| Nginx 上游地址 | `http://127.0.0.1:13000` | 从 Nginx 能连到的应用地址。代理也在容器中时，填写共享容器网络上的服务名和容器端口，例如 `http://app:13000`。 |

使用 [Docker Compose](../tutorials/deploy-with-docker.md) 时，在应用服务的 `environment` 中设置 `APP_PUBLIC_ORIGIN` 和 `APP_BASE_PATH`，然后重新创建应用容器。同机 Nginx 可以通过宿主机端口映射 `127.0.0.1:13000:13000` 连接。使用 [app-installer](../tutorials/deploy-with-app-installer.md) 时，对应的安装参数是 `--origin https://apps.example.com:8443 --base-path /main --host 127.0.0.1 --port 13000`。已安装的应用可修改安装目录中的 `app.env`，再重启应用进程。

## Nginx 配置模板

将域名解析到 Nginx，准备该域名的证书和私钥。把下面的配置放入 Nginx 的 `http` 块，或放入由该块引入的站点配置文件。替换域名、端口、证书路径和上游地址。如果多个站点共用同一个 `$connection_upgrade` 映射，只定义一次。

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 8443 ssl;
    server_name apps.example.com;

    ssl_certificate     /etc/nginx/tls/apps.example.com.fullchain.pem;
    ssl_certificate_key /etc/nginx/tls/apps.example.com.key;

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

`proxy_pass` 的上游地址末尾不要加 `/`，这样后端收到的仍是 `/main/api/…` 和 `/main/ws`。把挂载路径改为 `/crm` 时，同时将 `APP_BASE_PATH` 改为 `/crm`，将 `location` 改为 `/crm/`。多应用平台还需转发子应用的路径，见[部署节点](../architecture/multi-app/nodes.md)。

`$http_host` 保留浏览器访问的主机和端口，`$scheme` 记录 Nginx 接受请求时的协议。模板中 HTTPS 在 Nginx 终止。普通请求和 WebSocket 共用同一个入口，`map` 只对升级请求发送 `Connection: upgrade`。Nginx 默认传递浏览器的 `Origin`、请求 Cookie 和响应的 `Set-Cookie`，无需重写。示例中的 `300s` 是从上游读取数据时，两次读取之间允许的最长间隔，可按实际心跳间隔调整。[Nginx WebSocket 文档](https://nginx.org/en/docs/http/websocket.html)

检查配置，成功后重新加载 Nginx：

```sh
nginx -t && nginx -s reload
```

## 其他代理与负载均衡器

在负载均衡器或 [Kubernetes Ingress](deploy-with-kubernetes.md) 上，使用同一公开域名，按路径前缀将页面、API 和 WebSocket 转发到应用服务，并保留原始路径和查询参数。每一层都要允许 WebSocket 升级，空闲超时应长于应用的心跳间隔。需要上传文件时，核对各层的请求体大小限制。

如果负载均衡器终止 HTTPS，再通过 HTTP 连接内层 Nginx，内层的 `$scheme` 就是 `http`。公网入口应覆盖客户端传入的 `X-Forwarded-Proto`，按实际请求协议赋值，并保留含端口的公开 `Host`。内层 Nginx 的监听端口应只允许该可信入口访问。在内层的 `location` 中，将模板里的协议转发指令替换为：

```nginx
proxy_set_header X-Forwarded-Proto $http_x_forwarded_proto;
```

## 验证与排障

1. 在代理所在网络请求上游的 `/main/api/healthz`，再从用户网络请求 `https://apps.example.com:8443/main/api/healthz`。两次都应返回含 `"ok": true` 的 JSON。只有第二次失败时，优先检查域名、证书和代理路由。
2. 通过公开地址登录并刷新页面。在浏览器开发者工具的 **Network** 中，确认已登录的 API 请求使用相同的协议、主机、端口和挂载路径，并且刷新后会话仍然有效。
3. 打开使用实时更新的功能，在 **Network → WS** 中查看 `wss://apps.example.com:8443/main/ws`。使用模板的 HTTP/1.1 升级时，握手应返回 `101 Switching Protocols`。例如，使用站内通知时，让同一用户在两个会话中打开收件箱，在其中一个会话把一条未读消息标为已读。另一个会话的未读数应随之更新。

能登录但实时更新不可用时，先看失败的 WS 请求，再用 `nginx -T` 找到处理该域名和路径的 `location`，核对实际生效的转发指令。本例中，浏览器发出的 `Origin` 是 `https://apps.example.com:8443`，应用应收到 `X-Forwarded-Proto: https` 和 `Host: apps.example.com:8443`。

| 现象 | 如何定位 |
| --- | --- |
| WebSocket 握手返回 403 | 如果响应提示 `WebSocket origin is not allowed.`，检查 `X-Forwarded-Proto` 和 `Host`。公网 Nginx 用 `$scheme` 取实际协议，内层按上节透传入口设置的值。用 `$http_host` 保留公开端口。协议写死后与实际访问协议不同，或非默认端口丢失，都会让应用识别的来源与浏览器的 `Origin` 不一致。 |
| WebSocket 握手返回 426 | 检查命中该路径的 `location` 是否使用 `proxy_http_version 1.1`，并通过 `$http_upgrade` 和 `$connection_upgrade` 分别转发 `Upgrade` 和 `Connection`。多层代理逐层核对。普通 HTTP GET 访问 `/main/ws` 本来就会返回 426，应以浏览器的 WS 请求为准。 |
| 登录后跳到内网地址、端口错误，或刷新后又回到登录页 | 查看跳转响应的 `Location`，对照浏览器地址检查 `app.publicOrigin` 和 `APP_BASE_PATH`。检查登录响应的 `Set-Cookie` 及下一次 API 请求携带的 Cookie，确认域名、路径和 HTTPS 条件匹配。 |
| 页面能打开，但 API 或静态资源返回 404 | 在 Network 中复制失败请求的路径，与上游日志对照。检查代理是否去掉或重复添加了挂载前缀，尤其是 `proxy_pass` 末尾的斜杠。 |
| 握手返回 101，但没有更新或定时断开 | 查看 WS 消息中的订阅结果，确认当前会话有权接收该事件。如果总是在空闲相同时长后断开，逐层核对代理的读取或空闲超时。 |
