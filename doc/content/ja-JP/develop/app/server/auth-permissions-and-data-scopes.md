---
title: 認証、権限、行レベルデータ範囲
metaDescription: NocoBase 3 のエンドポイント認証、業務操作宣言、行レベル Repository ポリシー、scopedKeys、humanOnly、組み込みエージェントの runToken 制御、authorization check を解説します。
---

Customer Access の例では、営業担当者が自分の顧客を管理し、自分の注文にひも付く顧客を変更します。閲覧専用の営業ユーザーはレコードの閲覧のみ可能です。アプリは実際の認証、認可、データベースストレージを使い、既定テンプレートの shadcn コンポーネントとユーザーやロールの管理機能を利用します。アプリ全体は [サンプルのソースとセットアップ](#サンプルのソースとセットアップ) を参照してください。

## 認証、操作権限、データ範囲の役割

認証は呼び出し元を特定します。操作権限はその主体が業務操作を実行できるかを判定し、データポリシーはその操作でアクセスできるレコードとフィールドを制限します。

| チェック | 組み込み方式 | 拒否時の結果 |
| --- | --- | --- |
| 認証 | `authenticationToken` の `auth.required()` | 未認証リクエストは `401` |
| 操作権限 | `authz.guard(check)` または `c.get('authz').authorize(...)` | 操作権限がなければ `403` |
| レコードとフィールドの範囲 | 判定結果の `RepositoryPolicy` を Repository に結び付ける | 範囲外レコードにはアクセス不可、未宣言フィールドは読み書き不可 |

ページ権限やボタン表示は利用可能な機能を案内するためのものです。エンドポイントはこれらのチェックを独立して強制する必要があります。ボタンを隠しても直接リクエストは防げません。

## エンドポイントを認証する

### サインインを必須にし、現在のユーザーを読み取る

既定テンプレートはすでに認証プラグインを登録しています。アプリのルートで `authenticationToken` を解決し、業務パスに `auth.required()` をマウントして `c.get('auth')` から検証済みセッションを読み取ります。顧客作成時はクライアント指定ではなくセッションから `ownerId` を設定します。

```ts
import { authenticationToken } from '@nocobase/app-plugin-authentication';

const auth = app.container.resolve(authenticationToken);
// required() の後ろのハンドラー内:
const ownerId = c.get('auth')!.user.id;
```

匿名の `GET /api/customers` は `401` を返します。サインイン済みでも閲覧権限が必要です。ログイン方式やセッション設定は業務エンドポイントとは別に `server/config/auth.ts` で管理します。

出典：[業務のルート][routes]、[認証の設定][auth-config]。

### 認証と認可ミドルウェアをマウントする

ルートファクトリーはアプリインスタンスを受け取ります。認証の後ろに `authz.middleware()` をマウントし、リクエスト単位の認可コンテキストを作成します。`AuthEnv & AuthorizationEnv` で Hono コンテキスト変数を型付けします。

```ts
import { Hono } from 'hono';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';

const router = new Hono<AuthEnv & AuthorizationEnv>();
const authz = app.container.resolve(authorizationToken);
for (const path of ['/customers', '/customers/*', '/orders', '/orders/*']) {
  router.use(path, auth.required(), authz.middleware());
}
```

ミドルウェアは対象モジュールのパスだけに限定し、サインインなど他エンドポイントへ影響させないでください。ユーザーや認可判定をモジュール変数に保持せず、`describeRoute()` の `security` はドキュメント宣言であって認証ミドルウェアの代わりではない点にも注意します。

出典：[ルートと登録][routes]。ルートの種類と登録は [HTTP ルートと API](routes-and-apis.md) を参照してください。

## 業務操作を宣言する

### リソースカタログとデータベース機能を登録する

現在の NocoBase 3 アプリでは、`Provider.boot()` で `authz.resources.define()` を使って業務リソースや設定リソースを登録し、`shared/access.ts` に `@nocobase/authorization/core` の `pageAccess(pageId)` と `actionAccess(resourceId, action)` の定数を共有します。

```ts
authz.resources.define({
  id: 'orders',
  title: label('orders.title'),
  collection: 'orders',
  usedOn: ['sales.orders'],
  actions: {
    view: { title: label('orders.view'), defaultFor: ['sales.orders'] },
    create: { title: label('orders.create'), requires: ['view'] },
    edit: { title: label('orders.edit'), requires: ['view'] },
    approve: {
      title: label('orders.approve'),
      on: 'update',
      risk: 'sensitive',
    },
  },
});
```

既定の `surface` は `'app'` です。管理設定には `'settings'`、ポータル固有リソースには `portalSurface(id)` を使います。`defineRepositoryApiRoutes` で公開する標準 CRUD には、`authz.database.authorizeRepository({ repository, resource, actions })` で型付きの業務操作を直接結び付けられます。

Customer Access の例では、`defineDatabasePermission()` でフィールド単位のデータベース機能を宣言し、`defineCompositeResource()` で割り当て可能な業務操作にまとめています。

```ts
import { defineDatabasePermission } from '@nocobase/app-plugin-authorization/server';
import { defineCompositeResource } from '@nocobase/authorization/core';

const customers = defineDatabasePermission((p) =>
  p.collection('accessCustomers')
    .read(['id', 'name', 'email', 'notes', 'ownerId']),
);

// accessResource からの抜粋（タイトルと他の操作を省略）
const resource = defineCompositeResource('customerAccess', (r) =>
  r.action('editCustomer', (a) =>
    a.grant('customers', customers.update(['name', 'email', 'notes'])),
  ),
);
```

`read()` が出力フィールドを、`create()` と `update()` が入力フィールドを制限します。読み取り宣言から `internalNote` を、更新宣言から `ownerId` を除外しているため、営業ユーザーは内部メモの閲覧や担当者の改ざんができません。

出典：[権限の宣言の全体][permissions]。閲覧専用の営業ユーザーでサインインすると、Customers には作成や編集ボタンのない一覧が表示されます。

![閲覧専用の営業ユーザーには、作成や編集の操作なしで自分の顧客が表示されます](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/customers-readonly.png)

### コレクションをまたいで権限を組み合わせる

注文の顧客変更には、編集可能な注文と選択可能な顧客の両方へのアクセスが必要です。`assignCustomer` は 1 つの操作に両方の機能を宣言します。

```ts
const orders = defineDatabasePermission((p) =>
  p.collection('accessOrders').read(['id', 'number', 'customerId', 'ownerId']),
);

// 同じ customerAccess リソース内:
.action('assignCustomer', (a) =>
  a.grant('orders', orders.update(['customerId']))
    .grant('customers', customers),
)
```

`orders` と `customers` はロール設定で使う範囲キーです（`authz.resources.define()` の複数テーブル宣言では `collections` と `scopes` のスロットに対応）。一方、`conditions.database` のポリシーはコレクション名 `accessOrders` と `accessCustomers` をキーにします。両者を混同したり、`assignCustomer` の顧客範囲に `viewCustomers` の判定を流用したりしないでください。

注文行の **Change customer** は、通常の顧客一覧ではなく `assignCustomer` で保護された `/api/orders/customerOptions` から候補を取得します。

出典：[権限の宣言][permissions]、[顧客の選択ページ][assignment]。

### 操作と権限エディターの入口を登録する

Provider の `boot()` でコレクション、リソース、ワークスペースセクションを登録し、Provider を `server/providers/index.ts` に追加します。`CustomerAccessProvider` は業務サービスと所有レコード方針も登録します。

```ts
const authz = this.app.container.resolve(authorizationToken);
authz.database.collections.add({ name: 'accessCustomers', title: title('customers') });
authz.database.collections.add({ name: 'accessOrders', title: title('orders') });
const resource = authz.compositeResources.define(accessResource);
authz.ui.sections.add({
  name: 'customer-access', title: title('title'), parent: 'business',
});
authz.ui.place(resource, { section: 'customer-access' });
```

コレクションは明示登録が必要です。複合ワークスペースでは `client/pages/settings/permission-workspace.ts` に操作を並べます。

```ts
{
  type: 'composite',
  id: 'customerAccess',
  actions: ['viewCustomers', 'createCustomer', 'editCustomer', 'viewOrders', 'assignCustomer'],
  scopeTitles: {
    accessCustomers: { key: 'access.customers' },
    accessOrders: { key: 'access.orders' },
  },
  hiddenActionScopes: { createCustomer: ['customers'] },
}
```

`hiddenActionScopes` は表示調整のみで保存済み付与は変えません。`client/routes.ts` にテンプレートの `settingsRoutes` を登録すると、管理者は 3 タブ構成のロールエディター（**ページアクセス**、**業務操作**、**システム設定**）を利用できます。

出典：[Provider][provider]、[権限エディターの設定][workspace]、[ページの登録][client-routes]。

## エンドポイントで操作権限を確認する

### 認可判定を取得してルートを保護する

`authz.resources.define()` を使うルートでは、認証ミドルウェア直後かつ `describeRoute()` と `apiValidator()` の前に `authz.guard(check)` を置き、ハンドラー内で `await c.var.authz.policy(check)`（単一テーブル）、`await c.var.authz.policies(check)`（複数スロット）、または `await c.var.authz.require(check)`（テーブル非依存スイッチ）を呼び出します。

`defineCompositeResource` では `c.get('authz').authorize(...)` で完全な判定を取得します。

```ts
const decision = await c.get('authz').authorize({
  resource: { type: 'composite', id: 'customerAccess' },
  action: 'assignCustomer',
});
const database = decision.conditions?.database;
```

`authorize()` は `permit`、`deny`、または条件付きの `conditional` を返します。条件付き判定はデータベースポリシーに適用する必要があり、UI 可視性チェック用の `can()` はデータポリシーを提供しません。

### 拒否判定とポリシー欠落を拒否する

```ts
if (
  decision.effect === 'deny' ||
  !database?.accessOrders?.read ||
  !database?.accessCustomers?.read
) {
  throw new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'CUSTOMER_ACCESS_DENIED',
    domain: 'customer-access',
    message: 'This operation is not allowed.',
  });
}
```

注文と顧客のポリシーを別々にサービスへ渡し、Repository で読み書き能力と範囲を強制します。ポリシー欠落時に無制限クエリーへフォールバックしてはいけません。常に操作権限チェックを入力検証より先に実行し、冪等リプレイを含むすべてのリクエストで現在の権限を再評価します。ユーザー代理のバックグラウンドジョブでも `authz.for(identity)` で同じポリシーを適用してください。

出典：[authorizeAccess()][authorize]、[ルートの全体][routes]。詳細は [リクエスト検証とエラー処理](validation-and-errors.md) を参照してください。

## データベースアクセスにポリシーを適用する

### 行レベル範囲の計算式とカスタムレコードアクセス方針

業務操作が付与された後、有効な行範囲は次の式で評価されます。

`(既定アクセス ∪ ロール選択 ∪ 共有ルール) ∩ 制限ルール ∩ キー制限`

広い既定アクセスは狭いロール選択だけでは絞り込めません。組み込み範囲には `allRecords`、`recordsIOwn`、`recordsICreated`、対応箇所での `customFilter` があります。再利用可能な方針は `defineRecordAccess()` で定義し、ユーザー主体に依存する範囲には `.personal()` を付けて主体なし API キーにレコードが開かれないようにします。

```ts
import { defineRecordAccess } from '@nocobase/authorization/core';
import { buildFilter } from '@nocobase/repository-input';

const ownedRecords = defineRecordAccess('customerAccess.owned', (r) =>
  r.title(title('owned'))
    .collections('accessCustomers', 'accessOrders')
    .personal()
    .resolver(({ principal }) =>
      principal.type === 'user'
        ? buildFilter((f) => f.string('ownerId').eq(principal.id))
        : false,
    ),
);
// Provider.boot() で登録:
authz.recordAccess.define(ownedRecords);
```

解決された `RepositoryPolicy` は、同じ検索フィルターとともに一覧と件数の両方に結び付けます。

```ts
const repository = connection.repository('accessCustomers').withPolicy(policy);
const filter = (f) => f.string('name').includes(q, { mode: 'insensitive' });
const data = await repository.findMany({ filter, limit: pageSize, offset: (page - 1) * pageSize });
const total = await repository.count({ filter });
```

Alice と Bob が別々のレコードを持つ場合、各自の顧客だけが表示され件数も一致します。全件取得してブラウザーで絞り込んではいけません。

![営業ユーザーが、検索とページネーション付きで自分の顧客を閲覧します](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/customers.png)

出典：[一覧のサービス][service]、[レコードアクセスの宣言][permissions]。

### 作成と更新でフィールドを制限する

作成エンドポイントは `name`、`email`、`notes` だけを受け取り、サービスが ID を採番し認証済みユーザーから `ownerId` を設定します。

```ts
const result = await transaction.repository('accessCustomers')
  .withPolicy(policy)
  .createOne({ values: { ...values, id: randomUUID(), ownerId } });
```

![クライアントが指定する担当者や内部メモなしで顧客を作成します](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/customer-create.png)

更新でも検索と書き込みの両方にポリシーを適用します。

```ts
await this.get(policy, id, transaction);
const result = await transaction.repository('accessCustomers')
  .withPolicy(policy)
  .updateOne({ filter: { id }, values: { ...values } });
```

厳格な入力スキーマが余分な `ownerId` や `internalNote` を拒否し、Repository もデータ層で独立して書き込みフィールドを制限します。出典：[作成と更新のサービス][service]、[顧客のフォーム][customer-form]。

![顧客のフォームでは、名前、メールアドレス、メモだけを変更できます](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/customer-edit.png)

### 関連レコードへのアクセスを確認する

割り当てサービスは同じトランザクション内で注文と移動先顧客の両方を確認してから `customerId` を更新します。

```ts
const orders = transaction.repository('accessOrders').withPolicy(policies.orders);
await this.getOrder(policies.orders, id, transaction);
const customer = await transaction.repository('accessCustomers')
  .withPolicy(policies.customers)
  .findOne({ filter: { id: customerId } });
if (!customer) {
  throw new ApiError({
    status: 'INVALID_ARGUMENT', reason: 'CUSTOMER_UNAVAILABLE',
    domain: 'customer-access', message: 'The selected customer is unavailable.',
  });
}
await orders.updateOne({ filter: { id }, values: { customerId } });
```

トランザクションから Repository を取得するたびに必ずポリシーを再バインドしてください（外側のポリシーは引き継がれません）。存在しない注文も範囲外の注文も同じ `404` を返し、存在しない顧客や選択不可の顧客は同じ `400 CUSTOMER_UNAVAILABLE` を返して元の関連を維持します。

出典：[割り当てのサービス][service]、[トランザクションの組み込み][routes]。[サーバーサービスとプロバイダー](services-and-providers.md) も参照してください。

![注文の顧客を変更するときは、両方のレコードへのアクセスを確認します](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/order-customer.png)

## スコープ付き API キー、`humanOnly`、組み込みエージェントアクセス

自動化用の認証情報（スコープ付き API キーおよび組み込みエージェントの実行トークン）には明示的なオプトイン境界を適用し、機密ルートへの意図しないアクセスを防ぎます。

### スコープ付きキーと `humanOnly` フラグ

- **スコープ付きキーの明示許可**：スコープ付き API キーやエージェント実行トークンの対象とするルートにのみ `auth.required({ scopedKeys: true })` を指定します。セッション専用や機密管理ルートでは `auth.required({ scopedKeys: false })` または既定の非スコープ設定を保ちます。
- **`humanOnly` による対話操作の保護**：アカウント作成、ロール割り当て、認証情報変更などの機密操作には多言語の `humanOnly` 理由を付与します。`humanOnly` が付いた操作は「自分と同じ」キーを含むすべての API キーと組み込みエージェントを拒否し、人間のサインインセッションのみを許可します。
- **オブジェクト単位のキー制限**：オブジェクト制限に対応するリソースでは、`objectSources` の選択肢と件数を発行者権限で絞り込み、複数テーブル操作では `objectSlot` を指定します。

### `runToken` によるエージェント読み取り許可と明示的オプトアウト

業務機能を開発するときは、組み込みエージェントがアプリ CLI 経由で業務データを参照できるよう、一覧と詳細の `GET` エンドポイントに既定で読み取り専用アクセスを付与します。

```ts
router.get(
  '/orders',
  auth.required({ scopedKeys: true }),
  authz.middleware(),
  authz.guard(actionAccess('orders', 'view')),
  describeRoute({
    tags: ['Orders'],
    summary: 'List orders',
    operationId: 'listOrders',
    security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
    ...cliRoute({ command: 'orders list', action: 'orders/view' }),
    responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
  }),
  listOrders,
);
```

エージェント向け認証では次のルールを守ります。

- **既存認証スキームの維持**：操作レベルの `security` はドキュメント既定値を置き換えるため、`{ runToken: [] }` と併せて `{ cookieAuth: [] }` と `{ apiKeyAuth: [] }` も必ず列挙します。
- **呼び出しユーザーの範囲と権限の積集合**：エージェントは起動ユーザーの行範囲を用い、操作権限は呼び出し元権限、任意キー制限、エージェント許可操作の積集合で判定されます。設定リソースは既定オフとし、`agentDefault` は適切な業務操作に限定します。
- **書き込みは既定で閉じる**：作成、更新、削除、状態遷移ルートには明示要件がない限り `{ runToken: [] }` を含めません。未対応ルートへのエージェント呼び出しは認証情報判定段階で `403 CREDENTIAL_NOT_ACCEPTED` になります。
- **`'x-agent-read-opt-out'` の明示**：アプリ固有の `GET` ルート（`hide: true` の非公開 `GET` を含む）を意図的にエージェントへ閉じるときは、そのルートの `describeRoute()` に空でない `'x-agent-read-opt-out': '<理由>'` を明記します。`pnpm nocobase openapi check` が全アプリ `GET` ルートの宣言を検査します。

## ロール、ページアクセス、安全な割り当てを設定する

### 操作、パラメーター付きフィルター、レコード範囲を割り当てる

初回初期化では編集可能な 2 つのロール（**Sales representative** と **Read-only sales**）が作成されますが、一般ユーザーには自動割り当てされません。管理者が **システム設定 → 権限管理 → ロールと権限** で編集し、**ユーザー管理** で明示的に割り当てます（API では `PUT /api/users/:userId/roleScopes/app` または `UsersClient.replaceRoleScope()`）。業務権限セットを `authenticated:*` やプラットフォームの `member` ロールに既定付与してはいけません。デモアカウントは本番シードではなくオプトインの `sampleDataToken` 登録に分離します。

`definePermissionSet()` でパラメーター付き `customFilter` をシードするときは `.root` ノードを渡します。

```ts
import { actionAccess, selection } from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { buildFilter } from '@nocobase/repository-input';

const north = selection.recordAccess('customFilter', {
  filter: buildFilter((f) => f.string('region').eq('north')).root,
});

const regionalReader = definePermissionSet('north-reader')
  .title('Northern region reader')
  .grant(actionAccess('orders', 'view'), { scope: north })
  .build();
```

Customer Access のシードでは、`definePermissionSet()` で複合リソースの範囲を指定しています。

```ts
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { selection } from '@nocobase/authorization/core';

const role = definePermissionSet('customer-reader')
  .title(title('reader'))
  .grant(accessResource.reference().grant({
    viewCustomers: { customers: selection.recordAccess('customerAccess.owned') },
  }))
  .build();
```

シードは初回のみ実行され、再起動時に管理者の変更を上書きしません。出典：[ロールのシード][roles]。

![ロールエディターでは、業務操作とそのレコードの範囲を別々に設定します](https://static-docs.nocobase.com/v3/core/developing-apps/authentication-and-permissions/permissions.png)

### ページアクセスとエンドポイントアクセスを分ける

`client/routes.ts` ではモジュールごとに 1 つのページ認可（`pageAccess(...)` または `{ resource: { type: 'page', id }, action: 'access' }`）を宣言し、子ルートへ継承させます。全メンバー向けや公開ページには `'skip'` を使い、`'unrestricted'` は特権診断ページに限定します。

```ts
{
  name: 'accessCustomers',
  path: '/customers',
  auth: 'required',
  authz: { resource: { type: 'page', id: 'customerAccess.customers' }, action: 'access' },
  componentLoader: () => import('./pages/access/list.js'),
}
```

ボタンは `useCan()` で業務操作を確認し、判定中や失敗時は利用不可にします。

```tsx
import { useCan } from '@nocobase/app-plugin-authorization/client';

const { can } = useCan({
  resource: { type: 'composite', id: 'customerAccess' },
  action: 'createCustomer',
});
```

ページ権限だけでは API は `403` のまま、操作権限だけではページを開けません。出典：[ページの登録][client-routes]、[一覧の操作][list]。詳細は [ページ、ルート、ナビゲーション](../client/pages-routes-and-navigation.md) を参照してください。

## 静的チェックと一般ユーザーで検証する

### `authorization check` と割り当て安全性テストを実行する

リソース定義、ルートガード、ロールシードを変更したら、静的チェックと安全性テストを実行します。

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts
```

`pnpm nocobase authorization check` はリソース登録、ガード、ラベル、ポリシー結び付けを検証します。`authorization-assignment-safety.test.ts` は分離データベース上で実アプリを起動し、業務権限が `authenticated:*` や `member` に漏れていないことを確認します。

### 一般アカウントで範囲、フィールド、キー、取り消しをテストする

静的チェックだけでは実行時の有効権限を証明できません。一般アカウント（Alice を Sales representative、Bob を Read-only sales）で次を検証します。

| 操作 | 期待される結果 |
| --- | --- |
| 匿名での顧客 API リクエスト | `401` |
| 業務ロールなし、またはページ権限のみ | 顧客 API が `403` を返す |
| 閲覧専用ユーザーの一覧取得 | 自分のレコードと一致する件数のみ |
| 閲覧専用ユーザーによる作成、編集、割り当て変更 | `403` |
| 営業ユーザーによる他ユーザー顧客の読み取りや編集 | 存在しないレコードと同じ `404` |
| エージェントによる非 `runToken` 書き込み呼び出し | `403 CREDENTIAL_NOT_ACCEPTED` |
| API キーやエージェントによる `humanOnly` 呼び出し | 拒否（`403`） |

さらに、`internalNote` がレスポンスに含まれないこと、`ownerId` や `internalNote` の送信が失敗して保存値が変わらないこと、`assignCustomer` の片側の範囲を空にすると変更が拒否されること、権限取り消し後に旧セッションでも冪等リプレイでも即座に拒否されることを確認します。[テストと品質チェック](../engineering/testing-and-checks.md) も参照してください。

## サンプルのソースとセットアップ

[完全な Customer Access アプリ][source] には権限宣言、ルート、UI ワークスペース設定、ロールシード、[エンドポイントテスト][tests]、[ブラウザーテスト][browser-tests] が含まれます（詳細は [README][readme] を参照）。

```bash
git clone https://github.com/nocobase/docs-examples-v3.git
cd docs-examples-v3
git checkout 5c9b1dcae021f4e4ae94416e783e3e84a71a1781
cd apps/customer-access
npm pkg set packageManager=pnpm@11.11.0
pnpm install --frozen-lockfile
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

管理者が Users で一般ユーザーを作成してロールを割り当てたら、サンプルレコードを追加します。

```bash
pnpm nocobase app sample-customers --email alice@example.test --dry-run
pnpm nocobase app sample-customers --email alice@example.test
```

[source]: https://github.com/nocobase/docs-examples-v3/tree/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access
[routes]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/routes/customer-access.ts
[auth-config]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/config/auth.ts
[permissions]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/access/permissions.ts
[authorize]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/access/authorize.ts
[provider]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/providers/customer-access.ts
[service]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/server/providers/customer-access-service.ts
[workspace]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/client/pages/settings/permission-workspace.ts
[client-routes]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/client/routes.ts
[assignment]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/client/pages/access/assignment.tsx
[customer-form]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/client/pages/access/customer-form.tsx
[roles]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/database/main/seeds/202610310001_customer_access_roles.ts
[list]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/client/pages/access/list.tsx
[tests]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/tests/server/customer-access.test.ts
[browser-tests]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/tests/playwright/customer-access.test.ts
[readme]: https://github.com/nocobase/docs-examples-v3/blob/5c9b1dcae021f4e4ae94416e783e3e84a71a1781/apps/customer-access/README.md
