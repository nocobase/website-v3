---
title: 部門とメンバー
description: コミュニティ版の部門プラグインを組み込みます。部門ページの配置、業務テーブルへの departmentId 追加と部門単位の権限付与、既存データの埋め戻し、レコード作成時の部門書き込み、一覧の部門絞り込み、サーバー側でのメンバー・責任者・上司の照会、コンポーネントの埋め込みやページと API の置き換えを扱います。
deprecated: true
---

## 機能

### 対応エディションと前提条件

- **エディションとパッケージ**：NocoBase 3 コミュニティ版以上、パッケージ `@nocobase/app-plugin-department`。デフォルトテンプレート `@nocobase/app-template-default` は依存関係に宣言し、クライアントとサーバーのプラグイン一覧に登録しているため、このテンプレートで作成した新しいアプリにはプリインストールされ、有効になっています。通常の利用で追加の登録は不要です。プロフェッショナル版とエンタープライズ版のテンプレートもデフォルトテンプレートをベースにしているため同様に含まれます。このプラグインがない既存のアプリやカスタムアプリだけが、登録してからマイグレーションを実行します。手順は[プラグインを管理する](../../developing-apps/manage-plugins.md)を参照してください。
- **依存関係**：ユーザー、認証、権限、同時実行制御の各プラグイン。既定のアプリテンプレートにはすべて含まれているため、追加の変更は不要です。
- **データベース**：アプリテンプレートが対応するデータベースに対応します。SQL Server は 2016 以降かつ互換性レベル 130 以上が必要で、満たさない場合は部門範囲付きのクエリがエラーになります。
- **ユーザーとシステムユーザー**：本記事の「ユーザー」は特定の個人を表すアカウントを指し、その人が自分の個人 API Key で送るリクエストも含みます。サービスアカウントやシステム API Key など、特定の個人を表さない ID をシステムユーザーと呼びます。システムユーザーは部門に参加できず、所属を持たず、部門範囲によってレコードを得ることもありません。
- **エンタープライズ版**：データインポート、組織図、レポートライン管理（直属の上司、レポート関係図）、変更履歴は `@nocobase/app-plugin-department-pro` が提供します。インポート API は本記事の[API で部門とメンバーをインポートする](#api-で部門とメンバーをインポートするエンタープライズ版)、それ以外は[組織図とレポート関係](org-chart-and-reporting.md)を参照してください。

管理者と利用者の画面操作は[組織構造ユーザーガイド](../../../manual/foundation/organization.md)を参照してください。

### プラグインが提供するものとアプリが行うこと

| 機能 | プラグインが提供するもの | アプリでの使い方 |
| --- | --- | --- |
| 管理ページ | **Departments & members** と **Job titles** の 2 ページ。既定では **System settings › Departments** にあります | そのまま使えます。アプリのメニューに配置したり、カスタムページに埋め込んだり、置き換えたりもできます |
| データ範囲 | ロールの **My departments** と **My departments and subdepartments** | 部門単位の権限が必要な業務テーブルに `departmentId` フィールドを追加し、ロールで選択します |
| サーバー側の照会 | 照会、データ範囲の絞り込み、業務部門ソース、拡張ポイントの 4 つのサービス Token | 業務 API や承認などのサーバー側ロジックから呼び出します |
| 部門による人の選択 | 4 種類の人員範囲：部門メンバー、部門の責任者、ある人の主部門の責任者、ある人の N 階層上の上司 | ユーザープラグインの既存の人員範囲サービスで解決されます |
| フロントエンドコンポーネント | `DepartmentSelect`、`DepartmentFilterTree`、`DepartmentPeoplePicker`、`DepartmentName`、`useMyDepartments`。埋め込み可能なページ `DepartmentMembersPage`、`DepartmentJobTitlesPage`。クライアント拡張 Token `departmentClientExtensionsToken` | 業務フォームや一覧で使います |
| CLI | 管理 API から派生した `department …` コマンド。例：`department users sync-primary` | 運用時の確認やスクリプト |
| 開発ガイド | パッケージ同梱の Skill `nocobase-app-plugin-department` | 開発エージェントが組み込み時に読みます |

アプリ側で行うことは 4 つだけです。部門単位の権限が必要な業務テーブルに `departmentId` を追加する、必要に応じて既存データを埋め戻す、書き込み API で送信された部門を検証する、ロールでデータ範囲を選ぶ、の 4 つです。業務テーブルの一覧を管理する必要はなく、権限・ユーザー・承認の各プラグインを変更する必要もありません。

### ページ、ルート、権限

| ページ | ルート名（id の接頭辞 `@nocobase/app-plugin-department:`） | 既定のパス |
| --- | --- | --- |
| Departments（設定グループ） | `department` | `/settings/department` |
| Departments & members | `members`、メニュー用コピー `menuMembers` | `/settings/department/members` |
| Job titles | `jobTitles`、メニュー用コピー `menuJobTitles` | `/settings/department/job-titles` |

権限：

- **ページ権限**：`settings.department`。
- **リソース `department`**：`read` で部門、メンバー、役職を閲覧し、`manage` で作成・更新・削除を行います（高リスクとしてマークされます）。プラグインは権限セットを事前定義しません。管理者ロールはプラットフォームのルールに従いすべてのリソースを持ちます。
- **サインインだけで使える 3 つの API**：業務フォームでは部門名を表示し、ユーザーに部門を選ばせる必要があるため、次の API は `department.read` を必要としません。

| API | 返すもの | 返さないもの |
| --- | --- | --- |
| `GET /api/departments/me` | 現在のユーザー本人の有効な所属：`id`、`name`、`path`、`isPrimary`、`isLeader`、`jobTitleName`（主部門が先頭）。システムユーザーには空配列を返し、`userId` パラメーターは受け付けません | 他人の所属、メンバー一覧、責任者 |
| `GET /api/departments/options` | 業務部門ソースから算出した選択可能な部門とその祖先：`id`、`name`、`parentId`、`path`、`selectable` | メンバー、責任者 |
| `GET /api/departments/names` | id から名前とパスを取得し、`deleted` フラグを付けます。1 回あたり最大 200 件の id | メンバー、責任者 |

業務フォームで人を選ぶときは `GET /api/departments/candidates` を使います。これも部門の権限は不要ですが、ユーザープラグインの `users.view` が必要です。現在のユーザーが `users.view` で見られる有効なユーザーだけを一覧にし、名前とユーザー名を返します。人数、未割り当ての人、部門パス、役職は含みません。無効化された人や見えない人は一覧に出ず、検索でも見つかりません。

メンバー、責任者、部門の詳細、部門ツリーなどその他の読み取り API は引き続き `department.read` が必要で、権限がない場合は 403 `PERMISSION_DENIED` を返します。

## シナリオと例

以下の例では契約テーブル `contracts` を業務テーブルとします。コードはプラグインの公開契約に沿って書いています。テーブル名、ファイルの場所、ハンドラーの書き方はアプリの構成に合わせてください。

### プラグインを有効にしてページを配置する

**目的と前提**：人事管理者はアプリの HR メニューから Departments & members ページを開きたく、Job titles は System settings に残します。プラグインは登録済みです。

```prompt
部門プラグインを有効にしました。Departments & members をアプリの HR メニューに置いて、Job titles は System settings に残してください。
```

クライアントプラグインのオプション `routes` で、ページごとに配置場所を選びます。

```ts
// client/plugins.ts（抜粋）
import department from '@nocobase/app-plugin-department/client';

export default [
  // ...
  department({
    routes: {
      settings: { pages: ['jobTitles'] },
      menu: { path: '/hr', pages: ['members'] },
    },
  }),
];
```

- `settings` の既定値は `true` で、2 つのページがどちらも System settings に入ります。`{ pages: [...] }` と書いて一部のページだけを置くこともできます。
- `menu` は `{ path, parent?, order?, pages }` です。パスに `/`、`/settings`、`/me`、`/api`、`/assets` は使えません。
- メニュー内のページは独立したルート名（`menuMembers` など）を使い、System settings 内のページと同じ権限を共有します。配置場所によってルート id や権限は変わりません。

**完了の条件**：HR メニューに Departments & members ページがあり、System settings の **Departments** には Job titles だけが残っています。ページ権限 `settings.department` を持たないアカウントにはこのメニュー項目が表示されません。

### 業務テーブルで部門単位の権限を使えるようにする

**目的と前提**：営業マネージャーには自部門の契約だけを見せます。契約テーブルはアプリのメインデータソースにあり、認可リソースとして登録済みです。

```prompt
契約を部門ごとに管理したいです。契約ごとに所属部門を記録して、ロールで「自部門のみ」か「自部門と配下」を選べるようにしてください。
```

フィールド名は `departmentId` 固定で、型は部門 id と同じ（文字列、長さ 64）にし、インデックスを作成します。

```ts
// database/main/migrations/202612200001_add_contract_department.ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612200001_add_contract_department',
  async up({ builder }) {
    await builder.alterCollection('contracts', (c) => {
      c.string('departmentId', { length: 64 }).nullable();
      c.index('departmentId');
    });
  },
  async down({ builder }) {
    await builder.dropField('contracts', 'departmentId');
  },
});
```

マイグレーションの実行後、管理者は[ロールと権限](../../../manual/foundation/roles-and-permissions.md)で契約の操作に **My departments** または **My departments and subdepartments** を選びます。

- この 2 つの選択肢が表示されるのは、メインデータソースにあり、認可リソースとして登録され、スカラーの `departmentId` フィールドを持つテーブルだけです。このフィールドがないテーブルには表示されず、追加する必要もありません。
- 他のフィールド名には対応せず、フィールドのマッピングもありません。部門プラグインに業務テーブルの一覧を登録する必要もありません。
- リソースの登録側は、そのリソースで選べるデータ範囲を制限できます。部門プラグインもこのルールに従います。
- このフィールドを削除したりリレーションフィールドに変えたりする前に、部門範囲を使っているロールを調整してください。そうしないと、部門範囲付きのリクエストは拒否されます（403）。

**完了の条件**：ロールで契約のデータ範囲を設定すると 2 つの部門範囲が表示され、**My departments** だけを選んだユーザーが契約一覧を読むと、`departmentId` が自分の所属部門であるレコードだけが返ります。

### 既存データを埋め戻す

**目的と前提**：契約テーブルにはすでにレコードがあり、新しく追加した `departmentId` は空です。先に部門プラグインで部門を作ってメンバーを追加してから埋め戻します。

```prompt
契約テーブルに所属部門フィールドを追加したところです。既存の契約に部門を入れてください。契約の担当者の主部門を使い、担当者がいない契約は作成者の主部門を使ってください。終わったら、まだ空のものが何件あるか教えてください。
```

ルール：

1. 担当者がいる契約は、担当者の主部門で埋め戻します。担当者に主部門がない場合は空のままにし、作成者で代用しません。
2. 担当者がいない契約は、作成者の主部門で埋め戻します。
3. すでに所属部門がある契約は変更しません。
4. 空のまま残ったレコードは、レコードの担当者（「自分が所有するレコード」による）と、すべてのレコードを閲覧できる人だけが見られます。

ユーザーの主部門はユーザーテーブルの `departmentId` フィールドにあります。以下では、契約の担当者と作成者のフィールドを `ownerId`、`createdById` と仮定しています。テーブル名と列名は実際のデータベースに合わせてください。

```sql
-- PostgreSQL / SQLite
UPDATE contracts
SET "departmentId" = (SELECT u."departmentId" FROM "user" u WHERE u.id = contracts."ownerId")
WHERE "departmentId" IS NULL AND "ownerId" IS NOT NULL;

UPDATE contracts
SET "departmentId" = (SELECT u."departmentId" FROM "user" u WHERE u.id = contracts."createdById")
WHERE "departmentId" IS NULL AND "ownerId" IS NULL AND "createdById" IS NOT NULL;
```

```sql
-- MySQL
UPDATE contracts c
JOIN `user` u ON u.id = c.ownerId
SET c.departmentId = u.departmentId
WHERE c.departmentId IS NULL;

UPDATE contracts c
JOIN `user` u ON u.id = c.createdById
SET c.departmentId = u.departmentId
WHERE c.departmentId IS NULL AND c.ownerId IS NULL;
```

```sql
-- SQL Server
UPDATE c SET c.[departmentId] = u.[departmentId]
FROM [contracts] c JOIN [user] u ON u.[id] = c.[ownerId]
WHERE c.[departmentId] IS NULL;

UPDATE c SET c.[departmentId] = u.[departmentId]
FROM [contracts] c JOIN [user] u ON u.[id] = c.[createdById]
WHERE c.[departmentId] IS NULL AND c.[ownerId] IS NULL;
```

埋め戻しの前後に、空のままのレコードを担当者あり・なしに分けて数えます。

```sql
-- PostgreSQL / SQLite
SELECT ("ownerId" IS NOT NULL) AS has_owner, COUNT(*) FROM contracts
WHERE "departmentId" IS NULL GROUP BY ("ownerId" IS NOT NULL);

-- MySQL
SELECT (ownerId IS NOT NULL) AS has_owner, COUNT(*) FROM contracts
WHERE departmentId IS NULL GROUP BY (ownerId IS NOT NULL);

-- SQL Server
SELECT CASE WHEN [ownerId] IS NULL THEN 0 ELSE 1 END AS has_owner, COUNT(*) FROM [contracts]
WHERE [departmentId] IS NULL GROUP BY CASE WHEN [ownerId] IS NULL THEN 0 ELSE 1 END;
```

アプリのアップグレード時に自動で実行したい場合は、埋め戻しを新しい不可逆のマイグレーションとして、フィールドを追加するマイグレーションの後に置きます。書き方は[過去のデータを埋め戻して変換する](../../framework/database/migrations.md#過去のデータを埋め戻して変換する)を参照してください。同梱 Skill の `backfill.md` に 4 種類のデータベース向けのマイグレーションの書き方があります。

**完了の条件**：下表に沿って抜き取り確認した結果がすべてルールどおりで、埋め戻し後も空のまま残るのは「担当者に主部門がない」と「担当者がおらず作成者にも主部門がない」の 2 種類だけです。

| 契約の状況 | 埋め戻し後の所属部門 |
| --- | --- |
| 担当者に主部門がある | 担当者の主部門 |
| 担当者がいない | 作成者の主部門（作成者にも主部門がない場合は空） |
| 担当者はいるが、担当者に主部門がない | 空のまま。作成者では埋めない |
| もともと所属部門がある | 変更なし |

### レコード作成時に部門を書き込む

**目的と前提**：営業担当者は契約を作成するときに自分の所属部門から 1 つを選べ、選ばなければ主部門が使われます。他の部門は送信できません。

```prompt
契約を作成するとき、自分が所属している部門の中から所属部門を選べるようにして、既定では主部門を選択しておいてください。他の部門は選べないようにしてください。
```

**サーバー**：部門が送られなかった場合は作成者の主部門を使います。送られた場合は業務部門ソースで検証し、ブラウザーから届いた値を信用しません。組み込みのソースは `any`（すべての有効な部門）、`mine`（自分が有効な所属を持つ部門）、`mineAndBelow`（自分の所属部門とその配下）です。

```ts
// 契約作成ハンドラーの処理（抜粋）
import {
  departmentQueryServiceToken,
  departmentSourcesToken,
} from '@nocobase/app-plugin-department/server/tokens';

const departments = app.container.resolve(departmentQueryServiceToken);
const sources = app.container.resolve(departmentSourcesToken);

// actorId：サインイン中のユーザー。connection：今回の書き込みのトランザクション接続
let departmentId: string | null = input.departmentId ?? null;
if (departmentId) {
  // 部門が送られた場合：「自分の所属部門」にない場合は DEPARTMENT_NOT_SELECTABLE を投げ、以降は実行されない
  await sources.assertSelectable('mine', actorId, [departmentId], connection);
} else {
  // 部門が送られなかった場合：作成者の主部門を使う（departmentsOf の結果は主部門が先頭）。所属がない場合は null
  const mine = (await departments.departmentsOf([actorId], { connection }))[actorId] ?? [];
  departmentId = mine[0]?.id ?? null;
}
// departmentId で契約を書き込む。検証と同じトランザクション内で行う
```

`assertSelectable` は部門が選択可能な範囲にない場合に `DEPARTMENT_NOT_SELECTABLE`（400）を投げ、レコードは書き込まれません。業務に独自のルールが必要な場合は、`register({ key, resolve(userId, ctx) })` で新しいソースを登録します。`resolve` は選択可能な部門 id の配列または `'all'` を返し、`register` はソースを削除する関数を返します。

**フロントエンド**：

```tsx
import { DepartmentSelect } from '@nocobase/app-plugin-department/client';

<DepartmentSelect source="mine" defaultToPrimary value={value} onChange={onChange} />
```

- `defaultToPrimary` は既定で現在のユーザーの主部門を入力します。主部門がソースの範囲外の場合は空のままです。
- 選択できない部門も階層を保つためにツリーに表示され、グレーアウトして選択可能な範囲外であることが示されます。

**完了の条件**：

- 部門を送らない場合：契約の所属部門は作成者の主部門になり、作成者に所属がなければ空になります。
- QA だけに所属するユーザーのドロップダウンでは QA だけが選べ、画面を経由せずに Sales の id を送ると API は 400 `DEPARTMENT_NOT_SELECTABLE` を返し、契約は書き込まれません。

### 一覧を部門で絞り込む

**目的と前提**：契約一覧の左側に部門ツリーを置き、部門を選んで配下を含めるかどうかを決められるようにします。絞り込み結果はデータ範囲と一致させます。

```prompt
契約一覧の左側に部門ツリーを追加してください。部門をクリックするとその部門の契約だけが表示され、配下の部門を含めるかどうかも選べるようにしてください。
```

**フロントエンド**：`DepartmentFilterTree` の値は `{ departmentIds, includeDescendants }` で、契約一覧 API にクエリパラメーターとして渡します。

```tsx
import { DepartmentFilterTree } from '@nocobase/app-plugin-department/client';

<DepartmentFilterTree
  variant="sidebar"
  value={filter}
  onChange={setFilter} // { departmentIds: string[]; includeDescendants: boolean }
/>
```

**サーバー**：`departmentFilter` で絞り込み条件を生成します。条件はロールのレコード範囲と同時に適用されます。

```ts
import { departmentScopeServiceToken } from '@nocobase/app-plugin-department/server/tokens';

const scope = app.container.resolve(departmentScopeServiceToken);
const filter = await scope.departmentFilter({
  userId: actorId,
  scope: 'departments',
  departmentIds: query.departmentIds,
  includeDescendants: query.includeDescendants,
});
if (filter === false) {
  // システムユーザー：一致するレコードがないため、クエリせずに空の一覧を返す
  return { data: [], meta: { total: 0, page: query.page, pageSize: query.pageSize } };
}
// filter を業務の絞り込み条件と結合し、通常どおり ctx.policy() / withPolicy() で契約を照会する
```

- `scope` には `'mine'`、`'mineAndBelow'`、`'departments'` を指定できます。`'mine'` と `'mineAndBelow'` は、ロールの **My departments**、**My departments and subdepartments** と同じ結果になります。
- 生成される条件は常に `departmentId` フィールドに適用され、自分のメインデータベースのテーブルに使います。
- システムユーザーには `false` を返します。部門データの読み取りに失敗した場合はエラーを投げ、すべてのレコードにフォールバックすることはありません。

![契約一覧の左側にある DepartmentFilterTree で Quality Assurance を選び、Include sub-departments をオフにした状態。一覧にはこの部門の契約 1 件だけが残っています](https://static-docs.nocobase.com/v3/manual/foundation/departments/19-contract-filter-tree.png)

**完了の条件**：QA を選んで **Include sub-departments** をオフにすると QA の契約だけが一覧に出ます。同じユーザーで `scope: 'mineAndBelow'` を使って得た契約が、ロールで **My departments and subdepartments** を選んだときと一致します。所属のないユーザーが一覧を呼び出すと空の一覧が返ります。

### 部門から人員と上司を照会する

**目的と前提**：承認や通知などのサーバー側ロジックで、部門のメンバーや責任者、ある人の上司を探す必要があります。

```prompt
契約が提出されたら、その所属部門の責任者に通知してください。その部門に責任者がいない場合は、提出者の 1 つ上の上司に通知してください。
```

照会サービスはサーバープロセス内からの呼び出し専用で、ブラウザーには公開されません。

```ts
import { departmentQueryServiceToken } from '@nocobase/app-plugin-department/server/tokens';

const departments = app.container.resolve(departmentQueryServiceToken);

const leaders = await departments.leadersOf([contract.departmentId], { connection });
// { [departmentId]: DepartmentPerson[] }。部門に責任者がいない場合は空配列で、上位へはたどらない

const superiors = await departments.superiorsOf([submitterId], { levels: 1, connection });
// { [userId]: { levels: DepartmentPerson[][], fallback } }
```

| メソッド | 戻り値 | 用途 |
| --- | --- | --- |
| `membersOf(departmentIds, { includeDescendants?, connection? })` | `DepartmentPerson[]` | 部門メンバー。各人 1 回ずつ |
| `leadersOf(departmentIds, { connection? })` | `Record<departmentId, DepartmentPerson[]>` | 各部門のすべての責任者。その部門のみが対象 |
| `departmentsOf(userIds, { connection? })` | `Record<userId, UserDepartment[]>` | 各人の所属部門。主部門が先頭で、`isLeader`、`jobTitle`、`ancestorIds` を含みます |
| `superiorsOf(userIds, { levels, type?, fromAssignmentId?, connection? })` | `Record<userId, { levels: DepartmentPerson[][]; fallback }>` | 各人の 1 階層目から N 階層目までの上司。各階層に複数人いることがあります |
| `departmentsById(ids, { connection? })` | id ごとの部門。フィールドは同梱 Skill を参照 | id から部門を取得 |

- すべて読み取り専用のバッチ処理です。呼び出し側のトランザクション `connection` を渡すと同じトランザクション内で読み取り、そのトランザクションで書き込んだばかりの所属も読めます。
- `DepartmentPerson` は `{ id, name, username, disabled }` です。無効化されたアカウントも返され、`disabled: true` が付きます。削除済みのアカウントは返されません。
- データに循環がある場合も安全に停止し、すでに出現した人は重複しません。

**部門による人の選択**：プラグインはユーザープラグインの人員範囲サービスに 4 種類の条件を登録します。key は変わりません。

| key | パラメーター | 結果 |
| --- | --- | --- |
| `department.members` | `{ departmentIds, includeDescendants? }` | 部門メンバー |
| `department.leaders` | `{ departmentIds }` | 指定した部門のすべての責任者。部門に責任者がいない場合は空で、上位へはたどりません |
| `department.subjectLeaders` | `{}`、基準となる人が必要 | 基準となる人（起票者など）の主部門の責任者。基準となる人に主部門がない場合は空 |
| `department.subjectSuperiors` | `{ level, type? }`、基準となる人が必要 | 基準となる人の `level` 階層目のすべての上司（それより前の階層は含まない）。`type` の既定値は `'department'`。最上位を超えると空 |

呼び出し方は 2 通りあり、権限の扱いが異なります。

- **HTTP の `POST /api/users/scopes/resolve` 経由**：ユーザープラグインが `users` の `view` 権限を要求します。基準となる人を指定しない場合はサインイン中の人を基準に解決します。基準となる人がサインイン中の人から見えない、または存在しない場合は 404、見えるが編集権限がない場合は 403 を返します。結果はサインイン中の人の人員閲覧範囲で絞り込まれます。部門の権限は不要です。同じ部門・同じサインインユーザーであれば、部門メンバー条件で解決される人と、業務用の人選択 API `/api/departments/candidates` が一覧にする人は一致します。
- **プロセス内で `userScopeServiceToken.resolve` を呼ぶ**：サービスは基準となる人をチェックしません。あるユーザーの代わりに呼び出す場合は、呼び出し側で基準となる人をチェックし、そのユーザーの閲覧ポリシーを渡す必要があります。ポリシーを渡さずに得た結果を、制限付きの人員プレビューとしてそのまま使ってはいけません。

相対条件で基準となる人がいない場合は `USER_SCOPE_SUBJECT_REQUIRED`、削除済みの部門を参照した場合は `USER_SCOPE_REFERENCE_NOT_FOUND`、`level` が正の整数でない場合は `INVALID_USER_SCOPE_PARAMS` を投げます。人員範囲の結果には無効化されたアカウントは含まれません。必要な場合は照会サービスを使ってください。

**完了の条件**：QA に責任者がいない場合、`leadersOf` は QA に対して空配列を返します。R&D Center に責任者が 2 人いる場合、R&D Center の一般メンバーに対する `superiorsOf(..., { levels: 1 })` はその 2 人を返します。

### コンポーネントを埋め込み、ページを置き換える

**目的と前提**：独自の人事ワークスペースに Departments & members ページを直接置く、またはページや API を大きく変更します。

```prompt
人事ワークスペースに部門とメンバーの管理を直接置いて、System settings に移動しなくても使えるようにしてください。
```

**コンポーネント**（`@nocobase/app-plugin-department/client`）：

| 名前 | 主なパラメーター | 用途 |
| --- | --- | --- |
| `DepartmentSelect` | `value`、`onChange`、`multiple?`、`source?`（既定 `'any'`）、`defaultToPrimary?`、`disabled?`、`placeholder?` | 業務フォームで部門を選ぶ |
| `DepartmentFilterTree` | `value: { departmentIds, includeDescendants }`、`onChange`、`source?`、`variant?: 'sidebar' \| 'bar'` | 一覧を部門で絞り込む |
| `DepartmentPeoplePicker` | `value: string[]`、`onChange`、`disabledUserIds?`（id → 理由）、`multiple?`、`data?: 'business' \| 'management'`（既定 `'business'`） | 部門から人を選ぶ。既定では `/api/departments/candidates` を読み、`users.view` だけが必要です。`'management'` を渡すと部門管理データを読み、`department.read` が必要で、人数、未割り当ての人、無効化された人を表示します |
| `DepartmentName` | `id`、`mode?: 'name' \| 'path'` | id から部門名またはパスを表示。削除済みの部門には削除済みの表示が付きます。同じレンダリングサイクル内のリクエストはまとめられます |
| `useMyDepartments()` | `{ data, loading }` を返す | 現在のユーザーの部門。主部門が先頭 |

![部門管理ページの人選択ダイアログ（`data='management'`）。Everyone、Unassigned、部門ツリーから探せます。disabledUserIds で渡した人はグレー表示になり理由（ここでは Already in this department）が示され、下部に選択した人がまとめて表示されます](https://static-docs.nocobase.com/v3/manual/foundation/departments/10-choose-people.png)

![契約フォームの既定の業務用人選択ダイアログ（`data='business'`）「Choose reviewers」。左側には人数のない Everyone と部門ツリーがあり、Unassigned はありません。右上に Select all 20 があり、Alex Chen と Daniel Kim にチェックが入っています](https://static-docs.nocobase.com/v3/manual/foundation/departments/20-business-people-picker.png)

**埋め込みページ**：`DepartmentMembersPage` と `DepartmentJobTitlesPage` はパラメーターを取りません。コンポーネント内部で `department.read` / `manage` をチェックし、権限がない場合は権限なしの状態を表示します。

```tsx
import { DepartmentMembersPage, DepartmentJobTitlesPage } from '@nocobase/app-plugin-department/client';

export function HrMembersTab() {
  return <DepartmentMembersPage />;
}

export function HrJobTitlesTab() {
  return <DepartmentJobTitlesPage />;
}
```

**クライアント拡張**：`departmentClientExtensionsToken` は 2 つの拡張ポイントを提供し、どちらも削除用の関数を返します。

- `memberListActions.add({ key, order, render })`：メンバー一覧の右上にボタンとパネルを追加します。
- `memberEditorSections.add({ key, order, Section })`：メンバー編集パネルにセクションを追加します。`Section` は所属の下書きと `onChange(extensionValue)` を受け取ります。

**置き換え**：ページや API を大きく変更する必要がある場合は、eject で該当するユニットをアプリにコピーします。

```bash
pnpm nocobase plugin eject department --list
```

一覧にはすべてのページと API のユニットが表示されます。置き換え後は元の URL にアプリ内のコピーが応答します。コピーはプラグインのアップグレードに追従しないため、上流の変更は自分でマージする必要があります。プラグインは UI Library Registry のエントリーを提供しません。

**完了の条件**：ワークスペースの 2 つのタブに、部門とメンバーの管理と役職の管理がそれぞれ完全な形で表示され、`department.read` だけを持つアカウントで開くと読み取り専用になります。

### API で部門とメンバーをインポートする（エンタープライズ版）

データインポートはエンタープライズ版プラグイン `@nocobase/app-plugin-department-pro` が提供し、API は `/api/departmentPro` 配下にあります。有効化の方法は[組織図とレポート関係](org-chart-and-reporting.md#対応エディションと前提条件)を参照してください。画面でのインポート操作は[組織構造](../../../manual/foundation/organization.md)を、インポート API の operationId とエラーコードは[組織図とレポート関係の API とエラー処理](org-chart-and-reporting.md#api-とエラー処理)を参照してください。

**目的と前提**：人事システムから毎月、新設された部門と人員を同期します。アカウントはユーザー管理で作成済みです。呼び出し側は `department.manage` を持ち、この操作だけを付与した制限付き API Key を使えます。

```prompt
人事システムから毎月、新しい部門と人員のデータが出力されます。これを同期する仕組みを作ってください。まず内容をチェックして、問題があれば一覧にし、問題がなければインポートしてください。
```

先に検証し、それから実行します。2 つの API は同じリクエストボディを使います。

```http
POST /api/departmentPro/imports/validate
Content-Type: application/json
x-api-key: <制限付き API Key>

{
  "departments": [
    { "row": 3, "path": "R&D Center/Data Platform" },
    { "row": 4, "path": "R&D Center/Data Platform/Data Governance" }
  ],
  "members": [
    { "row": 3, "username": "member0318", "path": "R&D Center/Data Platform", "kind": "secondary", "head": "yes" },
    { "row": 4, "username": "member1207", "name": "Member 1207", "path": "R&D Center/Data Platform/Data Governance", "jobTitle": "Backend Engineer", "kind": "primary", "startedOn": "2026-12-01" }
  ]
}
```

- `row` は元ファイルの行番号で、問題の報告に使います。テンプレートに沿って記入した場合、1 行目が列名、2 行目が記入説明で、データは 3 行目から始まります。
- `path` は最上位の部門から書き、`/` で区切ります。
- `kind` は `primary`（主部門）または `secondary`（兼務）、`head` は `yes`、`no`、または省略（変更なし）、`startedOn` は日付です。Excel 上の人が読む形の列値（「Primary」「yes」など）は、呼び出し側でこれらの列挙値に変換しておく必要があります。
- 1 回あたり最大 2,000 部門、20,000 行のメンバーで、超えると 400 `IMPORT_LIMIT_EXCEEDED` を返します。リクエストボディは 10 MB までで、超えると 413 `BODY_TOO_LARGE` を返します。

検証 API は書き込みを行わず、次を返します。

```json
{
  "data": {
    "valid": true,
    "issues": [],
    "warnings": [],
    "issueCountBySheet": { "departments": 0, "members": 0 },
    "skippedCount": 0,
    "summary": {
      "newDepartments": 2, "newJobTitles": [], "joins": 2,
      "primaryChanges": 1, "leaderChanges": 0, "jobTitleChanges": 0, "startChanges": 0, "unchanged": 0
    }
  }
}
```

`summary` の各カウントの定義は実際の応答に従います。例の数字はあくまで例示です。`warnings` の各項目は `{ sheet, row, code, params }` で、自動で追加される役職や、名前とユーザー名の不一致など、インポートを妨げない注意事項を示します。具体的な `code` は同梱 Skill を参照してください。

`valid` が `true` であれば、同じリクエストボディで `POST /api/departmentPro/imports` を呼び出します。成功すると `{ data: { summary } }` を返し、インポートはすぐに反映されます。

インポート中の問題は、呼び出し段階によって読み取る場所が異なります。

| 段階 | 問題の場所 | 対応 |
| --- | --- | --- |
| 検証 API | 200 応答の `data.valid` が `false` で、問題は `data.issues` にあります。インポートによって循環レポートが新たに生じる場合もその 1 項目で、`code` は `REPORTING_CYCLE`、経路は `params` にあります | `sheet`、`row`、`column` に沿って元データを直し、再度検証します |
| 実行 API | 書き込みロック内での再検証に失敗すると 400 `IMPORT_INVALID` を返し、問題は `metadata.issues`（先頭 1,000 件と総数）にあります。構造は `data.issues` と同じで、データは一切書き込まれません | たいていは検証後に他の人がデータを変更しています。問題を直して検証 API からやり直します |

インポートは、通常の保存時の `REPORTING_CYCLE` エラー（`metadata.chain`）を返しません。これはメンバーの編集や部門情報など保存 API のエラーです。[API とエラー処理](#api-とエラー処理)を参照してください。

`issues` の各項目は `{ sheet, row, column, value, code, params }` で、`code` には `REQUIRED`、`USER_NOT_FOUND`、`USER_NOT_ELIGIBLE`、`PATH_INVALID`、`PATH_DUPLICATED`、`PARENT_NOT_FOUND`、`DEPARTMENT_NOT_FOUND`、`DUPLICATE_ROW`、`KIND_INVALID`、`MULTIPLE_PRIMARY`、`JOB_TITLE_NAME_INVALID`、`JOB_TITLE_DISABLED`、`HEAD_INVALID`、`DATE_INVALID`、`PARENT_ROW_INVALID`、`REPORTING_CYCLE` があります。画面のエラー表はこれらのフィールドと 1 対 1 で対応します。

![インポートパネルのエラー表。Sheet、Row、Column、Content、Problem の各列が、検証 API が返す issues のフィールドに対応しています](https://static-docs.nocobase.com/v3/manual/foundation/departments-pro/03-import-errors.png)

**完了の条件**：問題がある場合、検証 API は `valid: false` と問題の一覧を返し、データは変わりません。修正後にインポートを実行すると部門ツリーに新しい部門が表示され、`summary` は検証時と一致します。

## 主な仕組みと実装

### データモデルとユーザーの主部門

| テーブル | 要点 |
| --- | --- |
| `departments` | 部門ツリー。`parentId` が空なら最上位の部門です。削除はマークのみ（`deletedAt`）で、既存レコードの移動先 `recordsDisposition`（`transfer` / `archive`）と受け入れ部門 `recordsTransferredToId` を記録します |
| `departmentJobTitles` | 全体共通の役職ライブラリ。名前は一意で、`enabled` は有効を表します |
| `departmentAssignments` | 所属：`userId`、`departmentId`、`jobTitleId`、`isPrimary`、`isLeader`、`startedAt`、`endedAt`。`endedAt` が空なら有効で、部門を離れたときは終了済みとして残ります |

ルール：

- 同じ人が同じ部門に持てる有効な所属は 1 つまでです。有効な所属を持つ人には、主部門がちょうど 1 つあります。
- ユーザーテーブルの `departmentId` はその人の主部門の id で、所属がなければ空です。部門プラグインは書き込みのたびに同じトランザクション内でこれを更新します。ユーザープラグインのアカウント API とプロフィール API はこのフィールドを受け付けません（送信すると 400 `INVALID_INPUT`）。
- アカウントを削除すると、プラグインは削除のトランザクション内でその人のすべての所属（責任者の立場を含む）を終了し、主部門を空にします。
- すべての書き込み操作は同じ書き込みロックとトランザクションの中で検証・コミットされるため、同じ人への同時変更は順番に実行されます。

外部システムでユーザーを一括同期した後は、有効な主部門の所属に基づいて全ユーザーの主部門を再計算できます。

```bash
pnpm nocobase department users sync-primary
```

コマンドは変更された人数を返します。対応する API は `POST /api/departments/users/syncPrimaryDepartments` で、`department.manage` が必要です。

### データ範囲の計算と無効化

プラグインは権限プラグイン組み込みの「自分が所有するレコード」にならって、2 つのレコード範囲 `department.myDepartment`（My departments）と `department.myDepartmentAndBelow`（My departments and subdepartments）を登録します。すべてのコレクションに適用され（`collections: ['*']`）、フィールド `departmentId` を必要とします（`requiredFields: ['departmentId']`）。権限プラグインは各テーブルの実際のフィールドに基づいて、この 2 つを表示するかどうかを決めます。

権限を判定するたびに、次の処理が行われます。

1. **フィールドを再確認する**：コレクションにデータソースの接頭辞がある、メインデータベースにない、テーブルが存在しない、`departmentId` がない、またはそれがリレーションフィールドである場合はエラーを投げ、権限プラグインはそのリクエストを拒否します（403）。同じ操作の他の範囲によって結果が緩められることもありません。
2. **資格情報ごとに計算する**：ユーザーにのみ適用されます。本人のセッションと本人に紐づく個人 API Key は本人として計算され、Key 自身の操作・レコード・データの制限で結果がさらに絞られます。所属のないユーザーの結果は空です。システム Key は部門範囲からレコードを得ません。ロールに部門範囲しかない場合、リクエストは拒否され（403）、データは一切書き込まれません。別途許可されたレコードがある場合は、ロールと Key の両方が許可する部分にだけアクセスできます。サービスアカウントはフレームワークのルールによりサインインできず、セッションを持ちません。
3. **見える部門を求める**：その時点の有効な所属から、見える部門の集合を求めます。複数部門は和集合を取り、「配下を含む」場合はすべての有効な配下部門を加えます。削除時に移管された部門は受け入れ部門に含め、アーカイブされた部門は決して含めません。
4. **結果を返す**：集合が空の場合は一致なしを返します（部門範囲だけの場合、読み取りは空の一覧、書き込みは対象なしとなり、エラーではありません）。読み取りに失敗した場合はエラーを投げ、すべてのレコードにフォールバックすることはありません。見える部門が 20,000 を超える場合はリクエストを拒否し（403）、切り詰めることはしません。

| 資格情報 | 部門範囲だけのときに契約を読んだ結果 |
| --- | --- |
| 本人のセッション | 本人の所属から計算 |
| 本人の個人 API Key | 本人と同じ結果に、Key 自身の制限との積集合を取る |
| 所属のないユーザー（セッションまたは個人 API Key） | 200、空の一覧。別途許可されたレコードは通常どおり返る |
| システム Key | 403、データは一切書き込まれない |

サーバーはリクエストをまたいで範囲の結果をキャッシュしないため、部門、メンバー、責任者を変更すると、次のリクエストから新しい範囲で計算されます。複数のアプリインスタンスでも同様です。書き込みがコミットされるとプラグインは `permissions-changed` を発行し、開いているページはクライアントの権限キャッシュを更新します。書き込みがロールバックされた場合は発行されません。

### 部門の上司の算出ルール

`superiorsOf` と人員範囲 `department.subjectSuperiors` は、次のルールで部門の上司を算出します。

1. 既定ではその人の主部門の所属から数えます。`fromAssignmentId` で特定の兼務から数えることもできます。
2. その人がその部門の責任者でなければ、候補部門はその部門です。責任者であれば、候補部門は上位部門です。
3. 候補部門に（本人以外の）責任者がいれば、その責任者たちがこの階層の上司です。いなければ一つ上の部門を探し、さらに上に部門がなければ最上位に達したとして空を返します。
4. N+1 階層目は、N 階層目の各上司について、その人の主部門から同じルールを繰り返します。すでに出現した人は重複しません。

戻り値 `{ levels, fallback }` の `levels[i]` は i+1 階層目の人（複数人の場合あり）です。`type` には `'department'` または `'direct'` を指定できます。コミュニティ版だけをインストールしている場合は直属の上司がないため、`type: 'direct'` は部門の上司で計算し、`fallback: 'directSourceUnavailable'` を返します。直属の上司のルールは[組織図とレポート関係](org-chart-and-reporting.md#直属の上司と部門の上司の解決)を参照してください。

部門の上司を変える書き込み（責任者の設定、主部門の変更、上位部門の変更、メンバーの追加、部門削除時の異動）によって上司の関係に循環が生じる場合は拒否され、`REPORTING_CYCLE` と循環の経路が返ります。

### インポートの検証とトランザクション（エンタープライズ版）

- **解析する場所**：テンプレートもエラーを記した後のファイルもブラウザーで生成されます。ブラウザーが `.xlsx` を解析して JSON だけをサーバーに送り、サーバーはアップロードされたファイルを保存しません。
- **部門シート**：最上位の部門から段階ごとに有効な部門と照合します。既存のパスはそのまま再利用し、存在しない末尾の段階を新規作成します。上位部門が存在せず部門シートにもない場合は `PARENT_NOT_FOUND` を報告します。
- **メンバー行**：部門はすでに存在するか、部門シートで新規作成されている必要があります。メンバー行から暗黙的に部門が作られることはありません。
- **新規作成と追加のみ**：部門の名前変更、移動、削除は行わず、所属を終了することもありません。同じ人が同じ部門にすでに所属している場合、役職と開始日は記入されたときだけ更新されます。責任者は `yes` で設定、`no` で解除、省略で変更なしです。主部門はファイルで指定した部門に変わり、元の主部門は兼務になります。
- **役職**：存在しない役職は自動で作成・有効化され、注意事項として示されます。無効化された役職は `JOB_TITLE_DISABLED` を報告します。
- **全体の判定**：すべての行が通ったら、変更を下書きに適用してインポート前と比較します。今回新たに生じた問題（循環レポート、主部門のルール）だけがインポートを止め、データにもともとある問題では止まりません。
- **書き込み**：単一のトランザクションで一括して書き込み、どこかのステップで失敗すると全体をロールバックします。主部門フィールドも同時に更新され、権限の更新はコミット後に発行されます。

### API とエラー処理

コミュニティ版の API はすべて `/api/departments` 配下にあります。`R` = `department.read`、`M` = `department.manage`、`サインイン` = サインインのみが必要です。

| メソッド | パス | operationId | 権限 | 用途 |
| --- | --- | --- | --- | --- |
| GET | `/api/departments/tree` | `departmentGetTree` | R | 部門ツリー、配下を含む重複なしの人数、責任者、3 区分のカウント |
| GET | `/api/departments/search` | `departmentSearchDirectory` | R | 部門と人員を検索 |
| GET | `/api/departments/members` | `departmentListMembers` | R | メンバー一覧（人ごとにページ分割、所属行を含む） |
| GET | `/api/departments/users/{userId}` | `departmentGetMember` | R | ある人の有効な所属 |
| GET | `/api/departments/people` | `departmentListPeople` | R | 部門管理ページでの人選択の候補。無効化された人を含む |
| GET | `/api/departments/{departmentId}` | `departmentGetDepartment` | R | 部門情報 |
| GET | `/api/departments/job-titles` | `departmentListJobTitles` | R | 役職一覧 |
| GET | `/api/departments/me` | `departmentGetMyDepartments` | サインイン | 現在のユーザーの部門 |
| GET | `/api/departments/options` | `departmentListDepartmentOptions` | サインイン | 業務部門ソースでの選択可能な部門 |
| GET | `/api/departments/names` | `departmentListDepartmentNames` | サインイン | id から名前とパスを取得 |
| GET | `/api/departments/candidates` | `departmentListPeopleCandidates` | サインイン + `users.view` | 業務フォームでの人選択の候補 |
| POST | `/api/departments` | `departmentCreateDepartment` | M | 部門を追加 |
| PATCH | `/api/departments/{departmentId}` | `departmentUpdateDepartment` | M | 名前、上位部門、責任者を変更 |
| POST | `/api/departments/{departmentId}/remove` | `departmentRemoveDepartment` | M | 部門を削除 |
| POST | `/api/departments/{departmentId}/addMembers` | `departmentAddMembers` | M | メンバーを一括追加 |
| POST | `/api/departments/users/{userId}/replaceAssignments` | `departmentReplaceAssignments` | M | ある人の所属を丸ごと置き換え |
| POST | `/api/departments/job-titles` | `departmentCreateJobTitle` | M | 役職を追加 |
| PATCH | `/api/departments/job-titles/{jobTitleId}` | `departmentUpdateJobTitle` | M | 名前変更、有効化・無効化 |
| DELETE | `/api/departments/job-titles/{jobTitleId}` | `departmentDeleteJobTitle` | M | 使われたことのない役職を削除 |
| POST | `/api/departments/users/syncPrimaryDepartments` | `departmentSyncPrimaryDepartments` | M | 主部門の所属から全ユーザーを再計算 |

共通の取り決め：

- 一覧は `{ data, meta: { total, page, pageSize } }` を返します。作成は 201、削除は 204 を返します。ID は文字列、時刻は RFC 3339 です。
- API はセッションと `x-api-key` を受け付けます。認証、権限チェック、入力検証の順に行うため、権限のないリクエストは入力が不正でも 400 ではなく 403 を返します。
- CLI が宣言されている API は `department …` コマンドで呼び出せます。
- Run 資格情報は読み取り API だけを呼び出せ、結果はエージェントに付与された操作と起票者本人の実際の権限の積集合になります。どちらかに `department.read` がなければ拒否されます（403）。Run 資格情報で書き込み API やサインイン型の API を呼び出すと 403 `CREDENTIAL_NOT_ACCEPTED` を返し、データは一切書き込まれません。
- HTTP で発行するシステム Key では My departments / My departments and subdepartments のデータ範囲を選べず、その発行リクエストは拒否されます。システム Key でのリクエスト結果は[データ範囲の計算と無効化](#データ範囲の計算と無効化)を参照してください。

**サインインのみの API の例**：業務フォームで現在のユーザーの部門を取得します。本人の所属の属性だけを含みます。

```http
GET /api/departments/me
```

```json
{
  "data": [
    { "id": "d_platform", "name": "Platform Engineering", "path": "R&D Center/Platform Engineering", "isPrimary": true, "isLeader": false, "jobTitleName": "Backend Engineer" },
    { "id": "d_qa", "name": "Quality Assurance", "path": "R&D Center/Quality Assurance", "isPrimary": false, "isLeader": false, "jobTitleName": "QA Engineer" }
  ]
}
```

**管理用読み取り API の例**：ある人の所属を取得します。`department.read` が必要です。

```http
GET /api/departments/users/u_1024
```

```json
{
  "data": {
    "user": { "id": "u_1024", "name": "Member 1024", "username": "member1024", "disabled": false },
    "assignments": [
      { "departmentId": "d_platform", "jobTitleId": "jt_backend", "isPrimary": true, "isLeader": false },
      { "departmentId": "d_qa", "jobTitleId": "jt_tester", "isPrimary": false, "isLeader": false }
    ],
    "extensions": {}
  }
}
```

**書き込み API の例**：人事部を削除します。メンバーは既定で管理センターに異動し、うち 1 人は組織を離れ、既存レコードは管理センターに移管します。

```http
POST /api/departments/d_hr/remove
Content-Type: application/json

{
  "members": {
    "default": { "departmentId": "d_admin_center" },
    "groups": [{ "to": "leave", "assignmentIds": ["a_hr_0007"] }],
    "expected": { "count": 3, "version": "<パネルを開いたときに部門情報が返した membersVersion>" }
  },
  "records": { "mode": "transfer", "departmentId": "d_admin_center" }
}
```

成功すると 204 を返します。`expected` は `GET /api/departments/{departmentId}` の `memberCount` と `membersVersion` から取得します。送信時にメンバーがすでに変わっていた場合は 409 `MEMBERS_CHANGED` を返してデータは変わらないため、読み直してから再送信します。

よくあるエラー：

| ステータス | reason | 発生する場面 | 対応 |
| --- | --- | --- | --- |
| 400 | `INVALID_INPUT` | 入力検証の失敗、未知のフィールド | `message` に従ってリクエストを直す |
| 401 | — | 未サインイン、または資格情報が無効・期限切れ | サインインし直すか、有効な資格情報を使う |
| 403 | `CREDENTIAL_NOT_ACCEPTED` | Run 資格情報で書き込み API やサインイン型の API を呼び出した | 本人のセッションまたは個人 API Key を使う |
| 403 | `AUTHORIZATION_DENIED` | `department.read` / `manage` がない。`error.status` は `PERMISSION_DENIED` | ロールに該当する権限を付与する |
| 404 | `NOT_FOUND` | URL 内の部門、役職、人が存在しないか削除済み | データを更新する |
| 400 | `REFERENCED_RESOURCE_NOT_FOUND` | リクエストボディが参照する部門、役職、人が存在しない | id を確認する |
| 409 | `DEPARTMENT_NAME_TAKEN` / `JOB_TITLE_NAME_TAKEN` | 同じ上位部門の下で部門名が重複 / 役職名が重複 | 名前を変える |
| 400 | `DEPARTMENT_NAME_INVALID` | 部門名に `/` が含まれる | `/` を取り除く |
| 400 | `DEPARTMENT_HAS_CHILDREN` | 配下のある部門を削除しようとした | 先に配下を移動または削除する |
| 400 | `DEPARTMENT_PARENT_INVALID` | 上位部門に自部門または配下を指定した | 別の上位部門を選ぶ |
| 400 | `ASSIGNMENT_DUPLICATED` | 同じ人が同じ部門に 2 つの所属を持つ | 重複を取り除く |
| 400 | `PRIMARY_DEPARTMENT_REQUIRED` | 所属があるのに主部門がちょうど 1 つではない | 主部門を 1 つ指定する |
| 400 | `JOB_TITLE_DISABLED` / `JOB_TITLE_IN_USE` | 新しい所属に無効化された役職を選んだ / 使われたことのある役職を削除しようとした | 別の役職を選ぶ / 無効化に切り替える |
| 400 | `USER_NOT_ELIGIBLE` | システムユーザーまたは削除済みのアカウント | ユーザーだけを選ぶ |
| 400 | `MEMBER_DISPOSITION_REQUIRED` | 部門削除時に移動先のないメンバーがいる。`metadata.count` は人数 | 既定の移動先を設定するか、グループを補う |
| 400 | `REPORTING_CYCLE` | 書き込みによって循環レポートが生じる。`code` は `FAILED_PRECONDITION`、`metadata.chain` は循環の経路 | 経路に沿って調整する |
| 400 | `DEPARTMENT_NOT_SELECTABLE` | 送信された部門が業務ソースの範囲外 | 選択可能な部門だけを送信する |
| 409 | `MEMBERS_CHANGED` | 部門削除時にメンバーが変わっていた | 読み直してから再送信する |
| 409 | `LOCK_TIMEOUT` | 他の人が部門を変更中で、書き込みロックの待機がタイムアウトした | しばらくしてから再試行する |
| 413 | `BODY_TOO_LARGE` | リクエストボディが大きすぎる | リクエストを小さくする |

## AI 開発の制約と検証

### 読むべき Skill と契約

エージェントに部門プラグインを組み込ませる前に、同梱 Skill `nocobase-app-plugin-department` を読ませ、作業内容に応じてその `references/` のファイルを読ませます。

| ファイル | 内容 |
| --- | --- |
| `business-department-field.md` | 業務テーブルの `departmentId` フィールドとインデックスのマイグレーション |
| `backfill.md` | 4 種類のデータベース向けの埋め戻し SQL、マイグレーションの書き方、確認用クエリ |
| `create-records.md` | 新規レコードの主部門の既定値と `assertSelectable` |
| `authorize-by-department.md` | ロールの部門範囲とフィールドの無効化 |
| `filter-lists.md` | `DepartmentFilterTree` と `departmentFilter` |
| `primary-department.md` | ユーザーの主部門フィールドと `sync-primary` |
| `pages-and-menu.md` | ルート、メニュー、埋め込み、置き換え |
| `approval-queries.md` | 照会 Token と人員範囲の呼び出し契約 |

人員範囲の key、サービス Token 名、ルート id、operationId は安定した契約です。プラグインをアップグレードしたら、エージェントに Skill を読み直させ、使っている契約が変わっていないか確認させます。

### 守るべき境界

- 照会サービスはサーバー側でのみ呼び出し、メンバー、責任者、上司の連なりをそのままブラウザーに返す API として包まないでください。
- 書き込み API では、送信された部門を必ず `assertSelectable` で検証してください。フロントエンドのドロップダウンの制限だけに頼ってはいけません。
- 業務テーブルのフィールド名は `departmentId` 固定です。別のフィールド名やマッピングを使わないでください。
- 一覧の絞り込みはデータ範囲と同時に適用されます。部門の絞り込み結果を使ってロールのレコード範囲や人員の閲覧範囲を回避してはいけません。
- 権限・ユーザー・承認の各プラグインは変更しないでください。必要な機能は上記の公開契約から得ます。

### 検証方法

```prompt
契約の部門単位の権限を確認してください。QA だけに所属する人は QA の契約だけを閲覧・選択できるか、部門に所属していない人には何も見えないかを見てほしいです。
```

変更の規模に見合った範囲で、次の結果を確認します。テストの組み立て方は[テスト](../../developing-apps/testing-and-acceptance.md)を参照してください。

- 同じユーザーについて、`departmentFilter({ userId, scope: 'mineAndBelow' })` で絞り込んだ契約が、ロールで **My departments and subdepartments** を選んだときの結果と一致する。
- 画面を経由せずにソースの範囲外の部門を送信すると 400 `DEPARTMENT_NOT_SELECTABLE` が返り、書き込まれない。
- 所属のないユーザーは、部門範囲だけのとき空の一覧を読み、エラーにはならない。
- 契約テーブルの `departmentId` を削除または壊した後、部門範囲付きの読み取りと書き込みはどちらも 403 を返す。
- 人員範囲が基準となる人に対して正しく解決される。基準となる人を指定しない場合、`POST /api/users/scopes/resolve` はサインイン中の人を基準に解決し、プロセス内の `userScopeServiceToken.resolve` の相対条件は `USER_SCOPE_SUBJECT_REQUIRED` を投げる。
- `department.read` を持たない業務ユーザーがフォームで部門を選び部門名を見られ、`/api/departments/me` は本人の所属だけを返す。部門ツリー、メンバー、部門詳細の API を直接呼び出すと 403 を返す。
- `users.view` だけを持ち `department.read` を持たない業務ユーザーが、フォームで `DepartmentPeoplePicker` を使って人を選べる。一覧にはその人が見られる有効なユーザーだけが出て、無効化された人や見えない人は検索でも見つからない。その人は引き続き部門管理ページを開けない。

これらは組み込み後の受け入れ要件です。エージェントには、実際の変更点、実行した確認、未検証の項目を報告させてください。全体の流れは[改善して開発を続ける](../../../getting-started/develop-your-first-app.md#改善して開発を続ける)を参照してください。
