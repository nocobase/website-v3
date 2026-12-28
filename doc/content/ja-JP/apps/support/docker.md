---
title: Docker でデプロイする
description: Docker のインストーラーで NocoSupport をインストールし、アドレスとポートを選び、ファイルを確認し、アップグレードや削除を行う。
---

Docker のインストーラーは、Linux、macOS、または Windows の WSL で NocoSupport を PostgreSQL 16 と一緒に動かします。Docker と Docker Compose v2 が必要です。

## インストールコマンドとオプション

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh
```

オプションは `| sh -s -- --origin https://support.example.com` のように `sh -s --` の後ろに付けます。

| オプション | 内容 |
| --- | --- |
| `--origin <url>` | 利用者が NocoSupport を開くアドレス。例：`https://support.example.com`。既定は `http://127.0.0.1:<ポート>`。返信に含まれるヘルプセンターの記事へのリンクや、各プラットフォームのコールバックアドレスにも使われます。 |
| `--port <ポート>` | サーバー上のポート。既定は 13000 で、使用中の場合は次の空いているポートを使います。 |
| `--host <アドレス>` | ポートを公開するアドレス。既定の `127.0.0.1` ではサーバー自身からしかアクセスできません。`0.0.0.0` でネットワークに公開します。 |
| `--lang zh-CN` | インストーラーの表示と NocoSupport の既定の言語を簡体字中国語にします。既定は英語です。 |
| `--sample-data` | 初回起動時に[デモデータ](demo-data.md)を既定の言語で追加します。お試し用で、本番には使いません。 |
| `--version <バージョン>` | 最新ではなく指定したリリースを動かします。例：`1.0.0-beta.96`。 |
| `--dry-run` | 何も変更せず、行う内容だけを表示します。 |

インストールが終わると、アドレス、管理者アカウント（`admin` または `admin@example.com`）、生成されたパスワードが表示されます。パスワードは `~/.nocosupport/.env` にも保存されています。ログイン後に変更してください。データベースのパスワードと暗号化キーもインストーラーが生成するため、本番運用の前にほかに設定するものはありません。顧客ポータルのパスワード再設定や通知メールなどの機能には、メールを送信できるメールサービスも必要です。`config/config.yml` の `mail.providers` で設定します。

## ほかのコンピューターからアクセスする

既定では、サーバー自身からしか NocoSupport を開けません。チームや顧客からアクセスできるようにするには、Nginx などのリバースプロキシをポートの前に置き、`--origin` に自社のドメインを指定します。[リバースプロキシと HTTPS の設定](../../manual/operations/deployment/reverse-proxy.md) を参照してください。プロキシを使わない場合は `--host 0.0.0.0 --origin http://<サーバーのアドレス>:<ポート>` を付けます。

## ファイルとデータ

ファイルはすべて `~/.nocosupport` にあります。

- `compose.yml`：2 つのコンテナーの定義。インストーラーを実行するたびに書き直されます。
- `.env`：インストーラーの設定と生成されたパスワード。設定を変えるには、そのオプションを付けてインストーラーをもう一度実行します。
- `config/config.yml`：暗号化キーを含む NocoSupport の設定。最初に一度だけ書き込まれ、その後は自由に変更できます。変更後は `docker compose -f ~/.nocosupport/compose.yml restart nocosupport` を実行します。
- `data/`：データベースとアップロードされたファイル。
- `backups/`：新しいバージョンの起動前に取った `data/` のバックアップ。最新の 3 つを残します。

`.env` と `config/config.yml` は `data/` と一緒に保管してください。データベースのパスワードと暗号化キーが入っています。暗号化キーを失うと、NocoSupport に保存したモデルのキー、メールボックスのパスワード、各プラットフォームの認証情報を入力し直す必要があります。

## よく使うコマンド

```bash
docker compose -f ~/.nocosupport/compose.yml logs -f nocosupport   # ログを見る
docker compose -f ~/.nocosupport/compose.yml down                  # 停止する
docker compose -f ~/.nocosupport/compose.yml up -d                 # もう一度起動する
```

## アップグレード

同じインストールコマンドをもう一度実行します。

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh
```

最新バージョンを取得し、`~/.nocosupport/data/` を `~/.nocosupport/backups/` にバックアップしてから新しいバージョンを起動します。新しいバージョンは起動時にデータベースを更新します。設定、構成、データはそのまま残り、最初に付けたオプションも引き継がれます。

特定のバージョンに更新するには、`| sh -s -- --version 1.0.0-beta.96` のように `--version` を付けます。その後は、別の `--version` を付けてインストーラーを実行するまでそのバージョンにとどまります。`--version latest` で再び最新バージョンに追従します。

NocoSupport のコードを変更している場合は、[アップグレード](upgrading.md) の手順でアップグレードしてください。

## 削除

`--uninstall` を付けてインストールコマンドを実行します。コンテナーは削除され、`~/.nocosupport` は残ります。`--purge` も付けるとデータと設定も削除されます。
