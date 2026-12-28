---
title: リバースプロキシを設定する
description: NocoBase の公開 URL と Nginx の HTTPS 設定、ログインやパス転送、WebSocket 接続の確認方法を説明します。
deprecated: true
---

## アプリの公開 URL

利用者が `https://apps.example.com:8443/main/` にアクセスし、Nginx が同じサーバー上のアプリに HTTP で接続する場合を例にします。

| 設定 | 設定例 | 用途 |
| --- | --- | --- |
| `config.yml` の `app.publicOrigin` または環境変数 `APP_PUBLIC_ORIGIN` | `https://apps.example.com:8443` | ブラウザーが使用するプロトコル、ホスト、ポートです。コールバックやリダイレクト先の生成に使われます。HTTPS の標準ポートなら `:443` は省略できます。 |
| 環境変数 `APP_BASE_PATH` | `/main` | アプリのマウントパスです。既定値は `/main` で、ページは `/main/`、API は `/main/api/…`、リアルタイム接続は `/main/ws` を使います。 |
| Nginx の転送先 | `http://127.0.0.1:13000` | Nginx からアプリに接続するためのアドレスです。Nginx もコンテナで動かす場合は、共有ネットワーク上のサービス名とコンテナのポートを使います（例：`http://app:13000`）。 |

[Docker Compose](../tutorials/deploy-with-docker.md) ではアプリサービスの `environment` に `APP_PUBLIC_ORIGIN` と `APP_BASE_PATH` を設定し、アプリコンテナを再作成します。ホスト上の Nginx からは `127.0.0.1:13000:13000` のポートマッピングで接続できます。[app-installer](../tutorials/deploy-with-app-installer.md) でのインストール時は `--origin https://apps.example.com:8443 --base-path /main --host 127.0.0.1 --port 13000` を指定します。インストール済みの場合は、インストールディレクトリの `app.env` を編集し、アプリのプロセスを再起動します。

## Nginx の設定テンプレート

ドメインの DNS レコードを Nginx に向け、そのドメインの証明書と秘密鍵を用意します。次の設定を Nginx の `http` ブロック、またはそこから読み込むサイト設定ファイルに追加します。ドメイン、ポート、証明書のパス、転送先を実際の環境に合わせて変更してください。複数のサイトで `$connection_upgrade` を共有する場合、`map` の定義は一つで十分です。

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

`proxy_pass` の転送先の末尾に `/` を付けず、`/main/api/…` や `/main/ws` を元のパスのままアプリに渡します。マウントパスを `/crm` にする場合は、`APP_BASE_PATH` を `/crm` に、`location` を `/crm/` に変更します。マルチアプリ構成では子アプリのパスも転送してください。[デプロイノード](../architecture/multi-app/nodes.md)

`$http_host` にはブラウザーが接続したホストとポートが入ります。この例では Nginx で TLS を終端するため、`$scheme` は公開 URL のプロトコルと一致します。HTTP と WebSocket は同じ経路を使い、`map` によってアップグレード要求のときだけ `Connection: upgrade` が送信されます。ブラウザーの `Origin`、リクエストの Cookie、レスポンスの `Set-Cookie` は Nginx が既定で転送します。`300s` は転送先から次のデータを読み取るまでの待機時間です。ハートビートの間隔に合わせて調整してください。[Nginx の WebSocket プロキシ設定](https://nginx.org/en/docs/http/websocket.html)

設定を検証し、成功したら Nginx に再読み込みさせます。

```sh
nginx -t && nginx -s reload
```

## その他のプロキシとロードバランサー

ロードバランサーや [Kubernetes Ingress](deploy-with-kubernetes.md) では、同じ公開ホストとパスプレフィックスでページ、API、WebSocket をアプリサービスに転送します。パスとクエリ文字列を保持し、経路上のすべてのプロキシで WebSocket のアップグレードを許可します。アイドルタイムアウトはアプリのハートビート間隔より長く設定します。ファイルをアップロードする場合は各段のリクエストボディのサイズ上限も確認してください。

ロードバランサーで TLS を終端し、内側の Nginx に HTTP で接続する場合、内側の `$scheme` は `http` になります。公開側の入口でクライアントからの `X-Forwarded-Proto` を実際のリクエストのプロトコルで上書きし、ポートを含む公開側の `Host` を保持します。内側のリスナーはその信頼できる入口からの接続だけを受け付けるように設定します。内側の `location` では、テンプレートのプロトコル転送設定を次の行に置き換えます。

```nginx
proxy_set_header X-Forwarded-Proto $http_x_forwarded_proto;
```

## 動作確認とトラブルシューティング

1. プロキシのネットワークから転送先の `/main/api/healthz` に直接アクセスし、次に利用者のネットワークから `https://apps.example.com:8443/main/api/healthz` にアクセスします。どちらも `"ok": true` を含む JSON を返すことを確認します。公開 URL だけが失敗する場合は、まず DNS、証明書、プロキシのルーティングを確認します。
2. 公開 URL でログインし、ページを再読み込みします。ブラウザーの開発者ツールの **Network** で、認証済みの API リクエストが同じプロトコル、ホスト、ポート、マウントパスを使用し、再読み込み後もログイン状態が続くことを確認します。
3. リアルタイム更新を使う機能を開き、**Network → WS** で `wss://apps.example.com:8443/main/ws` を確認します。テンプレートの HTTP/1.1 アップグレードが成功すると `101 Switching Protocols` が返ります。たとえばアプリ内通知を使う場合は、同じユーザーの受信トレイを二つのセッションで開きます。一方で未読のメッセージを既読にし、もう一方でページを再読み込みせずに未読数が変わることを確認します。

ログインできてもリアルタイム更新が動かない場合は、失敗した WS リクエストを確認します。`nginx -T` で、そのホストとパスに適用される `location` の転送設定を確認してください。この例でブラウザーが送る値は `Origin: https://apps.example.com:8443` です。アプリには `X-Forwarded-Proto: https` と `Host: apps.example.com:8443` が届く必要があります。

| 症状 | 確認する箇所 |
| --- | --- |
| WebSocket のハンドシェイクが 403 になる | 応答が `WebSocket origin is not allowed.` なら、`X-Forwarded-Proto` と `Host` を確認します。公開側の Nginx では `$scheme` を使い、内側では前節の設定で信頼できる入口が付けた値を転送します。公開ポートは `$http_host` で保持します。プロトコルを固定したりポートが欠落したりすると、アプリが認識するオリジンがブラウザーの `Origin` と一致しないことがあります。 |
| WebSocket のハンドシェイクが 426 になる | 対象の `location` で `proxy_http_version 1.1` を使い、`Upgrade` に `$http_upgrade`、`Connection` に `$connection_upgrade` を渡しているか、各段で確認します。通常の HTTP GET で `/main/ws` にアクセスすると 426 が返るため、ブラウザーの WS リクエストで確認してください。 |
| ログイン後に内部アドレスや別のポートに移動する、または再読み込みでログイン画面に戻る | リダイレクトの `Location` を調べ、`app.publicOrigin` と `APP_BASE_PATH` をブラウザーの URL と照合します。ログイン応答の `Set-Cookie` と次の API リクエストの Cookie を確認し、ドメイン、パス、HTTPS の条件が合っているか調べます。 |
| ページは開くが、API や静的ファイルが 404 になる | Network から失敗したリクエストのパスをコピーし、転送先のログと照合します。特に `proxy_pass` の末尾のスラッシュや、マウントパスの欠落・重複を確認します。 |
| 101 が返っても更新されない、または一定時間で切断される | WS メッセージで購読の結果を調べ、現在のセッションにイベントの受信権限があるか確認します。毎回同じ時間アイドルになると切断される場合は、各プロキシの読み取りタイムアウトやアイドルタイムアウトを確認します。 |
