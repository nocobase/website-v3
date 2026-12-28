---
title: "アプリ内通知"
description: "アプリ内のメッセージを配信し、組み込みの受信トレイのページ、ヘッダーの入口、未読の件数、リアルタイムの更新を提供します。"
deprecated: true
---

## 機能

`@nocobase/app-plugin-notification-in-app` は、`in-app` チャネルと、ユーザーが所有する受信トレイを提供します。未読の件数、カテゴリーでの絞り込み、既読・未読の操作、すべて既読にする操作、削除に対応しています。

Client プラグインは **受信箱** ページ（`/inbox`）とヘッダーの **受信箱** ボタンを自動で登録し、メッセージのレンダラー（`inboxRenderersToken`）と対応待ちのソース（`inboxSourcesToken`）の 2 つの拡張ポイントを提供します。受信トレイの画面を独自に作る場合は、`/client/inbox` のフックを使います。

## シナリオと例

### 例：注文の承認に受信トレイの通知と素早い処理を組み込む

アプリ内通知のプラグインを登録すると、ヘッダーのボタンと `/inbox` ページがすぐに使えます。業務のプラグインは通知テンプレートを登録して `in-app` の通知を送り、さらにアイテムのレンダラーと対応待ちのソースを登録して、受信トレイの右側の詳細に注文の概要と素早い操作を表示できます。

メッセージの移動先には `{ type: 'route', path: '/orders/123' }` を使います（`/main` などのデプロイの接頭辞は含めず、Router が付けます）。外部のリンクには `{ type: 'url', url: 'https://example.com/...' }` を使います。受信トレイの UI を独自に作る場合は、アプリの既存の `QueryClientProvider` の中で `useInboxUnreadCount()`、`useInboxItems()`、`useInboxActions()`、`useInboxRefresh()` を組み合わせます。

**開発用のプロンプト**（アプリのディレクトリで作業するコーディングエージェント向け）：

```prompt
注文の承認の通知をアプリ内通知に組み込んでください。承認の対応待ちがヘッダーの受信箱と受信トレイの対応待ちの一覧に表示され、クリックすると注文の詳細に直接移動し、詳細で既読にするか、そのまま承認できるようにしてください。
```

**完了の条件**：受信者だけがメッセージを見られ、既読にすると未読の件数が正しく変わり、リンクをクリックすると対応する注文のページに移り、サインアウト後は API が拒否すること。

## 主な仕組みと実装

以下は、この例での組み込みの領域と、想定される画面の変化です。開発作業を記述したもので、実際のファイル構成はアプリに合わせてください。

| 組み込みの領域 | コードまたは設定の変更 | 画面と動作の変化 |
| --- | --- | --- |
| client/plugins.ts と server/plugins.ts | アプリ内通知のプラグインを登録する（既定のテンプレートは保護された `inbox` チャネルを宣言済み） | ヘッダーに **受信箱** ボタンが表示され、`/inbox` ページが使える |
| クライアントの拡張ポイント（任意） | `inboxRenderersToken` と `inboxSourcesToken` を登録する | 特定の通知が、受信トレイの中で独自のカードと対応待ちの操作として表示される |
| 業務の通知の送信 | テンプレートを登録して `notify()` を呼び、アプリ内の `route` の移動先を渡す | メッセージが受信トレイに届き、クリックすると対応する業務のページが開く |

### 組み込み

通知の配信には、その Server プラグインを Notifications のあとに登録し、マイグレーションを適用します。既定のテンプレートの `config.yml` は `inbox: { type: 'in-app' }` を宣言済みで、このチャネルは設定ページで保護され、削除できません。

Client プラグインは `notificationInApp()` で `/inbox` のルートとヘッダーのボタンを登録し、次のオプションに対応します。

- `inboxRoute: false`：組み込みの `/inbox` のルートを登録しません。
- `headerButton: false`：ヘッダーのボタンを登録しません（`appBadge` も無効になります）。
- `inboxPath`：受信トレイのパスを変更します（既定は `/inbox`）。
- `appBadge: (count) => ...`：未読の件数を、インストールしたアプリのアイコンのバッジに同期します。

ページ全体やヘッダーのボタンを置き換えるには、`routeComponentOverrides`（`INBOX_ROUTE_ID`）、`headerActionOverrides`（`inbox`）、または `pnpm nocobase plugin eject notification-in-app --list` を使います。受信トレイの UI を完全に独自に作る場合は、`/client/inbox` のフックを使います。

### 送信と読み取り

アプリのユーザーにアプリ内のメッセージを送るときは、[通知](notification.md) で通知テンプレートを登録して `notify()` を呼ぶ方法を優先します。ランタイムがメッセージの `kind`、`category`、`sourceType`、`sourceId` を自動で埋めます。直接送る場合は `notification.send()` を呼んで `messages.inbox` を組み立て、`to`（実際のユーザー ID または空でない配列）、`title`、`body` を指定します。

| 操作 | エンドポイント |
| --- | --- |
| 一覧 | `GET /api/notificationInApp/messages`（`pageToken`、`unreadOnly=true`、`category` に対応） |
| 未読の件数 | `GET /api/notificationInApp/messages/unreadCount`（`byCategory=true` でカテゴリーごとの未読の件数を返す） |
| すべて既読にする | `POST /api/notificationInApp/messages/markAllRead` |
| 1 件を既読・未読にする | `POST /api/notificationInApp/messages/:id/markRead` または `/markUnread` |
| 1 件を削除する | `DELETE /api/notificationInApp/messages/:id` |

すべてのリクエストは、サインインしたユーザーの身元を使い、ほかのユーザーのメッセージを読むと 404 を返します。受信トレイが変わると、サーバーはユーザー単位のリアルタイムのイベント `inbox.changed` を最新の `unreadCount` とともに発行し、クライアントはバッジを更新して一覧を再取得します。最終的な状態の基準は HTTP の API です。

## AI 開発の制約と検証

### プラグイン固有の開発の制約

- 受信トレイの API には認証済みの身元を使い、任意の `userId` を照会できる保護のない API を追加しないでください。
- リアルタイムのイベントはバッジの同期と更新のきっかけとして使い、正式なのは HTTP です。失敗したら元の既読の状態に戻してください。
- ページネーション、カテゴリーでの絞り込み、ユーザーをまたぐアクセス、サインアウトをテストしてください。内部のルートに `/main` を二重に付けないでください。

### 境界

受信トレイの保存と API は通知の Server プラグインなしでも動作しますが、その場合は通知チャネルが登録されません。アプリ内のメッセージはアプリの中でだけ表示されます。ページを離れたあとのシステムの通知には [Web プッシュ](web-push.md) を使います。

ユーザーの分離、未読の件数、ページネーション、サインアウト後のアクセスを検証します。受信者ごとに配信と再試行の結果は別々で、存在しないユーザーは受信者の検証で失敗します。

これらはあなたの組み込みの検収の要件であり、実機での検証が完了したことを示すものではありません。実際の変更、実行したチェック、未検証の項目をエージェントに報告させてください。プロジェクトのガイダンス、スキル、共通のチェックについては [アプリの開発を続ける](../../../getting-started/develop-your-first-app.md#改善して開発を続ける) と [テスト](../../developing-apps/testing-and-acceptance.md) を参照してください。

出典：[公開のプラグインの入口と実装](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-notification-in-app)。
