---
title: "メールボックス"
description: "個人のメールボックスを接続し、メールの送受信と履歴の同期を行い、メールボックスのワークスペースとチームメールボックスを組み込みます。"
deprecated: true
---

## 機能

`@nocobase/app-plugin-mail` は、メンバーが接続した個人の業務用メールボックスを管理します。認可、同期、閲覧、作成、送信、下書き、添付ファイル、チームメールボックス、配信の履歴です。パスワードの再設定、メールアドレスの確認、ユーザーの招待はアプリの送信サービス（`mailers`）で、業務の通知は [通知チャネル](providers.md) で送ります。メンバーのメールボックスを読んだり、メンバーが接続したアカウントで送信したりするには、このプラグインを使います。

Client プラグインは **メールボックス**（`/mailboxes`）、**チームメールボックス**（`/mailboxes/team`）、**メール設定**（`/mailboxes/accounts`）、**システム設定 › Communications › メールボックス**（`/settings/mail`）の 4 つのページを自動で登録し、業務のページに埋め込むためのクライアントと再利用できるコンポーネントもエクスポートします。

## シナリオと例

### 例：顧客とのやり取り

1. メンバーがメールボックスのサイドバー下部にある **メール設定** でアカウントを接続し、最初の同期の開始日を選びます。
2. 関係するメッセージが同期されるのを待ちます。
3. `MailClient.listMessages({ participant: 'alice@example.com' })` を使います。ドメインを完全一致させるには `participant: '@example.com'` を使います。
4. メールボックスのコンポーネントで結果をレンダリングし、作成時にはユーザーが送信できる差出人を選べるようにします。

`participant` は、実際の From、To、Cc のアドレスに一致します。ドメインの一致にサブドメインは含まれません。メールボックスへのアクセスを広げたり、同期していないリモートの履歴を検索したりはしません。あいまいなキーワード検索には、別に `q` を使います。

**開発用のプロンプト**（アプリのディレクトリで作業するコーディングエージェント向け）：

```prompt
メールボックスのプラグインを使って、顧客の詳細ページに、現在のメンバーとその顧客のメールアドレスまたは会社のドメインとのやり取りを表示してください。テンプレートを使ってそのまま送信でき、返された submission ID で顧客の活動記録と結び付けられるようにしてください。表示するのは、現在のメンバーが自分で閲覧できる同期済みのメールだけにしてください。
```

**完了の条件**：顧客の詳細に、そのユーザーの同期済みのやり取りが表示され、送信が正確にレコードと結び付き、ほかのメールボックスにはアクセスできないままであること。

## 主な仕組みと実装

以下は、この例での組み込みの領域と、想定される画面の変化です。開発作業を記述したもので、実際のファイル構成はアプリに合わせてください。

| 組み込みの領域 | コードまたは設定の変更 | 画面と動作の変化 |
| --- | --- | --- |
| Mail の設定とアプリの組み立て | `mailConfig` を組み込み、プロバイダーをその場で追加するか `mail.providers` で宣言する | 認可と同期が設定したサービスを使う |
| client/plugins.ts のナビゲーションのオプション | `mail()` を登録し、必要に応じて `routes` でメインメニューの入口を制御する | 組み込みの 4 つのページが使え、メンバーがメールボックスを接続してワークスペースで送受信できる |
| 顧客の詳細と送信のコールバック | `participant` で照会し、送信の ID を保持する | 認可された同期済みのメールを表示し、送信の結果を追跡する |

### 設定

両方のランタイムを登録し、マイグレーションを適用します。Mail の設定は明示的に組み込みます。

```ts
// server/config/mail.ts
import { mailConfig } from '@nocobase/app-plugin-mail/server';
export default mailConfig;
```

このファクトリーを `defaultAppConfigs()` の `mail` に追加し、その設定の型を更新します。管理者は **システム設定 › Communications › メールボックス** で、Gmail、Microsoft 365、IMAP / SMTP のプロバイダーをその場で追加できます（認証情報は設定の保存先に保存されます）。`mail.providers` は任意の設定の出発点で、独自のプロバイダーの種類は引き続き設定に書きます。

OAuth を使うときは、プロバイダーにコールバックのアドレスを登録します。コールバックは短期間の HttpOnly Cookie で、認可を始めたブラウザーと現在のユーザーに結び付けられるため、コールバックのアドレスと開始のリクエストは同じホストにする必要があります。`mail.oauthReturnUrl` の既定は `/mailboxes/accounts`（**メール設定**）です。このページを隠したり移動したりした場合は、`mail.oauthReturnUrl` を明示的に変更してください。

組み込みの認証情報の保存先は、`secrets.keys` で OAuth のトークンと IMAP / SMTP のパスワードを暗号化します（`nocobase secrets rotate` でローテーションできます）。IMAP / SMTP で暗黙の TLS を使わない場合は STARTTLS が必要で、既定ではループバック、内部ネットワーク、リンクローカル、クラウドのメタデータのアドレスを拒否します（`MAIL_HOST_NOT_ALLOWED` を返します）。平文や内部ネットワークのリレーサーバーに接続する必要がある場合は、デプロイの設定の `mail.imapSmtp.allowPlaintext`（`MAIL_IMAP_SMTP_ALLOW_PLAINTEXT`）と `mail.imapSmtp.allowedPrivateHosts`（`MAIL_IMAP_SMTP_ALLOWED_PRIVATE_HOSTS`）でだけ許可できます。実行中に保存するプッシュの Webhook のアドレスには `app.publicOrigin` を使う必要があります。Gmail のプッシュでは、`mail.gmailPushAudience` と `mail.gmailPushServiceAccount` を設定すると、Pub/Sub の OIDC トークンによる署名の検証に切り替えられます。

### 組み込みのページと拡張

Client プラグインは既定で 4 つのページを登録し、`routeComponentOverrides` でルート名ごとにページ全体を置き換えられます。

| ルート名 | パス | 場所 | 必要な権限 |
| --- | --- | --- | --- |
| `mail` | `/mailboxes` | メインナビゲーションの **メールボックス** | `page:mail.workspace/access` |
| `mailTeam` | `/mailboxes/team` | メールボックスのサイドバー下部の **チームメールボックス** | `page:mail.team/access` |
| `mailAccounts` | `/mailboxes/accounts` | メールボックスのサイドバー下部の **メール設定** | `mail.workspace/use` |
| `mailSettings` | `/settings/mail` | **システム設定 › Communications › メールボックス** | `page:settings.mail/access` |

以前の `/mail`、`/mail/team`、`/mail/accounts`、`/me/mail` は、クエリとハッシュを保ったまま対応するページへリダイレクトします。

`mail({ workspaceRoutes: false })` を渡すと、`/mailboxes`、`/mailboxes/team`、`/mailboxes/accounts` の 3 つのページとこれらのリダイレクトを無効にできます。`mail({ routes: { mail: false, mailTeam: false } })` を渡すと、ルートと権限は残したまま、メインナビゲーションの入口だけを隠します。ページを独自に組み立てたり業務のモジュールに埋め込んだりする場合は、`/client` と `/client/components` から次を再利用できます。

- `MailAccountsPage`、`MailWorkspacePage`（ワークスペースを独自に組み立てるときは、`accountsHref` でアカウントのページを指します）。
- `MailClient`、`mailClientToken`：`/api/mail` を呼び出します。
- `/client/components`：作成のエディター、メールの一覧、会話、ラベル、署名などのコンポーネント。

API の権限はリソースごとに分かれています。`mail.workspace`（`use`、`send`。個人のメールボックスの `/api/me/mail/*` のすべての API にも `mail.workspace/use` が必要）、`mail.team`（`view`、`process`。チームメールボックスにはメンバーの下書き、メモ、やるべきこと、ラベルは表示されない）、`mail.admin`（`read`、`manage`）、`mail.settings`（`manage`）です。

## AI 開発の制約と検証

### プラグイン固有の開発の制約

- システム設定とチームメールボックスは、個人の認可の代わりにはなりません。メールボックスへのアクセスのチェックを保ってください。`participant` でアクセスは広がりません。
- アドレスとドメインの完全一致は、あいまいな `q` と分けてください。照会が同期していないリモートのメールまで調べると思わせないでください。
- OAuth の戻り先のパス、同期の範囲、送信の状態を確認してください。結果が不明な送信を再試行する前に、その送信を調べてください。

### 検証と拡張

コールバック、同期、閲覧、送信、下書き、添付ファイルを検証します。送信、失敗、不明な結果を区別してください。業務レコードは、最新の履歴の行ではなく、返された正確な送信の ID と結び付けます。`GET /api/mail/conversations` は会話単位でページ分けし、`MailMessageList` は `rows` を使います（古い `messages` プロパティは非推奨です）。

サーバーの組み込みには `mailServiceToken` を使い、独自のプロバイダーは `mailProviderRegistryToken` で登録します。プロバイダーが実際に対応している機能をレンダリングしてください。既存のデータがある場合のアップグレードでは、マイグレーションの要件を確認してください。参加者のインデックスや IMAP の場所のマイグレーションには、オフラインの保守の時間枠が必要になることがあります。

関連：[通知チャネル](providers.md)、[認証](../authentication/sign-in.md)、[プラグインを管理する](../../developing-apps/manage-plugins.md)。

これらはあなたの組み込みの検収の要件であり、実機での検証が完了したことを示すものではありません。実際の変更、実行したチェック、未検証の項目をエージェントに報告させてください。プロジェクトのガイダンス、スキル、共通のチェックについては [アプリの開発を続ける](../../../getting-started/develop-your-first-app.md#改善して開発を続ける) と [テスト](../../developing-apps/testing-and-acceptance.md) を参照してください。

出典：[公開のプラグインの入口と実装](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-mail)。
