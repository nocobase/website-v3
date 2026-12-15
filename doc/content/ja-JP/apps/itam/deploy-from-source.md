---
title: ソースコードからデプロイする
description: ソースコードから NocoITAM をビルドしてサーバーにデプロイし、既定の言語、管理者、暗号化キー、アクセス URL を設定し、PostgreSQL または MySQL で動かす。
---

NocoITAM のコードを変更した場合は、ソースコードからデプロイします。それ以外は [Docker でデプロイする](docker.md) ほうが簡単です。

## ビルドしてデプロイする

ほかの NocoBase アプリケーションと同じように NocoITAM をデプロイします。[デプロイ方法を選ぶ](../../core/deployment/choose-a-deployment-method.md) を参照してください。おすすめは [PM2 でデプロイする（app-installer）](../../core/tutorials/deploy-with-app-installer.md) です。Nginx などのプロキシの後ろに置く場合は [リバースプロキシを設定する](../../core/deployment/reverse-proxy.md) を参照してください。コーディングエージェントに任せることもできます。

本番用のシステムはデモデータのない新しいデータベースで起動するため、`APP_SAMPLE_DATA` は設定しません。PostgreSQL または MySQL を使う場合は、ビルドの前に設定します。[PostgreSQL または MySQL を使う](#postgresql-または-mysql-を使う) を参照してください。

## 本番運用前の設定

初回起動の前に、アプリケーションの `config.yml` で、または対応する環境変数で次を設定します。

- **既定の言語**（`i18n.defaultLocale`、または `APP_DEFAULT_LOCALE`）：`ja-JP` に設定すると、システムの既定の言語が日本語になります。初期データは英語で書き込まれます。
- **初期管理者**（`users.initialAdmin`、または `INITIAL_ADMIN_USERNAME`、`INITIAL_ADMIN_EMAIL`、`INITIAL_ADMIN_PASSWORD`）：最初のログインに使うアカウントです。サンプルのパスワードは必ず変更してください。
- **暗号化キー**（`secrets.keys`、または `SECRETS_KEYS`）：NocoITAM が保存するモデルのキーと MDM の認証情報の暗号化に使います。本番運用の前に設定して安全にバックアップし、アップグレード時も変更しないでください。失うと、これらの認証情報を入力し直す必要があります。
- **アクセス URL**（`app.publicOrigin`、または `APP_PUBLIC_ORIGIN`）：システムの外部向けのアドレスで、パスは含めません。設定しないと、ブラウザーからの保存操作が拒否されます。

## PostgreSQL または MySQL を使う

NocoITAM はデフォルトでデータを SQLite に保存し、PostgreSQL と MySQL でも動作します（MariaDB は MySQL のドライバーを使います）。データベースは最初の起動の前に決めてください。あとから変えてもデータは移らず、新しいデータベースは空の状態から始まります。

1. 空のデータベースと、その中にテーブルを作成できるアカウントを用意します。MySQL では文字セットに `utf8mb4` を使います。
2. NocoITAM のフォルダーで、そのデータベース用の設定を生成します。

   ```bash
   pnpm nocobase config init --dialect postgres   # または mysql
   ```

   ビルドには SQLite と PostgreSQL のドライバーが含まれます。MySQL のドライバーは開発とテスト用にしかインストールされておらず、`--dialect mysql` はそれをビルドに含まれる依存関係にも移します。`config.yml` がすでにある場合、`--force` は暗号化キーごとそれを置き換えるので、キーを保存する前に行ってください。
3. [別のデータベースでアプリを作成する](../../core/developing-apps/database-configuration.md#postgresql) のとおりに `config.yml` に接続情報を入力し、`pnpm nocobase config check` で確認します。サーバーでは、環境変数 `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME`、`DB_PASSWORD` が `config.yml` より優先されます。
4. NocoITAM を起動するか、ビルドしてデプロイします。最初の起動でテーブルが作成されます。
