---
title: 認可
metaDescription: "NocoBase 3 サーバー側で @nocobase/app-plugin-authorization を用いてリソースと操作の統一権限を宣言し、単一および複数テーブルの Repository ポリシー適用、4 層データルールの設定、API キーと Agent のアクセス制御、ロール、認可主体、静的チェックを拡張する方法を解説します。"
---

NocoBase 3 は「ページに入れるか」と「API を呼び出してどの行やフィールドを操作できるか」を統一された認可モデルに分離しています。権限判定は基盤の `@nocobase/authorization` と `@nocobase/app-plugin-authorization` が担い、行レベルのデータルールは既定でプリインストールされている 3 つのデータルールプラグインが協調して適用します。

> [!TIP]
> 管理画面からロール、権限セット、データルールを管理する手順は [ロールと権限](../../../manual/foundation/roles-and-permissions.md) を参照してください。サーバー側の本人確認と 4 段階ログインガードは [認証](authentication.md) を、フロントエンドのページルートガードと `useCan()` によるボタン表示制御は [認証と認可](../client/auth.md) をご覧ください。

## コアモデルと設定の構成

### ページ権限、操作権限、4 種類の呼び出し主体

認可は `@nocobase/authorization/core` の 2 種類の識別子を中心に構成されます。

- **ページ権限（`pageAccess('<key>')`）**：メニューの表示制御とフロントエンドルートの入場（`page:<key>/access`）のみを制御し、**バックエンドのデータ API 権限は一切付与しません**。
- **操作権限（`actionAccess('<resource>', '<action>')`）**：サーバー側の業務操作、読み書き対象のデータテーブル、操作可能なフィールドホワイトリスト、行レベルのデータ範囲を制御します。

1 つの操作宣言は 3 つの軸で解釈されます。所属領域（`surface`：`app`、`settings`、またはポータル `portalSurface(id)`）、データテーブルへの紐付け（`collection` / `collections`）、リスク段階（`risk`：`normal`、`sensitive`、`high`）です。4 種類の呼び出し主体における最終的な実効権限は次のとおりです。

| 主体種別 | 権限計算ルール | 重要な境界 |
| --- | --- | --- |
| **自然人のログインセッション** | 所属する全ロールの権限セットと 4 層データルールの合成 | 保護された `root` ロールを保持する場合は 4 層データルールをバイパスします（`surface.beforeAuthorize` による検査は引き続き適用） |
| **個人スコープ付き API キー** | 本人の現在権限 ∩ キーで選択された操作とオブジェクト範囲 | `auth.required({ scopedKeys: true })` を明示的に有効化した API のみ呼び出せます |
| **システム API キー（サービスアカウント）** | システムキーに紐付けられた権限セット | `allRecords` または明示的な `records` オブジェクト一覧範囲のみサポートし、「自分が担当」といった個人依存範囲は持ちません |
| **アプリ内 Agent（`runToken`）** | 既定の呼び出し元追従（`caller_business`）またはカスタム（`custom`）モード | 呼び出し元追従モードでは `settings` 領域以外の `normal` と **`sensitive`** 操作が既定で含まれ、`surface === 'settings'`、`risk === 'high'`、`humanOnly` のみが除外されます。`custom` モードは明示選択と `agentDefault` で決まります |

### server/config/authorization.ts でのデータルールプラグイン有効化

3 つのデータルールプラグイン（`app-plugin-authz-default-access`、`app-plugin-authz-sharing-rules`、`app-plugin-authz-restriction-rules`）はデフォルトテンプレートにプリインストールされ `server/plugins.ts` に登録済みですが、**プラグインを登録しただけでは自動的に有効になりません**。`server/config/authorization.ts` の `plugins` 配列に組み込む必要があります。

```ts
// server/config/authorization.ts
import { defaultAccess } from '@nocobase/app-plugin-authz-default-access/server';
import { restrictionRules } from '@nocobase/app-plugin-authz-restriction-rules/server';
import { sharingRules } from '@nocobase/app-plugin-authz-sharing-rules/server';
import { type AuthorizationConfig } from '@nocobase/app-plugin-authorization/server';
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

const authorization: AppConfigFactory<AuthorizationConfig> = defineAppConfig(
  (_runtime) => ({
    permissionSets: { rootSet: 'root', defaultSet: 'member' },
    plugins: [defaultAccess(), sharingRules(), restrictionRules()],
  }),
);

export default authorization;
```

- `rootSet: 'root'` は保護された最上位管理者の権限セットを指定します（`'member'` は指定できません）。
- `defaultSet` が `'member'` の場合、システムはそれを全ユーザー共通の暗黙フォールバックにはせず、`auth.addUserInitializer` を通じて新規作成された自然人ユーザーごとに自動で `member` ロールを割り当てます（`user.kind === 'service'` のサービスアカウントはスキップされます）。

## リソース、操作、リレーション規則の宣言

### 共有権限識別子と旧権限の移行

アプリ内に副作用のない共有モジュール（`shared/access.ts` など）を作成し、ページと操作の定数をまとめてエクスポートして、フロントエンドとバックエンドのルート、ガード、Seed で共用することを推奨します。

```ts
// shared/access.ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_UPDATE = actionAccess('orders', 'update');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
export const QUOTES_SUBMIT = actionAccess('sales.quotes', 'submit');
```

過去の操作名を変更したり旧バージョンの権限を移行したりする場合は、リソース定義に `legacyAliases` を宣言し、`@nocobase/app-plugin-authorization/server` からエクスポートされる `defineAuthorizationMigrationV1` と組み合わせて保存済みロールの付与内容を移行することで、既存ロールの権限喪失を防ぎます。

### 3 段階のリソース宣言方式

サーバー側 Provider の `boot()` で `authorizationToken`（`@nocobase/app-plugin-authorization/server`）を解決し、データ紐付けの複雑さに応じて `authz.resources.define(...)` の 3 段階の宣言方式から選択します。

| 宣言方式 | バインド構文 | 適した用途と境界 |
| --- | --- | --- |
| **テーブルなし機能スイッチ** | `collection` と `collections` を省略し、`actions` のみ宣言 | 純粋なコマンド、インデックス再構築、グローバル設定スイッチ |
| **単一テーブル簡易バインド** | トップレベルに `collection: '<テーブル名>'` を記述し、操作名による自動マッピングまたは `on` で上書き | シンプルな単一テーブルリソース。既定は全フィールド（`fields: '*'`）かつネスト関連書き込み無効（`relations: false`）。操作上に `fields`、`relations`、`scopes` を直接記述することは**不可** |
| **名前付きスロットと細粒度制御** | トップレベルに `collections: { <slot>: '<テーブル名>' }` を記述し、操作に `scopes: [...]` 配列を記述 | 複数テーブル連携操作、または**単一テーブルであっても明示的な `fields` ホワイトリストや `relations` ネスト書き込みが必要な場合**。`collection` との混用は不可 |

**単一テーブル簡易バインドの例**（`view` / `read` は自動で `read` に、`create` / `delete` は同名の操作にマッピングされ、その他のドメイン動詞は既定で `update` になります。必要に応じて `on` で明示指定できます）：

```ts
// server/providers/sales-authorization.ts
import type { Application } from '@nocobase/app-server/application';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { ServiceProvider } from '@nocobase/service-provider';

const label = (key: string) => ({ key, ns: 'sales' });

export class SalesAuthorizationProvider extends ServiceProvider<Application> {
  readonly name = 'sales-authorization';

  boot(): void {
    const authz = this.app.container.resolve(authorizationToken);

    authz.resources.define({
      id: 'orders',
      title: label('authz.orders.title'),
      surface: 'app',
      usedOn: ['sales.orders'],
      collection: 'orders',
      recordAccess: ['recordsIOwn', 'allRecords', 'customFilter'],
      actions: {
        view: {
          title: label('authz.orders.view'),
          defaultFor: ['sales.orders'],
          agentDefault: true,
        },
        create: {
          title: label('authz.orders.create'),
          requires: ['view'], // 同一リソース内の操作名文字列を指定する。AccessCheck オブジェクトは不可
        },
        update: {
          title: label('authz.orders.update'),
          requires: ['view'],
        },
        approve: {
          title: label('authz.orders.approve'),
          on: 'update',
          risk: 'sensitive',
          requires: ['view'],
        },
      },
    });
  }
}
```

**名前付きスロットと細粒度フィールド・リレーション書き込みの例**（1 回の操作が複数テーブルにまたがる場合、または書き込み可能フィールドとネストリレーションを制限したい場合は、`collections`、トップレベルの `objectSlot`、操作レベルの `scopes` 配列を使用します）：

```ts
authz.resources.define({
  id: 'sales.quotes',
  title: label('authz.quotes.title'),
  surface: 'app',
  collections: {
    quote: 'quotes',
    order: 'orders',
  },
  objectSlot: 'quote', // トップレベル宣言。API キーのレコード単位制限で主レコードスロットを特定するために使用する
  actions: {
    submit: {
      title: label('authz.quotes.submit'),
      risk: 'sensitive',
      scopes: [
        { slot: 'quote', on: 'update', fields: ['status'] },
        {
          slot: 'order',
          on: 'create',
          fields: ['quoteId', 'customerId', 'amount'],
          relations: {
            items: { create: { fields: ['sku', 'quantity'] } },
          },
        },
      ],
    },
  },
});
```

`scopes` 内で `relations` のネスト書き込みを許可する際は、必要最小限の操作（`create` や `connect: { through: { fields: ['note'] } }` など）だけを開放し、リレーション検証を迂回できてしまう生の外部キーカラムを同時に `fields` へ含めないようにしてください。

### 領域、リスク段階、前提操作、命名規約

- **`requires` は実行時チェックにも関与する**：`requires` には同一リソース内の操作名文字列配列を指定します（例：`['view']`、循環依存不可）。権限付与前と実行時認可の双方で前提操作が強制検証されます。一方、`usedOn` と `defaultFor` は管理画面のグルーピングや初期チェック補助のためのヒントであり、権限は付与しません。
- **`risk` と `humanOnly`**：機密操作や高リスク操作には `risk: 'sensitive'` または `risk: 'high'` を付与します（いずれも「すべて選択」やテンプレートの既定選択には含まれず、`risk: 'high'` はさらに確認を要求し、呼び出し元追従モードの Agent からも除外されます）。`humanOnly` はページアクセス（`page:*`）専用であり、API キーや Agent が保持することはありません。
- **`agentDefault` と操作命名**：`agentDefault` はカスタムモードの Agent における既定の推奨操作を指定します。操作名は `view`、`create`、`update`、`delete`、`approve`、`export`、`manage` など明確な動詞を優先し、モジュール間で一貫性を保ってください。

## API 認可と Repository データポリシー

### ルートガードとコンテキストメソッドの境界

認証ミドルウェアの直後に `authz.guard(action)` をマウントすると（配列指定は OR、AND が必要な場合は複数ガードを順番にマウント）、パラメーター検証の前に権限のない呼び出しを遮断でき、`c.var.authz` に完全な認可コンテキストが提供されます（`guard` をマウントしないルートでは先に `authz.middleware()` をマウントしてください）。

| コンテキストメソッド | 適用シーンと戻り値 | 必ず知っておくべき境界 |
| --- | --- | --- |
| `c.var.authz.can(check)` | ある操作が可能か判定し `boolean` を返す | 条件分岐やレスポンス用フラグの組み立てに適します。行レベルデータ検証の代替にはなりません |
| `c.var.authz.require(check)` | **テーブルなし機能スイッチ専用**。拒否時は `403` を送出 | `collection` / `collections` に紐付いた操作に対して呼ぶと、判定結果が無条件の `permit` ではなく `conditional` になるため**必ず `403` を送出**します |
| `c.var.authz.policy(check)` | 単一テーブル操作（`collection`）向け。`RepositoryPolicy` を返す | 複数テーブル `collections` に対して呼ぶと `403 SINGLE_COLLECTION_REQUIRED` を送出します。`on: 'update'` / `'delete'` では `read` が同一の行範囲かつ**同一の `fields` 一覧**に自動調整されます。**`on: 'create'` は `read: false` を返します** |
| `c.var.authz.policies(check)` | 複数テーブルまたは名前付きスロット操作（`collections`）向け。`slot` ごとのポリシー辞書を返す | 各スロットは `policy()` と同じ `read` 調整ルールに従います |
| `c.var.authz.snapshot()` | 現在の呼び出し元の権限スナップショットを返す | フロントエンドのメニュー・ボタン描画用です。バックエンドの行レベル適用には使わないでください |
| `authz.for(identity)` | バックグラウンドジョブ、CLI、非 HTTP シーン向け | `authenticated:*` の自動補完や `subjects.resolveFor(principal)` の自動呼び出しを**行わない**ため、呼び出し側で `subjects` を明示指定する必要があります |

### 単一テーブルと複数テーブルのデータポリシー適用

**単一テーブルの読み取りやフィールド制限のない更新**では、`c.var.authz.policy(...)` をそのまま `repository.withPolicy(policy)` に渡せます。

```ts
// auth.required(...) と authz.guard(ORDERS_VIEW) をマウントした Hono ハンドラー内
const policy = await c.var.authz.policy(ORDERS_VIEW);
const rows = await database
  .repository('orders')
  .withPolicy(policy)
  .findMany({ limit: 20 });
```

**フィールド制限付き更新・複数テーブル状態遷移で必ず避けるべき落とし穴**：あるスロットで少数カラムのみの更新を許可している場合（例：`{ slot: 'quote', on: 'update', fields: ['status'] }`）、`c.var.authz.policies()` が生成する `policies.quote.read.fields` も `['status']` のみ（かつ `relations: false`）になります。そのまま `policies.quote` で `draft.customerId` や `draft.amount` を読み取ろうとすると、Repository は即座に **`FIELD_READ_FORBIDDEN`** を送出します。

正しい実装は、**`write.scope` に基づいてサーバー内部の状態遷移チェック専用の読み取り専用ポリシーを構築**し（決してクライアントへそのまま返却しない）、実際の書き込み時には元の操作ポリシー `policies.quote` と `policies.order` を厳格にバインドすることです。また `on: 'create'`（`read` は `false`）で `createOne()` が作成結果を読み戻す必要がある場合は、認可されたフィールド射影を明示的に合成します。

```ts
// auth.required({ scopedKeys: true }) と authz.guard(QUOTES_SUBMIT) をマウントしたハンドラー内
const policies = await c.var.authz.policies(QUOTES_SUBMIT);
const quoteWrite = policies.quote.update;
if (!quoteWrite) {
  throw new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'FORBIDDEN',
    domain: 'quotes',
    message: 'Quote submission is not allowed.',
  });
}

await database.transaction(async (tx) => {
  // 1. update の行範囲内でのみ内部状態遷移チェックに必要なフィールドを読む（呼び出し元へそのまま返さない）
  const quoteCheckRepo = tx.repository('quotes').withPolicy({
    read: {
      scope: quoteWrite === true ? true : quoteWrite.scope,
      fields: ['id', 'status', 'customerId', 'amount'],
      relations: false,
    },
    create: false,
    update: false,
    delete: false,
  });

  const draft = await quoteCheckRepo.findOne({
    filter: { id: quoteId, status: 'draft' },
  });
  if (!draft) {
    throw new ApiError({
      status: 'FAILED_PRECONDITION',
      reason: 'STATE_CONFLICT',
      domain: 'quotes',
      message: 'Quote is missing, out of scope, or not in draft state.',
    });
  }

  // 2. 書き込み操作は元のポリシーを厳格にバインドし、フィルター条件で想定状態も再検証する
  await tx
    .repository('quotes')
    .withPolicy(policies.quote)
    .updateMany({
      filter: { id: quoteId, status: 'draft' },
      values: { status: 'submitted' },
    });

  // 3. create ポリシーは既定で read: false のため、新規レコードを返す場合は制御された read 射影を明示合成する
  const orderCreatePolicy = {
    ...policies.order,
    read: { scope: true, fields: ['id', 'quoteId', 'customerId', 'amount'] },
  };
  await tx.repository('orders').withPolicy(orderCreatePolicy).createOne({
    values: {
      quoteId: String(draft.id),
      customerId: String(draft.customerId),
      amount: draft.amount,
    },
  });
});
```

### 汎用 Repository API の認可

`defineRepositoryApiRoutes()` で `POST /api/{name}/{action}` を公開する場合は、独立したサブルーター上で先に認証ミドルウェアをマウントし、次に `authz.database.authorizeRepository(...)` をマウントし、最後に生成した Repository ルーターをマウントします。

```ts
// defineApiRoutes<Application>(async (app) => { ... }) 内
const routes = new Hono<AuthEnv & AuthorizationEnv>();
routes.use('*', auth.required({ scopedKeys: true }));
routes.use(
  '*',
  authz.database.authorizeRepository({
    repository: 'orders',
    resource: ORDERS_VIEW.resource, // { type: 'resource', id: 'orders' } と等価
    actions: {
      findMany: 'view',
      findOne: 'view',
      count: 'view',
      exists: 'view',
      updateOne: 'update',
      deleteOne: 'delete',
    },
  }),
);
routes.route('/', await orderRepositoryRoutes.createRouter(app));
```

- `authorizeRepository()` は対象リソースが単一テーブル（`collection`）であり、各アクションが対応するデータベース操作を含んでいることを要求します。`actions` に含まれないエンドポイントは一律で `403 AUTHORIZATION_DENIED` を返します。
- **`createOne` に関する重要な注意**：`authorizeRepository()` は各アクションで直接 `c.var.authz.policy(...)` を呼び出します。`on: 'create'` が生成するポリシーは `read: false` である一方、`DefaultRepository.createOne()` は書き込み後に返却フィールドを読み戻す際 `read` 権限を検証するため、`createOne` を単純な `create` アクションへ直接バインドすると実行時に **`403 READ_FORBIDDEN`** が送出されます（冪等リプレイ時も `403 REPLAY_FORBIDDEN` が発生します）。複雑な作成検証や独自レスポンスを伴う作成 API は、カスタムの `POST /orders` ルートとして実装することを推奨します（[ルート](routes.md#冪等書き込みと-executeidempotentmutation) を参照）。

### 7 種類のバックエンド入口における分離境界

| バックエンド入口 | 認可とポリシー要件 |
| --- | --- |
| カスタム業務 API | `auth.required({ scopedKeys: true })` + `authz.guard(...)` + `policy()` / `policies()` |
| Repository データ API | 認証ミドルウェア + `authz.database.authorizeRepository(...)`（業務テーブルのみ公開し、システムテーブルは絶対に公開しない） |
| リアルタイム通信トピック（`@nocobase/realtime`） | トピックまたはトピック族の `authorize()` 内で購読者主体ごとに検証（[リアルタイム通信](realtime.md) を参照） |
| ファイルアップロードと非公開ダウンロード | メタデータルートと `<accessPath>/*` コンテンツルートの双方を独立して認可（[ファイルストレージ](file-storage.md) を参照） |
| アプリ CLI コマンド | サーバー側のローカル運用ツールは既定で信頼されます。ユーザーを代理実行する場合は `authz.for(identity)` を明示使用 |
| バックグラウンドジョブと定期ジョブ | HTTP セッションなし。ユーザーを代理実行する場合は `subjects` を明示して `authz.for(identity)` を呼び出す |
| Migration と Seed | スキーマと初期データの構築は制限付きデータベースコンテキストで実行され、ユーザー認可パイプラインは経由しない |

## 行レベルデータ範囲と 4 層データルール

### 4 層ルールの合成と空スコープの意味

データテーブルに紐付いた操作では、各スコープ分岐の最終的な行レベルの可視・書き込み可能範囲が次の式で計算されます。

**有効範囲 =（ロール範囲 ∪ 既定アクセス ∪ 共有ルール）∩ 制限ルール ∩ 該当キーのオブジェクト範囲**

- `root` 権限セットを保持している場合は 4 層データルールを直接バイパスします（`surface.beforeAuthorize` による制約は引き続き適用されます）。
- **`NO_RECORD_ACCESS`（`403`）と空評価スコープ（空リスト / `404`）の違い**：正方向の 3 層すべてにレコード範囲が 1 つも設定されていない場合、認可は直接 `403 NO_RECORD_ACCESS` を送出します。範囲自体は設定されているものの現在の主体に対する評価結果が空になった場合（例：どの部門にも所属していないユーザー）は認可を通過して `noRowsScope` が適用され、一覧は `[]`、`count` は `0`、ID 指定クエリは `404`（レコードの存在有無を漏らさない）を返します。

### 組み込みおよびカスタムのレコード範囲

システムには 4 種類のレコード範囲が組み込まれています。**`allRecords`**、**`recordsIOwn`**（`ownerId` ベース）、**`recordsICreated`**（`createdById` ベース）、**`customFilter`**（単一テーブルのスカラー条件）です。業務モジュールでは Provider の `boot()` で、`@nocobase/authorization/core` の `defineRecordAccess` と `@nocobase/app-plugin-authorization/server` の条件ビルダーを組み合わせてカスタム範囲を登録できます。

```ts
import { defineRecordAccess } from '@nocobase/authorization/core';
import {
  anyScope,
  condition,
} from '@nocobase/app-plugin-authorization/server';

authz.recordAccess.define(
  defineRecordAccess('sales.myTeamOrders', (access) =>
    access
      .title({ key: 'authz.scopes.myTeamOrders', ns: 'sales' })
      .personal()
      .collections('orders')
      .resolver(async ({ principal }) => {
        if (principal.type !== 'user') return false;
        const deptIds = await departmentsFor(principal.id);
        return anyScope([
          condition('ownerId', '$eq', principal.id),
          ...(deptIds.length
            ? [condition('departmentId', '$in', deptIds)]
            : []),
        ]);
      }),
  ),
);
```

- 登録後、対象リソースが明示的な `recordAccess` ホワイトリストを記述している場合は、`'sales.myTeamOrders'` もそのリソースの `recordAccess` 配列に追加する必要があります。
- `condition(field, op, value)`、`anyScope([...])`、`idsScope(ids)` を組み合わせてフィルターツリーを構築できます。
- **直接スカラー列制約（`assertDatabaseScope`）**：カスタムレコード範囲と `customFilter` は現在の Collection の**直接スカラー列**（`path.length === 1`）のみ参照でき、リレーションをまたぐパス検索や JSON 演算子は使用できません。HTTP 経由で渡される `customFilter` にはさらに最大 100 ノード、最大深さ 8 の制限があります。
- `.personal()` を付与した範囲は自然人アカウントに依存することを表し、システム API キー（サービスアカウント）にはこの範囲から行権限が付与されません。

### 既定アクセス、共有ルール、制限ルール

`server/config/authorization.ts` に組み込んだ 3 つのデータルールプラグインにはそれぞれ厳密な不変条件があり、各ルールは `{ type: 'resource', id }`（`scopeKey` を併用して単一操作分岐を指定）または `{ type: 'database.collection', id }`（`scopeKey` なしで当該テーブルの全操作分岐に適用）のいずれかを対象にできます。

| プラグイン | 合成方式 | 主な不変条件 |
| --- | --- | --- |
| `@nocobase/app-plugin-authz-default-access` | 正方向の和集合（`expand`） | 主体別なし（`bySubject: false`）、`allRecords` 許可。**1 対象につき最大 1 ルール**（重複作成は `409 DEFAULT_ACCESS_CONFLICT`） |
| `@nocobase/app-plugin-authz-sharing-rules` | 正方向の和集合（`expand`） | 主体別に適用（`bySubject: true`）、**`allRecords` 禁止**（`allowAll: false`）。HTTP 作成時は 1 つ以上の主体が必須で `SubjectType.filterShareable` による検証を通過する必要がある |
| `@nocobase/app-plugin-authz-restriction-rules` | 厳格な積集合（`restrict`） | 主体別に適用（`bySubject: true`）、`allRecords` 許可。ルール式には除外条件ではなく、**引き続きアクセスを許可する正のホワイトリスト条件**を記述する |

## API キーとアプリ内 Agent

### スコープ付きキー、オブジェクト単位の制限、テンプレート

- **ルートの開放**：スコープ付きキーや Agent からの呼び出しを許可する API は必ず `auth.required({ scopedKeys: true })` を使用し、個人セキュリティや個人設定 API には引き続き `requireSignInSession()` を重ねます。
- **オブジェクト単位の制限（`authz.credentials.objectSources.add`）**：API キーエディター上で特定レコードに範囲を絞り込めるようにするには、リソース ID ごとに `CredentialObjectSource` を登録します。その `list({ identity, search?, ids? })` は `await authz.for(identity).policy(ORDERS_VIEW)` で発行者に見える候補を絞り込み、最小限の `{ id, title, description? }` 配列を返します（**ページネーション引数はなく `total` も返しません**）。複数テーブルリソースではトップレベルに `objectSlot` を宣言する必要があり、未宣言のままオブジェクト制限を有効にすると既定拒否（fail-closed）になります。
- **権限テンプレート（`authz.credentials.templates.add`）**：よくある連携シーン向けに読み取り専用や操作限定テンプレートをあらかじめ登録し、管理者のキー作成手順を簡略化できます。

### アプリ内 Agent の受け入れと OpenAPI 宣言

業務向けの読み取り専用 `GET` API では、`auth.required({ scopedKeys: true })`、`authz.guard(...)`、`security: credentialRouteSecurity`、`...cliRoute({ action })` を組み合わせて指定し（完全なルート例は [認証](authentication.md) と [ルート](routes.md) を参照）、`pnpm nocobase openapi check` に合格しつつ実行時に Agent の `runToken` を正しく受け入れられるようにします。

- Agent に開放しないアプリ独自の `GET` API（`hide: true` を含む）では、必ず `describeRoute()` 内に空でない `'x-agent-read-opt-out': '<理由>'` を宣言します。
- 書き込み API は既定で `runToken` を受け入れません。高リスクの書き込み操作をどうしても Agent へ開放する必要がある場合は、リソース操作に `risk: 'high'` を付け、Agent の権限設定で明示的に選択します。
- Agent の実効権限は「現在の対話ユーザー権限 ∩ 呼び出しキー範囲（該当する場合）∩ Agent 許可リスト」です。行レベルポリシーはセッションごとに現在の主体で再計算し、ユーザー間でキャッシュしないでください。

## ロール初期化と高度な拡張

### ロール定義、リビジョンによる競合制御、保護ロール

`@nocobase/authorization/permission-sets` の `definePermissionSet()` を使用し、初期化 Seed 内でロールが存在しない場合のみ既定ロールを登録します（再起動時に管理画面からの編集を上書きしません）。

```ts
import {
  actionAccess,
  pageAccess,
  selection,
} from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { buildFilter } from '@nocobase/repository-input';

const northOnly = selection.recordAccess('customFilter', {
  filter: buildFilter((f) => f.string('branch').eq('north')).root,
});

const northManager = definePermissionSet('north-sales-manager')
  .title('North sales manager')
  .grant(pageAccess('sales.orders'))
  .grant(actionAccess('orders', 'view'), { scope: northOnly })
  .grant(actionAccess('orders', 'approve'), { scope: northOnly })
  .build();
```

複数の `scopes` スロットを持つリソース（`sales.quotes` の `submit` など）では、単一スロット用の省略記法 `{ scope }` で複数の独立範囲を表現できないため、完全な付与オブジェクト `{ resource: { type: 'resource', id: 'sales.quotes' }, actions: [{ action: 'submit', policy: { type: 'composite', scopes: { quote: 'recordsIOwn', order: northOnly } } }] }` を渡します。

実行時にロールと割り当てを維持するための安全規約は次のとおりです。

- **全ユーザー向け既定権限を緩めない**：業務権限を `authenticated:*` に付与したり既定の `member` ロールへ詰め込んだりせず、ユーザー管理画面または `authz.permissionSets.assign(...)` / `replaceSubjectAssignments(...)` で明示的に割り当てます。
- **楽観的ロックによるリビジョン番号制御**：サービス層の `permissionSets.update(key, fullInput, expectedRevision)` は完全定義を受け取り、HTTP の `PATCH /api/authorization/permissionSets/:key` は部分フィールド更新に対応します（`grants` を渡すと全体が置換されます）。いずれも `expectedRevision` を必須とし、競合時は `409 PERMISSION_SET_CONFLICT` を返します。
- **保護ロールとトランザクション連動**：`root` などの重要ロールは `authz.permissionSets.protect(...)` で保護されます（最低 1 名の有効管理者を保証）。アカウントの無効化や削除時は、同一トランザクション内で `authz.permissionSets.withTransaction(tx)` を介して `assertSubjectRemovable(subject)` と `notifyAssignmentsChanged(subject)` を呼び出してください。

### カスタム認可主体とカスタム領域

- **カスタム認可主体（チーム / 部門）**：Provider の `boot()` で `authz.subjects.add('org.team', { resolveFor, filterActive, filterShareable, administration })` を呼び出し、`shutdown()` で返された登録解除関数を実行します（`filterActive(ids, tx?)` は任意のトランザクション接続を受け取り、メンバー関係の変更後は同一トランザクション内で `notifyAssignmentsChanged` を呼び出します）。
- **カスタム領域（`surface`）**：独立したサブシステムやポータルでは、リソースを宣言する前に `authz.surfaces.register({ id, agentDefaultVisible, beforeAuthorize })` を呼び出します。`beforeAuthorize` は **`root` を含む** `authorize`、`can`、`policy`、`policies`、`snapshot` の全パイプラインを一律にインターセプトし、コールバック内で同一領域へ再入すると `Circular surface check` を送出します。

## 静的チェックと権限診断

権限宣言、ルートガード、ロール Seed を変更した後は、組み込みの静的チェックとデフォルトテンプレート同梱のセキュリティベースラインテストを実行します。

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts tests/server/authorization-rule-audit.test.ts
```

- **静的チェック**：`authorization check` はページルート、リソース宣言、多言語ラベル、ガード紐付けを走査し、`openapi check` は `runToken` と `cliRoute` の整合性を検証します。
- **開発モードでの厳格起動チェック**：`NODE_ENV !== 'production'` の環境では、保存済みの不正な権限付与やワークスペース配置ミスがあると `AuthorizationProvider.start()` が即座に例外を送出して起動を中断します（本番環境では警告ログを出力）。
- **権限診断 API**：管理者は `/api/authorization/inspector/*` を通じて、特定の主体・操作・レコードに対する実際の判定根拠と適用ルールを調査できます。

## 関連ドキュメント

- [認証](authentication.md)：4 段階のルート認証ガード、宣言的認証器、API キー、ユーザー管理
- [ルート](routes.md)：カスタム API、Repository ルートのマウント、冪等書き込み操作
- [認証と認可](../client/auth.md)：フロントエンドのセッション Hook、`pageAccess` / `actionAccess` ルートガード、`useCan()`
- [ロールと権限](../../../manual/foundation/roles-and-permissions.md)：管理者が管理画面でロールとデータルールを管理するための操作ガイド
- [サービストークン一覧](../../reference/service-tokens.md)：コアおよびプラグインサービストークンのインポートパス早見表
- [テスト](../testing.md)：分離テスト環境とアプリセキュリティテストの構成方法
