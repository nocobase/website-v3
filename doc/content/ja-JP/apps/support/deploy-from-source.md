---
title: ソースコードからデプロイする
description: NocoSupport をソースコードからビルドしてサーバーにデプロイし、管理者、暗号化キー、アクセスアドレスを設定し、PostgreSQL または MySQL で動かす。
---

NocoSupport のコードを変更した場合は、ソースコードからデプロイします。それ以外は [Docker でデプロイする](docker.md) ほうが簡単です。

## ビルドしてデプロイする

ほかの NocoBase アプリケーションと同じように NocoSupport をデプロイします。[デプロイ方法を選ぶ](../../core/deployment/choose-a-deployment-method.md) を参照してください。おすすめは [PM2（app-installer）でデプロイする](../../core/tutorials/deploy-with-app-installer.md) です。Nginx などのプロキシの背後に置く場合は、[リバースプロキシを設定する](../../core/deployment/reverse-proxy.md) を参照してください。コーディングエージェントに任せることもできます。

本番用のシステムはデモデータのない新しいデータベースで起動するため、`APP_SAMPLE_DATA` は設定しません。PostgreSQL または MySQL を使う場合は、ビルドの前に設定します。[PostgreSQL または MySQL を使う](#postgresql-または-mysql-を使う) を参照してください。

## 本番運用前の設定

初回起動の前に、アプリケーションの `config.yml` で、または対応する環境変数で、次を設定します。

- **既定の言語**（`i18n.defaultLocale`、または `APP_DEFAULT_LOCALE`）：`ja-JP` に設定すると、新しいメンバーが最初に見る画面が日本語になります。
- **初期管理者**（`users.initialAdmin`、または `INITIAL_ADMIN_USERNAME`、`INITIAL_ADMIN_EMAIL`、`INITIAL_ADMIN_PASSWORD`）：最初のログインに使うアカウントです。サンプルのパスワードは必ず変更してください。
- **暗号化キー**（`secrets.keys`、または `SECRETS_KEYS`）：NocoSupport は、保存するモデルのキー、メールボックスのパスワード、各プラットフォームの接続の認証情報をこのキーで暗号化します。運用開始前に設定して安全にバックアップし、アップグレードのときも変更しないでください。失うと、これらの認証情報を入力し直す必要があります。
- **アクセスアドレス**（`app.publicOrigin`、または `APP_PUBLIC_ORIGIN`）：システムの外部向けのアドレスで、パスは含めません。設定しないと、ブラウザーからの保存操作が拒否されます。返信に含まれるヘルプセンターの記事へのリンクや、各プラットフォームのコールバックアドレスもこの設定に依存します。

顧客ポータルのパスワード再設定や通知メールなどの機能には、メールを送信できるメールサービスが必要です。`config.yml` の `mail.providers` で設定します。

## PostgreSQL または MySQL を使う

NocoSupport は既定でデータを SQLite に保存しますが、PostgreSQL と MySQL でも動作します（MariaDB は MySQL ドライバーを使います）。データベースは初回起動の前に決めてください。後から変更してもデータは移行されず、新しいデータベースは空の状態から始まります。

1. 空のデータベースと、その中にテーブルを作成できるアカウントを作成します。MySQL では `utf8mb4` 文字セットを使います。
2. NocoSupport のディレクトリで、このデータベース用の設定を生成します。

   ```bash
   pnpm nocobase config init --dialect postgres   # または mysql
   ```

   ビルドには SQLite と PostgreSQL のドライバーが含まれます。MySQL を選んだ場合は、このコマンドが MySQL のドライバーもビルドに含まれる依存関係に移します。`config.yml` がすでにある場合、`--force` はその中の暗号化キーも含めてファイルを置き換えます。そのため、キーを保存する前にこの手順を行ってください。
3. [異なるデータベースでアプリを作成する](../../core/developing-apps/database-configuration.md#postgresql) に従って `config.yml` に接続情報を入力し、`pnpm nocobase config check` で確認します。サーバー上では、環境変数 `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME`、`DB_PASSWORD` が `config.yml` より優先されます。
4. NocoSupport を起動するか、ビルドしてデプロイします。初回起動時にテーブルが作成されます。
