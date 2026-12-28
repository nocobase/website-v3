---
title: Configure reverse proxy and HTTPS
metaDescription: Configure a public origin, Nginx HTTPS termination, and WebSocket forwarding for NocoBase 3 production deployments, handle multi-hop proxies, and troubleshoot 403/426/404 issues.
---

For public or team-wide production access, place Nginx, Caddy, or a cloud load balancer in front of NocoBase 3 to handle domain routing and HTTPS. This configuration applies to both [Docker](docker.md) and [PM2](pm2.md) deployments.

## Access URL and three aligned settings

Suppose users open `https://apps.example.com/main/` (include non-standard ports such as `:8443` consistently if used), and a local Nginx forwards requests to port `13000`. Three settings must match:

| Setting | Example | Purpose |
| --- | --- | --- |
| `app.publicOrigin` (`config.yml`) or `APP_PUBLIC_ORIGIN` | `https://apps.example.com` | Browser-facing scheme, host, and non-default port (omit `:443` for standard HTTPS); used for callbacks, redirects, and origin checks |
| `APP_BASE_PATH` | `/main` | Application mount path (default `/main`); pages, APIs, and WebSockets live at `/main/`, `/main/api/…`, and `/main/ws` |
| Proxy upstream | `http://127.0.0.1:13000` | Upstream address reachable from the proxy (use service name like `http://app:13000` when sharing a Docker network) |

- **Docker**: Set `APP_PUBLIC_ORIGIN` and `APP_BASE_PATH` under `environment` in `docker-compose.yml`, restrict `ports` to `127.0.0.1:13000:13000` when Nginx runs on the same host, and recreate the container.
- **PM2**: Pass `--origin https://apps.example.com --base-path /main --host 127.0.0.1 --port 13000` on install, or update `app.env` in the install directory and restart PM2.

## Nginx HTTPS and WebSocket template

Point your domain to the server, prepare your TLS certificate, and add this configuration to your Nginx site file (define the `map` block once per `http` context if shared across sites):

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

    # Match or exceed your disk maxFileSizeMb (default 20 MB) for uploads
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

Key details that prevent common mistakes:

- **Do not add a trailing `/` to `proxy_pass`** (`http://127.0.0.1:13000`), so the backend still receives `/main/api/…` and `/main/ws`. When changing the mount path to `/crm`, update both `APP_BASE_PATH` and `location /crm/`.
- **Preserve host, port, and scheme**: `$http_host` keeps non-default ports and `$scheme` forwards HTTPS, ensuring login callbacks and WebSocket origin checks match the browser.
- **Align upload size limits**: Keep `client_max_body_size` at or above the `maxFileSizeMb` setting in [File storage](../../foundation/file-storage.md) so large uploads are not blocked by Nginx.

Test and reload Nginx:

```bash
nginx -t && nginx -s reload
```

## Multi-hop proxies and load balancers

When a cloud load balancer (ALB / SLB) or Kubernetes Ingress terminates HTTPS before forwarding over HTTP to an inner Nginx:

- **Outer edge**: Terminate HTTPS, forward pages, APIs, and WebSockets by path prefix, overwrite any client-supplied `X-Forwarded-Proto` with the real scheme, and set idle timeouts above the heartbeat interval.
- **Inner Nginx**: Because `$scheme` is `http` internally, forward the header set by the trusted outer proxy instead (and restrict inner port access to that proxy):

```nginx
proxy_set_header X-Forwarded-Proto $http_x_forwarded_proto;
```

In multi-application setups, forward each child application's mount path as well; see [Multi-app](../../platform/multi-app.md).

## Verification and troubleshooting

1. **Health check**: Query both `http://127.0.0.1:13000/main/api/healthz` locally and `https://apps.example.com/main/api/healthz` externally; both should return JSON with `"ok": true`.
2. **Sign-in and refresh**: Sign in through the public domain, refresh the page, and confirm in DevTools **Network** that API requests stay on the same origin and base path and the session persists.
3. **WebSocket upgrade**: In **Network → WS**, verify `wss://apps.example.com/main/ws` completes with `101 Switching Protocols` (test live sync across two tabs, such as marking an inbox notification read).

| Symptom | How to fix |
| --- | --- |
| WebSocket returns `403` (`WebSocket origin is not allowed`) | Check `X-Forwarded-Proto` and `Host` against the browser's `Origin`; use `$http_host` for non-443 ports and `$http_x_forwarded_proto` on inner proxies |
| WebSocket returns `426` | Confirm `proxy_http_version 1.1` plus `Upgrade` and `Connection` headers on the matching `location` (a plain HTTP GET to `/main/ws` normally returns 426; inspect browser WS requests) |
| Redirects to internal host or drops session on refresh | Align `app.publicOrigin` / `APP_PUBLIC_ORIGIN` and `APP_BASE_PATH` with the browser URL, and verify HTTPS matches cookie flags |
| Page loads, but API or static assets return `404` | Check whether the proxy stripped or doubled `/main`—especially a stray trailing `/` on `proxy_pass` |
| File uploads return `413` | Raise `client_max_body_size` on every proxy hop alongside disk `maxFileSizeMb` |
| WebSocket drops periodically | Increase proxy read/idle timeouts (`proxy_read_timeout`) across all hops |

## Related documentation

- Deployment overview: [Production deployment overview](overview.md)
- Deployment guides: [Deploy with Docker](docker.md) and [Deploy with PM2 (app-installer)](pm2.md)
- Adjusting `app.publicOrigin` and config checks: [Application configuration](../configuration.md)
- Adjusting max upload size: [File storage](../../foundation/file-storage.md)
