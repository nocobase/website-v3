---
title: 通知と配信チャネル
metaDescription: NocoBase 3 アプリで永続通知ランタイム、SMTP/Resend/SMS/Feishu/DingTalk チャネル、アプリ内受信箱、Web Push ブラウザ通知を組み込む方法を解説します。
---

NocoBase 3 のマルチチャネル通知は、コアランタイムと着脱可能なチャネルパッケージで構成されます。

| パッケージ | 役割 |
| --- | --- |
| `@nocobase/app-plugin-notification` | 検証、永続化、ホスト Jobs によるキュー投入、上限付きリトライ、配信監査を担当。イジェクト可能な `notificationSettings` と `notificationPreferences` を提供 |
| `@nocobase/app-plugin-notification-providers` | サーバー専用の標準チャネルタイプ（`smtp`、`resend`、Alibaba Cloud と Tencent Cloud の `sms`、`feishu-webhook`、`dingtalk-webhook`） |
| `@nocobase/app-plugin-notification-in-app` | `in-app` チャネル、ユーザー分離型受信箱ストレージ、`/inbox` ワークスペース画面、ヘッダーの未読ボタン、リアルタイム無効化 |
| `@nocobase/app-plugin-notification-web-push` | `web-push` チャネル、VAPID と暗号化デバイス購読、Service Worker、個人設定のデバイス管理セクション |

**システム設定 › コミュニケーション › 通知** の管理手順やユーザー側の設定操作は[通知管理](../../../manual/foundation/notifications.md)を参照してください。個人またはチームメールボックスを接続して送受信したい場合は[メールとメールボックス同期](mail.md)を使用します。

## 通知コアランタイム（`@nocobase/app-plugin-notification`）

チャネルプラグインより先に `@nocobase/app-plugin-notification/server` を登録し、マイグレーションとシードを適用して、ホスト Jobs エグゼキューターが動作していることを確認します（[バックグラウンドキューとワーカー](../../framework/background-queues-and-workers.md)を参照）。

### `notify()`、`send()`、`sendTransient()` の使い分け

`@nocobase/app-plugin-notification/server` から `notificationServiceToken` を解決します。

- **ユーザー宛の業務通知（`notify()`）**：チャネルポリシー、本文ビルダー、サンプルを備えた **通知種別（notification kind）** を登録し、`notification.notify(kind, { to: userIds, ... })` で送信します。ユーザーごとの受信設定が尊重され、ルート接頭辞も自動調整されます。
- **チャネル名指定の直接送信（`send()`）**：アプリユーザー以外の外部宛先（外部メールや運用 Webhook など）に使います。`messages` の各キーに構成済みチャネル名と完全なペイロードを渡し、業務イベント固有の `idempotencyKey` で重複送信を防ぎます。

```ts
await notification.send({
  idempotencyKey: 'order:123:approved',
  source: { type: 'order', referenceId: '123' },
  messages: {
    inbox: {
      to: 'user-123',
      title: 'Order approved',
      body: 'The order is ready for processing.',
      target: { type: 'route', path: '/orders/123' },
    },
  },
});
```

- **ワンタイム資格情報（`sendTransient()`）**：確認コード、パスワード、ステップアップ資格情報を永続化される `notify()` や `send()` に載せてはいけません。`sendTransient({ channel, message })` は DB 保存、Jobs、リトライなしで 1 回だけ送信します（確認コードには `@nocobase/app-plugin-verification` の利用を推奨します。詳細は[認証とユーザー](authentication-and-users.md)を参照）。

### 配信ログと独自チャネルの追加

- **配信ログ**：`GET /api/notifications/logs` には `page:notification.logs/access` が必要です。宛先ごとに結果が独立して記録され、プロバイダーの受理は受信者への到達や既読を意味しません。
- **独自チャネル**：`notificationExtensionRegistryToken` を解決し、`ChannelInstance` 実装クラスを `registerChannelType(...)` で登録すると、共通のキューとリトライライフサイクルをそのまま利用できます。
- **イジェクト**：`pnpm nocobase plugin eject notification --list` で `notificationSettings`、`notificationPreferences` および API ルートを一覧できます（[プラグインのイジェクトと上書き](plugin-eject.md)を参照）。

## 標準チャネルプロバイダー（`@nocobase/app-plugin-notification-providers`）

コア通知プラグインのあとに `@nocobase/app-plugin-notification-providers/server` を登録し、`@nocobase/app-plugin-notification-providers/config` の `defineMailChannelsConfig` で `notification` セクションを宣言します。

| チャネル `type` | メッセージ契約 | 認証情報と運用上の注意 |
| --- | --- | --- |
| `smtp` / `resend` | メールアドレスまたは配列、件名、テキストまたは HTML | `SMTP_PASSWORD` / `RESEND_API_KEY` を標準の `system-email` にマッピング |
| `sms`（`service: aliyun` または `tencent`） | `signName`、サービス設定、用途別 `templates` | `SMS_ALIYUN_*` / `SMS_TENCENT_*` を `system-sms` にマッピング。`notify()` には `userPhoneDirectoryToken` が必要 |
| `feishu-webhook` / `dingtalk-webhook` | テキストと任意の HTTPS リンク（`to` は拒否） | 公式 HTTPS Webhook ホストのみ許可しリダイレクトを追わない |

```yaml
notification:
  channels:
    system-email:
      type: smtp
      host: smtp.example.com
      port: 587
      from: notifications@example.com
```

YAML は `${...}` を展開しないため、シークレットは必ずサーバー専用設定または環境変数マッピングで供給してください。設定確認には `POST /api/notification/channels/<name>/test`（通知管理権限が必要）を使えます。

## アプリ内受信箱（`@nocobase/app-plugin-notification-in-app`）

コア通知のあとに `@nocobase/app-plugin-notification-in-app/server` を登録し、`in-app` チャネル（`inbox: { type: 'in-app' }`）とクライアントエントリを設定します。

- **標準ワークスペースとヘッダーボタン**：クライアントプラグインは 2 カラムの `/inbox` ルート（`inbox`、保留中/未読/すべてタブ付き）とヘッダーの `inbox` アクションを自動登録します。ページをコピーせず、`inboxRenderersToken`、`inboxSourcesToken`、`routeComponentOverrides`、`headerActionOverrides`、または `pnpm nocobase plugin eject notification-in-app` で拡張してください（`inboxRoute: false` で標準ルートを無効化可能）。
- **認証済み HTTP エンドポイント**：`GET /api/notificationInApp/messages`（不透明カーソル `pageToken`、任意の `unreadOnly=true`）、`GET .../unreadCount`、`POST .../markAllRead`、`POST .../:id/markRead`、`POST .../:id/markUnread`、`DELETE .../:id`。すべてサインイン中ユーザー本人のみに制限されます。
- **リアルタイム無効化**：`@nocobase/app-plugin-notification-in-app/realtime` からトピックとイベント型をインポートします。検証済みの `inbox.changed` イベントは未読数更新とリスト再取得の合図として扱い、HTTP を常に正として再接続時に再取得します。
- **遷移先ターゲット**：アプリ内ルート `{ type: 'route', path: '/orders/123' }` にはデプロイ接頭辞を含めません（Router が自動付与）。外部リンクは `{ type: 'url', url: 'https://...' }` を使います。

## Web Push（`@nocobase/app-plugin-notification-web-push`）

デフォルトテンプレートでは `@nocobase/app-plugin-notification-web-push` が事前導入と登録済みで、**個人設定 › 通知** にデバイス管理セクションを追加し、サインアウト時の `unsubscribeDevice` を組み込んでいます。`WEB_PUSH_PRIVATE_KEY` を設定するまで送信は行われません。

### Web Push の設定と送信

1. アプリ設定の `push` に `@nocobase/app-plugin-notification-web-push/server` の `pushConfig` を組み込み、`notification.channels.webPush: { type: 'web-push' }` を設定します。
2. 永続的な `WEB_PUSH_PRIVATE_KEY`（起動時に再生成しないこと）、`WEB_PUSH_CONTACT`（`mailto:` または `https://`）、購読暗号化用の `SECRETS_KEYS` を設定します。必要に応じて `push.proxyUrl`（`WEB_PUSH_PROXY_URL`）と `push.maxDevices`（既定 `20`）を指定します。
3. 本番は HTTPS で `<publicBasePath>/push-worker.js` を配信し、モバイル（iOS/iPadOS を含む）のホーム画面追加が必要な場合は `pushManifest` を提供します。
4. パス接頭辞を自動調整する `notify()` の利用を推奨します。直接 `send()` する場合は `webPushServiceToken.subscriptions.forUser(userId)` でデバイスを解決し、マウント接頭辞を含むルート相対 `url` を指定し、`title/body/url/dedupeKey` の合計を 3,993 UTF-8 バイト以内に収めます。

```ts
messages: {
  webPush: {
    to: [{ id: deviceId, userId }],
    title: 'Order needs attention',
    body: 'Open the order for details.',
    url: '/main/orders/123',
    dedupeKey: 'order:123:pending',
  },
}
```

サーバーサービスには名前付き `beforeSend` と `afterSubscribe` フックを登録できます。サインアウト時は `unsubscribeDevice(...)` を呼び出し、解除失敗でサインアウトを妨げないようにしてください。`/api/webPush/subscriptions` と `/test` は購読エンドポイントや暗号鍵を返さず所有者デバイス要約のみ返却し、プッシュゲートウェイからの `404`/`410` で失効済み購読を自動削除します。

## シナリオと Coding Agent プロンプト

### 例：注文承認後のマルチチャネル通知

```text
@nocobase/app-plugin-notification に notification-providers、notification-in-app、
notification-web-push を組み合わせて注文承認通知を実装してください。
安定した業務イベント idempotencyKey を使い、order-approved 通知種別（または inbox、
system-email、webPush チャネル）を構成してください。
defineMailChannelsConfig でチャネル認証情報を環境変数にマッピングし、既存の VAPID と
SECRETS_KEYS を維持してください。アプリ内ルートにはマウント接頭辞を含めず、直接の Web Push
では接頭辞付き URL を使ってください。
重複イベントの冪等性、片側チャネル失敗のログ記録、2 ユーザー間の受信箱分離、未読数更新、
サインアウト時のデバイス解除を検証してください。
```

**完了条件**：承認後の配信がチャネルおよび宛先単位で追跡でき、重複イベントで再送されず、受信箱がユーザー間で分離され、一時停止または失効したプッシュ端末へ配信されないこと。

## 開発上の制約と検証

- **業務成功と通知配送を分離する**：リトライ時も同じ `idempotencyKey` を維持し、キュー受理を到達完了として扱わないでください。
- **`notify()` と `send()` に機密資格情報を載せない**：ワンタイムコードは `verification` または `sendTransient()` を使い、本文、シークレット、Webhook URL をログに出力しないでください。
- **チャネル固有のルールを守る**：Webhook は `to` を拒否します。SMS には `userPhoneDirectoryToken` が必要です。アプリ内ルートは接頭辞なし、直接 Web Push の `url` は接頭辞付きで指定し、`dedupeKey` を業務冪等キーと混同しないでください。

関連ガイド：[メールとメールボックス同期](mail.md)、[認証とユーザー](authentication-and-users.md)、[バックグラウンドキューとワーカー](../../framework/background-queues-and-workers.md)、[プラグイン管理](plugin-management.md)、[アプリの開発を続ける](../../../getting-started/develop-your-first-app.md#改善して開発を続ける)、[テストと検証](../engineering/testing-and-checks.md)。
