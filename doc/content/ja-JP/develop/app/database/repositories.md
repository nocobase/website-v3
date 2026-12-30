---
title: Repository によるデータ読み書き
metaDescription: "@nocobase/db Repository による業務レコードの読み書き：検索フィルタとカーソルページネーション、ストリーム反復、集計とグループ化、CRUD とネストリレーション書き込み、楽観的ロック、権限ポリシーのバインド。"
---

**Repository** はアプリケーションのサーバー側で最もよく使うデータアクセス層です。Collection メタデータに基づいて動作し、論理フィールド名、命名マッピング、4 種類のリレーション、楽観的ロック、権限ポリシーを自動処理します。以下の例はすべて [コレクションとフィールド](collections.md) の `customers`、`orders`、`orderItems`、`tags`、`orderTags` モデルを前提としています。

## Repository の取得と使い分け

サーバー側のルートや業務サービスでコンテナから `databaseManagerToken` を解決し、Collection の論理名で Repository を取得します。

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const orders = db.repository('orders');
const analyticsOrders = db.connection('analytics').repository('orders');
```

トランザクションコールバック内では、外側の `db.repository(...)` を使わず、必ずコールバック引数の `tx.repository(...)` からインスタンスを取得してください（詳細は [トランザクション](transactions.md) を参照してください）。

| ユースケース | 推奨される入口 |
| --- | --- |
| 業務レコードの CRUD、リレーション取得、ネストリレーション書き込み | **Repository** |
| 行／フィールド単位の権限ポリシー（`withPolicy`）、楽観的ロック、変更イベント | **Repository** |
| リレーション定義のない複雑な集計 Join、サブクエリ、マイグレーションでの一括補完 | [Query による低レベルクエリ](query.md) |
| テーブルの作成や変更、インデックスおよび外部キーの追加 | マイグレーション内の [CollectionBuilder](collections.md) |

## レコードの検索

### 主な検索メソッド

| メソッド | 説明と注意点 |
| --- | --- |
| `findOne(options)` | 一致する最初の 1 件または `null` を返します。`filter` または空でない `sort` が必須です |
| `findMany(options)` | `RepositoryQuery<T>` を返します。そのまま `await` して配列を取得するか、`for await` でストリーム反復できます |
| `count(options?)` | 一致するレコード件数を集計します。一覧取得と総件数集計では必ず同じ `withPolicy` と `filter` を使用してください |
| `exists(options?)` | 一致するレコードが存在するかどうかを `boolean` で返します |

### フィルタ、フィールド選択、リレーション取得

単純な等値条件はオブジェクトをそのまま渡せます（例：`orders.findOne({ filter: { orderNo: 'SO-2026-001' } })`）。複雑な条件、フィールド射影、リレーション取得には型安全なコールバック記法を推奨します。

```ts
const keyword = 'SO-2026';

const list = await orders.findMany({
  filter: (f) => {
    const conditions = [f.string('status').eq('paid')];
    if (keyword) {
      conditions.push(f.string('orderNo').includes(keyword));
    }
    return f.and(conditions);
  },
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

- `select` で返却するフィールドを明示します。リレーションの `include()` も同様に権限ポリシーの制約を受け、関連先テーブルの未認可フィールドを自動的に公開することはありません。
- 指定フィールドごとに重複排除して代表行を取得したい場合は、`distinct` を指定してページネーションと組み合わせられます。

### ソート、ページネーション、ストリーム反復

- **オフセットページネーション（`limit` + `offset`）**：管理画面の通常のページ番号切り替えに適しています。ページ順序を安定させるため、必ず主キーを `sort` の末尾に配置してください。
- **カーソルページネーション（`cursor` + `direction`）**：深いページ送りや同時挿入／削除が起きる場面に適しており、ソート値の排他的境界から続きを取得します（`offset` と併用できません）。

```ts
const nextPage = await orders.findMany({
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  cursor: { createdAt: lastRow.createdAt, id: lastRow.id },
  direction: 'forward', // 逆方向ページ送りは 'backward' を指定。返却順は元の sort 順を維持
  limit: 20,
});
```

カーソルページネーションを使う際は、現在テーブルの NULL 不可スカラーフィールドのみで構成され、完全な主キーまたは一意キーを含む非空の `sort` を明示する必要があります。`cursor` のキーはソートフィールドと完全に一致させる必要があります。

- **ストリーム反復**：`findMany()` に専用の `stream()` メソッドはなく、`for await (const row of orders.findMany(...))` でそのまま逐次消費できます。大量の結果セットを一度にメモリへ読み込むのを防げます。同一の `RepositoryQuery` インスタンスは 1 回しか消費できず（再消費すると `QUERY_ALREADY_CONSUMED` を送出）、トランザクション内で作成したクエリはトランザクション終了前に消費し終える必要があります。

### 集計とグループ化

通常の統計処理では生 SQL へ落とさず、`aggregate()` と `groupBy()` をそのまま使えます。

```ts
const summary = await orders.aggregate({
  filter: { status: 'paid' },
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
    avgAmount: a.avg('amount'),
    maxAmount: a.max('amount'),
  }),
});

const byStatus = await orders.groupBy({
  by: ['status'],
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
  }),
  having: (f) => f.number('orderCount').gte(2),
  sort: (s) => s.field('orderCount').desc(),
});
```

- `count()` は安全な整数 `number` を返します。`sum()` と `avg()` は精度を保つため整数および `decimal` では文字列を返し、`float` と `double` では `number` を返します。該当範囲が空の場合、`count` は `0`、その他の集計は `null` になります。
- `groupBy()` の `having` と `sort` は `by` フィールドと集計エイリアスのみを対象とし、`limit`、`offset`、`cursor` には対応していません（グループ結果のページネーションが必要な場合は [Query による低レベルクエリ](query.md) を使用してください）。

## 書き込みとネストリレーション書き込み

### 主な書き込みメソッド

| メソッド | 主な引数 | 戻り値と制約 |
| --- | --- | --- |
| `createOne` | `values`、`select?`、`meta?` | `{ record, createdTargets, version? }` を返します |
| `createMany` | `values: [...]`、`select?`、`meta?` | `{ createdCount, records? }` を返します。ネストリレーション書き込みには非対応です |
| `updateOne` | `filter`、`values`、`ifVersion?`、`select?`、`meta?` | 範囲内で厳密に 1 件一致する必要があります。`{ record, createdTargets, version? }` を返します |
| `updateMany` | `filter`、`values`、`all?`、`select?`、`meta?` | `{ updatedCount, records? }` を返します。`all: true` を明示しない限り `filter` なしの全表更新は既定で拒否されます |
| `upsertOne` | `filter`、`create`、`update`、`ifVersion?` | `filter` は完全な主キーまたは一意キーの等値条件、`create` にはその一意キー値を含める必要があり、`ifVersion` は更新分岐のみを制約します。`upsertMany` はありません |
| `deleteOne` | `filter`、`select?`、`meta?` | 厳密に 1 件一致する必要があります。`{ deleted: true, record? }` を返します |
| `deleteMany` | `filter`、`all?`、`select?`、`meta?` | `{ deletedCount, records? }` を返します。無条件の全表削除は既定で拒否されます |

よくある単件作成、楽観的ロック付き更新、単件削除の例です。

```ts
// 1. レコードを作成し、必要なフィールドのみ取得
const created = await orders.createOne({
  values: { orderNo: 'SO-2026-001', status: 'draft', amount: '199.00' },
  select: (s) => s.fields('id', 'orderNo', 'status', 'version'),
});

// 2. 楽観的ロックのバージョン番号を指定して更新（同時変更済みなら VERSION_CONFLICT / HTTP 409 を送出）
await orders.updateOne({
  filter: { id: created.record.id },
  ifVersion: created.version,
  values: { status: 'paid' },
});

// 3. 単件レコードを削除
await orders.deleteOne({
  filter: { id: created.record.id },
});
```

### ネストリレーション書き込み

`createOne`、`updateOne`、`upsertOne` の `values` 内で宣言済みリレーションを直接操作でき、1 回の呼び出しは自動的にトランザクション内で完結します。

```ts
await orders.updateOne({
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

サポートされるリレーション操作は `connect`、`disconnect`、`create`、`update`、`upsert`、`delete`、`set`（対象集合の上書き置換）です。外部リクエストを扱う場合は、必ず権限ポリシーの `relations` ホワイトリストで許可する操作とネストフィールドを厳格に制限してください。

### 楽観的ロック、イベントメタデータ、事前検証

- **楽観的ロック（`ifVersion`）**：`optimisticLock('version')` を宣言した Collection では、更新時に現在のバージョン番号を `ifVersion` として渡します。他の処理によって並行変更されていた場合は `VERSION_CONFLICT`（HTTP `409`）が送出されます。
- **イベントメタデータ（`meta`）**：すべての書き込みメソッドで `meta` を渡せます。`defineRepositoryEventMeta()` と組み合わせることで、操作者やリクエスト元などの情報を [データ変更イベント](events.md) のリスナーへ伝搬できます。
- **高度な機能（汎用 API ラッパー向け）**：汎用フォームや API レイヤーを構築する場合、`describeMutation()` でリレーションの多重度と許可操作を取得し、`validateMutation()` で DB 書き込み前に入力構造を検証できます（DB 制約や権限チェックの代替にはなりません）。

## 権限ポリシーと書き込みホワイトリストのバインド

Repository は既定では**現在のユーザーや権限を自動推測しません**。外部リクエストを処理する際は、まず `RepositoryPolicy` を取得し、`withPolicy()` で行範囲とフィールドホワイトリストをバインドしてください。

### 認可層との連携（標準推奨）

サーバー側のルートでは、ルールオブジェクトを手書きせず、認可ガードが生成したポリシーをそのまま `withPolicy()` へ渡すのが標準です（詳細は [認可](../server/authorization.md) を参照してください）。

```ts
const policy = await c.var.authz.policy(ORDERS_VIEW);
const scopedOrders = db.repository('orders').withPolicy(policy);

const rows = await scopedOrders.findMany({ limit: 20 });
```

### 手動構築と接続レベルポリシー

独立したジョブやテスト、業務条件に応じて範囲をさらに絞り込みたい場面では、ポリシーオブジェクトを手動で渡すこともできます。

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

ポリシーをバインドする際は、次の 4 つのセキュリティ原則に従ってください。

- **4 操作をすべて明示宣言する**：`read`、`create`、`update`、`delete` はすべて明示的に宣言する必要があります（`true`、`false`、または `scope` を持つオブジェクト）。`fields` と `relations` はホワイトリストであり、省略は不許可を意味します。
- **存在有無を漏洩しない**：レコードが `scope` 外にある場合、`findOne` は `null` を返し、`updateOne` と `deleteOne` は `RECORD_NOT_FOUND`（HTTP `404`）を送出するなど、存在しないレコードと同じ挙動になります。
- **書き込み後の範囲検証とフィールド遮断**：作成または更新後のレコードも引き続き `scope` を満たす必要があり、違反時はロールバックして `SCOPE_VIOLATION` を送出します。未許可のフィールドやリレーションへのアクセスは即座に `403` 禁止エラーとなります。
- **縮小のみ許可し拡張しない**：バインド済みの `ScopedRepository` は `withPolicy()` を公開せず、`narrow(patch)` によるさらなる絞り込みのみ可能です。単発の内部書き込みでフィールドやリレーション操作を追加制限したい場合は、書き込みメソッドのオプションに `writePolicy` を指定します。

1 回のリクエストで複数テーブルを扱い、トランザクション内で複数の Repository を操作する場合は、接続レベルでポリシーマップをまとめてバインドできます。

- **`connection.withPolicies(policies, principal)`**：トランザクション内へ各テーブルのバインド済みポリシーを自動継承しつつ、下層接続の機能も維持します。
- **`connection.restrict(policies, principal)`**：ポリシーマップに列挙された Collection へのアクセスのみを許可する制限付きデータベースハンドルを返します。隔離モジュールや非信頼モジュールへ渡す用途に適しています。

## 関連ドキュメント

- 論理テーブル、フィールド型、アソシエーション定義：[コレクションとフィールド](collections.md)
- カスタム結合、CTE、集計クエリを書く：[Query による低レベルクエリ](query.md)
- トランザクション境界、楽観ロック、データ変更イベント：[トランザクション](transactions.md)、[データ変更イベント](events.md)
- 認可ガードから行スコープとフィールド許可リストポリシーを生成する：[認可](../server/authorization.md)
