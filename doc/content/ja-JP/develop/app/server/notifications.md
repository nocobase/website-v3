---
title: 通知
metaDescription: "NocoBase 3 サーバーで共有 mailers、@nocobase/app-plugin-notification、組み込みチャネル（メール・SMS・WeCom/Feishu/DingTalk Webhook・アプリ内受信箱・Web Push）、Pro 版 Feishu 個別通知チャネルを用いたマルチチャネル通知を実装します。"
---

NocoBase 3 のメッセージング機能は責務ごとに 3 つに分離されています。共有トランザクションメール送信基盤（`@nocobase/app-server/mailers`）、永続マルチチャネル通知プラットフォーム（`@nocobase/app-plugin-notification*` および Pro 版 `@nocobase/app-plugin-feishu`）、個人／チーム向けメール同期プラグイン（`@nocobase/app-plugin-mail`）です。

## 構成分担とメール体系の境界

| 機能 / パッケージ | エディションとポリシー | 責務と用途 |
| --- | --- | --- |
| `@nocobase/app-server/mailers` | コミュニティ基盤 | 共有トランザクション送信設定（`mailSenderFactoryToken`）。`type: 'email'` 通知チャネルおよびパスワード再設定・メール認証・招待メールで共通利用 |
| `@nocobase/app-plugin-notification` | コミュニティ版（`preinstall-and-enable`） | 検証・永続化・[バックグラウンドジョブ](jobs.md) 経由の非同期投入・上限付きリトライ・配信ログ・受信設定。イジェクト可能な管理画面と 18 ルートを提供 |
| `@nocobase/app-plugin-notification-providers` | コミュニティ版（`preinstall-and-enable`） | サーバー組み込みチャネル：`email`（推奨）・`sms`・`wecom-webhook`・`feishu-webhook`・`dingtalk-webhook`、および非推奨の旧インライン `smtp` / `resend` |
| `@nocobase/app-plugin-notification-in-app` | コミュニティ版（`preinstall-and-enable`） | `in-app` チャネル、ユーザー分離された `/inbox` 受信箱、未読バッジ、リアルタイム無効化 |
| `@nocobase/app-plugin-notification-web-push` | コミュニティ版（`preinstall-and-enable`） | `web-push` チャネル、VAPID と暗号化デバイス購読、Service Worker 通知 |
| `@nocobase/app-plugin-feishu` | **Pro 版**（`edition: "pro"`、`pluginPolicy: "preinstall-only"`） | Feishu/Lark 認証器と `type: 'feishu'` 個別通知チャネルを同時登録 |
| `@nocobase/app-plugin-mail` | コミュニティ版（`preinstall-only`） | 個人／チームメールボックス同期・送受信（Gmail・Microsoft Graph・IMAP/SMTP、`mailServiceToken`）。通知とは独立しており利用方法は [メール](../../../manual/foundation/mail.md) を参照 |

管理画面の **システム設定 › コミュニケーション › 通知** の操作ガイドは [通知管理](../../../manual/foundation/notifications.md) を参照してください。

## 共有メーラーと通知コアランタイム

`server/plugins.ts` では必ずすべてのチャネルプラグインより前に `@nocobase/app-plugin-notification/server` を登録し、マイグレーションとシードを実行し、[バックグラウンドジョブ](jobs.md) 実行器を有効にしてください。

### 共有 mailers と type: email チャネルの設定

既定テンプレートの `server/config/mailers.ts` は `@nocobase/app-server/mailers/config` で共有送信設定を宣言しています（`apply: 'live'`、`liveMode: 'read-on-use'` で再起動不要）。

```ts
// server/config/mailers.ts
import {
  defineMailersConfig,
  mailerEnvironment,
} from '@nocobase/app-server/mailers/config';

export default defineMailersConfig({
  defaults: {},
  env: { ...mailerEnvironment('system', 'MAILERS_SYSTEM') },
});
```

環境変数 `MAILERS_DEFAULT` と `MAILERS_SYSTEM_{PROVIDER,HOST,PORT,SECURE,USER,PASSWORD,API_KEY,FROM,REPLY_TO,ENABLED}` または `config/config.yaml` でメールサービスを定義し、通知チャネルから `type: 'email'` で参照します。

```yaml
mailers:
  default: system
  services:
    system:
      provider: smtp
      host: smtp.example.com
      port: 465
      secure: true
      user: no-reply@example.com
      password: ${MAILERS_SYSTEM_PASSWORD}
      from: "NocoBase <no-reply@example.com>"

notification:
  channels:
    systemEmail:
      type: email
      mailer: system # 省略時は mailers.default を参照
```

> 旧形式のインライン `type: 'smtp'` と `type: 'resend'` も互換性のため動作しますが、どちらも `legacy = true` とマークされ起動時に非推奨警告が出ます。新規構成では必ず共有 `mailers` + `type: 'email'` を使用してください。

### notificationTemplateRegistryToken による通知種別の登録

ユーザー向けの業務通知は、起動時に `notificationTemplateRegistryToken` を解決して **通知種別（notification kind）** を登録します。

```ts
import { notificationTemplateRegistryToken } from '@nocobase/app-plugin-notification/server';

const templates = container.resolve(notificationTemplateRegistryToken);

templates.register({
  kind: 'orders.approved',
  title: { ns: 'orders', key: 'notifications.approved.title' },
  description: { ns: 'orders', key: 'notifications.approved.description' },
  channelSelection: 'recipient', // 'recipient' はユーザー設定優先、'sender' は notify() で channelTypes 必須
  defaultChannels: ['in-app', 'email'],
  render: ({ payload, t }) => ({
    title: t('notifications.approved.subject', { orderNo: payload.orderNo }),
    body: t('notifications.approved.body', { orderNo: payload.orderNo }),
    url: `/orders/${payload.orderId}`, // アプリ内リンクにはマウント接頭辞を含めない
  }),
});
```

- `channelSelection: 'sender'` の種別では `notify()` 呼び出し時に `channelTypes` の明示指定が必須です。
- `in-app` は常に購読解除不可の必須チャネル（`ALWAYS_REQUIRED_CHANNEL_TYPES`）です。

### notify、send、sendTransient の使い分け

`@nocobase/app-plugin-notification/server` から `notificationServiceToken` を解決し、要件に応じてメソッドを使い分けます。

| メソッド | 永続化・リトライ | 主な用途 |
| --- | --- | --- |
| `notify()` | 永続化・種別とユーザー設定でルーティング・Jobs 経由で非同期配信・冪等キー対応 | ユーザー向けの通常業務通知（注文承認・出荷通知など） |
| `send()` | 永続化・名前付きチャネルと宛先を直接指定・配信ログ記録 | 運用向け Webhook や特定外部宛先への直接通知 |
| `sendTransient()` | 本文を DB 永続化せず即時送信（ログ・監査テーブルに機密を残さない） | ワンタイム確認コードや一時ログインリンク（`notify()` / `send()` に機密資格情報を渡さないこと） |

```ts
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';

const notifications = container.resolve(notificationServiceToken);

await notifications.notify({
  kind: 'orders.approved',
  recipientIds: [order.ownerId],
  idempotencyKey: `order-approved:${order.id}:${order.version}`,
  payload: { orderId: order.id, orderNo: order.orderNo },
});
```

### 配信ログ、冪等リプレイ、チャネルテスト権限

- **追跡と再送**：`NotificationService` は `getByIdempotencyKey`・`getNotification`・`retryDelivery`・`onStatusChanged` を備えます。リトライ時は同一の `idempotencyKey` を維持し、キュー投入成功を到達・既読と同一視しないでください。
- **権限とイジェクト対象**：リソース `notification`（`surface: 'settings'`）に `read`・`manage`（`risk: 'sensitive'`）・`configure`（`risk: 'sensitive'`）の 3 アクションを定義します。全 18 個のサーバールートと 2 画面（`notificationSettings`・`notificationPreferences`）を `pnpm nocobase plugin eject notification` でイジェクトできます。

| 主な運用エンドポイント | 必要権限 | 説明 |
| --- | --- | --- |
| `GET /api/notifications/logs` | `resource:notification` `read` | 通知および配信ログのページング取得 |
| `POST /api/notifications/channels/:name/test` | `resource:notification` `manage` | 指定チャネルへのテスト送信（複数形 `notifications` に注意） |

## 組み込みチャネルと Pro 版拡張

### SMS、WeCom、Feishu、DingTalk Webhook チャネル

`@nocobase/app-plugin-notification-providers` はメール以外の 4 種チャネルを提供します。

- **SMS（`type: 'sms'`）**：`service: 'aliyun'` と `'tencent'` に対応（`smsProviderRegistryToken` で拡張可能）。環境変数 `SMS_ALIYUN_*`・`SMS_TENCENT_*`・`SMS_SIGN_NAME` を使用し、`notify()` やテスト送信には検証済み電話番号を返す `userPhoneDirectoryToken` と **`'notification'`** という名前のテンプレート定義が必須です。
- **Webhook ボット**：**`wecom-webhook`**（WeCom）・**`feishu-webhook`**（Feishu）・**`dingtalk-webhook`**（DingTalk）を内蔵します。Webhook チャネルは固定グループ向けのため、**`to` 宛先フィールドを指定すると拒否** されます。

### アプリ内受信箱とリアルタイムバッジ

`@nocobase/app-plugin-notification-in-app` は `in-app` チャネル、ユーザー分離された `/inbox` 画面、上部未読バッジを提供します。

- イジェクト可能な 6 ルートは `/api/notificationInApp/messages` 配下にあります（パス引数 `:messageId`、クエリ `pageToken`・`pageSize`・`unreadOnly`・`category`）。
- `@nocobase/app-plugin-notification-in-app/realtime` がリアルタイムトピック `IN_APP_NOTIFICATION_REALTIME_TOPIC = 'notifications:in-app'`（`kind: 'inbox.changed'`）を公開します。
- クライアント側では `inboxRenderersToken` と `inboxSourcesToken` でカスタムカード描画や独自ソースを追加できます。

### Web Push ブラウザー通知とデバイス管理

`@nocobase/app-plugin-notification-web-push` は `web-push` チャネルと暗号化デバイス購読を提供します（既定テンプレートの `server/config/notification.ts` に `channels.webPush` が事前設定されており、VAPID 鍵設定前は送信しません）。

- **環境変数とライブ設定**：`WEB_PUSH_PRIVATE_KEY`・`WEB_PUSH_CONTACT`・`WEB_PUSH_PROXY_URL`・`WEB_PUSH_MAX_DEVICES`。`push.privateKey` と `push.contact` は `writable` かつ `apply: 'live'` です。
- **サービスを解決して購読を参照**：トークン自体ではなくコンテナから解決したサービスを呼び出します。

```ts
import { webPushServiceToken } from '@nocobase/app-plugin-notification-web-push/server';

const webPush = container.resolve(webPushServiceToken);
const devices = await webPush.subscriptions.forUser(userId);
// 複数ユーザー一括取得：await webPush.subscriptions.forUsers(userIds);
```

- **6 つのイジェクト可能ルートとセキュリティ**：`GET /api/webPush/key`、`GET / POST /api/webPush/subscriptions`、`PATCH / DELETE /api/webPush/subscriptions/:id`、`POST /api/webPush/subscriptions/:id/test`。すべて **ブラウザーの Cookie セッション専用**（API キー不可）で、テスト送信はユーザーあたり 30 秒のクールダウンがあります。
- **上限・許可リスト・URL 規則**：ペイロード上限は `MAX_WEB_PUSH_PAYLOAD_BYTES = 3993` バイト、エンドポイントはベンダー許可リスト（`fcm.googleapis.com`・`updates.push.services.mozilla.com`・`*.push.apple.com`・`*.notify.windows.com`）で検証されます。`badge` / `badgeVersion` / `badgeScope` や `beforeSend`（未登録時は fail-closed）・`afterSubscribe` フックに対応します。直接送信する Web Push の `url` にはデプロイのマウント接頭辞を含め、`dedupeKey` はブラウザー上の同一タグ置換用であり業務冪等キーの代わりにはなりません。

### Pro 版 Feishu 個別通知チャネル（@nocobase/app-plugin-feishu）

グループ Webhook ではなく社員個人へ Feishu/Lark メッセージを届ける場合は、Pro 版プラグイン **`@nocobase/app-plugin-feishu`**（`edition: "pro"`、`pluginPolicy: "preinstall-only"`）を有効にします。

Feishu 認証器と **`type: 'feishu'`** 通知チャネルを両方登録し、`auth.authenticators` の認証器設定を `authenticator` で参照します。宛先解決は **連携済み Feishu アカウント -> 検証済み電話番号 -> 検証済みメール** の順で行い、`uuid: deliveryId` により 1 時間の重複送信防止を行います。

## ライブ設定、レート制限とリトライ、検証テスト

既定テンプレートは `@nocobase/app-plugin-notification-providers/config` の `defineMailChannelsConfig` を使用しており、次の実行時設定は再起動なしで反映されます（`apply: 'live'`、`read-on-use`）。

- `notification.channels.**`（`channels.inbox` は保護対象で削除不可）
- `notification.retry.{maxAttempts, intervalMs}`
- `notification.rateLimits.{channelTest, deliveryRetry, kindPreview, preferencesUpdate}`
- `notification.jobs`（通知用バックグラウンドジョブ実行器の選択）

テストでは次の 3 点を重点的に検証してください。

1. 同一 `idempotencyKey` で `notify()` を重複実行しても通知が 1 件のみ作成され二重送信されないこと。
2. 権限のないユーザーが `GET /api/notifications/logs` と `POST /api/notifications/channels/:name/test` で `403` を受け取ること。
3. 複数ユーザー間のアプリ内受信箱が完全に分離され、未読数が同期し、ログアウト時に Web Push 購読デバイスが適切に失効すること。
