---
title: Docker でデプロイする
description: Docker のインストーラーで NocoITAM をインストールし、アドレスとポートを選び、ファイルを確認し、アップグレードや削除を行う。
---

Docker のインストーラーは、Linux、macOS、または Windows の WSL で NocoITAM を PostgreSQL 16 と一緒に動かします。Docker と Docker Compose v2 が必要です。

## インストールコマンドとオプション

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh
```

オプションは `| sh -s -- --origin https://itam.example.com` のように `sh -s --` の後ろに付けます。

| オプション | 内容 |
| --- | --- |
| `--origin <url>` | 利用者が NocoITAM を開くアドレス。例：`https://itam.example.com`。既定は `http://127.0.0.1:<ポート>`。 |
| `--port <ポート>` | サーバー上のポート。既定は 13000 で、使用中の場合は次の空いているポートを使います。 |
| `--host <アドレス>` | ポートを公開するアドレス。既定の `127.0.0.1` ではサーバー自身からしかアクセスできません。`0.0.0.0` でネットワークに公開します。 |
| `--lang zh-CN` | インストーラーの表示と NocoITAM の既定の言語を簡体字中国語にし、初期のカテゴリ、場所、部署、業務ガイドを中国語で、人民元と上海時間で書き込みます。既定は英語で、米ドルと米国東部時間です。 |
| `--sample-data` | 初回起動時に[デモデータ](demo-data.md)を追加します。お試し用で、本番には使いません。 |
| `--version <バージョン>` | 最新ではなく指定したリリースを動かします。例：`1.0.0-beta.61`。 |
| `--dry-run` | 何も変更せず、行う内容だけを表示します。 |

既定の言語は、データベースが作られる最初のインストールのときだけ反映されます。

インストールが終わると、アドレス、管理者アカウント（`admin` または `admin@example.com`）、生成されたパスワードが表示されます。パスワードは `~/.nocoitam/.env` にも保存されています。ログイン後に変更してください。データベースのパスワードと、NocoITAM が保存するモデルのキーと MDM の認証情報を守る暗号化キーもインストーラーが生成するため、本番運用の前にほかに設定するものはありません。

## ほかのコンピューターからアクセスする

既定では、サーバー自身からしか NocoITAM を開けません。チームからアクセスできるようにするには、Nginx などのリバースプロキシをポートの前に置き、`--origin` に自社のドメインを指定します。[リバースプロキシと HTTPS の設定](../../manual/operations/deployment/reverse-proxy.md) を参照してください。プロキシを使わない場合は `--host 0.0.0.0 --origin http://<サーバーのアドレス>:<ポート>` を付けます。

## ファイルとデータ

ファイルはすべて `~/.nocoitam` にあります。

- `compose.yml`：2 つのコンテナーの定義。インストーラーを実行するたびに書き直されます。
- `.env`：インストーラーの設定と生成されたパスワード。設定を変えるには、そのオプションを付けてインストーラーをもう一度実行します。
- `config/config.yml`：暗号化キーを含む NocoITAM の設定。最初に一度だけ書き込まれ、その後は自由に変更できます。変更後は `docker compose -f ~/.nocoitam/compose.yml restart nocoitam` を実行します。
- `data/`：データベースとアップロードされたファイル。
- `backups/`：新しいバージョンの起動前に取った `data/` のバックアップ。最新の 3 つを残します。

`.env` と `config/config.yml` は `data/` と一緒に保管してください。データベースのパスワードと暗号化キーが入っています。

## よく使うコマンド

```bash
docker compose -f ~/.nocoitam/compose.yml logs -f nocoitam   # ログを見る
docker compose -f ~/.nocoitam/compose.yml down               # 停止する
docker compose -f ~/.nocoitam/compose.yml up -d              # もう一度起動する
```

## アップグレード

同じインストールコマンドをもう一度実行します。

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh
```

最新バージョンを取得し、`~/.nocoitam/data/` を `~/.nocoitam/backups/` にバックアップしてから新しいバージョンを起動します。新しいバージョンは起動時にデータベースを更新します。設定、構成、データはそのまま残り、最初に付けたオプションも引き継がれます。

特定のバージョンに更新するには、`| sh -s -- --version 1.0.0-beta.61` のように `--version` を付けます。その後は、別の `--version` を付けてインストーラーを実行するまでそのバージョンにとどまります。`--version latest` で再び最新バージョンに追従します。

NocoITAM のコードを変更している場合は、[アップグレードと上流のマージ](upgrading.md) の手順でアップグレードしてください。

## 削除

`--uninstall` を付けてインストールコマンドを実行します。コンテナーは削除され、`~/.nocoitam` は残ります。`--purge` も付けるとデータと設定も削除されます。
