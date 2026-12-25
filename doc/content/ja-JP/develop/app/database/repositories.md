---
title: Repository によるデータ読み書き
metaDescription: "@nocobase/db Repository による業務データ操作：権限ポリシーのバインド、検索・カーソルページネーション・ストリーム反復、集計とグループ化、ネストリレーション書き込み、楽観的ロックと事前検証。"
---

**Repository** はサーバー側業務コードにおける標準データアクセス層です。解決済み Collection メタデータに基づき、論理フィールド名、命名変換、4 種類のリレーション、楽観的ロック、行・フィールド単位の権限ポリシーを自動処理します。以下の例は [コレクションとフィールド](collections.md) の `customers`、`orders`、`orderItems`、`tags`、`orderTags` を前提としています。

## Repository の取得と使い分け

ルートファクトリや業務サービスでコンテナから `databaseManagerToken` を解決し、Collection の論理名で Repository を取得します。

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const orders = db.repository('orders');
const analyticsOrders = db.connection('analytics').repository('orders');
```

トランザクションコールバック内では、外側の `db.repository(...)` ではなく必ずコールバック引数の `connection.repository(...)` を使用してください。

| ユースケース | 推奨入口 |
| --- | --- |
| 業務レコード CRUD、リレーション取得、ネスト書き込み | **Repository** |
| 行・フィールド権限（`withPolicy`）、楽観的ロック、変更イベント | **Repository** |
| 未定義リレーションの複雑な集計 Join、サブクエリ、マイグレーション一括補完 | [Query クエリ](query.md) |
| テーブル、インデックス、外部キーの作成・変更 | [マイグレーション](migrations.md) の `CollectionBuilder` |

## 権限ポリシーと書き込みホワイトリストのバインド

### 単一コレクションポリシーと writePolicy

Repository は**呼び出し元ユーザーや権限を自動推測しません**。外部リクエストを処理する際は認可層から `RepositoryPolicy` を取得し、`withPolicy(policy)` でバインドします。

```ts
const scopedOrders = db.repository('orders').withPolicy({
  read: { scope: { customerId }, fields: ['id', 'orderNo', 'status', 'amount', 'version'] },
  create: {
    scope: { customerId },
    defaults: { customerId },
    fields: ['orderNo', 'amount'],
  },
  update: { scope: { customerId }, fields: ['status', 'amount'] },
  delete: false,
});
```

ポリシー運用の基本ルール：

- **4 操作をすべて明示**：`read`、`create`、`update`、`delete` はすべて明示します（`true`、`false`、または `scope` 付きオブジェクト）。`fields` と `relations` はホワイトリストであり、省略時は空ホワイトリストになります。
- **存在有無を漏らさない**：`scope` 外の行は存在しない行と同じ挙動になり、`findOne` は `null`、`updateOne`/`deleteOne` は `RECORD_NOT_FOUND`（HTTP `404`）を返します。
- **書き込み後の範囲検証**：作成・更新後のレコードが引き続き `scope` を満たさない場合はロールバックし `SCOPE_VIOLATION` を送出します。許可外フィールドやリレーションの明示指定は `FIELD_READ_FORBIDDEN` / `FIELD_WRITE_FORBIDDEN` / `RELATION_READ_FORBIDDEN`（HTTP `403`）になります。
- **縮小のみ許可**：バインド済み `ScopedRepository` では `withPolicy()` が外れ、範囲をさらに絞る `narrow(patch)` と適用内容確認用の `explainPolicy()` のみ提供されます。
- **`writePolicy`**：内部書き込みで 1 回限りフィールドやリレーション操作、中間テーブル payload を絞りたい場合、書き込みメソッドのオプションに指定できます。

認可プラグインとの連携は [認可](../server/authorization.md) を参照してください。

### 接続レベルポリシーと制限付き接続

1 リクエストで複数テーブルやトランザクションを扱う場合は、接続レベルでまとめてバインドできます。

- **`connection.withPolicies(policies, principal)`**：トランザクション内へポリシーを引き継ぐ `ScopedDatabaseConnection` を返します（生の接続アクセスも保持）。
- **`connection.restrict(policies, principal)`**：ポリシー一覧にない Collection へのアクセスをすべて拒否する `RestrictedDatabase` を返し、分離モジュールへ安全に渡せます。

## レコードの検索

### 単件取得と一覧取得

| メソッド | 挙動と注意点 |
| --- | --- |
| `findOne(options)` | 一致した最初の 1 件または `null` を返却。`filter` または空でない `sort` が必須 |
| `findMany(options)` | 遅延評価の `RepositoryQuery<T>` を返却。`await` で配列取得、`for await` でストリーム反復の両方に対応 |
| `count(options?)` | 一致件数を取得。一覧ページネーション時は必ず同一の `withPolicy` と `filter` を使用 |
| `exists(options?)` | 一致レコードが存在するかを `boolean` で返却 |

### フィルタ、フィールド選択、リレーション取得

```ts
const data = await scopedOrders.findMany({
  filter: (f) =>
    f.and([
      f.string('status').eq('paid'),
      q ? f.string('orderNo').includes(q) : undefined,
    ].filter(Boolean)),
  select: (s) =>
    s
      .fields('id', 'orderNo', 'amount', 'createdAt')
      .include('customer', (c) => c.fields('id', 'name'))
      .include('items', (items) =>
        items
          .fields('id', 'productId', 'quantity')
          .sort((sort) => sort.field('id').asc())
          .limit(20),
      ),
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  limit: 20,
  offset: 0,
});
```

- `filter` は等値オブジェクト（`{ status: 'paid' }`）と型安全なコールバック DSL の両方をサポートし、`context` 変数（`f.variable('$minAmount')`）も利用できます。
- `select` で必要フィールドを明示します。`include()` も権限ポリシーのホワイトリスト制約を受けます。
- `distinct` でキー単位の代表行を選択でき、ページネーションと組み合わせ可能です。

### ソート、ページネーション、ストリーム反復

- **オフセットページネーション（`limit` + `offset`）**：通常のページ番号 UI 向け。順序安定のため必ず末尾に主キーを `sort` へ加えます。
- **カーソルページネーション（`cursor` + `direction`）**：深いページや同時更新環境向けの排他的ソート境界（`offset` と併用不可）。

```ts
const nextPage = await scopedOrders.findMany({
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  cursor: { createdAt: lastRow.createdAt, id: lastRow.id },
  direction: 'forward', // 'backward' は前ページを取得しつつ元の sort 順を維持
  limit: 20,
});
```

カーソル利用時は、NULL 不可な直接スカラー列のみで構成され完全な主キー／一意キーを含む非空 `sort` を明示し、`cursor` のキーを最終ソート軸と一致させる必要があります。

- **ストリーム反復**：専用の `stream()` メソッドはなく、`for await (const row of orders.findMany(...))` でそのまま逐次消費できます。1 つの `RepositoryQuery` は 1 回のみ消費可能で（再利用時は `QUERY_ALREADY_CONSUMED`）、トランザクション内で生成したクエリはトランザクション終了前に消費する必要があります。

## 集計とグループ化

SQL へ落とさずに `aggregate()` と `groupBy()` で集計できます。

```ts
const summary = await scopedOrders.aggregate({
  filter: { status: 'paid' },
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
    avgAmount: a.avg('amount'),
    maxAmount: a.max('amount'),
  }),
});

const byStatus = await scopedOrders.groupBy({
  by: ['status'],
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
  }),
  having: (f) => f.number('orderCount').gte(2),
  sort: (s) => s.field('orderCount').desc(),
});
```

- `count()` は安全な整数 `number`、`sum()`/`avg()` は整数・`decimal` で精度保持のため文字列、`float`/`double` で `number` を返します。該当行が空の場合、`count` は `0`、その他は `null` になります。
- `groupBy()` の `having` と `sort` は `by` 列と集計エイリアスのみ参照でき、`limit`/`offset`/`cursor` は提供しません（グループ結果のページネーションが必要な場合は [Query クエリ](query.md) を使用します）。

## 書き込みとリレーション書き込み

### 単件・一括書き込み操作

| メソッド | 主な引数 | 戻り値と制限 |
| --- | --- | --- |
| `createOne` | `{ values, select?, meta? }` | `{ record, createdTargets, version? }` を返却 |
| `createMany` | `{ values: [...], select?, meta? }` | `{ createdCount, records? }` を返却。ネストリレーション書き込み非対応 |
| `updateOne` | `{ filter, values, ifVersion?, select?, meta? }` | 範囲内で厳密に 1 件一致が必須。`{ record, version? }` を返却 |
| `updateMany` | `{ filter, values, all?, select?, meta? }` | `{ updatedCount, records? }` を返却。無条件更新は既定拒否（`all: true` 乱用厳禁） |
| `upsertOne` | `{ filter, create, update, ifVersion?, select?, meta? }` | `filter` は完全な主キー／一意キー等値条件、`create` に同一キー値が必須、`ifVersion` は更新分岐のみ制約。`upsertMany` は存在しない |
| `deleteOne` | `{ filter, select?, meta? }` | 厳密に 1 件一致が必須。`{ deleted: true, record? }` を返却（`select` 指定時のみ `record` 付与） |
| `deleteMany` | `{ filter, all?, select?, meta? }` | `{ deletedCount, records? }` を返却。無条件全削除は既定拒否 |

### ネストリレーション書き込み

`createOne`、`updateOne`、`upsertOne` の `values` 内で宣言済みリレーションを操作できます（JSON またはコールバック Builder）。1 回の呼び出しは単一トランザクション内で原子的に実行されます。

```ts
await db.repository('orders').updateOne({
  filter: { id: orderId },
  values: {
    customer: { connect: { id: customerId } },
    items: {
      create: [{ productId: 101, quantity: 2 }],
      delete: [{ id: removedItemId }],
    },
    tags: {
      connect: [{ id: tagId, through: { note: 'VIP' } }],
    },
  },
  select: (s) => s.fields('id', 'status'),
});
```

`connect`、`disconnect`、`create`、`update`、`upsert`、`delete`、`set` をサポートします。外部リクエストでは必ず `RepositoryPolicy.relations` で許可する操作とフィールドを制限してください。

### 楽観的ロック、イベントコンテキスト、書き込み事前検証

- **楽観的ロック（`ifVersion`）**：`optimisticLock('version')` を宣言した Collection では `ifVersion: currentVersion` を渡すことで同時更新競合時に `VERSION_CONFLICT`（HTTP `409`）を検出できます。
- **イベントメタデータ（`meta`）**：全 7 種の書き込みメソッドで `defineRepositoryEventMeta()` 生成の `meta` を渡し、[データ変更イベント](events.md) リスナーへ操作者情報などを伝搬できます。
- **能力記述と事前検証**：
  - `describeMutation({ operation: 'createOne' | 'updateOne' })`：リレーション多重度、許可操作、ネスト制限を取得します。
  - `validateMutation({ operation, filter?, values, ifVersion?, context? })`：DB へ書き込まず入力構造と変数バインドを事前検証し `{ valid, errors }` を返します（認可や DB 制約チェックの代替ではありません）。

## 検証ポイント

Repository をモックせず、隔離された実データベース上で次を検証してください。

- フィルタ、安定ソート、オフセット／カーソル境界、空結果、`aggregate`/`groupBy` の型と精度。
- 一般ロールの `RepositoryPolicy` をバインドした状態で、範囲外レコードが見えないこと、許可外フィールドで `403` になること、範囲外への更新が `SCOPE_VIOLATION` でロールバックされること。
- 複数ステップ書き込みや同時更新のロールバックおよびバージョン競合（詳細は [トランザクション](transactions.md) と [テスト](../testing.md)）。
