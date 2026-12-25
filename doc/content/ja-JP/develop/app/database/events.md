---
title: データ変更イベント
metaDescription: "connection.onRepositoryMutation で NocoBase 3 の Repository 行レベル変更イベント（ネストリレーション含む）を購読：ライフサイクル登録、inTransaction と afterCommit のトランザクション意味論、一括書き込み戦略診断、meta と values、マルチノード構成の境界。"
---

1 回の Repository 書き込みは、ルートレコードだけでなく関連先レコードや多対多の中間テーブル行も同時に変更することがあります。`connection.onRepositoryMutation()` を使うと、各書き込み箇所へ個別に通知コードを埋め込まずに、対象 Collection の行レベル変更を一元購読できます。既知の 1 箇所だけでコミット後処理を行いたい場合は、より軽量な [トランザクションの `afterCommit`](transactions.md) を優先してください。

## 変更購読とイベント構造

### 登録、オプションとライフサイクル管理

アプリやプラグインでは、[サービスプロバイダー](../server/services-and-container.md) の `boot()` または `ready()` で `databaseManagerToken` を解決して購読を登録し、`shutdown()` で戻り値の解除関数を呼び出します。

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrderEventsProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-events';
  private off?: () => void;

  override async boot(): Promise<void> {
    if (!this.app.container.has(databaseManagerToken)) return;
    const database = this.app.container.resolve(databaseManagerToken);

    this.off = database.connection('main').onRepositoryMutation(
      {
        id: 'order-change-watcher',
        collections: ['orders', 'orderItems'],
      },
      {
        afterCommit: async (events) => {
          for (const event of events) {
            if (event.granularity !== 'rows') continue;
            for (const change of event.changes) {
              console.log(change.collection, change.kind, change.key);
            }
          }
        },
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.off?.();
    this.off = undefined;
  }
}
```

購読オプション：

| オプション | 既定値 | 説明 |
| --- | --- | --- |
| `collections` | 必須 | 空でない論理 Collection 名配列。呼び出し中にいずれかが変更されると一致 |
| `id` | なし | `explainRepositoryEvents()` やエラーコールバックに出力される診断用 ID |
| `keys` | `true` | 一括書き込みで行キーを回収するか。変更有無だけ知りたい場合は `false` にすると行ロック負荷を回避可能 |
| `values` | `false` | `created`/`updated` 変更に正規化済み論理書き込み値を付与するか（機密値露出を避けるため必要時のみ有効化） |

購読スコープとバリデーション：

- **ルート接続単位で共有**：購読レジストリはルート接続に保持され、そこから派生した全トランザクション接続と `withPolicies()` 接続で共有されます（トランザクション接続経由で登録してもルート接続全体を監視します）。別名の接続とは独立しており、`restrict()` は `onRepositoryMutation()` を公開しません。
- **引数検証**：`collections` が空または空文字を含む場合、あるいは `inTransaction` と `afterCommit` のどちらも未指定の場合、`onRepositoryMutation()` は同期的に `TypeError` を送出します。
- **未購読時はゼロ負荷**：一致する購読が 1 件もなければ、Repository は行記録や SQL 経路変更を一切行いません。

### イベントオブジェクトと行レベル変更

`orders` に対する単行更新を実行します。

```ts
await database.repository('orders').updateOne({
  filter: { id: 'order-1' },
  values: { status: 'paid' },
});
```

`afterCommit` は 1 件のイベントを含む配列を受け取ります。

```json
[
  {
    "operationId": "8f2b8a34-4a62-4e7d-9b30-1f8e7a5a1c20",
    "connection": "main",
    "collection": "orders",
    "operation": "updateOne",
    "scope": "connection",
    "meta": {},
    "granularity": "rows",
    "changes": [
      {
        "collection": "orders",
        "kind": "updated",
        "key": { "id": "order-1" },
        "fields": ["status"]
      }
    ]
  }
]
```

イベント項目と記録ルール：

- **共通フィールド**：`operationId` は呼び出し単位の一意 ID、`parentOperationId` はリスナー内からの連鎖書き込み時のみ付与されます。`collection` は呼び出し元のルート Collection、`operation` は 7 種の書き込みメソッド（`createOne`、`createMany`、`updateOne`、`upsertOne`、`updateMany`、`deleteOne`、`deleteMany`）のいずれか、`scope` は呼び出し側トランザクション内（`'transaction'`）か暗黙トランザクション／単文実行（`'connection'`）かを示します。
- **2 種類の粒度**：`granularity === 'rows'` では `changes: RowChange[]`、`granularity === 'count'` では影響件数 `count` のみを持ちます。`event.changes` 参照前に必ず `event.granularity === 'rows'` を判定します。
- **`key` と `fields`**：`key` は主キーまたは全列 `nullable: false` の非部分一意制約から構成されます。`fields` は書き込まれた論理フィールド名の一覧で、前後で値が同じ場合や楽観ロックのバージョン列も含まれます。`deleted` には `fields` と `values` が含まれません。
- **同一行の統合と競合収束**：1 回の呼び出しで同じ `(collection, key)` を複数回変更した場合は 1 件に統合されます（作成後に更新なら `created` として `fields`/`values` を統合、作成後に削除なら省略、更新後に削除なら `deleted`）。`upsertOne` の並行挿入競合で内部セーブポイントがロールバックされて更新へ切り替わった場合は、最終的な `updated` のみが報告されます。

### ネストリレーション書き込みのイベント対応

1 回の単行書き込みで複数リレーションを同時に変更すると、影響を受けた全行が同一イベントの `changes` に集約されます。

```ts
await database.repository('orders').updateOne({
  filter: { id: 'order-1' },
  values: {
    customer: { connect: { id: 'cust-2' } },
    items: {
      create: { id: 'item-9', sku: 'BOOK-01', quantity: 1 },
      disconnect: { id: 'item-2' },
      update: {
        filter: { id: 'item-1' },
        values: { quantity: { increment: 1 } },
      },
    },
    tags: { connect: [{ id: 'tag-vip' }] },
  },
});
```

実際に届く `changes`（ルート `collection` は `"orders"`）：

```json
[
  {
    "collection": "orders",
    "kind": "updated",
    "key": { "id": "order-1" },
    "fields": ["customerId"]
  },
  {
    "collection": "orderItems",
    "kind": "created",
    "key": { "id": "item-9" },
    "fields": ["id", "sku", "quantity", "orderId"]
  },
  {
    "collection": "orderItems",
    "kind": "updated",
    "key": { "id": "item-2" },
    "fields": ["orderId"]
  },
  {
    "collection": "orderItems",
    "kind": "updated",
    "key": { "id": "item-1" },
    "fields": ["quantity"]
  },
  {
    "collection": "orderTags",
    "kind": "created",
    "key": { "orderId": "order-1", "tagId": "tag-vip" },
    "fields": ["orderId", "tagId"]
  }
]
```

リレーション操作ごとのイベント対応表：

| リレーション種別 | 操作 | 記録される `RowChange` |
| --- | --- | --- |
| `belongsTo` | `connect` / `disconnect` | 元テーブル外部キー列の `updated`（対象テーブルは更新されない） |
| `belongsTo` | `create` / `delete` | 対象テーブルの `created` / `deleted` と、元テーブル外部キー列の `updated` |
| `hasOne` / `hasMany` | `create` / `delete` | 対象テーブルの `created` / `deleted` |
| `hasOne` / `hasMany` | `connect` / `disconnect` / `set` | 対象テーブル外部キー列の `updated` |
| `belongsToMany` | `connect` / `create` | 中間テーブル行の `created`（既存行の属性更新は `updated`）。`create` は対象テーブルの `created` も含む |
| `belongsToMany` | `disconnect` / `set` による解除 | 中間テーブル行の `deleted` |
| `belongsToMany` | `delete` | 対象テーブル行と関連する全中間テーブル行の `deleted` |

> [!NOTE]
> - **中間テーブルのキー**：`belongsToMany` の中間テーブル行は、独自主キーの有無にかかわらず常に両側外部キーの組（例：`{ orderId, tagId }`）を `key` とします。
> - **購読の一致ルール**：一致判定は「ルート Collection + `changes` に含まれる全 Collection」に対して行われます。ネスト行のみを変更した場合（注文へのタグ付与など）でも `orders` の購読は一致します。一方 `customer: { connect }` は `orders.customerId` のみを更新し `customers` を変更しないため、`customers` のみの購読には届きません。同様にタグ紐付けの変化を監視するには中間テーブル `orderTags` を購読し、リスナー内で `change.collection` を絞り込んで処理してください。

## 実行フェーズとトランザクションの意味論

### inTransaction と afterCommit

購読登録時には `inTransaction` と `afterCommit` のうち少なくとも一方を指定します。同一フェーズ内の複数購読は登録順に逐次 `await` されます。

| フェーズ | 発火タイミングと引数 | 例外時の挙動 | 主な用途 |
| --- | --- | --- | --- |
| `inTransaction(event, tx)` | 書き込み完了後・トランザクション終了前。単一イベントと**現在のトランザクション接続**を受信 | 後続リスナーを停止し、この呼び出しの `afterCommit` を取り消して reject | 同一トランザクションでの監査ログ、派生テーブル、Outbox 書き込み、書き込み後の整合性検証 |
| `afterCommit(events, rootConn)` | 最外層トランザクション確定後。当該トランザクションで一致した全イベント配列と**ルート接続**を受信 | 確定済みデータや他購読に影響せず `onRepositoryEventError` へ通知 | 共有キャッシュ無効化、バックグラウンドジョブ投入、リアルタイム通知 |

`inTransaction` では、業務データと同じトランザクションで監査レコードを書いたり、書き込み後の状態を検証して例外でロールバックさせたりできます。

```ts
database.connection('main').onRepositoryMutation(
  { id: 'order-audit-and-guard', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      if (event.granularity !== 'rows') return;

      for (const change of event.changes) {
        if (change.collection !== 'orders') continue;

        // 書き込み後検証：未出荷明細が残る注文の削除を拒否
        if (change.kind === 'deleted') {
          const hasPendingItems = await tx.repository('orderItems').exists({
            filter: { orderId: String(change.key.id), status: 'pending' },
          });
          if (hasPendingItems) {
            throw new Error(
              `Order ${String(change.key.id)} still has pending items.`,
            );
          }
        }
      }

      // 同一トランザクションで監査ログを記録
      await tx.repository('auditLogs').createMany({
        values: event.changes.map((change) => ({
          operationId: event.operationId,
          collection: change.collection,
          kind: change.kind,
          recordKey: change.key,
          fields: change.fields ?? [],
        })),
      });
    },
  },
);
```

`@nocobase/db` は意図的に `before` フェーズや `values` を書き換えるフックを設けていません。既定値、コーデック、書き込み許可列は Collection 定義と [権限ポリシー](repositories.md#権限ポリシーと書き込みホワイトリストのバインド) が担います。書き込みを拒否したい場合は `inTransaction` で書き込み後の状態を検証して例外を送出すれば、単行削除・一括 `deleteMany`・親経由のネスト削除のすべてで一貫してロールバックできます。

外部通知や非同期ジョブ投入は `afterCommit` を使います。1 つの最外層トランザクション内で起きた複数回の書き込みは、発生順の `events` 配列として 1 回にまとめて配信されます。

```ts
database.connection('main').onRepositoryMutation(
  { id: 'order-search-sync', collections: ['orders', 'orderItems'] },
  {
    afterCommit: async (events) => {
      const ids = new Set<string>();
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders') {
            ids.add(String(change.key.id));
          }
        }
      }
      for (const orderId of ids) {
        await jobExecutor.addJob(new ReindexOrderJob({ orderId }));
      }
    },
  },
);
```

### トランザクションロールバック、セーブポイントとエラー処理

- **全体ロールバック**：最外層トランザクションがロールバックされると `afterCommit` は呼ばれません。呼び出し側トランザクションがない場合、単行書き込み・キー回収付き一括書き込み・`inTransaction` リスナー付き呼び出しでは暗黙トランザクションが開始され、`inTransaction` の例外でロールバックされます。
- **セーブポイントの破棄**：ネストされた `connection.transaction()` のセーブポイントがロールバックされた場合、そのセーブポイント内で生じたイベントのみが破棄され、外側のイベントは最外層コミット時に配信されます。
- **明示トランザクション内で `inTransaction` 例外を握りつぶさない**：呼び出し側がトランザクションを張っている場合、Repository は呼び出しごとの自動セーブポイントを作らず既存トランザクションを再利用します。例外を `try / catch` で握りつぶしてコミットを続行すると、実行済み SQL は確定する一方で当該呼び出しの `afterCommit` は取り消されます。任意処理の失敗だけを切り離したい場合は、明示的にネストした `connection.transaction()`（セーブポイント）で囲みます。

```ts
await database.transaction(async (tx) => {
  await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'confirmed' },
  });

  // 任意ステップをセーブポイントで分離し、失敗時に該当書き込みとイベントを破棄
  await tx
    .transaction((savepoint) =>
      savepoint.repository('orderItems').createOne({
        values: { orderId, sku: 'GIFT-01', quantity: 1 },
      }),
    )
    .catch((error) => logger.warn({ error }, 'Optional gift item skipped.'));
});
```

- **`afterCommit` の待機と例外通知**：`database.transaction()` はすべての `afterCommit` リスナー完了後に resolve するため、重い処理は [バックグラウンドジョブ](../server/jobs.md) へ委譲します。`afterCommit` の例外は確定済みデータや他購読へ影響せず、`onRepositoryEventError(error, { subscriptionId, operationIds })` へ渡されます（未設定時は `code: 'REPOSITORY_EVENT_LISTENER_FAILED'` のプロセス警告を発行し、元例外を `cause` に格納）。`onRepositoryEventError` 自身が例外を送出した場合でも両方を `AggregateError` 警告として出力し、確定済み書き込みを失敗扱いにすることはありません。

エラーハンドラーと再帰深度上限は `server/config/database.ts` で設定できます。

```ts
import {
  connectionEnvironment,
  defineAppDatabaseConfig,
} from '@nocobase/app-server/database';

export default defineAppDatabaseConfig(
  ({ paths }) => ({
    default: 'main',
    connections: {
      main: {
        dialect: 'sqlite',
        filename: paths.storage('database.sqlite'),
        repositoryEventMaxDepth: 8,
        onRepositoryEventError(error, { subscriptionId, operationIds }) {
          console.error(
            'Repository event listener failed:',
            subscriptionId,
            operationIds,
            error,
          );
        },
      },
    },
  }),
  { env: connectionEnvironment('main') },
);
```

### 権限スコープと再帰深度保護

- **ポリシースコープ下での監視と権限境界**：`connection.withPolicies()` や `connection.restrict()` 経由の書き込みも通常どおりイベントを発火します。リスナーが第 2 引数で受け取る接続（`inTransaction` の `tx` と `afterCommit` の `rootConn`）は**呼び出し側のポリシー制限を受けない接続**です。リスナー内の書き込みにポリシーを適用したい場合は、`tx.restrict(policies, principal)` または `tx.withPolicies(policies, principal)` を使います。
- **親子追跡と再帰上限**：`tx` と `rootConn` はいずれも追跡ラッパーで包まれており、そこから（派生した `restrict()`・`withPolicies()`・ネスト `transaction()` を含む）行った追加書き込みには自動で `parentOperationId` と再帰深度が引き継がれます（`afterCommit` ではバッチ末尾イベントの `operationId` を親とし、バッチ内最大深度 + 1 を新深度とします）。
- **無限ループ防止**：連鎖書き込みが `repositoryEventMaxDepth`（既定 `8`）を超えると、書き込み実行前に `RepositoryError`（`code: 'REPOSITORY_EVENT_RECURSION'`）で拒否されます。`inTransaction` ではトランザクション全体がロールバックされ、`afterCommit` では呼び出し元の成功を維持したまま超過書き込みのみ失敗し `onRepositoryEventError` へ通知されます。

> [!TIP]
> リスナー内で追加書き込みを行う際は、外側の `database.repository(...)` を直接呼ばず、必ず引数で渡された `tx` または `rootConn` を使用してください。これにより `parentOperationId` と再帰上限保護が維持されます。また `afterCommit` 実行時には元のトランザクション接続は終了しているため再利用できません。

## 一括書き込み戦略と実行診断

### 実行経路と粒度ルール

単行書き込み（`createOne`、`updateOne`、`upsertOne`、`deleteOne`）は常にキーが既知のため `strategy: 'unchanged'`、`granularity: 'rows'` になります。一括書き込み（`updateMany`、`deleteMany`、`createMany`）は次の 3 条件で経路が決まります：一致購読の `keys` 設定、Collection に信頼できる行識別子（主キー、または全列 `nullable: false` の非部分一意制約）があるか、呼び出し自体が `select` やポリシースコープ検証でキーを必要とするか。

| 操作と条件 | 戦略（`strategy`） | 粒度 | 暗黙トランザクション |
| --- | --- | --- | --- |
| 一致購読なし | `unchanged` | `none` | 単行のみ開始。通常の一括書き込みは不要 |
| 単行書き込み（購読あり） | `unchanged` | `rows` | 開始 |
| 一括書き込み、全一致購読が `keys: false`（または識別キーなし）、かつ `select` なし | `single-statement` | `count` | `inTransaction` がある場合のみ開始。`afterCommit` のみなら単文即時確定 |
| `updateMany` / `deleteMany`、いずれか `keys: true` かつ行識別可能 | `lock-then-write-by-key` | `rows` | 開始（`SELECT ... FOR UPDATE` でキーをロックし最大 200 キー単位で書き込み） |
| `createMany`、いずれか `keys: true`、行識別可能、かつ全行で識別キーを明示指定 | 単一マルチ行 `INSERT` を維持 | `rows` | 開始 |
| `createMany`、いずれか `keys: true`、行識別可能、かつ DB が主キー生成 | `insert-returning` または `insert-per-row` | `rows` | 開始（複数行 `RETURNING` 宣言方言＝現在 SQLite は前者、それ以外は逐行挿入） |

実務で押さえるべき 2 点：

- 同一 Collection に **1 つでも** `keys: true` の購読があるか、呼び出しで `select` を指定している場合、一括書き込みはキー回収経路になり、`keys: false` の購読にも `granularity: 'rows'` が届きます。
- テーブル単位のキャッシュ破棄だけが目的であれば `keys: false` を明示し、大量一括更新時の行ロック負荷を回避してください。

```ts
database.connection('main').onRepositoryMutation(
  { id: 'tags-cache-invalidator', collections: ['tags', 'orderTags'], keys: false },
  {
    afterCommit: async () => {
      await cache.delete('tags:all');
    },
  },
);
```

### explainRepositoryEvents による診断

`await connection.explainRepositoryEvents()` を使うと、現在の購読構成下で対象 Collection と書き込みメソッドがどの戦略・粒度・暗黙トランザクションになるか事前に確認できます（存在しない Collection では `COLLECTION_NOT_FOUND` を送出）。

```ts
const plan = await database.connection('main').explainRepositoryEvents({
  collection: 'orderItems',
  operation: 'updateMany',
});
```

出力例：

```json
{
  "subscriptions": [
    {
      "id": "order-search-sync",
      "keys": true,
      "values": false,
      "phases": ["afterCommit"]
    },
    {
      "id": "order-items-cache",
      "keys": false,
      "values": false,
      "phases": ["afterCommit"]
    }
  ],
  "strategy": "lock-then-write-by-key",
  "granularity": "rows",
  "implicitTransaction": true
}
```

## コンテキストと書き込み値の伝達

### meta による業務コンテキスト伝達

イベント自体には「誰が操作したか」といった業務コンテキストは含まれません。監査用の操作者や理由を渡すには、`defineRepositoryEventMeta<T>(namespace)` で型付きハンドルを定義し、書き込み時の `meta` 配列で渡してリスナー内で `.read(event)` します。

```ts
import { defineRepositoryEventMeta } from '@nocobase/db';

// 共通モジュールに一度定義（名前空間ごとに分離されプラグイン間で衝突しない）
export const auditMeta = defineRepositoryEventMeta<{
  actorId: string;
  reason?: string;
}>('audit');

// 書き込み時に付与
await database.repository('orders').updateOne({
  filter: { id: 'order-1' },
  values: { status: 'cancelled' },
  meta: [auditMeta({ actorId: currentUser.id, reason: 'Customer request' })],
});

// リスナーで読み取り（型は { actorId: string; reason?: string } | undefined）
database.connection('main').onRepositoryMutation(
  { id: 'order-audit', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      const audit = auditMeta.read(event);
      await tx.repository('auditLogs').createOne({
        values: {
          operationId: event.operationId,
          actorId: audit?.actorId ?? 'system',
          reason: audit?.reason ?? null,
        },
      });
    },
  },
);
```

`meta` の挙動：

- **ネスト書き込みへ伝搬、リスナー書き込みへは非継承**：1 回の呼び出しに渡した `meta` はネストリレーション変更を含むイベント全体へ届きますが、リスナーが新たに実行する書き込みへは自動継承されません。引き継ぎたい場合は明示的に `meta: [auditMeta(audit)]` を渡します。
- **`context` との違い**：Repository の `context` は Filter／Values の変数評価専用でイベントには入りません。`meta` はリスナー参照専用であり、書き込み内容や権限判定へは影響しません。
- **厳格な検証**：ハンドル経由でない素のオブジェクトを渡した場合や、同一呼び出し内で同じ名前空間を重複指定した場合は、書き込み前に `RepositoryError`（`code: 'INVALID_MUTATION'`）で拒否されます。

### 必要時のみの values 有効化と境界

既定では `RowChange` に書き込みフィールド名（`fields`）のみが含まれます。書き込んだ値まで参照したい購読では `values: true` を指定します。

```ts
database.connection('main').onRepositoryMutation(
  { id: 'order-paid-notifier', collections: ['orders'], values: true },
  {
    afterCommit: async (events) => {
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders' && change.values?.status === 'paid') {
            await notifyOrderPaid(String(change.key.id));
          }
        }
      }
    },
  },
);
```

この購読では `values`（例：`{ "status": "paid" }`）が付与されます。利用時は次の境界に注意してください。

- **購読単位の分離**：同じテーブルに `values: true` の購読が共存していても、`values: false` の購読へ配信されるイベントからは `values` が自動的に取り除かれます。
- **正規化済み書き込み値のみ**：書き込み前のスナップショット（差分）や DB 既定値、トリガーによる変更、楽観ロックのインクリメント後バージョン値は含まれません（バージョン列名は `fields` のみに現れます）。
- **アトミック数値演算の違い**：`{ increment: 2 }` のような演算は、単行書き込み（ネスト単行更新含む）では再取得して演算後の値を `values` に含めますが、一括 `updateMany` では行を再取得しないため、`fields` に列名は入っても `values` からは省略されます。
- **機密フィールドのリスク**：`values: true` ではパスワードハッシュやトークンなどの書き込み値もそのままイベントに入ります。有効化は必要最小限に留め、書き込み後の完全レコードが必要な場合は `inTransaction` 内で `change.key` を使って必要列だけ再取得してください。

## 利用境界とマルチノード構成

### イベントが発生しない書き込み

| 書き込み方法 | 発生しない理由 | 対応方法 |
| --- | --- | --- |
| `connection.query`、`connection.client()`、`upsertPhysicalRow()` | Repository 書き込み層を経由しない | イベントが必要な場合は Repository メソッドを使う |
| DB 側外部キー `ON DELETE CASCADE` / `SET NULL` による子テーブル変更 | DB エンジン内部で処理され `@nocobase/db` から見えない | 子行の削除を監視したい場合は Repository 層で明示削除する（キー回収付き `deleteMany` で直接ロック・削除した自テーブル行は報告される） |
| [マイグレーション](migrations.md) と [シード](seeds.md) 内の全書き込み（`context.repository()` 含む） | 実行時にアプリサービスが未起動の場合があるため意図的に無効化（`transaction` の真偽を問わず）。タスクコンテキストは `afterCommit` も提供しない | 必要な派生データは Seed 内で明示作成するか、起動後に再構築ジョブを実行する |
| 行識別子を持たない関連先テーブルの解除（主キーなしテーブルの `set: []` など） | SQL は実行されるがキーを特定できず `changes` に入らない | 監視対象の Collection には主キーまたは全非 NULL 一意制約を定義する |
| 0 行ヒットや失敗した呼び出し（`updateMany` 0 件、`RECORD_NOT_FOUND`、`VERSION_CONFLICT`） | 実際の行変更が発生していない | 正常動作 |
| 別 Node.js プロセスや外部ツールからの同一 DB への書き込み | イベント配信は書き込みを実行したプロセス内に限定される | 下記のマルチノード構成を参照 |

### マルチノード構成と信頼性の選択

Repository 変更イベントは**書き込みを実行した Node.js プロセス内**でのみ配信され、ノード間ブロードキャストも永続化も行いません。マルチノード構成ではリスナーの処理内容に応じて可否を判断します。

| リスナーの処理内容 | マルチノード対応 | 補足 |
| --- | --- | --- |
| `inTransaction` で監査表・集計表・Outbox 表へ書き込む | 適切 | 共有データベースへ業務データと原子的に書き込まれる |
| `afterCommit` で [バックグラウンドジョブ](../server/jobs.md) を投入する | 適切（ベストエフォート） | 共有キューで 1 回処理される。プロセス異常終了時の取りこぼしも許されない場合は `inTransaction` で Outbox 行を書きジョブで補完する |
| `afterCommit` で Redis 等の共有 [キャッシュ](../server/cache.md) を無効化する | 適切 | 全ノードで共有される。`keys: false` と組み合わせると行ロックも不要 |
| `afterCommit` で [リアルタイム通知](../server/realtime.md) を配信する | 構成依存 | リアルタイム層がノード間配信に対応していれば全クライアントへ届く |
| `afterCommit` でプロセス内メモリキャッシュを破棄する | 不適切 | 書き込みノード以外のメモリキャッシュが古いまま残るため共有キャッシュへ置き換える |

## 検証とテスト

分離された実テストデータベースで次の観点を確認します（テスト構成は [テスト](../testing.md) を参照）。

- **トランザクションとロールバック**：`inTransaction` 例外時にルートおよびネスト書き込みがロールバックされ `afterCommit` が呼ばれないこと、ネスト `transaction()` のセーブポイントロールバックで内側イベントのみ破棄されること、1 トランザクション内の複数書き込みが順序どおり 1 バッチで `afterCommit` へ届くこと。
- **ネストリレーション対応**：`belongsTo`・`hasMany`・`belongsToMany` の `changes` と中間テーブル `key` が想定どおりであること。
- **一括書き込み戦略**：`explainRepositoryEvents()` でキャッシュ破棄専用購読が `single-statement` / `count` に留まり、意図しない行ロックが発生しないこと。
- **再帰上限とエラー通知**：`afterCommit` の例外が呼び出し元へ漏洩せず `onRepositoryEventError` に渡ること、連鎖書き込みが `repositoryEventMaxDepth` 超過時に `REPOSITORY_EVENT_RECURSION` で停止すること。

```ts
import { afterEach, describe, expect, it } from 'vitest';

describe('order mutation events', () => {
  const disposers: Array<() => void> = [];

  afterEach(() => {
    for (const off of disposers.splice(0)) off();
  });

  it('batches committed events and explains bulk-write strategy', async () => {
    const batches: number[] = [];
    disposers.push(
      connection.onRepositoryMutation(
        { id: 'order-batch-test', collections: ['orders'] },
        {
          afterCommit: (events) => {
            batches.push(events.length);
          },
        },
      ),
    );

    await database.transaction(async (tx) => {
      await tx.repository('orders').createOne({ values: { id: 'o-1', status: 'draft' } });
      await tx.repository('orders').updateOne({
        filter: { id: 'o-1' },
        values: { status: 'paid' },
      });
    });

    expect(batches).toEqual([2]);

    const plan = await connection.explainRepositoryEvents({
      collection: 'orders',
      operation: 'updateMany',
    });
    expect(plan.strategy).toBe('lock-then-write-by-key');
  });
});
```
