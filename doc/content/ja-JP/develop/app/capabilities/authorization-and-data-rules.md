---
title: 権限とデータアクセスルール
metaDescription: NocoBase 3 アプリで認可リソースを登録し、サーバー側 Repository ポリシーを適用し、既定アクセス、共有ルール、制限ルールを組み合わせる方法を解説します。
---

NocoBase 3 の認可は、コアプラグイン `@nocobase/app-plugin-authorization` と 3 つのオプションレコードルールプラグイン（`@nocobase/app-plugin-authz-default-access`、`@nocobase/app-plugin-authz-sharing-rules`、`@nocobase/app-plugin-authz-restriction-rules`）で構成されます。これにより、ページ入口、業務操作、フィールドとリレーションの制限、行レベルのデータ範囲を分離して制御できます。

管理画面での設定（**システム設定 › アカウントと権限 › ロールと権限**）は[ロールと権限](../../../manual/foundation/roles-and-permissions.md)を、サーバー側ルート設計の詳細は[認証、権限、データスコープ](../server/auth-permissions-and-data-scopes.md)を参照してください。

## コア認可モデル

### ページ、操作、データポリシーを分離する

| 要素 | ヘルパーまたは登録入口 | 役割 |
| --- | --- | --- |
| ページアクセス | `@nocobase/authorization/core` の `pageAccess(pageId)` | `defineAppRoutes` や `defineSystemSettingsRoutes` のブラウザ入口を制御 |
| 業務アクション | `actionAccess(resourceId, action)` | ユーザー、API キー、Agent が実行できる操作を制御 |
| リソースカタログ | `authorizationToken` 経由の `authz.resources.define(...)` | アクション、コレクション紐づけ、フィールドとリレーション制限、`surface`、`humanOnly` を宣言 |
| データポリシー | `c.var.authz.policy(check)` / `policies(check)` | Repository クエリと書き込みに有効な行、フィールド、リレーション制約を適用 |
| レコード範囲 | `authz.recordAccess.define(defineRecordAccess(...))` | 再利用可能な名前付きデータ範囲を登録（本人依存の範囲には `.personal()` を付与） |

データベーステーブルを作成するだけでは権限モデルに登録されません。すべてのリソースとアクションをコードで宣言し、保護対象 API ごとにアクション検証とデータポリシー適用の両方を行う必要があります。

### リソース登録とサーバー側ポリシー適用

`shared/access.ts` に安定した権限定数を定義し、サーバー ServiceProvider の `boot()` で `authorizationToken`（`@nocobase/app-plugin-authorization/server`）を解決して一度だけ登録します。

```ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';

const authz = container.resolve(authorizationToken);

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

HTTP ルートでは、認証のあとに `describeRoute` と入力検証より前で `authz.guard(check)` を実行し、取得した `policy` をすべての Repository 読み取り、件数取得、詳細、書き込みに適用します（複数テーブル操作では `ctx.policies(check)` をスロットごとに適用し、生成 CRUD には `authz.database.authorizeRepository` を使用）。

```ts
router.get('/api/orders', auth.required(), authz.guard(ORDER_ACTIONS.view), async (c) => {
  const policy = await c.var.authz.policy(ORDER_ACTIONS.view);
  const rows = await db.repository('orders').withPolicy(policy).findMany();
  return c.json({ data: rows });
});
```

業務 API を `pageAccess(...)` で保護したり、真偽値の判定だけで制約なしのクエリを実行したりしないでください。ユーザー代理で動作するバックグラウンドジョブも `authz.for(identity)` で同じポリシーを適用します。クライアント側ではルートの `authz` と `useCan` で画面要素を制御しますが、最終的な判定は常にサーバー側で行います。

### 権限セットの安全なシード

新規導入時の権限セットは `@nocobase/authorization/permission-sets` の `definePermissionSet` で構築します。パラメーター付きの `customFilter` 範囲をシードする場合は `.root` のフィルターノードを渡します。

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

`root` は業務ロールと明確に分け、業務権限セットは `authenticated:*` に付与せず、[認証とユーザー](authentication-and-users.md)経由で対象ユーザーへ明示的に割り当ててください。

## 行レベルのデータアクセスルール

対象アクションを保持している主体に対して、最終的に到達できるレコード集合は次の式で決まります。

`(既定アクセス ∪ ロール選択範囲 ∪ 共有ルール) ∩ 制限ルール ∩ キー制限`

3 つのルールプラグインはいずれもページ、アクション、フィールド権限を新たに付与するものではなく、`root` のような無制限主体はルールをバイパスします。

### ルールファクトリーの導入と組み込み

各ルールプラグインは、`client/plugins.ts` と `server/plugins.ts` への登録および `pnpm nocobase db apply` に加えて、**`server/config/authorization.ts` へのファクトリー組み込み**が必須です。パッケージの登録だけではマイグレーションとロケールのみが追加され、ルール評価や `/api/authorization/*` API は有効になりません。

```ts
import type { AuthorizationConfig } from '@nocobase/app-plugin-authorization/server';
import { defaultAccess } from '@nocobase/app-plugin-authz-default-access/server';
import { restrictionRules } from '@nocobase/app-plugin-authz-restriction-rules/server';
import { sharingRules } from '@nocobase/app-plugin-authz-sharing-rules/server';
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-server/config';

const authorization: AppConfigFactory<AuthorizationConfig> = defineAppConfig(() => ({
  plugins: [defaultAccess(), sharingRules(), restrictionRules()],
}));

export default authorization;
```

### 3 つのルール拡張の比較

| 拡張プラグイン | 役割と評価ルール | 指定可能な選択 | HTTP API とイジェクト可能ページ |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-authz-default-access` | アクション保持者全員に共通の基準レコードを加算（1 リソースにつき最大 1 ルール、ロール範囲と和集合） | `selection.all()`、`selection.records(ids)`、`selection.recordAccess(key, params?)` | `/api/authorization/defaultAccess`、`/settings/default-access`（`settingsDefaultAccess`） |
| `@nocobase/app-plugin-authz-sharing-rules` | アクション保持済みの指定主体（ユーザー、部門、チーム）に特定レコードを追加共有 | `selection.records(ids)`、`selection.recordAccess(key, params?)`（`all` は不可） | `/api/authorization/sharingRules`、`/settings/sharing-rules`（`settingsSharingRules`） |
| `@nocobase/app-plugin-authz-restriction-rules` | 指定主体の許可レコードを絞り込み（選択条件は**許可を維持するレコード**を表し、該当する全制限の積集合を適用） | `selection.all()`、`selection.records(ids)`、`selection.recordAccess(key, params?)` | `/api/authorization/restrictionRules`、`/settings/restriction-rules`（`settingsRestrictionRules`） |

3 つの管理リソース（`authorization.defaultAccess`、`authorization.sharingRules`、`authorization.restrictionRules`）はすべて `settings` サーフェスに属し、`view`、`create`、`edit`、`delete` は人間セッション専用（`humanOnly`）のため API キーでは操作できません。

### サーバー API からルールを構成する

信頼済みサーバーコードでは、`authz` の型を絞り込んだうえで `authz.defaultAccess`、`authz.sharingRules`、`authz.restrictionRules` を使ってトランザクション内でルールを操作できます。

```ts
import { selection } from '@nocobase/authorization/core';
import {
  defineRestrictionRule,
  type RestrictionRulesAuthorizationApi,
} from '@nocobase/authorization/restriction-rules';
import type { DatabaseConnection } from '@nocobase/db';

if (!('restrictionRules' in authz)) {
  throw new Error('Restriction rules is not configured');
}

const rules = (
  authz as typeof authz & RestrictionRulesAuthorizationApi<DatabaseConnection>
).restrictionRules;

await rules.create(
  defineRestrictionRule('public-orders', { type: 'resource', id: 'orders' })
    .title('Exclude confidential orders')
    .subjects({ type: 'department', id: 'intern-team' })
    .scope('view', 'orders', selection.recordAccess('orders.nonConfidential'))
    .build(),
);
```

統合リソース（`{ type: 'resource', id }`）対象のルールではアクション分岐を示す `scopeKey` を指定し、`database.collection` 対象のルールでは `scopeKey` を省略してそのコレクションへ到達する全経路に適用します。独自 HTTP ラッパーを書く場合は `@nocobase/app-plugin-authorization/server/route-kit` の `requireRuleAccess(...)` と `validateDataScopeRule`、`validateRuleFields` を必ず適用してください。

組織主体や部門スコープの設計については[部門と組織構造](departments.md)を参照してください。

## シナリオと Coding Agent プロンプト

### 例：ロール範囲、公開既定アクセス、引き継ぎ共有、機密制限を備えた注文モジュール

```text
注文モジュールに @nocobase/app-plugin-authorization と既定アクセス、共有ルール、
制限ルールの各プラグインを組み込んでください。
shared/access.ts に pageAccess と actionAccess 定数を定義し、orders リソースに
view、create、edit、approve を登録して、一覧、詳細、件数、リレーション、更新の
各ルートで authz.guard() と withPolicy() を適用してください。
server/config/authorization.ts の既存プラグインを保持し、root や authenticated:*
には業務権限を追加しないでください。共有ルールで回避できない非機密注文の制限ルールも
設定し、pnpm nocobase authorization check と一般ユーザーでの直接 API 検証を行ってください。
```

**完了条件**：サポート担当は担当注文と公開注文を閲覧でき、共有先は編集権を得ずに共有注文のみ閲覧でき、制限対象ユーザーは共有されても機密注文へアクセスできないこと。

## 開発上の制約と検証

- **静的検査と実行時テストを併用する**：`pnpm nocobase authorization check` を実行し、意図しない全体付与を検知するためテンプレート付属の `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts` を維持します。
- **一般ユーザーで境界を検証する**：無権限、ページのみ、アクションのみ、推測 ID、禁止フィールド、リレーション書き込み、ルール削除後をそれぞれテストしてください。
- **サーバー側の判定 API で確認する**：UI 表示だけで判断せず、`POST /api/authorization/inspector/decide` で実際の評価結果を検証します。
- **公式拡張ポイントで安全にカスタマイズする**：`authz.subjects.add`、`authz.surfaces.register`、`authz.permissionSets.protect`、`authorizationSettingsToken`、または `pnpm nocobase plugin eject`（[プラグインのイジェクトと上書き](plugin-eject.md)）を使い、元の認可ガードを維持してください。

関連ガイド：[認証とユーザー](authentication-and-users.md)、[API キー](api-keys.md)、[プラグイン管理](plugin-management.md)、[アプリの開発を続ける](../../../getting-started/develop-your-first-app.md#改善して開発を続ける)、[テストと検証](../engineering/testing-and-checks.md)。
