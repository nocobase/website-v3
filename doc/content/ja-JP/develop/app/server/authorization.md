---
title: 認可
metaDescription: "NocoBase 3 サーバー側で @nocobase/app-plugin-authorization と 4 層データルールを構成する方法：server/config/authorization.ts、リソース・関連宣言、単一／複数テーブルポリシー、Repository 認可、API キー・Agent 準拠、ロールと拡張主体。"
---

NocoBase 3 では「ページを開けるか」と「API を呼び出してどの行・列を操作できるか」を統一認可モデルで分離管理します。判定エンジンは `@nocobase/authorization` と `@nocobase/app-plugin-authorization` が担い、行レベルのデータルールはプリインストール済みの 3 つのデータルールプラグインで合成されます。管理画面の操作手順は [権限管理](../../../manual/foundation/roles-and-permissions.md) を参照してください。

## コアモデルと設定構成

### ページ権限、操作権限と 3 種別アイデンティティの積集合

`@nocobase/authorization/core` は 2 種類の参照識別子を使います。

- **ページ権限（`pageAccess('<key>')`）**：メニュー表示とフロントエンドルート遷移のみを制御し（`page:<key>/access`）、**バックエンド API 権限は一切付与しません**。
- **操作権限（`actionAccess('<resource>', '<action>')`）**：サーバー業務操作、対象 Collection、操作可能なフィールド一覧、行スコープを制御します。

各操作は領域（`surface`：`app`・`settings`・`portalSurface(id)`）、テーブル紐付け（`collection`／`collections`）、リスク段階（`risk`：`normal`・`sensitive`・`high`）の 3 軸を持ちます。呼び出し主体ごとの実効権限：

| 主体種別 | 権限評価ルール | 重要境界 |
| --- | --- | --- |
| **ユーザーログインセッション** | 付与された全ロールの和集合＋4 層データルール | 保護済み `root` ロールは 4 層データルールをバイパス（`surface.beforeAuthorize` は依然適用） |
| **スコープ付き個人 API キー** | 本人の現在権限 ∩ キーに選択された操作・オブジェクト範囲 | `auth.required({ scopedKeys: true })` を明示したルートのみ呼び出し可能 |
| **システム API キー（サービスアカウント）** | システムキーに紐づくロール権限 | `allRecords` または明示的 `records` 指定のみ対応（本人依存スコープ不可） |
| **アプリ内 Agent（`runToken`）** | 既定の呼び出し元追従（`caller_business`）または `custom` モード | 追従モードでは `settings` 以外の `normal` と **`sensitive`** 操作が自動対象となり、`surface === 'settings'`・`risk === 'high'`・`humanOnly` のみ除外されます。`custom` モードは明示選択と `agentDefault` で決まります |

### server/config/authorization.ts でのデータルールプラグイン有効化

デフォルトテンプレートでは `app-plugin-authz-default-access`・`app-plugin-authz-sharing-rules`・`app-plugin-authz-restriction-rules` が `server/plugins.ts` に登録済みですが、**プラグイン登録だけでは動作せず**、`server/config/authorization.ts` の `plugins` 配列へ組み込む必要があります。

```ts
import { defaultAccess } from '@nocobase/app-plugin-authz-default-access/server';
import { restrictionRules } from '@nocobase/app-plugin-authz-restriction-rules/server';
import { sharingRules } from '@nocobase/app-plugin-authz-sharing-rules/server';
import { type AuthorizationConfig } from '@nocobase/app-plugin-authorization/server';
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

const authorization: AppConfigFactory<AuthorizationConfig> = defineAppConfig(
  () => ({
    permissionSets: { rootSet: 'root', defaultSet: 'member' },
    plugins: [defaultAccess(), sharingRules(), restrictionRules()],
  }),
);

export default authorization;
```

- `rootSet: 'root'` は保護された最上位管理者ロールを指定します（`'member'` は指定不可）。
- `defaultSet` が `'member'` の場合は全体フォールバックにならず、`auth.addUserInitializer` により新規ユーザー作成時に個別付与されます（`user.kind === 'service'` は除外）。

## リソース、操作とリレーション規則の宣言

### 共有権限識別子と旧権限移行

`shared/access.ts` にページ・操作定数を集約し、フロントエンド・バックエンド・Seed で共有します。

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_UPDATE = actionAccess('orders', 'update');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
```

既存操作を改名する場合はリソース定義に `legacyAliases` を宣言し、`defineAuthorizationMigrationV1` で既存ロールの付与内容を移行します。

### 3 段階のリソース登録とネストリレーション書き込み

Provider の `boot()` で `authorizationToken`（`@nocobase/app-plugin-authorization/server`）を解決し、用途に応じて 3 段階から選びます。

1. **テーブル非依存スイッチ**：`collection`/`collections` を省略し `actions` のみ定義。
2. **単一テーブルリソース（`collection`）**：`on`（`'read' | 'create' | 'update' | 'delete'`）、許可列 `fields`、ネスト書き込み規則 `relations` を宣言します。

```ts
authz.resources.define({
  id: 'orders',
  title: { key: 'authz.orders.title', ns: APP_NS },
  collection: 'orders',
  surface: 'app',
  usedOn: ['sales.orders'],
  actions: {
    view: {
      title: { key: 'authz.orders.view', ns: APP_NS },
      on: 'read',
      fields: ['id', 'orderNo', 'status', 'amount', 'customerId', 'ownerId'],
    },
    create: {
      title: { key: 'authz.orders.create', ns: APP_NS },
      on: 'create',
      fields: ['orderNo', 'amount', 'customerId'],
      relations: {
        items: { create: { fields: ['sku', 'quantity'] } },
      },
    },
    update: {
      title: { key: 'authz.orders.update', ns: APP_NS },
      on: 'update',
      fields: ['amount', 'customerId'],
    },
    approve: {
      title: { key: 'authz.orders.approve', ns: APP_NS },
      on: 'update',
      fields: ['status'],
      risk: 'sensitive',
      requires: [ORDERS_VIEW],
    },
  },
});
```

3. **複数テーブル連携リソース（`collections`）**：1 つの業務操作が複数テーブルにまたがる場合（見積提出で `quotes` 更新と `orders` 作成を行うなど）、名前付き `slot` で定義します。

```ts
authz.resources.define({
  id: 'sales.quotes',
  title: { key: 'authz.quotes.title', ns: APP_NS },
  collections: {
    quote: 'quotes',
    order: 'orders',
  },
  surface: 'app',
  actions: {
    submit: {
      title: { key: 'authz.quotes.submit', ns: APP_NS },
      objectSlot: 'quote',
      risk: 'sensitive',
      slots: {
        quote: { on: 'update', fields: ['status'] },
        order: { on: 'create', fields: ['quoteId', 'customerId', 'amount'] },
      },
    },
  },
});
```

### 領域、リスク段階、依存操作と命名規約

- **`requires` は実行時にも強制**：権限付与時・実行時チェックの双方で前提操作を検証します（`usedOn` と `defaultFor` は管理画面向けヒントのみ）。
- **`risk` と `humanOnly`**：高リスク管理操作には `risk: 'high'` を付与します（追従モードの Agent から除外され、明示選択したスコープ API キーのみ実行可）。すべての非人間資格情報（API キー・Agent 含む）を遮断すべき操作に限り `humanOnly`（多言語理由付き）を使います。
- **`agentDefault`**：`custom` スコープの Agent ロールにおける既定選択を制御します。
- **標準動詞**：`view`・`create`・`update`・`delete`・`approve`・`export`・`manage` のような一貫した命名を使います。

## API 認可と Repository データポリシー

### ルートガードとコンテキストメソッドの境界

認証ミドルウェア直後に `authz.guard(action)` を配置すると入力検証前に `403` で遮断でき、ハンドラー内で `c.var.authz` を利用できます。

| メソッド | 用途と戻り値 | 必須の注意点 |
| --- | --- | --- |
| `c.var.authz.can(check)` | 操作可否を `boolean` で返す | 条件分岐や UI フラグ生成に利用 |
| `c.var.authz.require(check)` | **テーブル非依存スイッチ専用**。拒否時は `403` | `collection`/`collections` 付き操作では結果が `conditional` となるため**常に `403` を送出** |
| `c.var.authz.policy(check)` | 単一テーブル操作（`collection`）用の `RepositoryPolicy` を返す | `collections` に対して呼ぶと `403 SINGLE_COLLECTION_REQUIRED`。`update`/`delete` は `read` を同一行範囲・**同一 `fields`** に揃え、**`create` は `read: false`** を返す |
| `c.var.authz.policies(check)` | 複数テーブル操作（`collections`）用のスロット別ポリシーマップを返す | 各スロットは `policy()` と同じ `read` 整合規則に従う |
| `authz.for(identity)` | バックグラウンドジョブ・CLI 等の非 HTTP 実行向け | `authenticated:*` の自動付与や `subjects.resolveFor(principal)` を行わないため、`subjects` を明示指定する必要がある |

### 単一テーブルと複数テーブルのデータポリシー適用

単一テーブルの読み取りや全参照列を含む更新では、`c.var.authz.policy(...)` をそのまま `withPolicy(policy)` へ渡します。

```ts
const policy = await c.var.authz.policy(ORDERS_VIEW);
const rows = await database
  .repository('orders')
  .withPolicy(policy)
  .findMany({ limit: 20 });
```

**列制限付き更新・複数テーブル状態遷移の落とし穴**：更新許可列を絞った場合（例：`quote: { on: 'update', fields: ['status'] }`）、自動整合された `policies.quote.read.fields` も `['status']` のみ（かつ `relations: false`）になります。そのまま `policies.quote` で `findOne({ filter: { id: quoteId } })` や `draft.customerId` を読むと **`FIELD_READ_FORBIDDEN`** が発生します。

正しい実装（公式サンプル準拠）：サーバー内部の状態確認用に **`write.scope` に基づく読み取り専用ポリシーを組み立て**（応答へ直接返却しない）、実際の更新は元の `policies.quote`／`policies.order` で実行します。また `on: 'create'` は `read: false` のため、`createOne()` で作成後レコードを返す場合は許可済み `read` 射影を併用します。

```ts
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
  // 1. 内部遷移チェック用に必要な列だけを write.scope 内で読む（クライアントへ返却しない）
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

  // 2. 実書き込みは元の操作ポリシーを厳密適用
  await tx
    .repository('quotes')
    .withPolicy(policies.quote)
    .updateMany({
      filter: { id: quoteId, status: 'draft' },
      values: { status: 'submitted' },
    });

  // 3. create ポリシーは read: false のため、戻り値が必要な場合は明示的な read 射影を合成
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

`defineRepositoryApiRoutes()` で公開した `POST /api/{name}/{action}` には、認証ミドルウェアの後に `authz.database.authorizeRepository(...)` を適用します。

```ts
router.use(
  '/orders/*',
  auth.required({ scopedKeys: true }),
  authz.database.authorizeRepository({
    repository: 'orders',
    resource: { type: 'resource', id: 'orders' },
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
```

- 単一テーブルリソース（`collection`）かつ該当 DB 操作を持つアクションのみバインドでき、未列挙エンドポイントは `403 AUTHORIZATION_DENIED` になります。
- **`createOne` の注意点**：`authorizeRepository()` は各アクションへ `c.var.authz.policy(...)` をそのまま渡します。`on: 'create'` は `read: false` を返す一方、`DefaultRepository.createOne()` は返却フィールド検証に `read` を要求するため、単純な `create` アクションを `createOne` に紐付けると実行時に **`403 READ_FORBIDDEN`**（リプレイ時は `403 REPLAY_FORBIDDEN`）になります。新規作成はカスタム `POST /orders` ルートで実装してください（[ルート](routes.md#冪等書き込みと-executeidempotentmutation)）。

### 7 種のバックエンド入口における分離境界

| 入口 | 認可・ポリシー要件 |
| --- | --- |
| カスタム業務 API | `auth.required({ scopedKeys: true })`＋`authz.guard(...)`＋`policy()`／`policies()` |
| Repository データ API | 認証＋`authz.database.authorizeRepository(...)`（または `principal` 駆動ポリシー） |
| リアルタイムトピック（`@nocobase/realtime`） | トピック／トピック族の `authorize()` で購読者ごとに判定（[リアルタイム通信](realtime.md)） |
| ファイルアップロードと非公開ダウンロード | メタデータ API と `<accessPath>/*` の両方を独立保護（[ファイルストレージ](file-storage.md)） |
| アプリ CLI コマンド | ローカル運用ツールとして既定信頼。ユーザー代理実行時は `authz.for(identity)` を明示 |
| バックグラウンド／定期ジョブ | HTTP セッションなし。ユーザー権限で処理する場合は `subjects` 付きで `authz.for(identity)` を使用 |
| マイグレーションとシード | 制限付き DB タスクコンテキストで実行され、ユーザー認可を経由しない |

## 行レベルデータ範囲と 4 層データルール

### 4 層ルールの合成式と空スコープの意味

Collection 紐付き操作の最終行範囲は次で算出されます。

```text
有効範囲 = (ロール範囲 ∪ 既定アクセス ∪ 共有ルール) ∩ 制限ルール
```

- 保護済み `root` ロールは 4 層をバイパスします（`surface.beforeAuthorize` は通過）。
- **`NO_RECORD_ACCESS`（`403`）と `EMPTY_RECORD_ACCESS`（空配列／`404`）の違い**：正の 3 層すべてが未設定なら `403 NO_RECORD_ACCESS` で拒否されます。設定済みスコープが呼び出し元に対して空評価（所属部門なしなど）となった場合は `noRowsScope` で通過し、一覧は `[]`、`count` は `0`、ID 検索は `404`（存在有無を漏らさない）を返します。

### 組み込みとカスタムのレコード範囲

組み込みの `allRecords`・`ownRecords`・`customFilter` に加え、`@nocobase/app-plugin-authorization/server` の `defineRecordAccess` で独自スコープを登録できます。

```ts
import {
  anyScope,
  condition,
  defineRecordAccess,
} from '@nocobase/app-plugin-authorization/server';

authz.database.recordAccess.add(
  defineRecordAccess('sales.myTeamOrders')
    .title({ key: 'authz.scopes.myTeamOrders', ns: APP_NS })
    .personal()
    .collections(['orders'])
    .resolve(async ({ principal }) => {
      if (principal.type !== 'user') return false;
      const deptIds = await departmentsFor(principal.id);
      return anyScope([
        condition('ownerId', '$eq', principal.id),
        ...(deptIds.length
          ? [condition('departmentId', '$in', deptIds)]
          : []),
      ]);
    }),
);
```

- `condition(field, op, value)`・`anyScope([...])`・`idsScope(ids)` を組み合わせて条件木を構築します。
- **直接スカラー列制約（`assertDatabaseScope`）**：カスタムスコープと `customFilter` は対象 Collection の**直接スカラー列**（`path.length === 1`）のみ参照でき、リレーション辿りや JSON 演算子は使用不可です。HTTP 経由の `customFilter` は最大 100 ノード・深さ 8 に制限されます。
- `.personal()` を付けたスコープは個人ユーザー依存となり、システム API キーでは選択できません。

### 既定アクセス、共有ルールと制限ルール

`server/config/authorization.ts` で有効化する 3 つのデータルールプラグインは、対象を `{ type: 'resource', id }`（`scopeKey` 付きで単一操作向け）または `{ type: 'database.collection', id }`（`scopeKey` なしで当該テーブル全操作向け）として設定できます。

| プラグイン | 合成方式 | 主要不変条件 |
| --- | --- | --- |
| `@nocobase/app-plugin-authz-default-access` | 和集合（`expand`） | 主体別なし（`bySubject: false`）、`allRecords` 可。**1 対象につき最大 1 ルール**（重複は `409 DEFAULT_ACCESS_CONFLICT`） |
| `@nocobase/app-plugin-authz-sharing-rules` | 和集合（`expand`） | 主体別（`bySubject: true`）、**`allRecords` 禁止**（`allowAll: false`）。HTTP 作成は 1 主体以上必須かつ `SubjectType.filterShareable` 検証 |
| `@nocobase/app-plugin-authz-restriction-rules` | 積集合（`restrict`） | 主体別（`bySubject: true`）、`allRecords` 可。条件には除外対象ではなく**引き続きアクセス許可する正の許可条件**を記述 |

## API キーとアプリ内 Agent

### スコープ付きキー、オブジェクト単位制限とテンプレート

- **ルート許可**：スコープキーや Agent に開放する API は `auth.required({ scopedKeys: true })` を指定し、個人セキュリティ／設定 API には `requireSignInSession()` を併用します。
- **オブジェクト単位制限（`objectSources.add`）**：`CredentialObjectSource` の `list({ identity, search?, ids? })` で `await authz.for(identity).policy(ORDERS_VIEW)` により候補を絞り、最小 `{ id, label }` 配列を返します（**ページネーションも `total` もなし**）。複数テーブルリソースでは `objectSlot` 未指定時にフェイルクローズで拒否されます。
- **テンプレート（`templates.add`）**：読み取り専用や業務特化のプリセットを登録できます。

### アプリ内 Agent 受け入れと OpenAPI 宣言

業務参照 `GET` ルートでは `auth.required({ scopedKeys: true })`、`credentialRouteSecurity`、`...cliRoute({ action })` を組み合わせ、`pnpm nocobase openapi check` と実行時 Agent 制御の双方を満たします。

```ts
import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import {
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

router.get(
  '/orders',
  auth.required({ scopedKeys: true }),
  authz.guard(ORDERS_VIEW),
  describeRoute({
    tags: ['Orders'],
    operationId: 'listOrders',
    summary: 'List orders',
    security: credentialRouteSecurity,
    ...cliRoute({ action: 'orders/view' }),
    responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
  }),
  listOrders,
);
```

- Agent に開放しないアプリ独自 `GET` ルート（`hide: true` 含む）には空でない `'x-agent-read-opt-out': '<理由>'` の記載が必須です。
- 書き込み API は既定で `runToken` を含めません。高リスク書き込みを Agent へ開放する場合は `risk: 'high'` を宣言し、Agent 権限側で明示選択します。

## ロール初期化と高度な拡張

### ロール定義、リビジョン競合制御と保護ロール

`@nocobase/authorization/permission-sets` の `definePermissionSet()` で既定ロールを組み立て、Seed で未存在時のみ登録します（再起動で管理画面の編集を上書きしない）。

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

運用ルール：

- **全員既定権限を広げない**：業務操作を `authenticated:*` や既定 `member` ロールへ入れず、管理画面または `authz.permissionSets.assign(...)`／`replaceSubjectAssignments(...)` で明示付与します。
- **楽観的リビジョン制御**：サービス層の `permissionSets.update(key, fullInput, expectedRevision)` は完全入力、HTTP `PATCH /api/authorization/permissionSets/:key` は部分更新を受け付け、いずれも `expectedRevision` 不一致で `409 PERMISSION_SET_CONFLICT` を返します。
- **保護ロールとトランザクション連携**：`root` は `authz.permissionSets.protect(...)` で保護されます（最低 1 名の有効管理者を保証）。ユーザー無効化・削除時は同一トランザクションで `authz.permissionSets.withTransaction(tx)` の `assertSubjectRemovable(subject)` と `notifyAssignmentsChanged(subject)` を呼び出します。

### カスタム認可主体とカスタム領域

- **カスタム主体（チーム／部門）**：`Provider.boot()` で `authz.subjects.add('org.team', { resolveFor, filterActive, filterShareable, administration })` を登録し、`shutdown()` で解除します（`filterActive(ids, tx?)` は任意トランザクションを受け取り、メンバー変更時は同一トランザクションで `notifyAssignmentsChanged` を実行）。
- **カスタム領域（`surface`）**：リソース宣言前に `authz.surfaces.register({ id, agentDefaultVisible, beforeAuthorize })` を登録します。`beforeAuthorize` は **`root` を含む全呼び出し**（`authorize`・`can`・`policy`・`policies`・`snapshot`）を横断的にインターセプトし、同一領域への再入時は `Circular surface check` を送出します。

## 静的チェック、権限診断と検証

権限宣言・ガード・ロール Seed を変更したら次を実行します。

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts tests/server/authorization-rule-audit.test.ts
```

- **静的チェック**：`authorization check` はページ・リソース・ラベル・ガード整合性を検証し、`openapi check` は `runToken` と `cliRoute` の対応を検証します。
- **開発モード厳格起動チェック**：`NODE_ENV !== 'production'` では、`AuthorizationProvider.start()` が不正な保存済み付与やワークスペース配置不整合を検出すると起動を中断します（本番は警告ログ）。
- **権限インスペクター**：管理者は `/api/authorization/inspector/*` から特定主体・レコードに対する実効判定根拠を確認できます。
- **実行時テスト**：**非 root 業務アカウント**で未認証 `401`、ページ権限のみでの `403`、スコープ外と未存在の統一 `404`、列制限更新で `FIELD_READ_FORBIDDEN` が起きないこと、API キー／Agent 境界、権限剥奪の即時反映を確認します。UI ガードは [クライアント認証と認可](../client/auth.md)、テスト構成は [テスト](../testing.md) を参照してください。
