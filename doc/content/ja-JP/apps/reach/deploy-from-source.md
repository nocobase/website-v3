---
title: ソースコードからデプロイする
description: NocoReach をソースコードからビルドしてサーバーにデプロイし、管理者、暗号化キー、アクセス用アドレスを設定し、PostgreSQL または MySQL で動かします。
---

NocoReach のコードを変更した場合は、ソースコードからデプロイします。変更していない場合は、[Docker でデプロイする](docker.md)ほうが簡単です。

## ビルドとデプロイ

NocoReach は、ほかの NocoBase アプリケーションと同じ方法でデプロイします。[本番環境へのデプロイの概要](../../manual/operations/deployment/overview.md)を参照してください。推奨する方法は [PM2 でのデプロイ（app-installer）](../../manual/operations/deployment/pm2.md)です。Nginx などのプロキシの背後で動かす場合は、[リバースプロキシと HTTPS の設定](../../manual/operations/deployment/reverse-proxy.md)を参照してください。コーディングエージェントに任せることもできます。

本番用のシステムは、デモデータのない新しいデータベースで始めるため、`APP_SAMPLE_DATA` は設定しません。

NocoReach は 1 つのアプリケーションプロセスで動作します。PostgreSQL や MySQL を使う場合も、1 つのデータベースに対して複数のプロセスを起動しないでください。

## 本番運用の前に設定する

次の項目を、アプリケーションの `config.yml` または対応する環境変数で設定します。

- **初期管理者**（`users.initialAdmin`、または `INITIAL_ADMIN_USERNAME`、`INITIAL_ADMIN_EMAIL`、`INITIAL_ADMIN_PASSWORD`）：最初にログインするアカウントです。例として入っているパスワードは変更してください。
- **暗号化キー**（`secrets.keys`、または `SECRETS_KEYS`）：NocoReach は、モデルのキー、Google の認可情報、各データソースのトークンなど、保存する認証情報の暗号化に使います。本番運用の前に設定し、アップグレード時も変更しないでください。
- **アクセス用アドレス**（`APP_PUBLIC_ORIGIN` と `APP_BASE_PATH`）：ユーザーが実際に開くドメインとパスです。Google 認可のコールバックアドレスはこの値から作られ、ローカルエージェントもこのアドレスから接続します。

サーバーは、接続するデータソースにアクセスできる必要があります。プロキシを経由する場合は、[プロキシと外部への接続](projects-network-schedules.md#proxy-and-outbound-access)を参照してください。

## PostgreSQL または MySQL を使う

NocoReach は既定で SQLite にデータを保存し、PostgreSQL と MySQL でも動作します。リポジトリのデータベーステストは PostgreSQL 16 と MySQL 8.4 を使っています。データベースは初回起動の前に選んでください。後で変更してもデータは移行されず、新しいデータベースは空の状態で始まります。

1. 空のデータベースと、そこにテーブルを作成できるアカウントを用意します。MySQL の場合は文字セット `utf8mb4` を使います。
2. NocoReach のディレクトリで、そのデータベース用の設定を生成します。

   ```bash
   pnpm nocobase config init --dialect postgres   # または mysql
   ```

   `config.yml` がすでにある場合は生成し直さず、データベースの接続だけを変更し、元の `secrets.keys` を残します。
3. [データベース接続の設定](../../develop/app/database/connections-and-dialects.md#postgresql)に従って `config.yml` に接続情報を入力し、`pnpm nocobase config check` で確認します。サーバーでは、環境変数 `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME`、`DB_PASSWORD`、`DB_SSL` が `config.yml` より優先されます。
4. NocoReach を起動するか、ビルドしてデプロイします。テーブルは初回起動時に作成されます。

ビルドには SQLite と PostgreSQL のドライバーが含まれます。MySQL を使う場合は、ビルドの前に、`@nocobase/db-mysql` が `package.json` の `devDependencies` だけでなく `dependencies` にあることを確認してください。
