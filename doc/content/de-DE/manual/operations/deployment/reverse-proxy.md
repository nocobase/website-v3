---
title: "Reverse-Proxy und HTTPS konfigurieren"
metaDescription: "Öffentliche Origin, Nginx-HTTPS-Terminierung und WebSocket-Weiterleitung für NocoBase-3-Produktionsdeployments einrichten, mehrstufige Proxys absichern sowie 403/426/404-Fehler beheben."
---

Für öffentlichen oder teamweiten Produktionsbetrieb schalten Sie Nginx, Caddy oder einen Cloud-Load-Balancer vor NocoBase 3, um Domain-Routing und HTTPS abzuwickeln. Diese Konfiguration gilt gleichermaßen für [Docker](docker.md)- und [PM2](pm2.md)-Deployments.

## Zugriffs-URL und drei abgestimmte Einstellungen

Angenommen, Benutzer öffnen `https://apps.example.com/main/` (verwenden Sie abweichende Ports wie `:8443` überall konsistent) und ein lokaler Nginx leitet Anfragen an Port `13000` weiter. Drei Einstellungen müssen exakt zusammenpassen:

| Einstellung | Beispiel | Zweck |
| --- | --- | --- |
| `app.publicOrigin` (`config.yml`) oder `APP_PUBLIC_ORIGIN` | `https://apps.example.com` | Aus Sicht des Browsers gültiges Schema, Host und nicht-standardmäßiger Port (`:443` bei Standard-HTTPS weglassen); verwendet für Callbacks, Weiterleitungen und Origin-Prüfungen |
| `APP_BASE_PATH` | `/main` | Mount-Pfad der Anwendung (Standard `/main`); Seiten, APIs und WebSockets liegen unter `/main/`, `/main/api/…` und `/main/ws` |
| Proxy-Upstream | `http://127.0.0.1:13000` | Vom Proxy erreichbare Zieladresse (z. B. der Service-Name `http://app:13000` im gemeinsamen Docker-Netzwerk) |

- **Docker**: Setzen Sie `APP_PUBLIC_ORIGIN` und `APP_BASE_PATH` unter `environment` in `docker-compose.yml`, beschränken Sie `ports` auf `127.0.0.1:13000:13000`, wenn Nginx auf demselben Host läuft, und erstellen Sie den Container neu.
- **PM2**: Übergeben Sie bei der Installation `--origin https://apps.example.com --base-path /main --host 127.0.0.1 --port 13000` oder aktualisieren Sie `app.env` im Installationsverzeichnis und starten Sie PM2 neu.

## Nginx-Vorlage für HTTPS und WebSocket

Lassen Sie Ihre Domain auf den Server zeigen, stellen Sie Ihr TLS-Zertifikat bereit und fügen Sie diese Konfiguration in Ihre Nginx-Site-Datei ein (definieren Sie den `map`-Block bei mehreren Sites einmalig im `http`-Kontext):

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

    # Mindestens so groß wie maxFileSizeMb Ihres Laufwerks (Standard 20 MB) für Uploads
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

Wichtige Details zur Vermeidung typischer Fehler:

- **Keinen abschließenden `/` an `proxy_pass` anhängen** (`http://127.0.0.1:13000`), damit das Backend weiterhin `/main/api/…` und `/main/ws` erhält. Wenn Sie den Mount-Pfad auf `/crm` ändern, passen Sie sowohl `APP_BASE_PATH` als auch `location /crm/` an.
- **Host, Port und Schema erhalten**: `$http_host` bewahrt nicht-standardmäßige Ports und `$scheme` leitet HTTPS weiter, sodass Login-Callbacks und WebSocket-Origin-Prüfungen zum Browser passen.
- **Upload-Größenlimits angleichen**: Halten Sie `client_max_body_size` mindestens auf Höhe von `maxFileSizeMb` aus [Dateispeicher](../../foundation/file-storage.md), damit große Uploads nicht von Nginx blockiert werden.

Konfiguration testen und Nginx neu laden:

```bash
nginx -t && nginx -s reload
```

## Mehrstufige Proxys und Load Balancer

Wenn ein Cloud-Load-Balancer (ALB / SLB) oder Kubernetes Ingress HTTPS terminiert und per HTTP an einen internen Nginx weiterleitet:

- **Äußerer Edge-Proxy**: HTTPS terminieren, Seiten, APIs und WebSockets nach Pfadpräfix weiterleiten, vom Client gesendete `X-Forwarded-Proto`-Header mit dem echten Schema überschreiben und Idle-Timeouts oberhalb des Heartbeat-Intervalls setzen.
- **Interner Nginx**: Da `$scheme` intern `http` ist, leiten Sie stattdessen den vom vertrauenswürdigen äußeren Proxy gesetzten Header weiter (und beschränken den Zugriff auf den internen Port auf genau diesen Proxy):

```nginx
proxy_set_header X-Forwarded-Proto $http_x_forwarded_proto;
```

In Multi-App-Setups müssen Sie zusätzlich den Mount-Pfad jeder untergeordneten Anwendung weiterleiten; siehe [Multi-App](../../platform/multi-app.md).

## Verifizierung und Fehlerbehebung

1. **Health-Check**: Rufen Sie sowohl `http://127.0.0.1:13000/main/api/healthz` lokal als auch `https://apps.example.com/main/api/healthz` extern auf; beide müssen JSON mit `"ok": true` zurückgeben.
2. **Anmeldung und Neuladen**: Melden Sie sich über die öffentliche Domain an, laden Sie die Seite neu und prüfen Sie in den DevTools unter **Network**, dass API-Anfragen auf derselben Origin und demselben Basispfad bleiben und die Sitzung bestehen bleibt.
3. **WebSocket-Upgrade**: Prüfen Sie unter **Network → WS**, ob `wss://apps.example.com/main/ws` mit `101 Switching Protocols` abgeschlossen wird (testen Sie die Live-Synchronisierung über zwei Tabs, etwa indem Sie eine Benachrichtigung im Posteingang als gelesen markieren).

| Symptom | Lösung |
| --- | --- |
| WebSocket liefert `403` (`WebSocket origin is not allowed`) | `X-Forwarded-Proto` und `Host` mit dem Browser-`Origin` abgleichen; `$http_host` für Ports ungleich 443 und `$http_x_forwarded_proto` auf internen Proxys verwenden |
| WebSocket liefert `426` | `proxy_http_version 1.1` sowie `Upgrade`- und `Connection`-Header in der passenden `location` prüfen (ein gewöhnliches HTTP-GET auf `/main/ws` liefert regulär 426; Browser-WS-Anfragen prüfen) |
| Weiterleitung auf internen Host oder Sitzungsverlust beim Neuladen | `app.publicOrigin` / `APP_PUBLIC_ORIGIN` und `APP_BASE_PATH` mit der Browser-URL abgleichen und prüfen, ob HTTPS zu den Cookie-Flags passt |
| Seite lädt, aber API oder statische Assets liefern `404` | Prüfen, ob der Proxy `/main` entfernt oder verdoppelt hat – insbesondere auf einen versehentlichen abschließenden `/` bei `proxy_pass` achten |
| Datei-Uploads liefern `413` | `client_max_body_size` auf jeder Proxy-Stufe gemeinsam mit `maxFileSizeMb` des Laufwerks erhöhen |
| WebSocket-Verbindung bricht regelmäßig ab | Read-/Idle-Timeouts (`proxy_read_timeout`) auf allen Proxy-Stufen erhöhen |

## Weiterführende Dokumentation

- Deployment-Überblick: [Überblick über das Produktions-Deployment](overview.md)
- Deployment-Anleitungen: [Deployment mit Docker](docker.md) und [Deployment mit PM2 (app-installer)](pm2.md)
- `app.publicOrigin` anpassen und Konfigurationsprüfungen: [Anwendungskonfiguration](../configuration.md)
- Maximale Upload-Größe anpassen: [Dateispeicher](../../foundation/file-storage.md)
