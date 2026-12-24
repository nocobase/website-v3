---
title: 認可
metaDescription: NocoBase 3 の統一認可アーキテクチャを解説します。ページ権限と操作権限の 2 軸モデル、authz.resources.define の 3 段階登録、authz.guard と RepositoryPolicy、4 層データルール、API キー・Agent とリスク区分、検証まで網羅します。
---

NocoBase 3 の認可はコアパッケージ `@nocobase/authorization` と標準プラグイン `@nocobase/app-plugin-authorization` で構成されます。フロントエンドは**ページ権限**でメニューと URL 遷移を制御し、サーバーは**操作権限**で API・UI ボタン・行／フィールドレベルのデータアクセスを一貫して制御します。ログイン認証とユーザー管理は[認証](authentication.md)を参照してください。

## コアモデルと主体ごとの境界

### ページ権限と操作権限

プラットフォーム全体は、同型パッケージ `@nocobase/authorization/core` のヘルパーで生成する 2 つの概念に集約されます。

- **ページ権限（`pageAccess(pageId)`）**：`{ resource: { type: 'page', id }, action: 'access' }` を生成し、**ブラウザ上の人**がメニューを見て画面 URL を開けるかを制御します。ページ権限は本質的に `humanOnly` であり、API キーやアプリ内 Agent が保持・検証することはありません。
- **操作権限（`actionAccess(resourceId, action)`）**：`{ resource: { type: 'resource', id }, action }` を生成し、業務操作・システム設定・拡張領域の操作を単一の仕組みで統一管理します（旧来の `settings` や `composite` のような分断型は使いません）。

すべてのバックエンドリソースは `authz.resources.define(...)` に 1 度登録し、次の 3 つの直交属性で違いを表します。

1. **所属領域（`surface`）**：省略時は `'app'`（メインアプリの業務操作）。システム設定は `'settings'`、独立コンテナプラグインは `authz.surfaces.register(...)` で登録した独自領域（マルチポータルの `portalSurface(portalId)` など）を指定します。
2. **データ紐づけ（`collection` / `collections`）**：未指定なら純粋なオン／オフ操作、単一テーブル指定なら行レベル範囲を自動有効化、複数テーブルのスロット指定ならクロスコレクションやフィールド／リレーション単位の制御を行います。
3. **リスク区分（`risk`）**：`'sensitive'` と `'high'` で影響の大きい操作を明示し、エディタの自動選択除外、確認ダイアログ、Agent への継承可否を制御します。

### 呼び出し主体ごとの権限交差

操作カタログは 1 つだけで、主体ごとの実効権限は交差で絞り込まれます。

| 主体 | ページ権限（`page`） | `risk: 'sensitive'` | `risk: 'high'` | その他の操作権限 | 行レベルデータ範囲 |
| --- | --- | --- | --- | --- | --- |
| **人（ロール）** | 設定可 | 設定可（全選択・テンプレート除外） | 設定可（要確認） | 設定可 | 4 層データルール |
| **個人 API キー** | 保持不可 | 本人と同一なら継承／カスタムは明示選択可 | 本人と同一なら継承／カスタムは確認付きで選択可 | 所有者ロールとの交差 | 所有者の範囲を継承し、レコード指定でさらに絞り込み可 |
| **システム API キー** | 保持不可 | 明示選択可（個人依存スコープは不可） | 確認付きで明示選択可 | 明示的に付与された集合 | サービス主体として評価し、レコード指定で絞り込み可 |
| **アプリ内 Agent** | 保持不可 | 明示選択で利用可 | 本人追従時は除外／明示付与で利用可 | 対話中の人 ∩ Agent 許可集合（∩ 呼び出しキー） | 対話中の人の行範囲を動的に継承 |

> [!NOTE]
> ブラウザのデバイス認証（`/device`）でサインインした CLI は本人のセッションを持つため「人」として評価されます。外部ツールが API キーで呼び出す場合は API キーのルールが適用されます。

## リソースと業務操作の宣言

### 共有権限識別子

副作用のない共有モジュール `shared/access.ts` にページと操作の定数をまとめ、`client/`、`server/`、`database/seeds/` から共通参照します。

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_EDIT = actionAccess('orders', 'edit');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
```

ID は URL・翻訳ラベル・コンポーネント名から独立させて安定維持します。永続化済み ID を改名する場合は既存付与データのマイグレーションが必要です。

### 3 段階のリソース登録

サーバーの `ServiceProvider.boot()` で `authorizationToken` を解決し、要件に応じて 3 段階のいずれかで `authz.resources.define(...)` を呼び出します（同一リソース内で `collection` と `collections` / `scopes` は混在させません）。

**1. テーブルなしのスイッチ操作**：設定変更やインデックス再構築など、行範囲を持たない操作向けです。

```ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';

const authz = this.app.container.resolve(authorizationToken);
const label = (key: string) => ({ key, ns: 'my-app' });

authz.resources.define({
  id: 'search.index',
  surface: 'settings',
  title: label('search.title'),
  usedOn: ['settings.search'],
  actions: {
    read: { title: label('search.read'), defaultFor: ['settings.search'] },
    rebuild: { title: label('search.rebuild'), requires: ['read'], risk: 'sensitive' },
  },
});
```

**2. 単一テーブル自動紐づけ（業務の約 8 割）**：`collection` を指定するだけでデータベース登録と行レベル範囲が有効になります。標準のマッピングは `view` / `read` → `read`、`create` → `create`、`delete` → `delete`、`edit` および独自ドメイン動詞 → `update` です（必要時は `on` で上書きします）。

```ts
authz.resources.define({
  id: 'orders',
  title: label('orders.title'),
  usedOn: ['sales.orders'],
  collection: 'orders',
  recordAccess: ['recordsIOwn', 'allRecords', 'customFilter'],
  actions: {
    view: { title: label('orders.view'), defaultFor: ['sales.orders'], agentDefault: true },
    create: { title: label('orders.create'), requires: ['view'] },
    edit: { title: label('orders.edit'), requires: ['view'] },
    approve: {
      title: label('orders.approve'),
      requires: ['view'],
      on: 'update',
      risk: 'sensitive',
    },
  },
});
```

**3. 複数テーブルの名前付きスロット（クロスコレクション／フィールド・リレーション制御）**：`collections` でスロット名を定義し、各操作の `scopes` で `slot`、`on`、`fields`、`relations` を明示します。API キーのレコード単位制限を使う場合は主スロットを `objectSlot` に指定します。

```ts
authz.resources.define({
  id: 'sales.quotes',
  title: label('quotes.title'),
  usedOn: ['sales.quotes'],
  collections: { quote: 'quotes', project: 'projects' },
  objectSlot: 'quote',
  actions: {
    submit: {
      title: label('quotes.submit'),
      scopes: [
        { slot: 'quote', on: 'update', fields: ['status'] },
        { slot: 'project', on: 'read', fields: ['id', 'region'] },
      ],
    },
  },
});
```

### 所属領域・関連ページ・リスク区分

- **`surface`**：省略時は `'app'`、管理機能は `'settings'`、拡張コンテナは `portalSurface(id)` などの登録済み領域を使います。
- **`usedOn`**：エディタ上でカードを該当ページに紐づけ、ページ有効化時の閲覧操作未付与チェックに利用します（自動付与は行いません）。表示上のグループ化だけが目的の場合は `{ page: 'settings.apiKeys', linkPage: false }` を使います。
- **`requires` と `defaultFor`**：`requires` は同一リソース内の前提操作（非循環）、`defaultFor` はロール画面でページを有効化した際に合わせて提案する閲覧操作を示します。
- **`risk` と `humanOnly`**：`humanOnly` はページ権限（`page:*`）専用です。危険・機密な操作には `risk: 'sensitive'` または `risk: 'high'` を使い、一括選択やテンプレートから除外しつつ、必要な API キーや Agent へ名前指定で付与できるようにします。
- **`agentDefault`**：アプリ内 Agent が既定で継承してよい通常の業務操作にのみ `true` を設定します。

### 標準アクション命名規約

- **ページ入口（`page`）**：常に `access`。
- **一覧・テーブル型リソース**（業務モジュール、ポータル、`users` や `authorization.roles` など一覧型システム設定）：`view`、`create`、`edit`、`delete` とキャメルケースのドメイン動詞（`approve`、`assignRole`、`resetPassword` など）。
- **単一設定・スイッチ型システム設定**：`read`、`manage` と必要な独立運用動詞（`export`、`rebuild`、`install` など）。

## ルートでの認可とデータポリシー

### ガードとコンテキストメソッド

Hono ルートでは認証ミドルウェアの直後、かつ **`describeRoute()` と `apiValidator()` より前**に `authz.guard(check)` を配置し、権限不足のリクエストを入力検証前に `403` で拒否します。

- 単一チェック：`authz.guard(ORDERS_VIEW)`
- 配列指定は **OR**（いずれか一致で通過）：`authz.guard([ORDERS_VIEW, ORDERS_APPROVE])`。**AND** が必要な場合はガードを続けて配置します。
- `authz.guard()` を使わないハンドラでは、認証の後に `authz.middleware()` を入れてから `c.var.authz` を参照します。

ハンドラ内では `const ctx = c.var.authz`（バックグラウンドジョブでは `authz.for(identity)`）を使用します。

| メソッド | 用途 |
| --- | --- |
| `ctx.can(check)` | 機能単位の可否（真偽値）。単一レコードのアクセス可否判定には使わない |
| `ctx.require(check)` | テーブルなし操作の強制検証。拒否時は `AuthorizationDeniedError`（`403`）を送出 |
| `ctx.policy(check)` | 単一テーブル用 `RepositoryPolicy` を生成（更新系では `read` 範囲も自動で揃え、キーのレコード制限も統合） |
| `ctx.policies(check)` | スロット名キーの `{ [slot]: RepositoryPolicy }` を返す（複数テーブル向け） |
| `ctx.snapshot()` | ブラウザ向け権限スナップショット。サーバー側の行ポリシーとして実行してはならない |

### 単一テーブル・複数テーブルへのポリシー適用

認可レイヤーは `RepositoryPolicy` のみを返し、業務コードが `db.repository()` またはトランザクション内の `tx.repository()` へ `.withPolicy(policy)` で適用します。ポリシーをリクエスト間でキャッシュしたり、拒否を握りつぶして未制限の Repository へフォールバックしたりしてはいけません。

単一テーブルの更新例（一覧取得では `findMany()` と `count()` の両方に同じポリシーを適用します）。

```ts
router.use('/orders', auth.required({ scopedKeys: true }));
router.use('/orders/*', auth.required({ scopedKeys: true }));

router.post(
  '/orders/:id/approve',
  authz.guard(ORDERS_APPROVE),
  describeRoute({ /* ... */ }),
  apiValidator('json', ApproveBody),
  async (c) => {
    const policy = await c.var.authz.policy(ORDERS_APPROVE);
    const orderId = c.req.param('id');

    const record = await db.transaction(async (tx) => {
      const orders = tx.repository<OrderRow>('orders').withPolicy(policy);
      const current = await orders.findOne({ filter: { id: orderId } });
      if (!current) {
        throw new ApiError({ status: 'NOT_FOUND', reason: 'ORDER_NOT_FOUND', message: 'Order not found.' });
      }
      const { record: updated } = await orders.updateOne({
        filter: { id: orderId, status: 'pending' },
        values: { status: 'approved' },
      });
      return updated;
    });

    return c.json({ data: record });
  },
);
```

複数テーブルの操作は `c.var.authz.policies(check)` をスロット名で分割代入し、同一トランザクション内の各 Repository へ個別に適用します。

```ts
const { quote, project } = await c.var.authz.policies(QUOTES_SUBMIT);
await db.transaction(async (tx) => {
  const quotes = tx.repository<QuoteRow>('quotes').withPolicy(quote);
  const projects = tx.repository<ProjectRow>('projects').withPolicy(project);
  const draft = await quotes.findOne({ filter: { id: quoteId, status: 'draft' } });
  if (!draft) throw quoteNotFound();
  const parent = await projects.findOne({ filter: { id: draft.projectId } });
  if (!parent) throw projectNotFound();
  await quotes.updateOne({ filter: { id: draft.id, status: 'draft' }, values: { status: 'submitted' } });
});
```

トランザクションから取得する Repository には毎回 `.withPolicy(...)` を付け直します。範囲外レコードと存在しないレコードは同じ `404` として返し、べき等リプレイ時にも必ず最新の権限で再検証します。

### 汎用 Repository ルートの保護

`defineRepositoryApiRoutes` で単一テーブルの標準 CRUD を公開する場合は、認証後に `authz.database.authorizeRepository(...)` を配置し、ルート自体の静的ポリシーも維持します。

```ts
routes.use('*', auth.required({ scopedKeys: true }));
routes.use(
  '*',
  authz.database.authorizeRepository({
    repository: 'orders',
    resource: ORDERS_VIEW.resource,
    actions: {
      findMany: 'view',
      findOne: 'view',
      count: 'view',
      createOne: 'create',
    },
  }),
);
routes.route('/', await orderRoutes.createRouter(app));
```

システムテーブルやセキュリティ関連テーブルは汎用 Repository CRUD へ公開しないでください。

### 7 種類のバックエンド入口の分離境界

バックエンド API は `type: 'page'` を一切検証せず、**システム設定管理 API（`surface: 'settings'`）と業務 API（`surface: 'app'` やポータル）は HTTP パス・スキーマ・権限識別子を共有しません**（内部サービスのみ再利用します）。

| 入口の種類 | 認証要件 | 認可の適用方法 |
| --- | --- | --- |
| **公開 / Webhook** | セッション不要 | 署名またはワンタイムトークンを検証し、暗黙のユーザー状態を読まない |
| **個人セルフサービス（`/api/me/*`）** | `auth.required()`（高機密なアカウント操作は `requireSignInSession()`） | ログインユーザー ID で厳密に分離し、ポリシー対象操作は操作権限も検証 |
| **システム設定管理 API** | 自動化を許す場合 `auth.required({ scopedKeys: true })` | 専用の `surface: 'settings'` リソース + `authz.guard(...)` + `risk` 区分 |
| **業務操作 API** | `auth.required({ scopedKeys: true })` | `authz.guard(...)` + `ctx.policy()` / `ctx.policies()` を Repository に適用 |
| **汎用テーブル CRUD** | `auth.required({ scopedKeys: true })` | `authz.database.authorizeRepository(...)` |
| **マルチポータル業務 API** | ポータルディスパッチャで共通認証 | インストール・有効状態・ポータル総スイッチ + `portalSurface(id)` の操作とポリシー（[権限と分離](../../portal/permissions-and-isolation.md)） |
| **バックグラウンドジョブ / キュー** | HTTP セッションなし | システム保守は直接実行、ユーザー代理処理は `authz.for(identity)` でポリシー解決 |

## 行レベルデータ範囲とデータルール

### 4 層ルールの合成式

テーブル紐づけ操作が付与されている場合、実効的なアクセス対象行は次の式で決まります。

```text
実効対象行 = (デフォルトアクセス ∪ ロール範囲 ∪ 共有ルール) ∩ 制限ルール ∩ キーのレコード制限
```

- デフォルトアクセス・ロール範囲・共有ルールは**和集合**で広がるため、広いデフォルトアクセス（`allRecords` など）を個別ロールの狭い範囲で打ち消すことはできません。
- 制限ルールと API キーのレコード制限は**積集合**で絞り込みます。
- 正の範囲が 1 つもない場合は全件フォールバックせず拒否（`NO_RECORD_ACCESS`）または 0 件になり、データルール単体で未付与の操作権限を補うこともありません。

### 組み込みスコープとカスタム範囲

組み込みスコープには `allRecords`、`recordsIOwn`（既定は `ownerId`）、`recordsICreated`（既定は `createdById`）、`customFilter` があります。

部署や親レコード所属に基づくカスタム条件は、`Provider.boot()` で `defineRecordAccess` により登録します。ログインユーザーに依存するリゾルバには**必ず `.personal()` を付け**、個人を持たないシステム API キーが正の行範囲を得ないようにします。

```ts
import { defineRecordAccess } from '@nocobase/authorization/core';
import { condition } from '@nocobase/app-plugin-authorization/server';

authz.recordAccess.define(
  defineRecordAccess('sales.myDepartment', (access) =>
    access
      .title({ key: 'scopes.myDepartment', ns: 'my-app' })
      .personal()
      .collections('orders')
      .resolver(async ({ principal }) => {
        if (principal.type !== 'user') return false;
        const deptIds = await departmentsFor(principal.id);
        return deptIds.length ? condition('departmentId', '$in', deptIds) : false;
      }),
  ),
);
```

本人担当と自部署の和集合を作る場合は `@nocobase/app-plugin-authorization/server` の `anyScope([condition('ownerId', '$eq', principal.id), condition('departmentId', '$in', deptIds)])` を使用します。

### オプションのデータルールプラグイン

デフォルトアクセス・共有ルール・制限ルールは別プラグインで提供されるため、利用前に登録とマイグレーションを確認してください。

- `@nocobase/app-plugin-authz-default-access`：操作保持者向けの基準アクセス範囲。
- `@nocobase/app-plugin-authz-sharing-rules`：特定のユーザー・チーム・部署への追加共有。
- `@nocobase/app-plugin-authz-restriction-rules`：機密レコード除外などの強制的な積集合制限。

## API キーとアプリ内 Agent

### スコープ付きキーとレコード単位の絞り込み

- **ルートでの許可**：スコープ付き API キーや Agent の実行トークンを受け入れるルートには `auth.required({ scopedKeys: true })` を明示します。ブラウザ認証手順や個人セキュリティ設定は `@nocobase/app-plugin-api-keys/server` の `requireSignInSession()` を使用します。
- **レコード選択制限**：API キー画面で対象レコードを絞り込めるようにする場合は、`authz.credentials.objectSources.add(...)` を登録し、`await authz.for(identity).policy(ORDERS_VIEW)` で発行者自身の可視範囲に絞った最小の ID とラベルのみを返します。複数テーブルのリソースでは `objectSlot` の宣言が必須です。

### アプリ内 Agent の許可と読み取りオプトアウト

業務一覧・詳細の `GET` ルートは、`describeRoute()` の `security` に `{ runToken: [] }` を追加し、既存の `{ cookieAuth: [] }` と `{ apiKeyAuth: [] }` も併記してアプリ内 Agent の読み取りを許可します。

```ts
router.get(
  '/orders',
  authz.guard(ORDERS_VIEW),
  describeRoute({
    tags: ['Orders'],
    operationId: 'listOrders',
    summary: 'List orders',
    security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
    responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
  }),
  listOrders,
);
```

- 意図的に Agent へ公開しないアプリ固有の `GET` ルート（`hide: true` を含む）は、`describeRoute()` に空でない `'x-agent-read-opt-out': '<理由>'` を記述します（`pnpm nocobase openapi check` が検査します）。
- 書き込みルートは既定で `{ runToken: [] }` を含めません。リスクの高い操作を Agent に許可する場合は `risk: 'high'` を宣言し、Agent 設定で明示的に選択します。

## ロール初期化と高度な拡張

### ロール定義と安全な割り当て

初期ロールは `@nocobase/authorization/permission-sets` の `definePermissionSet()` で定義し、`database/main/seeds/` で未作成時のみ挿入して管理者の画面変更を保持します。

```ts
import { actionAccess, pageAccess, selection } from '@nocobase/authorization/core';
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

運用上の重要な制約は次のとおりです。

- **全ユーザーへの暗黙付与を禁止**：業務ロールを `authenticated:*` に割り当てたり、標準 `member` ロールへ業務操作を追加したりしないでください。ユーザー管理または `authz.permissionSets.assign(...)` で明示的に割り当てます。
- **リビジョン付き更新**：`authz.permissionSets.update(key, input, expectedRevision)` や `PATCH /api/authorization/permissionSets/:key` では `expectedRevision` を渡し、`409 PERMISSION_SET_CONFLICT` 時は再読み込みしてマージします。
- **保護ロールとトランザクション連携**：`root` などの組み込みロールは `authz.permissionSets.protect(...)` で保護されます。ユーザー無効化や削除時は同一トランザクション内で `authz.permissionSets.withTransaction(tx)` を使い、`assertSubjectRemovable(subject)` と `notifyAssignmentsChanged(subject)` を実行します。

### 認可主体とカスタム領域の拡張

- **カスタム認可主体（チーム／部署）**：`Provider.boot()` で `authz.subjects.add('org.team', { resolveFor, filterActive, administration })` を登録し、終了時に返却された解除関数を呼び出します。所属変更時はトランザクション内で `notifyAssignmentsChanged({ type: 'user', id })` を呼んでクライアントキャッシュを更新します。
- **カスタム領域（`surface`）**：独立コンテナ向けリソースを定義する前に `authz.surfaces.register({ id, agentDefaultVisible, beforeAuthorize })` を登録します。`beforeAuthorize` は `authorize`、`can`、`policy`、`policies`、`snapshot` のすべてに一貫して適用されます。

## 静的チェックと実行時検証

リソース宣言、ガード、ロールシードを変更したら、組み込みチェックと割り当て安全テストを実行します。

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts
```

- `pnpm nocobase authorization check` はページルート、リソース宣言、多言語ラベル、ガードの整合性を静的に検証します。
- `authorization-assignment-safety.test.ts` は分離データベース上で実アプリを起動し、`authenticated:*` や `member` への業務権限漏れがないことを確認します。

実行時テストは必ず**通常の業務アカウント**（root 以外）で行い、未ログインの `401`、ページ権限のみでの API `403`、範囲外と未存在の統一 `404`、API キー・Agent での未許可および高リスク操作拒否、権限剥奪後の即時無効化を確認してください。フロントエンド側の制御は[認証と認可](../client/auth.md)、テスト手法は[テスト](../testing.md)を参照してください。
