---
title: メールとメールボックス同期
metaDescription: NocoBase 3 アプリで @nocobase/app-plugin-mail、/mailboxes ワークスペースのサイドバーとチームメールボックス、mailExtensionsToken、参加者検索、サーバー連携を組み込む方法を解説します。
---

`@nocobase/app-plugin-mail` は個人およびチームのメールボックス（Gmail、Microsoft 365、IMAP/SMTP）を NocoBase 3 アプリに接続し、OAuth と資格情報の暗号化保管、増分同期、閲覧、作成、下書き、添付ファイル、ラベル、署名、送信履歴管理を提供します。システム通知には[通知と配信チャネル](notifications.md)を使い、接続済みメールボックスでの送受信や同期が必要な場合にメールプラグインを利用します。

**メール** ワークスペース（`/mailboxes`、`/mailboxes/team`、`/mailboxes/accounts`）と **システム設定 › コミュニケーション › メールボックス**（`/settings/mail`）の操作手順は[メール管理](../../../manual/foundation/mail/overview.md)を参照してください。

## 設定と標準ワークスペースルート

### サーバー側メール設定を組み込む

`@nocobase/app-plugin-mail/server` と `@nocobase/app-plugin-mail/client` を登録してマイグレーションを適用し、`defaultAppConfigs()` の `mail` セクションに `mailConfig` を明示的に組み込みます。

```ts
// server/config/mail.ts
import { mailConfig } from '@nocobase/app-plugin-mail/server';

export default mailConfig;
```

`mail.providers` に名前付きプロバイダー（`gmail`、`microsoft`、`imap-smtp`）を構成し、シークレットはサーバー専用環境設定に保持します。資格情報ボールトを平文 JSON ではなく暗号化保存にするため、`secrets.keys` / `SECRETS_KEYS` を必ず設定してください。`mail.oauthReturnUrl` の既定値は `/mailboxes/accounts` で、OAuth コールバック後にアカウント状態を再読み込みします。

### 標準ルート、サイドバー、チームメールボックス

現在の `@nocobase/app-plugin-mail/client` はメールワークスペース一式を自動登録するため、アプリ側で重複ルートを宣言する必要はありません。

| ルート ID | パス | 用途と権限 |
| --- | --- | --- |
| `mail` | `/mailboxes` | 作成、アカウント切替、フォルダー、ラベル、未読件数バッジを備えたサイドバー付きメールワークスペース。フッターからチームメールボックス、メール設定、メール管理へ遷移可能 |
| `mailTeam` | `/mailboxes/team` | メールワークスペース内に統合された **チームメールボックス**（`mail.team/view`、`mail.team/process`） |
| `mailAccounts` | `/mailboxes/accounts` | 個人メール接続、署名、テンプレート、ラベルを管理する **メール設定**（`mail.workspace/use`） |
| `mailSettings` | `/settings/mail` | **システム設定 › コミュニケーション › メールボックス**（`mail.admin/read`、`mail.admin/manage`、`mail.settings/manage`） |

サイドバーのフッター項目はサインイン中ユーザーの権限に応じて自動表示され、チームメールボックス権限のみを持つ利用者は `/mailboxes/team` へ直接遷移します。以前の `/mail`、`/mail/team`、`/mail/accounts`、`/me/mail` はクエリとハッシュを保ったまま対応するページへリダイレクトするため、既存のブックマークや `/mail/accounts` のままの `mail.oauthReturnUrl` も引き続き使えます。標準ワークスペースとこれらのリダイレクトを省くには `workspaceRoutes: false`（または `routes: { mailTeam: false }`）を渡し、ヘッダーボタンを表示するには `headerAction: true` または `client/config/header-menu.ts` への `mail` 追加を使用します。

## `mailExtensionsToken` でワークスペースを拡張する

メールページを複製せず、クライアント ServiceProvider の `boot()` で `@nocobase/app-plugin-mail/client` の `mailExtensionsToken` を解決して業務拡張を差し込みます。

```ts
import { mailExtensionsToken } from '@nocobase/app-plugin-mail/client';

const mail = this.app.container.resolve(mailExtensionsToken);
mail.providerTypes.add({ type: 'crm-gateway', title: 'CRM gateway' });
mail.slots.messageAside.add({ name: 'customer', component: CustomerAside });
mail.slots.composeToolbar.add({ name: 'quote', component: InsertQuote });
mail.slots.workspaceActions.add({ name: 'logs', component: LogsLink });
mail.templateVariables.add({
  key: 'customer',
  label: 'Customer',
  resolve: ({ to }) => findCustomer(to),
});
mail.composer.onComplete.add((result, rejected, error, details) =>
  recordActivity(details),
);
```

- `slots.messageAside`：開いているメールの横に業務パネルを描画（小文字正規化済みアドレスを受け取れるため CRM 連携に最適）。
- `slots.composeToolbar`：作成ツールバーへ操作を追加（`insertText`、`insertHtml` を利用可能）。
- `composer.onComplete`：`details` に正確な送信 ID が渡されるため、最新履歴行を推測せずに業務レコードへ紐づけられます。

より細かな改修が必要な場合は `pnpm nocobase plugin eject @nocobase/app-plugin-mail --list` でページやエンドポイントをイジェクトするか（[プラグインのイジェクトと上書き](plugin-eject.md)）、イジェクトした設定画面で `useMailAccountsSettings` / `useMailSettings` の `extraTabs` を使います。

## 連絡履歴の検索と独自メールビューの構築

### CRM 向けの厳密な参加者検索

React 内では `useMailClient()`（React 外では `mailClientToken`）を使い、メールアドレスまたはドメインの完全一致で同期済みメールを取得します。

```ts
const mail = useMailClient();
const customerMail = await mail.listMessages({
  participant: 'alice@example.com',
});
const companyMail = await mail.listMessages({
  participant: '@example.com',
});
```

`participant` は `From`、`To`、`Cc` に対して小文字完全一致で照合し（`@example.com` はサブドメインを含まない）、呼び出し元の閲覧権限内にある同期済みローカルメールのみを対象とします。あいまい検索 `q` とは独立しています。スレッド一覧には `listConversations()` と `MAIL_VIRTUAL_FOLDER_IDS` を、独自メニューの未読バッジには `useMailUnreadCount()`（セッション切替時は `key` で再マウント）を使います。

### 再利用コンポーネントとサーバーサービス

- **クライアントコンポーネント（`@nocobase/app-plugin-mail/client/components`）**：`MailAccountConnector`、`MailSignatureManager`、`MailTemplateManager`、`MailLabelManager`、`MailComposer`、`MailWorkspaceComposer`、`MailMessageList`、`MailConversationView`、`MailboxSidebar`。スクリプト無効化済み HTML フレームと認証付き CID 画像表示を維持するため、受信メール表示には標準コンポーネントを優先してください。
- **サーバーサービス（`@nocobase/app-plugin-mail/server`）**：信頼済みサーバー処理には `mailServiceToken`、独自メールプロバイダーの登録には `mailProviderRegistryToken` を使用します。

## シナリオと Coding Agent プロンプト

### 例：CRM サイドパネルと顧客詳細のメール履歴連携

```text
@nocobase/app-plugin-mail を使い、標準のメールワークスペースを複製せずに
顧客とのメール履歴を統合してください。
server/config/mail.ts が defaultAppConfigs() に mailConfig を提供し、
SECRETS_KEYS で資格情報ボールトが暗号化され、mail.oauthReturnUrl が
/mailboxes/accounts になっていることを確認してください。
mailExtensionsToken でメール詳細横の顧客パネルと送信完了フックを登録し、
送信時の正確な submission ID で顧客活動履歴を関連付けてください。
顧客詳細画面では useMailClient().listMessages({ participant }) でメールアドレスまたは
@domain 単位の完全一致検索を実装し、条件変更時にページングをリセットしてメールボックス
分離を維持してください。同期、送信、絞り込み、他ユーザー拒否を検証してください。
```

**完了条件**：顧客詳細にサインイン中ユーザーが閲覧可能な同期済み連絡メールのみが表示され、送信メールが正確な送信 ID で業務レコードに紐づき、他ユーザーのメールボックスは参照できないこと。

## 開発上の制約と検証

- **権限と同期範囲を厳守する**：`participant` はアクセス範囲を広げず、未同期のリモート履歴も検索しません。個人 API で拒否された要求を管理 API へフォールバックしないでください。
- **不確定な送信結果を慎重に扱う**：`accepted` はプロバイダー受理であり受信箱到達の保証ではありません。`unknown` は既に送信済みの可能性があるため、状態確認前に再送しないでください。
- **インデックス更新のメンテナンス計画を立てる**：既存データがある環境で参加者インデックスや IMAP ロケーションの移行を行う場合は、バックアップを取得し書き込みと同期を止めてバックフィル完了を確認してから再開してください。
- **メールテーブルを直接編集しない**：メールボックスの復旧はプロバイダーの復元や移動操作で行い、OAuth トークンをログやレポートに出力しないでください。

関連ガイド：[通知と配信チャネル](notifications.md)、[認証とユーザー](authentication-and-users.md)、[プラグイン管理](plugin-management.md)、[プラグインのイジェクトと上書き](plugin-eject.md)、[アプリの開発を続ける](../../../getting-started/develop-your-first-app.md#改善して開発を続ける)、[テストと検証](../engineering/testing-and-checks.md)。
