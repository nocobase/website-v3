---
title: リバースプロキシと HTTPS の設定
metaDescription: NocoBase 3 本番アプリ向けに公開オリジン、Nginx での HTTPS 終端と WebSocket 転送、多段プロキシのヘッダー引き継ぎ、403・426・404 障害の切り分け手順を解説します。
---

本番環境で NocoBase 3 を公開する場合は、Nginx・Caddy・クラウドのロードバランサーなどを前段に置いてドメインと HTTPS を終端し、バックエンドへ転送します。この設定は [Docker デプロイ](docker.md)・[PM2 デプロイ](pm2.md) のどちらでも共通です。

## 公開 URL と一致させる 3 つの設定

ブラウザから `https://apps.example.com/main/` へアクセスし（`:8443` などの非標準ポートを使う場合は以下も揃えて記載）、同一ホストの Nginx からポート `13000` へ転送するケースでは、次の 3 箇所を一致させます。

| 設定 | 設定例 | 役割 |
| --- | --- | --- |
| `app.publicOrigin`（`config.yml`）または `APP_PUBLIC_ORIGIN` | `https://apps.example.com` | ブラウザが使うプロトコル・ドメイン・非標準ポート（標準 HTTPS の 443 は省略）。コールバックや Origin 検証に使用 |
| `APP_BASE_PATH` | `/main` | マウントパス（既定 `/main`）。画面・API・WebSocket は `/main/`・`/main/api/…`・`/main/ws` に配置 |
| プロキシのアップストリーム | `http://127.0.0.1:13000` | プロキシから見たアプリ接続先（同一 Docker ネットワーク内なら `http://app:13000` のようにサービス名を指定） |

- **Docker**：`docker-compose.yml` の `environment` に `APP_PUBLIC_ORIGIN` と `APP_BASE_PATH` を設定し、同一ホスト Nginx なら `ports` を `127.0.0.1:13000:13000` に絞ってコンテナを再作成します。
- **PM2**：初回インストール時に `--origin https://apps.example.com --base-path /main --host 127.0.0.1 --port 13000` を渡すか、導入済み環境の `app.env` を修正して PM2 を再起動します。

## Nginx の HTTPS・WebSocket 設定テンプレート

ドメインの DNS と TLS 証明書を用意し、Nginx のサイト設定へ記述します（複数サイトで `$connection_upgrade` を共有する場合、`map` ブロックは `http` 内に 1 度だけ定義）。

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

    # 大きなファイルを扱う場合はストレージの maxFileSizeMb（既定 20 MB）以上に設定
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

つまずきやすい 3 つのポイント：

- **`proxy_pass` の末尾に `/` を付けない**（`http://127.0.0.1:13000` のまま）。これによりバックエンドへ `/main/api/…` と `/main/ws` がそのまま届きます。マウントパスを `/crm` に変えるときは `APP_BASE_PATH` と `location /crm/` の両方を変更します。
- **ホスト・ポート・プロトコルを正確に引き継ぐ**：`$http_host` は非標準ポートも保持し、`$scheme` は HTTPS を伝えます。
- **アップロード上限を揃える**：`client_max_body_size` は[ファイルストレージ](../../foundation/file-storage.md)の `maxFileSizeMb` 以上に設定し、アプリ到達前に Nginx で弾かれないようにします。

設定チェック後にリロードします。

```bash
nginx -t && nginx -s reload
```

## 多段プロキシとロードバランサー

クラウドのロードバランサー（ALB / SLB）や Kubernetes Ingress の後ろに社内 Nginx を置く構成では、次のように役割を分けます。

- **最前面の公開入口**：HTTPS を終端し、画面・API・WebSocket を同じパスプレフィックスで転送。クライアント偽装を防ぐため `X-Forwarded-Proto` を実際のプロトコルで上書きし、アイドルタイムアウトをハートビート間隔より長く設定します。
- **内側の Nginx**：内側では `$scheme` が `http` になるため、前段の信頼できる入口が付けたヘッダーを引き継ぎます（内側ポートはその入口からのみ許可）。

```nginx
proxy_set_header X-Forwarded-Proto $http_x_forwarded_proto;
```

マルチアプリ構成では子アプリのベースパスも転送対象に含めてください（[マルチアプリ](../../platform/multi-app.md)）。

## 検証とトラブルシューティング

1. **ヘルスチェック**：サーバー内から `http://127.0.0.1:13000/main/api/healthz`、外部から `https://apps.example.com/main/api/healthz` を叩き、どちらも `"ok": true` の JSON が返ることを確認します。
2. **ログインとリロード**：公開ドメインでログインしてページを再読込し、開発者ツールの **Network** で API 通信が同じオリジン・ベースパスを使い、セッションが維持されることを確認します。
3. **WebSocket 接続**：**Network → WS** で `wss://apps.example.com/main/ws` が `101 Switching Protocols` になることを確認します（2 タブで通知の既読同期などを試すと確実です）。

| 現象 | 切り分けと対処 |
| --- | --- |
| WebSocket が `403`（`WebSocket origin is not allowed`） | `X-Forwarded-Proto` と `Host` がブラウザの `Origin` と一致しているか確認。非 443 ポートは `$http_host`、多段プロキシの内側は `$http_x_forwarded_proto` を使用 |
| WebSocket が `426` | 該当 `location` に `proxy_http_version 1.1` と `Upgrade`・`Connection` ヘッダーがあるか確認（通常の HTTP GET で `/main/ws` を開くと 426 になるのが仕様のため、ブラウザの WS 通信で確認） |
| ログイン後に社内アドレスへ飛ぶ／再読込でログアウトされる | `app.publicOrigin`／`APP_PUBLIC_ORIGIN` と `APP_BASE_PATH`、HTTPS と Cookie 条件がブラウザ URL と一致しているか確認 |
| 画面は開くが API や静的ファイルが `404` | プロキシが `/main` を削ったり二重付与していないか、特に `proxy_pass` 末尾の余分な `/` を確認 |
| アップロードで `413` | すべてのプロキシ段の `client_max_body_size` とディスクの `maxFileSizeMb` を揃えて引き上げ |
| WebSocket が一定時間で切れる | 各プロキシ段の読み取り／アイドルタイムアウト（`proxy_read_timeout` 等）を延長 |

## 関連ドキュメント

- デプロイの全体像：[本番デプロイ概要](overview.md)
- 各方式の手順：[Docker でデプロイ](docker.md)、[PM2 でデプロイ（app-installer）](pm2.md)
- `app.publicOrigin` の設定と検証：[アプリ設定](../configuration.md)
- ファイルサイズ上限の確認：[ファイルストレージ](../../foundation/file-storage.md)
