---
title: 部門と組織
metaDescription: NocoBase 3 のコミュニティ版 @nocobase/app-plugin-department とエンタープライズ版 @nocobase/app-plugin-department-pro の連携方法、部門ツリーと所属モデル、サーバーサービスと API、部門データスコープ、クライアントピッカー、非推奨 Organization プラグインとの共存禁止を解説します。
---

NocoBase 3 では、**`@nocobase/app-plugin-department`**（コミュニティ版、既定テンプレートに事前導入かつ有効化済み）で部門とメンバーのディレクトリを提供し、エンタープライズ環境では **`@nocobase/app-plugin-department-pro`** で組織図、直属上司、Excel 一括インポート、変更ログを拡張できます。

> [!WARNING] 非推奨の Organization プラグインを導入および共存させないでください
> 旧版の `@nocobase/app-plugin-organization` と `@nocobase/app-plugin-organization-pro` は非推奨（`nocobase.pluginPolicy: "deprecated"`）です。新規アプリには導入せず、**`@nocobase/app-plugin-department` とは絶対に共存させないでください**。両方が登録されている場合、`DepartmentProvider.register()` が起動時に明示エラー（`Disable Organization and Organization Pro before enabling Departments.`）で停止します。旧 Organization を運用中の既存アプリはそのまま維持し、移行する場合はバックアップ、書き込み停止、クライアントとサーバー双方の旧登録解除、データおよび権限の明示的な切り替えを計画的に実施してください（自動変換はありません）。

## コミュニティ版とエンタープライズ版の比較

| 機能領域 | コミュニティ版（`@nocobase/app-plugin-department`） | エンタープライズ版（`@nocobase/app-plugin-department-pro`） |
| --- | --- | --- |
| ディレクトリモデル | 部門ツリー（`departments`）、役職（`departmentPositions`）、主所属と兼務および責任者フラグ（`departmentAssignments`）、スコープ閉包テーブル（`departmentScopeEntries`） | コミュニティ版のテーブル、ID、フィールド、権限、ルートをそのまま維持し、`departmentExtensionsToken` に接続 |
| レポーティングライン | 部門責任者および部門上位クエリ（`leadersOf`、`superiorsOf(..., { type: 'department' })`） | 1 人あたり最大 10 名の直属上司（`departmentDirectSuperiors`）、循環検出、`superiorsOf(..., { type: 'direct' })`（未設定時は部門上位へフォールバック） |
| 一括インポート | 画面および API による個別管理 | Excel（`.xlsx`）の事前検証と一括トランザクション取込（上限 `5 MB`、部門 `2,000` 件、メンバー行 `20,000` 件） |
| 管理画面 | **メンバー**（`/settings/department` の `members`）と **役職**（`positions`）、任意の業務メニュー配置 | **組織図**（`chart`、PNG/SVG 出力）、**レポートライン**（`reporting`）、**変更ログ**（`changes`、同一トランザクション記録とプライベート CSV エクスポート）を追加 |
| レコードおよびユーザースコープ | `department.myDepartment`、`department.myDepartmentAndBelow`、`department.members`、`department.leaders`、`department.subjectLeaders`、`department.subjectSuperiors` | コミュニティ版スコープを継承し、`department.subjectSuperiors` で `direct` 解決を追加 |

コミュニティ版は単独で完結して動作します。エンタープライズ版からコミュニティ版へ戻す場合は、データベーステーブルを保持したままクライアントとサーバーのエンタープライズ登録のみを外して再起動します。直属上司エッジは非アクティブになり、クエリは部門上位へフォールバック（`directSourceUnavailable`）します。

## プラグインを有効化して登録する

既定テンプレートの新規アプリには `@nocobase/app-plugin-department` が登録済みです。カスタムアプリやエンタープライズ拡張の追加では、前後の登録順を守ってください。

```ts
// server/plugins.ts
import authentication from '@nocobase/app-plugin-authentication/server';
import authorization from '@nocobase/app-plugin-authorization/server';
import users from '@nocobase/app-plugin-users/server';
import department from '@nocobase/app-plugin-department/server';
// エンタープライズのみ：コミュニティ版 department の後に登録
// import departmentPro from '@nocobase/app-plugin-department-pro/server';

export default defineServerPlugins([
  // ...
  authentication,
  authorization,
  users,
  department,
  // departmentPro,
]);
```

```ts
// client/plugins.ts
import users from '@nocobase/app-plugin-users/client';
import department from '@nocobase/app-plugin-department/client';
// エンタープライズのみ：コミュニティ版 department の後に登録
// import departmentPro from '@nocobase/app-plugin-department-pro/client';

export default defineClientPlugins([
  // ...
  users(),
  department({
    routes: {
      settings: true,
      menu: { path: 'directory', order: 20, pages: ['members', 'positions'] },
    },
  }),
  // departmentPro({
  //   routes: {
  //     settings: true,
  //     menu: { path: 'directory', pages: ['chart', 'reporting'] },
  //   },
  // }),
]);
```

登録後にマイグレーションを適用し、プラグイン Skills を同期します。

```bash
pnpm nocobase db apply
pnpm nocobase skills sync
```

## データモデル、業務フィールド、主部門の同期

### ディレクトリコレクション

- **`departments`**：`id`、`name`、`parentId`、`sort`、論理削除情報（`deletedAt`、`deletedById`）、削除時の既存レコード扱い（`recordsDisposition`、`recordsTransferredToId`）を持つ階層テーブル。
- **`departmentPositions`**：再利用可能な役職マスタ（`id`、`name`、`enabled`）。
- **`departmentAssignments`**：現在有効（`endedAt IS NULL`）および履歴のメンバー所属（`userId`、`departmentId`、`positionId`、`isPrimary`、`isLeader`、`startedAt`、`endedAt`）。複数部門に所属でき、有効な主部門は 1 人最大 1 件です。
- **`departmentScopeEntries`**：部門スコープ高速照合のための祖先と子孫の閉包テーブル。
- **`departmentDirectSuperiors`**（エンタープライズ）：直属上司エッジ（`userId`、`superiorId`、`sort`、`suspendedAt`、`suspendedReason`）。

### 業務コレクションへの部門フィールド追加

部門ベースのレコードスコープを効かせるには、メインデータベースのコレクションに名前が厳密に `departmentId` の静的 nullable スカラー項目を追加します。

```ts
await builder.alterCollection('contracts', (table) => {
  table.string('departmentId', { length: 64 }).nullable();
  table.index('departmentId', { name: 'contracts_department_idx' });
});
```

パス文字列、配列、計算リレーションではなく部門 ID を保存し、異動や部門削除後も過去のレコード ID は保持します。

### `user.departmentId` の整合同期

`user.departmentId` は部門プラグインが管理するため、アカウント画面やプロフィールフォームから直接書き換えないでください。初回有効化や外部連携の同期後は、`department.manage` 権限で `POST /api/departments/users/syncPrimaryDepartments`（まず `{"dryRun": true}` で差分確認し、続けて `{"dryRun": false}` を実行）またはアプリ CLI の `department users sync-primary` で整合させます。

## サーバーサービスと HTTP API

### サーバー側の照会、検証、一覧フィルター

認可チェック済みのサーバー処理内で `@nocobase/app-plugin-department/server/tokens` からトークンを解決し、ID はまとめて渡しつつトランザクション内の `connection` を引き継ぎます。

```ts
import {
  departmentQueryServiceToken,
  departmentScopeServiceToken,
  departmentSourcesToken,
} from '@nocobase/app-plugin-department/server/tokens';

// 1. 業務レコード作成時に主部門を既定値とし選択可能性を検証
const queries = container.resolve(departmentQueryServiceToken);
const sources = container.resolve(departmentSourcesToken);

const own = await queries.departmentsOf([userId], { connection });
const departmentId =
  choice ?? own[userId]?.find((item) => item.isPrimary)?.departmentId ?? null;

if (departmentId !== null) {
  await sources.assertSelectable('any', userId, [departmentId], connection);
}

// 2. ロール権限を広げずにユーザー選択の部門フィルターを交差適用
const scope = container.resolve(departmentScopeServiceToken);
const filter = await scope.departmentFilter({
  scope: 'departments',
  userId,
  departmentIds,
  connection,
  includeDescendants,
});

// 3. 承認や業務ロジックでメンバー、責任者、複数階層の上位者を解決
const members = await queries.membersOf(['sales'], { includeDescendants: true, connection });
const superiors = await queries.superiorsOf([subjectId], {
  levels: 2,
  type: 'department', // エンタープライズの直属上司を使う場合は 'direct'
  connection,
});
```

`departmentQueryServiceToken` の生データをブラウザーへそのまま返さず、必ず呼び出し元の認可および Users 可視性ポリシーを通してください。

### HTTP API グループ

詳細なスキーマと `operationId` はサインイン後の `/api/swagger` で確認できます。主なエンドポイント群は次のとおりです。

- **セルフサービス参照（サインイン済み）**：`GET /api/departments/me`（自身の所属、主部門先頭）、`GET /api/departments/options`、`GET /api/departments/names`、`GET /api/departments/candidates`（`users.view` が必要）。
- **管理読み取り（`department.read`）**：`GET /api/departments/tree`、`/search`、`/members`、`/users/{userId}`、`/people`、`/{departmentId}`、`/positions`。
- **管理書き込み（`department.manage`）**：`POST /api/departments`、`PATCH /api/departments/{departmentId}`、`POST /api/departments/{departmentId}/remove`、`POST /api/departments/{departmentId}/addMembers`、`POST /api/departments/users/{userId}/replaceAssignments`、役職の CRUD、`POST /api/departments/users/syncPrimaryDepartments`。
- **エンタープライズ API（`/api/departmentPro/*`）**：`GET /users/{userId}/superiorCandidates`、`GET /users/{userId}/reportingChain`、`POST /imports/validate` と `POST /imports`（`department.manage`）、`GET /directSuperiors/conflicts` と `POST /directSuperiors/revalidate`、`GET /changeLogs` と `POST /changeLogExports`（`department.manage`）。

## 認可と部門ベースのデータスコープ

### 管理権限とレコードスコープ

- **ディレクトリ権限**：設定画面入口に `settings.department`、管理一覧の参照に `department.read`、更新、Excel インポート、変更ログ参照に `department.manage`（高リスク）を付与します。
- **ロールのレコードスコープ**：静的 `departmentId` スカラーを持つ登録済みメイン DB リソースには、ロール設定で **所属部門**（`department.myDepartment`、現在所属する全部門）と **所属部門と配下**（`department.myDepartmentAndBelow`、配下部門を含む）が利用できます。異動後も作成者本人の閲覧を残したい場合は自分のレコード条件と併用します。
- **過去部門の扱いとフェイルクローズ**：移管済み部門 ID は `recordsTransferredToId` に従い、封印された ID には部門アクセス権を与えません。スコープ計算エラー時は常にアクセス拒否となります。ブラウザーのフィルターパラメータを認可の代わりにしてはいけません。

### 動的ユーザースコープ（`userScopeServiceToken`）

部門プラグインは `@nocobase/app-plugin-users/server`（`userScopeServiceToken` および `POST /api/users/scopes/resolve`）へ次の 4 条件を提供します。

| 条件タイプ | パラメータ例 | 解決されるユーザー |
| --- | --- | --- |
| `department.members` | `{ departmentIds: ['sales'], includeDescendants: true }` | 指定部門（任意で配下含む）の有効メンバー |
| `department.leaders` | `{ departmentIds: ['sales'] }` | 指定部門のみの責任者 |
| `department.subjectLeaders` | `{}` | 対象人物の主部門の責任者 |
| `department.subjectSuperiors` | `{ level: 2, type: 'department' }` | 指定階層の上位者（エンタープライズでは `type: 'direct'` で直属上司と部門フォールバックを使用） |

相対条件（`subjectLeaders`、`subjectSuperiors`）をプロセス内で解決する際は `subjectId` の明示指定が必須です（未指定は `USER_SCOPE_SUBJECT_REQUIRED`）。閲覧者向けのプレビューでは `scopes.resolve(conditions, { subjectId, policy: view, connection })` に閲覧者の Users 参照 `policy` を必ず渡し、非表示または無効アカウントが漏れないようにします。

認可設計の詳細は [認可とデータアクセスルール](authorization-and-data-rules.md) および [認証、権限、データスコープ](../server/auth-permissions-and-data-scopes.md) を参照してください。

## クライアントコンポーネントと画面組み込み

再利用可能な UI コンポーネントとフックは `@nocobase/app-plugin-department/client` からインポートします。

- **`DepartmentSelect`**（`source="any"`、`defaultToPrimary`）：フォーム用の部門選択ピッカー。
- **`DepartmentName`**（`mode="path"`）：部門名または階層パスの表示。
- **`DepartmentFilterTree`**（`variant="bar"`）：一覧画面の部門絞り込みツリー（`{ departmentIds, includeDescendants }` を出力し、サーバー側で `departmentScopeServiceToken` と交差適用します）。
- **`DepartmentPeoplePicker`**：部門別メンバー選択ピッカー。既定では `GET /api/departments/candidates` を参照するため `department.read` ではなく `users.view` で動作します（人数や無効ユーザーを含む管理用途では `data="management"` を指定）。
- **`useMyDepartments()`**：サインイン中ユーザーの所属部門を主部門先頭で取得します。

```tsx
import {
  DepartmentFilterTree,
  DepartmentName,
  DepartmentSelect,
  type DepartmentFilterValue,
} from '@nocobase/app-plugin-department/client';
import { useState } from 'react';

export function ContractDepartmentControls() {
  const [filter, setFilter] = useState<DepartmentFilterValue>({
    departmentIds: [],
    includeDescendants: true,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <DepartmentFilterTree variant="bar" value={filter} onChange={setFilter} />
      <DepartmentSelect
        source="any"
        defaultToPrimary
        value={selectedId}
        onChange={setSelectedId}
      />
      {selectedId ? <DepartmentName id={selectedId} mode="path" /> : null}
    </div>
  );
}
```

業務ルート内に管理画面を組み込む場合は、`<DepartmentMembersPage />` または `<DepartmentPositionsPage />` を描画し、該当ルートの `children` に `departmentPageChildren('members')` または `departmentPageChildren('positions')` を宣言して追加および編集ドロワーを有効にします。エンタープライズ版は `@nocobase/app-plugin-department-pro/client` から `<OrgChartPage />` と `<ReportingPage />` も公開します。

オプションや組み込み以上のカスタマイズが必要な場合は、`pnpm nocobase plugin eject @nocobase/app-plugin-department --list`（または `@nocobase/app-plugin-department-pro --list`）で確認し、[プラグインソースの上書き](plugin-eject.md) に従って上書きしてください。
