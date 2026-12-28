---
title: "通知"
description: "名前付きのチャネルと通知テンプレートで通知を送信し、チャネルと実行設定を管理して、配信の結果を確認します。"
deprecated: true
---

## 機能

`@nocobase/app-plugin-notification` は、メッセージを検証、保存してキューに入れ、冪等性、通知テンプレート、個人の受信設定、上限のある再試行を扱い、配信の結果を記録します。配信の実装は、[通知チャネル](providers.md)、[アプリ内通知](in-app.md)、[Web プッシュ](web-push.md) が提供します。

Client プラグインは **システム設定 › Communications › 通知**（`/settings/notifications`。**チャネル**、**通知テンプレート**、**配信ログ**、**実行設定** の 4 つのタブ）と **個人設定 › Account › 通知**（`/me/notifications`）を自動で登録します。業務のプラグインは、コードで通知テンプレートを登録して送信を起こします。

## シナリオと例

### 例：注文の承認の結果を関係するメンバーに通知する

業務のプラグインのサーバーで通知テンプレートを登録し、チャネルごとの方針、使える変数、内容のレンダリング関数を宣言します。注文の承認が成功したら、受信者のユーザー ID を渡して `notify()` を呼びます。ランタイムはメンバーの個人の受信設定に従って受信トレイ、メールアドレス、プッシュのデバイスを解決し、固定の業務上のイベントの識別子（`idempotencyKey`）で重複を除きます。

受信者ごとに配信は独立しています。1 つが失敗しても、すべてが失敗したわけではありません。**配信ログ** タブで受信者や状態ごとに調べ、再試行できます。アプリのユーザーではない宛先（運用のグループのボット、外部のメールアドレス、一度きりの確認コードなど）に直接送るときは、`send()` または `sendTransient()` を使います。

**開発用のプロンプト**（アプリのディレクトリで作業するコーディングエージェント向け）：

```prompt
注文の承認に通知を追加してください。承認が成功したら注文者に知らせ、アプリ内通知は必ず送り、メールは既定でオンにして、アプリ内通知をクリックすると対応する注文の詳細ページに移動できるようにしてください。同じ注文で承認のイベントが重複して起きても、通知は重複させないでください。
```

**完了の条件**：通知テンプレートが **システム設定 › Communications › 通知 › 通知テンプレート** と個人の受信設定のページに表示され、承認後に受信設定に従って配信されて **配信ログ** でそれぞれの結果を追跡でき、重複したきっかけで通知が重複しないこと。

## 主な仕組みと実装

以下は、この例での組み込みの領域と、想定される画面の変化です。開発作業を記述したもので、実際のファイル構成はアプリに合わせてください。

| 組み込みの領域 | コードまたは設定の変更 | 画面と動作の変化 |
| --- | --- | --- |
| サーバーの通知テンプレートの登録 | プラグインの `boot()` で `notificationTemplateRegistryToken` を解決してテンプレートを登録する | テンプレートが **通知テンプレート** タブと **個人設定 › Account › 通知** に表示される |
| 注文の業務サービス | `notificationServiceToken` を解決して `notify()` を呼び、固定の `idempotencyKey` を渡す | ユーザーの受信設定と言語でレンダリングし、有効な各チャネルに配信する |
| チャネルと実行設定 | **システム設定 › Communications › 通知** でチャネルと再試行のパラメーターを設定するか、`config.yml` で宣言する | 配信はキューで実行され、失敗は **配信ログ** で調べて再試行できる |

### 組み込み

Server と Client のプラグインと必要なチャネルのプラグインを登録し、マイグレーションとシードを適用して、ホストの Jobs のエグゼキューターが動いていることを確認します。`notification({ settingsPage: false })` または `notification({ preferencesPage: false })` で、対応する組み込みのページを無効にできます。

新しいメールチャネルは `type: email` を使い、`mailer` で `mailers.<name>` を参照します（省略すると `mailers.default` に従います）。旧来のインラインの `smtp` と `resend` は互換のためだけに残り、新規作成では選べません。

管理者は **システム設定 › Communications › 通知** で、チャネルと実行設定をその場で追加、変更、削除できます（`/settings/notifications?add=<type>` で、指定した種類のチャネルを追加するダイアログを直接開けます）。対応する API は次のとおりです。

- **チャネルの管理**：`POST /api/notifications/channels`、`PATCH` と `DELETE /api/notifications/channels/{name}` を使います（変更には設定の `revision` を付けます）。`config.yml` で定義したチャネルと送信サービスはページで変更して上書きでき、`PATCH` に `{ restore: true }` を渡すと元の値に戻ります。環境変数で設定したフィールドは読み取り専用です。**パスワードのリセット**、**メールアドレスの確認**、**ユーザー招待**、またはほかのチャネルでまだ使われているメールチャネルは削除できません。
- **実行設定**：`GET` と `PATCH /api/notifications/runtimeSettings` で、`notification.retry.*`、`notification.rateLimits.*`、`push.privateKey`、`push.contact` をその場で調整できます。`notification.jobs`（ジョブキュー）は読み取り専用です。
- **通知テンプレートと受信設定**：テンプレートは業務のプラグインのコードでだけ登録できます（画面の **通知テンプレートを追加** ボタンは、開発エージェントに渡すプロンプトを示します）。テンプレートの API は引き続き `/api/notifications/kinds`（フィールド名 `kind` は変わりません）、個人の受信設定の API は `/api/notifications/preferences` です。

### メッセージを送る

アプリのユーザー向けには、業務のプラグインの `boot()` でテンプレートを登録してから `notify()` を呼びます。

```ts
const notification = app.container.resolve(notificationServiceToken);
await notification.notify('order.approved', {
  to: [buyerUserId],
  data: { orderNo: order.no },
  target: { type: 'route', path: `/orders/${order.id}` },
  source: { type: 'order', referenceId: order.id },
  idempotencyKey: `order:${order.id}:approved`,
});
```

アプリのユーザーではない宛先（グループのボット、外部のメールアドレスなど）に送るときは、`send()` を呼び、設定済みのチャネルの名前ごとに完全なメッセージを組み立てます。

```ts
await notification.send({
  idempotencyKey: 'order:123:ops-alert',
  source: { type: 'order', referenceId: '123' },
  messages: {
    'ops-feishu': {
      text: 'Order 123 approved',
      target: { type: 'url', url: 'https://app.example.com/main/orders/123' },
    },
  },
});
```

## AI 開発の制約と検証

### プラグイン固有の開発の制約

- 業務の成功と配信は別々に扱ってください。再試行で新しい冪等性キーを生成するのではなく、イベントの識別子を固定に保ってください。
- アプリのユーザー向けの業務の通知は、通知テンプレートを登録して `notify()` を呼ぶ方法を優先してください。`send()` を直接呼ぶ場合は、チャネルごとにその形式でメッセージを組み立て、ユーザー ID をメールアドレスとして扱わないでください。
- 部分的な失敗、再試行の監査、設定の権限をテストしてください。一度きりの認証情報には `sendTransient()` を使い、永続的な再試行や冪等性に頼らないでください。

### ログと機密のメッセージ

設定ページへのアクセス権限は `page:settings.notifications/access` です。`notification` リソースには、`read`（チャネル、テンプレート、配信ログ、実行設定の閲覧）、`manage`（チャネルのテスト、配信の再試行、テンプレートの独自の文面の編集）、`configure`（チャネルと実行設定の追加、変更、削除）の 3 つの操作があります。配信の記録は **配信ログ** タブに組み込まれています（API は `/api/notifications/deliveries`）。

一度きりの認証情報などの機密の内容には `sendTransient({ channel, message })` を使います。配信を一度だけ試み、通知のスナップショット、キュー、再試行の状態を書き込みません。タイムアウトは結果が不明であることを示し、復旧の方法は業務が決めます。

受信者ごとの結果、重複したイベント、チャネルの失敗、権限の制御を検証します。関連：[通知チャネル](providers.md)、[アプリ内通知](in-app.md)、[Web プッシュ](web-push.md)。

これらはあなたの組み込みの検収の要件であり、実機での検証が完了したことを示すものではありません。実際の変更、実行したチェック、未検証の項目をエージェントに報告させてください。プロジェクトのガイダンス、スキル、共通のチェックについては [アプリの開発を続ける](../../../getting-started/develop-your-first-app.md#改善して開発を続ける) と [テスト](../../developing-apps/testing-and-acceptance.md) を参照してください。

出典：[公開のプラグインの入口と実装](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-notification)。
