---
title: ソースコードからデプロイする
description: NocoCRM をソースコードからビルドしてサーバーにデプロイし、管理者と暗号化キーを設定し、PostgreSQL または MySQL で動かす。
---

NocoCRM のコードを変更した場合は、ソースコードからデプロイします。それ以外は [Docker でデプロイする](docker.md) ほうが簡単です。

## ビルドしてデプロイする

ほかの NocoBase アプリケーションと同じように NocoCRM をデプロイします。[本番デプロイ概要](../../manual/operations/deployment/overview.md) を参照してください。おすすめは [PM2 でデプロイ（app-installer）](../../manual/operations/deployment/pm2.md) です。Nginx などのプロキシの後ろに置く場合は [リバースプロキシと HTTPS の設定](../../manual/operations/deployment/reverse-proxy.md) を参照してください。コーディングエージェントに任せることもできます。

本番用のシステムはデモデータのない新しいデータベースで起動するため、`APP_SAMPLE_DATA` は設定しません。PostgreSQL または MySQL を使う場合は、ビルドの前に設定します。[PostgreSQL または MySQL を使う](#postgresql-または-mysql-を使う) を参照してください。

## 本番運用前の設定

アプリケーションの `config.yml` で、または対応する環境変数で次を設定します。

- **初期管理者**（`users.initialAdmin`、または `INITIAL_ADMIN_USERNAME`、`INITIAL_ADMIN_EMAIL`、`INITIAL_ADMIN_PASSWORD`）：最初のログインに使うアカウントです。サンプルのパスワードは必ず変更してください。
- **暗号化キー**（`secrets.keys`、または `SECRETS_KEYS`）：NocoCRM が保存する認証情報（モデルのキー、メールボックスのトークン、WhatsApp のトークンなど）の暗号化に使います。本番運用の前に設定し、アップグレード時も変更しないでください。

## PostgreSQL または MySQL を使う

NocoCRM はデフォルトでデータを SQLite に保存し、PostgreSQL と MySQL でも動作します（MariaDB は MySQL のドライバーを使います）。データベースは最初の起動の前に決めてください。あとから変えてもデータは移らず、新しいデータベースは空の状態から始まります。

1. 空のデータベースと、その中にテーブルを作成できるアカウントを用意します。MySQL では文字セットに `utf8mb4` を使います。
2. NocoCRM のフォルダーで、そのデータベース用の設定を生成します。

   ```bash
   pnpm nocobase config init --dialect postgres   # または mysql
   ```

   ビルドには SQLite と PostgreSQL のドライバーが含まれます。MySQL のドライバーは開発とテスト用にしかインストールされておらず、`--dialect mysql` はそれをビルドに含まれる依存関係にも移します。`config.yml` がすでにある場合、`--force` は暗号化キーごとそれを置き換えるので、キーを保存する前に行ってください。
3. [データベース接続と方言](../../develop/app/database/connections-and-dialects.md#postgresql) のとおりに `config.yml` に接続情報を入力し、`pnpm nocobase config check` で確認します。サーバーでは、環境変数 `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME`、`DB_PASSWORD` が `config.yml` より優先されます。
4. NocoCRM を起動するか、ビルドしてデプロイします。最初の起動でテーブルが作成されます。
