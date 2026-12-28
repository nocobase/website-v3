---
title: Configure a reverse proxy
description: Set the public URL for NocoBase, configure an HTTPS endpoint with Nginx, and verify sign-in, routing and WebSocket connections.
deprecated: true
---

## Application URL

Suppose users open `https://apps.example.com:8443/main/` and Nginx connects to the app over HTTP on the same server. Use these settings:

| Setting | Example | Purpose |
| --- | --- | --- |
| `app.publicOrigin` in `config.yml` or the `APP_PUBLIC_ORIGIN` environment variable | `https://apps.example.com:8443` | The scheme, host and non-default port that browsers use. The app uses this origin for callbacks and redirects. You can omit `:443` for standard HTTPS. |
| `APP_BASE_PATH` environment variable | `/main` | The app's mount path. It defaults to `/main`, placing pages under `/main/`, API requests under `/main/api/…`, and realtime connections at `/main/ws`. |
| Nginx upstream | `http://127.0.0.1:13000` | The address Nginx uses to reach the app. If Nginx also runs in a container, use the service name and container port on their shared network, for example `http://app:13000`. |

With [Docker Compose](../tutorials/deploy-with-docker.md), set `APP_PUBLIC_ORIGIN` and `APP_BASE_PATH` under the app service's `environment`, then recreate the app container. Nginx running on the host can use a loopback port mapping of `127.0.0.1:13000:13000`. With [app-installer](../tutorials/deploy-with-app-installer.md), the equivalent installation options are `--origin https://apps.example.com:8443 --base-path /main --host 127.0.0.1 --port 13000`. For an existing installation, edit `app.env` in its installation directory and restart the app process.

## Nginx configuration template

Point the domain at Nginx and obtain a certificate and private key for it. Place this configuration in the Nginx `http` block or in a site file included by that block. Replace the domain, port, certificate paths and upstream address. Define the `$connection_upgrade` map once if several sites share it.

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

Leave the trailing slash off the upstream in `proxy_pass` so the app receives the full paths, including `/main/api/…` and `/main/ws`. To mount the app at `/crm`, set `APP_BASE_PATH` to `/crm` and change the `location` prefix to `/crm/`. A multi-app platform also needs routes for its child apps. See [deployment nodes](../architecture/multi-app/nodes.md).

`$http_host` preserves the public host and port. TLS terminates at Nginx in this example, so `$scheme` carries the public protocol. HTTP and WebSocket requests share a route. The `map` sends `Connection: upgrade` only for upgrade requests. Nginx passes the browser's `Origin`, request cookies and the response's `Set-Cookie` by default. The example allows `300s` between reads from the upstream. Adjust it to accommodate your heartbeat interval. [Nginx WebSocket proxying](https://nginx.org/en/docs/http/websocket.html)

Test the configuration and reload Nginx if it passes:

```sh
nginx -t && nginx -s reload
```

## Other proxies and load balancers

On a load balancer or [Kubernetes Ingress](deploy-with-kubernetes.md), route pages, API requests and WebSockets to the app service under the same public host and path prefix. Preserve the path and query string. Enable WebSocket upgrades at every hop and set idle timeouts longer than the app's heartbeat interval. For file uploads, check the request body size limit at each hop.

If a load balancer terminates TLS and connects to an inner Nginx proxy over HTTP, the inner proxy’s `$scheme` is `http`. Configure the public entry point to overwrite any client-supplied `X-Forwarded-Proto` with the actual request scheme and preserve the public `Host`, including its port. Restrict the inner listener to that trusted entry point. In the inner `location`, replace the template’s protocol header directive with:

```nginx
proxy_set_header X-Forwarded-Proto $http_x_forwarded_proto;
```

## Verification and troubleshooting

1. Request `/main/api/healthz` directly from the upstream on the proxy network. Then request `https://apps.example.com:8443/main/api/healthz` from the user's network. Both should return JSON containing `"ok": true`. If only the public request fails, check DNS, the certificate and the proxy route first.
2. Sign in through the public URL and reload the page. In the browser's **Network** panel, verify that authenticated API requests use the same scheme, host, port and mount path, and that the session survives the reload.
3. Open a feature that uses realtime updates. In **Network → WS**, look for `wss://apps.example.com:8443/main/ws`. With the template's HTTP/1.1 upgrade, expect `101 Switching Protocols`. For example, if you use in-app notifications, open the same user’s inbox in two sessions. Mark an unread message as read in one session and check that the unread count updates in the other without a reload.

If sign-in works but realtime updates fail, inspect the failed WS request. Run `nginx -T` and find the effective `location` for that host and path. In this example the browser sends `Origin: https://apps.example.com:8443`, and the app should receive `X-Forwarded-Proto: https` and `Host: apps.example.com:8443`.

| Symptom | What to check |
| --- | --- |
| The WebSocket handshake returns 403 | If the response says `WebSocket origin is not allowed.`, check `X-Forwarded-Proto` and `Host`. Use `$scheme` at the public Nginx proxy and forward the trusted entry point’s value at inner proxies as shown above. Use `$http_host` to retain the public port. A hardcoded scheme or a missing port can make the origin seen by the app differ from the browser’s `Origin`. |
| The WebSocket handshake returns 426 | Check that the matching `location` uses `proxy_http_version 1.1` and forwards `Upgrade` and `Connection` using `$http_upgrade` and `$connection_upgrade`, respectively. Check each hop. A plain HTTP GET to `/main/ws` is expected to return 426. Diagnose the browser’s WS request. |
| Sign-in redirects to an internal address or the wrong port, or reloading takes you back to sign-in | Inspect the redirect's `Location`. Compare `app.publicOrigin` and `APP_BASE_PATH` with the URL in the browser. Inspect the sign-in response's `Set-Cookie` and the cookie on the next API request. Check that its domain, path and HTTPS requirements match. |
| The page opens but API requests or static assets return 404 | Copy the failing request path from the Network panel and compare it with the upstream log. Look for a missing or duplicated mount prefix, particularly a trailing slash in `proxy_pass`. |
| The handshake returns 101 but updates never arrive or the connection drops regularly | Inspect the subscription response in the WS messages and check the session's permission to receive that event. If the connection drops after a consistent period of inactivity, check the read or idle timeout at each proxy. |
