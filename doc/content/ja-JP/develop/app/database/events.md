---
title: データ変更イベント
metaDescription: "connection.onRepositoryMutation で NocoBase 3 Repository の行レベル変更イベント（ネストリレーション書き込みを含む）を購読します：ライフサイクル登録、inTransaction と afterCommit のトランザクション意味論、keys: false による一括書き込み最適化、meta と values の伝達、マルチノード展開の境界。"
---

1 回の Repository 書き込みは、メインレコード、関連先レコード、多対多の中間テーブルを同時に変更することがあります。`connection.onRepositoryMutation()` を使うと、特定の Collection に関心のあるモジュールがこれらの行レベル変更を一元的に購読でき、各書き込み箇所へ手動で通知処理を組み込む必要がなくなります。既知の 1 箇所の書き込み後にだけ後始末を行いたい場合は、より軽量な [トランザクションの `afterCommit`](transactions.md) を優先してください。

## 変更購読とイベント構造

### 登録、オプション、ライフサイクル管理

アプリケーションやプラグインでは、通常 [サービスプロバイダー](../server/services-and-container.md) の `boot()` または `ready()` で `databaseManagerToken` を解決して購読を登録し、`shutdown()` で返された解除関数を呼び出してリスナーを解放します。

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrderEventsProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-events';
  private off?: () => void;

  override async boot(): Promise<void> {
    if (!this.app.container.has(databaseManagerToken)) return;
    const db = this.app.container.resolve(databaseManagerToken);

    this.off = db.connection('main').onRepositoryMutation(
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

購読オプションの説明：

| オプション | 既定値 | 説明 |
| --- | --- | --- |
| `collections` | 必須 | 空でない論理 Collection 名の配列。いずれかが変更されると発火 |
| `id` | なし | エラーコールバックのコンテキストや `explainRepositoryEvents()` の結果に表示される診断識別子 |
| `keys` | `true` | 一括書き込みで行レベルのキーを必要とするか。「あるテーブルが変わった」ことだけ分かればよい場合は `false` にすると行ロックの負荷を回避可能 |
| `values` | `false` | `created`／`updated` 変更に今回の正規化済み論理書き込み値を含めるか（機密フィールド露出のリスクに留意し、必要時のみ有効化） |

購読はルート接続に紐付き、その接続から派生するトランザクション接続や `withPolicies()` 接続でも同じ購読セットを共有します。別の名前付き接続とは互いに独立しています（制限付きハンドルの `restrict()` は `onRepositoryMutation()` を公開しません）。対象テーブルに一致する購読が 1 つもない場合、Repository 書き込みの追加オーバーヘッドはゼロです。

### イベントオブジェクトと行レベル変更

`orders` に対して単行更新（`updateOne({ filter: { id: 'order-1' }, values: { status: 'paid' } })`）を実行すると、`afterCommit` は次の構造のイベント配列を受け取ります。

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

- **共通フィールド**：`operationId` はその呼び出しの一意 ID です（リスナー内から連鎖書き込みを行った場合は `parentOperationId` も付与されます）。`collection` は呼び出し入口のルートテーブル、`operation` は発火元の Repository 書き込みメソッド名、`scope` は明示トランザクション内（`'transaction'`）か単発の暗黙呼び出し（`'connection'`）かを示します。
- **2 種類の粒度**：`granularity === 'rows'` のときは `changes: RowChange[]` を持ち、`granularity === 'count'` のときは影響行数 `count` のみを持ちます。`event.changes` へアクセスする前に必ず `event.granularity === 'rows'` を確認してください。
- **`key` と `fields`**：`key` はテーブルの主キーまたは最初の全非 NULL 一意制約から取得されます。`fields` は今回書き込まれた論理フィールド名を列挙します（楽観的ロック有効時はバージョンフィールドも含まれます）。`deleted` 変更には `fields` と `values` は含まれません。

### ネストリレーション書き込みのイベント対応

1 回の単行書き込みで複数のリレーションを同時に操作した場合、影響を受けた親テーブル、子テーブル、中間テーブルのすべての行が同じイベントの `changes` 配列に集約されます。

| リレーション種別 | リレーション操作 | イベント内の `RowChange` |
| --- | --- | --- |
| `belongsTo` | `connect` / `disconnect` | 元テーブルの外部キーフィールドを `updated` として記録（対象テーブルには触れない） |
| `belongsTo` | `create` / `delete` | 対象テーブルを `created` / `deleted`、元テーブルの外部キーフィールドを `updated` として記録 |
| `hasOne` / `hasMany` | `create` / `delete` | 対象テーブルを `created` / `deleted` として記録 |
| `hasOne` / `hasMany` | `connect` / `disconnect` / `set` | 対象テーブルの外部キーフィールドを `updated` として記録 |
| `belongsToMany` | `connect` / `create` | 中間テーブル行を `created` として記録（既存関連の属性更新は `updated`）。`create` は対象テーブルの `created` も併記 |
| `belongsToMany` | `disconnect` / `set` による解除 | 中間テーブル行を `deleted` として記録 |
| `belongsToMany` | `delete` | 対象テーブル行および関連する中間テーブル行をすべて `deleted` として記録 |

> [!NOTE]
> - **多対多中間テーブルの `key` 規則**：中間テーブルが独立した主キーを定義しているかどうかに関わらず、中間テーブルの `key` は常に両側の外部キー（例：`{ orderId, tagId }`）で構成されます。
> - **購読の一致と絞り込み**：購読判定は「ルートテーブル + `changes` 内で実際に書き込まれたすべてのテーブル」に対して行われます。たとえば `customer: { connect }` は `orders.customerId` を更新するだけで `customers` には書き込まないため、`customers` のみを購読するリスナーは発火しません。注文とタグの紐付け変化を監視する場合は中間テーブル `orderTags` を購読し、リスナー内で `change.collection` によって関心対象テーブルを絞り込んでください。

## `inTransaction` と `afterCommit`

購読を登録する際は `inTransaction` または `afterCommit` の少なくとも一方を指定します。同一フェーズ内の複数購読は登録順に 1 つずつ `await` 実行されます。

| フェーズ | 発火タイミングと引数 | 例外送出時の影響 | 適用シーン |
| --- | --- | --- | --- |
| `inTransaction(event, tx)` | 当該呼び出しの書き込み完了後、トランザクション終了前。単一イベントと**現在のトランザクション接続**を受け取る | 後続リスナーを中断し、今回の `afterCommit` を取り消してトランザクションをロールバック | 同一トランザクションでの監査ログ、派生テーブル、Outbox レコード書き込み、書き込み後の不変条件検証 |
| `afterCommit(events, rootConn)` | 最外層トランザクションのコミット後。そのトランザクション内で一致した全イベント配列と**ルート接続**を受け取る | コミット済みデータはロールバックせず他購読にも影響しない。`onRepositoryEventError` へ渡される | 共有キャッシュの無効化、バックグラウンドジョブ投入、リアルタイム通知の配信 |

### 書き込み後検証、同一トランザクション監査、コミット後配信

`inTransaction` では書き込み後の状態を検証して例外でロールバックしたり、業務変更と同一トランザクションで監査テーブルへ書き込んだりできます。

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-audit-and-guard', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      if (event.granularity !== 'rows') return;

      for (const change of event.changes) {
        if (change.collection !== 'orders') continue;

        // 書き込み後検証：未出荷明細が残っている注文の削除を拒否
        if (change.kind === 'deleted') {
          const hasPendingItems = await tx.repository('orderItems').exists({
            filter: { orderId: String(change.key.id), status: 'pending' },
          });
          if (hasPendingItems) {
            throw new Error(`Order ${String(change.key.id)} still has pending items.`);
          }
        }
      }

      // 業務書き込みと同一トランザクションで監査行を記録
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

`@nocobase/db` は意図的に `before` フェーズや `values` を書き換えられるイベントフックを提供していません。既定値、型のエンコード／デコード、書き込みホワイトリストは Collection 定義と [権限ポリシー](repositories.md#権限ポリシーと書き込みホワイトリストのバインド) が担います。特定の書き込みを拒否したい場合は `inTransaction` で書き込み後の状態を検査して例外を送出すればよく、単行削除、一括 `deleteMany`、親テーブルからのネスト削除のいずれでも迂回できません。

コミット後の非同期通知やジョブ投入には `afterCommit` を使用します。同一の最外層トランザクション内で起きた複数回の書き込みは、順序付きの 1 つの `events` 配列にまとめられます。

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-search-sync', collections: ['orders', 'orderItems'] },
  {
    afterCommit: async (events) => {
      const ids = new Set<string>();
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders') ids.add(String(change.key.id));
        }
      }
      for (const orderId of ids) {
        await jobExecutor.addJob(new ReindexOrderJob({ orderId }));
      }
    },
  },
);
```

### トランザクション、権限、循環防止のルール

- **ロールバックとセーブポイント**：外側のトランザクションがロールバックされると `afterCommit` は発火しません。ネストされた `tx.transaction()`（セーブポイント）がロールバックされた場合は、そのセーブポイント内のイベントのみが破棄されます。明示トランザクション内で `inTransaction` の例外を `try / catch` で握りつぶしてコミットを続行しないでください（実行済み SQL はコミットされる一方で `afterCommit` は既に取り消されます）。任意ステップを隔離したい場合はネストした `tx.transaction()` のセーブポイントで包んでください。
- **呼び出し元の権限ポリシーを継承しない**：`withPolicies()` や `restrict()` 経由の書き込みでもイベントは発火しますが、リスナーに渡される `tx` と `rootConn` 自体には**呼び出し元のポリシー制限は付いていません**。リスナー内でも権限を制約したい場合は、明示的に `tx.withPolicies(...)` や `tx.restrict(...)` を呼び出してください。
- **循環発火の防止**：2 つのテーブルのリスナーが互いに書き込み合ってネスト深度の上限（既定 `8`）を超えた場合、書き込みは実行前に拒否され `REPOSITORY_EVENT_RECURSION` が送出されます。
- **エラーコールバックと上限設定**：`db.transaction()` はすべての `afterCommit` が完了してから返るため、時間のかかる処理は [バックグラウンドジョブ](../server/jobs.md) へ委譲してください。`server/config/database.ts` の対象接続下で再帰上限と `afterCommit` 例外コールバックを設定できます。

```ts
// server/config/database.ts -> connections.main
repositoryEventMaxDepth: 8,
onRepositoryEventError(error, { subscriptionId, operationIds }) {
  console.error('Repository event listener failed:', subscriptionId, operationIds, error);
},
```

> [!TIP]
> リスナー内から再度データベースへ書き込む際は、外側の `db.repository(...)` を直接呼ばず、必ずコールバック引数で渡された `tx` または `rootConn` を使用してください。そうしないと `parentOperationId` の連鎖追跡と再帰深度保護が失われます。また、`afterCommit` 実行時には元のトランザクションは終了しているため、元のトランザクション接続は再利用できません。

## 一括書き込みの最適化（`keys: false`）と診断

単行書き込みはもともと行キーが既知のため、イベント粒度は常に `rows` です。一方、一括書き込み（`updateMany`、`deleteMany`、`createMany`）では、既定の `keys: true` により各行の主キーを取得する必要があるため、`updateMany` と `deleteMany` では先に行をロックしてキーを収集してからバッチ書き込みを行い、DB 自動採番主キーを持つ `createMany` でもキー取得のオーバーヘッドが増えます。

- **テーブル単位の通知のみなら `keys` を無効化する**：リスナーが「あるテーブルが変更されたのでキャッシュ全体を削除したい」だけの場合は、明示的に `keys: false` を設定することで単一ステートメントのまま実行でき（`granularity: 'count'` を受信）、行ロックのオーバーヘッドを避けられます。

```ts
db.connection('main').onRepositoryMutation(
  { id: 'tags-cache-invalidator', collections: ['tags', 'orderTags'], keys: false },
  {
    afterCommit: async () => {
      await cache.delete('tags:all');
    },
  },
);
```

- **同一テーブルの連動規則**：同じテーブル上に 1 つでも既定の `keys: true` の一致購読が存在する場合（または呼び出しがレコード返却のため `select` を指定した場合）、その一括書き込みはキー取得経路を通り、一致するすべての購読が `granularity: 'rows'` を受け取ります。
- **実行経路の診断**：一括書き込みの性能を調査する際は、`await db.connection('main').explainRepositoryEvents({ collection: 'orderItems', operation: 'updateMany' })` を呼び出すことで、現在の購読一覧、実行戦略（`strategy`）、イベント粒度、暗黙トランザクションの有無を事前に確認できます。

## コンテキスト（`meta`）と書き込み値（`values`）の伝達

### `meta` で業務コンテキストを渡す

イベントには既定では「誰がこの書き込みを実行したか」や操作理由は含まれません。監査対象の操作者やリクエスト元などの業務コンテキストを渡すには、`defineRepositoryEventMeta<T>(namespace)` で型付きの名前空間ハンドルを定義し、書き込みメソッドの `meta` 配列へ渡してリスナー内で `.read(event)` により読み取ります。

```ts
import { defineRepositoryEventMeta } from '@nocobase/db';

// 共有モジュールに定義。プラグインごとに独立した名前空間を使えば衝突しない
export const auditMeta = defineRepositoryEventMeta<{
  actorId: string;
  reason?: string;
}>('audit');

// 書き込み箇所で渡す
await db.repository('orders').updateOne({
  filter: { id: 'order-1' },
  values: { status: 'cancelled' },
  meta: [auditMeta({ actorId: currentUser.id, reason: 'Customer request' })],
});

// リスナーで読み取る
db.connection('main').onRepositoryMutation(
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

- **ネスト書き込みには行き渡り、リスナーを跨いでは継承されない**：1 回の呼び出しで渡した `meta` はその呼び出しが触れるすべてのネスト変更へイベント経由で届きますが、リスナー内から新たに実行した書き込みには自動継承されません。引き継ぎたい場合は明示的に再度渡してください。
- **`context` との違い**：Repository オプションの `context` はフィルタや書き込みの変数評価にのみ使われ、イベントには入りません。`meta` はイベントリスナー専用であり、権限判定には影響しません。

### 必要時のみ `values` を有効化する

既定では `RowChange` には書き込まれたフィールド名（`fields`）のみが含まれ、具体的な値は含まれません。今回の書き込み値を参照する必要がある場合は、購読オプションで `values: true` を有効にします。

```ts
db.connection('main').onRepositoryMutation(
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

有効化する前に、次の 3 つの境界に注意してください。

- **購読単位で分離**：同じテーブル上で `values: true` を有効にしていない他の購読には `values` は届きません。
- **今回書き込まれた正規化値のみ**：`values` は変更前のスナップショットではないため「何から何へ変わったか」を直接比較できず、データベース既定値、トリガーによる書き換え値、インクリメント後の楽観的ロックバージョン番号も含まれません。
- **機密フィールドのリスク**：`values: true` を有効にすると、今回書き込まれたパスワードハッシュやトークンなどもそのままイベントに入ります。`values: true` の利用は必要最小限に留め、書き込み後の完全かつ制御されたフィールドビューが必要な場合は、`inTransaction` 内で `change.key` を使って対象列だけ再取得してください。

## 利用境界とマルチノード展開

### イベントが発火しない書き込み

| 書き込み方法 | 理由と対処 |
| --- | --- |
| `query` または下層の `connection.client()` | Repository 書き込み層を迂回します。イベント発火が必要な場合は Repository の書き込みメソッドを使用してください |
| データベース外部キーの `ON DELETE CASCADE` / `SET NULL` による子テーブル行の連鎖変更 | データベースエンジン内部で実行されアプリケーション層からは見えません。子行削除の監視が必要な場合は Repository 層で子レコードを明示的に削除してください |
| [データベースマイグレーション](migrations.md) と [初期データとサンプルデータ](seeds.md) 内の全書き込み | 実行時に業務サービスがまだ準備完了していない可能性があるためイベントは強制的に無効化されます。派生データはマイグレーションや Seed 内で明示的に書き出してください |
| 一致件数が 0 件、または実行に失敗した呼び出し（`RECORD_NOT_FOUND`、`VERSION_CONFLICT` など） | 実際の行変更が発生していません |
| 他の Node.js プロセスや外部ツールによる同一データベースへの書き込み | イベントは書き込みを実行した現在のプロセス内でのみ配信されます。以下のマルチノード説明を参照してください |

### マルチノード展開と信頼性の選択

Repository 変更イベントは**その書き込みを実行した現在のプロセス内**でのみ配信され、プロセス間ブロードキャストも永続化も行われません。マルチノード展開ではリスナーの動作に応じて適切な方式を選択してください。

| リスナーの処理内容 | マルチノードでの適否 | 補足 |
| --- | --- | --- |
| `inTransaction` で監査表、集計表、Outbox 表へ書き込む | 適切 | 業務データと同一の共有データベースへ原子的に書き込まれます |
| `afterCommit` で [バックグラウンドジョブ](../server/jobs.md) を投入する | 適切（ベストエフォート） | 共有キューから 1 回消費されます。プロセスクラッシュ時にも取りこぼしを許さない場合は、`inTransaction` で Outbox 表に書いてバックグラウンドジョブで補償してください |
| `afterCommit` で共有 [キャッシュ](../server/cache.md)（Redis など）を無効化する | 適切 | キャッシュ自体がノード間で共有され、`keys: false` と組み合わせれば行ロック負荷も発生しません |
| `afterCommit` で [リアルタイム通信](../server/realtime.md) へ配信する | 構成に依存 | リアルタイムサービス側でノード間配信が構成されていれば全オンラインクライアントへ届きます |
| `afterCommit` でプロセス内メモリキャッシュを破棄する | 不適切 | 書き込みを実行したノードにしか効かず、他ノードに古いキャッシュが残るため共有キャッシュへ切り替えてください |

## 関連ドキュメント

- データベーストランザクション境界と `afterCommit` / `afterRollback` コールバック：[トランザクション](transactions.md)
- 変更イベントを発火する Repository 書き込みメソッド：[Repository によるデータ読み書き](repositories.md)
- コミット後の処理をバックグラウンドジョブまたはメッセージブローカーへ委譲する：[バックグラウンドジョブ](../server/jobs.md)、[メッセージブローカー](../server/message-broker.md)
- コミット後に共有キャッシュを無効化し、リアルタイム更新を配信する：[キャッシュ](../server/cache.md)、[リアルタイム通信](../server/realtime.md)
