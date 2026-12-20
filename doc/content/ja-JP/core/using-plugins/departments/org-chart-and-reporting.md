---
title: 組織図とレポート関係
description: "エンタープライズ版の部門プラグインを組み込みます。コミュニティ版の拡張ポイントを通じた接続、組織図とレポート関係ページの配置、直属の上司とレポートチェーンの照会とフォールバック、一時停止された直属の上司への対応、変更履歴の読み取りとエクスポート、アップグレード・ダウングレード・再有効化の計画を説明します。"
minimumEdition: enterprise
---

## 機能

### 対応エディションと前提条件

- **エディションとパッケージ**：NocoBase 3 エンタープライズ版。エンタープライズ版のライセンスが必要で、パッケージは `@nocobase/app-plugin-department-pro` です。プラグインはプリインストールされておらず、エンタープライズ版テンプレートも自動では登録しません。アプリのクライアントとサーバーのプラグイン一覧に登録してからマイグレーションを実行します。手順は[プラグインの管理](../../developing-apps/manage-plugins.md)を参照してください。
- **コミュニティ版に依存**：コミュニティ版 `@nocobase/app-plugin-department` が登録され、有効になっている必要があります。エンタープライズ版テンプレートはデフォルトテンプレートをベースにしているため、それで作成したアプリにはコミュニティ版がすでに含まれています。既存のアプリやカスタムアプリにない場合は、先に追加してください。コミュニティ版のページ、データ範囲、照会サービス、コンポーネント、API は[部門とメンバー](members.md)で説明しています。この記事ではエンタープライズ版で追加される部分だけを扱います。
- **権限は変わらない**：エンタープライズ版は権限リソース、アクション、データ範囲、人員範囲の種類を追加しません。組織図、レポート関係、競合一覧は `department.read` に、インポート、直属の上司、再照合、変更履歴（一覧とエクスポート）は `department.manage` に属します。
- **ユーザーとシステムユーザー**：コミュニティ版と同じく、「ユーザー」は特定の個人を表すアカウントを指し、サービスアカウントやシステム API Key などはシステムユーザーと呼びます。定義は[部門とメンバー](members.md#対応エディションと前提条件)を参照してください。
- **画面操作**：管理者の操作手順は[組織図とレポート関係のユーザーガイド](../../../manual/foundation/departments/org-chart-and-reporting.md)を参照してください。

### エンタープライズ版によるコミュニティ版の拡張

エンタープライズ版はコミュニティ版がエクスポートする拡張ポイントだけを通じて接続し、コミュニティ版のテーブル構造、データ範囲キー、ルート id、API は変更しません。

| 機能 | エンタープライズ版が提供するもの | 接続方法 |
| --- | --- | --- |
| 直属の上司 | 新しいテーブル `departmentDirectSuperiors`（人対人、順序付き、一時停止可能） | サーバー側で `departmentExtensionsToken.superiorEdges` に `direct` を上司エッジのソースとして登録 |
| メンバー編集時のレポートライン欄 | 部門の上司（読み取り専用）と直属の上司 | クライアント側は `memberEditorSections`、サーバー側は `memberEditor` 拡張セクション。コミュニティ版の保存 API と同じトランザクションで書き込む |
| データインポート | メンバー一覧のインポートボタンと **Import from Excel** パネル、インポートの検証・実行 API。使い方は[API で部門とメンバーをインポートする](members.md#api-で部門とメンバーをインポートするエンタープライズ版)を参照 | クライアント側の `memberListActions`。パネルはコミュニティ版のメンバーページの汎用子ルートの下に配置 |
| アカウント削除との連動 | 削除されたアカウントを指す直属の上司を削除 | サーバー側の `onUserRemoved` |
| 組織図、レポート関係 | コミュニティ版の **Departments** 設定グループに追加される 2 つのページ | クライアントルート。ダウングレード時にプラグインの登録解除とともに消える |
| 変更履歴 | 部門、メンバー、責任者、役職、直属の上司、インポートの変更を記録する新しいテーブル `departmentChangeLogs`、**Change log** ページと CSV エクスポート | サーバー側でコミュニティ版のディレクトリ変更通知を受け取り、同じトランザクション内で記録を書き込む。ページは 3 つ目のクライアントルートで、設定ページは **Departments & members** のページ権限をそのまま使い、ページ自体はさらに `department.manage` を必要とする |
| 書き込みの一貫性 | 直属の上司の書き込みと循環チェック | サーバー側の `mutate`。コミュニティ版と書き込みロックとトランザクションを共有 |

いずれも拡張ポイントに登録された内容なので、エンタープライズ版を無効にすると、これらのボタン、セクション、ページ、上司エッジのソースがまとめて消え、コミュニティ版はそのまま動作します。

## シナリオと例

### エンタープライズ版を有効にしてページを配置する

**目的と前提**：コミュニティ版が有効で、HR メニューにはすでに部門とメンバーのページがあります。ここに組織図を追加します。

```prompt
エンタープライズ版にアップグレードしました。HR メニューに組織図を追加してください。レポート関係のページはシステム設定に置いたままにします。
```

```ts
// client/plugins.ts（抜粋）
import department from '@nocobase/app-plugin-department/client';
import departmentPro from '@nocobase/app-plugin-department-pro/client';

export default [
  // ...
  department({ routes: { settings: { pages: ['positions'] }, menu: { path: '/hr', pages: ['members'] } } }),
  departmentPro({
    routes: {
      settings: { pages: ['reporting'] },
      menu: { path: '/hr', pages: ['chart'] },
    },
  }),
];
```

| ページ | ルート名（id プレフィックス `@nocobase/app-plugin-department-pro:`） | 既定のパス |
| --- | --- | --- |
| 組織図 | `chart`、メニュー用コピー `menuChart` | `/settings/department/chart` |
| レポート関係 | `reporting`、メニュー用コピー `menuReporting` | `/settings/department/reporting` |

組織図のルートノードにはアプリの表示名（アプリの `package.json` の `displayName`。公開設定 `app.displayName` として提供）が使われます。設定されていない場合は、組織図を表す汎用のラベルが表示されます。

2 つのページのページ権限はどちらも `settings.department` で、コミュニティ版と同じです。そのため、アップグレード後に設定済みのロールを変更する必要はありません。カスタムページに埋め込むこともできます。

```tsx
import { OrgChartPage, ReportingPage } from '@nocobase/app-plugin-department-pro/client';

export function OrgChartTab() {
  return <OrgChartPage />;
}

export function MemberReportingTab({ userId }: { userId: string }) {
  return <ReportingPage userId={userId} />;
}
```

エンタープライズ版のページと API も、`pnpm nocobase plugin eject department-pro --list` で一覧表示して置き換えられます。

**完了の条件**：HR メニューに組織図が表示されます。クライアントとサーバーのプラグイン一覧からエンタープライズ版を外すと、このメニュー項目とタブが消え、リンク切れは残りません。

### 直属の上司を照会する

**目的と前提**：承認や通知などのサーバー側ロジックで、「直属の上司、いなければ部門の上司」を取得する必要があります。

```prompt
経費精算は、まず直属の上司に承認してもらいたいです。直属の上司がいない人は、部門の上司に回してください。
```

コミュニティ版の照会サービスに `type: 'direct'` を渡します。

```ts
import { departmentQueryServiceToken } from '@nocobase/app-plugin-department/server/tokens';

const departments = app.container.resolve(departmentQueryServiceToken);
const result = await departments.superiorsOf([applicantId], { levels: 1, type: 'direct', connection });
const { levels, fallback } = result[applicantId];
```

| `fallback` | 意味 |
| --- | --- |
| `null` | 直属の上司で解決した |
| `'noDirectSuperior'` | エンタープライズ版は有効だが、この人には直属の上司がいないため部門の上司で解決した。これは通常の状態 |
| `'directSourceUnavailable'` | エンタープライズ版が有効ではないため、全員を部門の上司で解決した |

人員範囲 `department.subjectSuperiors` の `{ level, type: 'direct' }` も同じルールで段階ごとにフォールバックするため、コード側でエンタープライズ版が有効かどうかを区別する必要はありません。

**完了の条件**：直属の上司として B を設定した A は、第 1 階層が B で `fallback: null` になります。直属の上司がいない C は部門の上司を得て `fallback: 'noDirectSuperior'` になります。エンタープライズ版を無効にすると、2 人とも部門の上司を得て `fallback: 'directSourceUnavailable'` になります。

### メンバーのレポートチェーンを読み取る

**目的と前提**：別のシステムで特定の人の上方向のレポート関係全体を表示したい、またはエージェントに読み取り専用で確認させたい場合です。呼び出し元には `department.read` があります。

```prompt
品質検査員 member1042 から上のレポート関係を確認して、全部で何階層あり、誰が含まれているか教えてください。
```

```http
GET /api/departmentPro/users/u_1042/reportingChain
```

```json
{
  "data": {
    "subjectId": "u_1042",
    "nodes": [
      { "id": "u_1042", "name": "Member 1042", "username": "member1042", "disabled": false, "positionName": "Quality Inspector", "departmentName": "Plant Operations", "isLeader": false, "level": 0, "isDirectSuperior": false },
      { "id": "u_0311", "name": "Member 0311", "username": "member0311", "disabled": false, "positionName": "Plant Manager", "departmentName": "Plant Operations", "isLeader": true, "level": 1, "isDirectSuperior": false },
      { "id": "u_0207", "name": "Member 0207", "username": "member0207", "disabled": false, "positionName": "Quality Manager", "departmentName": "Quality Assurance", "isLeader": true, "level": 1, "isDirectSuperior": true }
    ],
    "edges": [
      { "from": "u_1042", "to": "u_0311", "kind": "department" },
      { "from": "u_1042", "to": "u_0207", "kind": "direct" }
    ],
    "stats": { "levels": 3, "people": 5, "dashed": 3 },
    "brokenEdges": 0
  }
}
```

（`nodes` と `edges` は先頭の数件のみ抜粋しています。）

- 各人について、部門の上司と直属の上司の両方を 1 つ上の階層とし、直属の上司自身の上司も最上位までたどります。
- `edges` は部下（`from`）から上司（`to`）を指し、`kind` は `department`（実線）または `direct`（破線）です。
- `level` は本人からの最長経路の階層数で、上司は常に部下より上に来ます。`stats.people` には本人を含まず、`stats.dashed` は直属の上司のエッジ数です。
- ページングや切り詰めは行わず、`stats` はグラフ全体で計算されます。データに循環がある場合、循環を作るエッジは除外されて `brokenEdges` に数えられ、本人は常に最下層に置かれます。
- データ範囲による絞り込みは行いません。アカウントが存在しない場合は 404 を返します。
- コマンドラインや Run 認証情報でも呼び出せます。Run 認証情報の場合、結果はエージェントに付与されたアクションと依頼者本人の権限の共通部分になり、どちらかに `department.read` がなければ拒否されます（403）。

![Alice Wood のレポート関係図：ツールバーの「3 levels up · 3 people · 2 dashed lines」が API の返す stats に対応](/assets/manual/foundation/departments-pro/13-reporting-chart.png)

**完了の条件**：返された `stats` がページのツールバーの数値と一致し、`nodes` に図のすべてのカードが含まれています。

### 一時停止された直属の上司に対応する

**目的と前提**：エンタープライズ版を無効にしていた間に誰かが責任者や主部門を変更したため、再有効化後に一部の直属の上司が一時停止されました。これを見つけて対応します。

```prompt
エンタープライズ版を再び有効にしたら、部門ページに直属の上司が一時停止されたという表示が出ました。誰が対象で、なぜそうなったのかを一覧にしてください。どう直すかはこちらで決めます。
```

```http
GET /api/departmentPro/directSuperiors/conflicts?page=1&pageSize=20
```

返される一覧の各項目には `kind` があります。

- `suspendedDirect`：一時停止された直属の上司。`userId`、`userName`、`superiorId`、`superiorName`、`suspendedAt` と循環チェーン `chain` を持ちます。
- `departmentCycle`：部門責任者の関係そのものが作る循環。`chain` だけを持ちます。

`chain` は現在のデータからリアルタイムに計算されます。対応方法は次のとおりです。

1. この関係が不要になった場合：一時停止された人のメンバー編集画面でそれを削除して保存します。
2. この関係を残したい場合：まず `chain` に沿って循環上の誰かの主部門または責任者設定を変更して保存します。次に一時停止された人のメンバー編集画面を開き、この直属の上司を残したまま保存します（コミュニティ版の保存 API の `extensions.direct` にはまだ含まれています）。保存時には新しいデータで再検証され、循環しなくなれば再び有効になり、まだ循環する場合は 400 `REPORTING_CYCLE` と `metadata.chain` が返ります。他の人を変更するだけで戻って保存しなければ、この関係は復元されません。
3. 部門責任者同士の循環（`departmentCycle`）：循環上の誰かの主部門または責任者設定を変更すれば解消します。
4. 修正後に `POST /api/departmentPro/directSuperiors/revalidate`（リクエストボディは `{}`、`manage` が必要）を呼び出して、もう一度照合できます。これは一時停止を追加するだけで、一時停止済みの直属の上司を復元することはありません。返り値は次のとおりです。

```json
{ "data": { "removed": 0, "suspended": 0, "departmentCycles": 0 } }
```

**完了の条件**：競合一覧が空で、`revalidate` が返す `data.departmentCycles` が 0 になり、部門とメンバーのページ上部のバナーが表示されなくなります。

### 変更履歴を読み取り、エクスポートする

**目的と前提**：操作者、日付、種類ごとに部門ディレクトリの変更を調べたい、またはエージェントに特定の変更を読み取り専用で確認させたい場合です。呼び出し元には `department.manage` があります。画面操作は[変更履歴を見る](../../../manual/foundation/departments/org-chart-and-reporting.md#変更履歴を見る)を参照してください。

```prompt
12 月 17 日から 18 日までに役職にどんな変更があったか、誰が変更したかを調べてください。
```

```http
GET /api/departmentPro/changeLogs?dateFrom=2026-12-17&dateTo=2026-12-18&opType=job&page=1&pageSize=20
```

```json
{
  "data": [
    {
      "id": "…",
      "version": "1287",
      "seq": 1,
      "occurredAt": "2026-12-18T20:30:00.000Z",
      "type": "job",
      "action": "job.rename",
      "actor": { "id": "u_morgan", "name": "Morgan Hayes", "username": "morgan.hayes" },
      "subjectId": "pos_marketing",
      "details": {
        "v": 1,
        "position": { "id": "pos_marketing", "name": "Marketing Specialist" },
        "from": "Growth Marketing Specialist",
        "to": "Marketing Specialist"
      }
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "total": 2, "asOf": "1290", "timeZone": "America/New_York", "today": "2026-12-20" }
}
```

（ID とバージョン番号は例示です。`data` は 1 件のみ抜粋し、`meta` の `typeCounts` と `hasAny` は省略しています。）

- 新しいものが先に並びます。同じ書き込みで生じた複数の記録は `version` を共有し、`seq` は件数から 1 までカウントダウンするため、1 件だけなら 1 です。`type` は `dept`、`member`、`head`、`job`、`reporting`、`import` のいずれかで、`action` は `job.rename` のように種類をプレフィックスに持つ具体的な操作です。`job` と `job.*` は API とストレージ上の値で、画面の文言が変わっても変わりません。画面とエクスポートファイルでは、この種類は英語で Job Title、中国語で「职位」と表示されます。`details` は `action` に応じて変更内容を記録し、人名、部門パス、役職名は変更時点の値です。
- `operator` は記録にある操作者の名前またはユーザー名と、大文字・小文字を区別せずに照合します。`operatorId` は特定アカウントの記録だけを返し、`operator` より優先されます。システムによる自動補正の記録は `system` です。アカウントの候補は `GET /api/departmentPro/changeLogOperators?q=…` で取得し、削除済みのアカウントには `current: false` が付きます。
- `dateFrom` と `dateTo` は `YYYY-MM-DD` 形式で両端を含み、サーバーのタイムゾーン `meta.timeZone` で計算されます。`opType` は繰り返し指定するか、カンマで区切って指定できます。
- 1 ページ目で返される `meta.asOf` がこの読み取りのスナップショットを固定します。以降のページではそのまま渡し返してください。その間に新しく確定した記録があってもページがずれません。**Change log** ページは既定で 1 ページ 20 件を表示し、API の `pageSize` は最大 500 です。
- 読み取り専用の確認には、この一覧 API でページングすれば十分です。エクスポート API はブラウザーでファイルをダウンロードするためのものです。[変更履歴のエクスポート](#変更履歴のエクスポート)を参照してください。

**完了の条件**：返された `meta.total` が、同じ条件でページに表示される該当件数と一致し、各記録の変更内容がページと一致しています。

## 主な仕組みと実装

### 直属の上司と部門の上司の解決

- 直属の上司は人対人の順序付きの関係で、1 人につき最大 10 人です。削除されていないユーザーだけが対象で、システムユーザーや本人は指定できません。
- 部門の上司と併存します。`type: 'direct'` の場合は階層ごとに上司を取得します。その人に有効な直属の上司がいれば直属の上司を、いなければ部門の上司を使い、次の階層の各人にも同じルールを繰り返します。
- 一時停止された直属の上司はデータを保持しますが、上司の照会、循環の判定、レポート関係図、候補のグレーアウトには使われません。
- 直属の上司はコミュニティ版の `POST /api/departments/users/{userId}/replaceAssignments` と一緒に、`extensions.direct = { superiorIds: string[] }` として保存されます。`GET /api/departments/users/{userId}` の `extensions.direct` は `{ superiorIds, suspended }` を返します。

### 混在する循環レポートの検出

- 部門の上司のエッジと有効な直属の上司のエッジを 1 つの有向グラフにまとめます。
- 書き込み時は、今回追加されるエッジが循環上にある場合だけ拒否します。データに既存の循環があっても無関係な書き込みは妨げられず、循環を解消する書き込みは常に保存できます。
- 拒否時は 400 を返し、`code: FAILED_PRECONDITION`、`reason: REPORTING_CYCLE`、`metadata.chain` に循環全体が入ります。
- 直属の上司を選ぶとき、候補 API は下書きに基づいて計算します。候補者が上司のエッジをたどってこの人に到達できる場合はグレーアウトされ、`blockedReason: 'cycle'` と `chain` が付きます。
- 照会や描画で循環に出会った場合は安全に停止します。

### アップグレード、ダウングレード、再有効化

| 場面 | 動作 |
| --- | --- |
| コミュニティ版 → エンタープライズ版 | マイグレーションで空の直属の上司テーブルを作成します。リソース、アクション、データ範囲、人員範囲、メニューは変わりません。直属の上司がいなければ、すべての上司の計算結果はコミュニティ版と同じです |
| エンタープライズ版 → コミュニティ版 | タブ、メニュー用コピー、インポートボタン、レポートライン欄、`direct` 上司エッジのソースが消えます。直属の上司のデータは保持されますが計算には使われず、`type: 'direct'` は部門の上司にフォールバックして `directSourceUnavailable` が付きます |
| 無効化している間 | コミュニティ版の書き込みは直属の上司を認識しません。アカウントを削除しても直属の上司は整理されず、責任者や主部門を変更しても混在する循環のチェックは行われません |
| 再有効化 | 起動時にコミュニティ版の書き込みロック内で一度照合し、完了してから `direct` 上司エッジのソースを登録します。削除済みのアカウントを指す直属の上司を削除し、循環上にある直属の上司を一時停止します。部門の上司だけで構成される循環は競合一覧に載せるだけで、有効化は妨げません |

照合は 1 回ごとに少なくとも 1 件の直属の上司を一時停止するため、必ず有限回で終わり、書き込みロックを長時間占有しません。無効化している間に変更がなければ照合結果は空で、データは無効化前とまったく同じです。2 回目の再起動での照合も同様に空になります。

### 変更履歴のエクスポート

エクスポートはアプリのプライベートストレージに一時ファイルを生成するもので、リクエストで CSV を直接返すことはありません。

1. `POST /api/departmentPro/changeLogExports` で絞り込み条件と `locale` を送信すると、201 とともに `id`、`expected`（書き込まれる行数）、`asOf`、`downloadUrl` が返ります。条件、言語、スナップショットはこの時点で固定され、その後の新しい記録はファイルに入りません。
2. `GET /api/departmentPro/changeLogExports/{exportId}` をポーリングします。`state` は `preparing`、`generating`（`written` は書き込み済みの行数）の順に進み、`ready` だけがファイル全体の書き込みと検証が完了したことを表します。このとき `expiresAt` が付きます。`failed`、`canceled`、`expired` には `errorCode` が付きます。
3. `ready` になったら、同じセッションまたは同じ Key で `downloadUrl`（`…/{exportId}/file`）をリクエストすると、`department-changelog-YYYY-MM-DD.csv` が得られます。BOM 付き UTF-8、CRLF 改行で、5 列（時刻、操作の種類、操作者、ユーザー名、操作内容）すべてが引用符で囲まれます。`=`、`+`、`-`、`@` などで始まる内容には、表計算ソフトに数式として扱われないよう先頭に `'` が付きます。
4. `POST …/{exportId}/cancel` は、生成中または準備完了のエクスポートを取り消してファイルを削除します。取り消せるのは作成者本人だけで、作成時のセッションまたは Key を使う必要があります。この API は `manage` をチェックしないため、`manage` を失った後でも自分のエクスポートは取り消せます。

ライフサイクルのルール：

- ファイルはエクスポートを開始したアカウントと、開始時のセッションまたは Key だけに属し、`ready` から 15 分で期限切れになります。
- 各アカウントで同時に生成できるエクスポートは 1 つだけで、さらに開始すると 409 `EXPORT_IN_PROGRESS` が返ります。各アカウントが保持する現在のファイルは 1 つだけで、新しいエクスポートを作成すると前のファイルは無効になります。
- ダウンロード中は、データの各部分を送る前にエクスポートの状態と、呼び出し元の認証情報と `manage` 権限を再確認します。サインアウト、Key の失効、`manage` の喪失、取り消し、置き換え、期限切れの後はファイルが提供されなくなり、すでに送信されたデータは取り戻せません。`manage` の喪失やセッションの終了でエクスポートはその場で終了し、権限を戻してもファイルは戻りません。
- アプリにプライベートディスク（`visibility: 'private'` で `url` を持たないもの。[ファイルストレージ](../../framework/file-storage.md#ディスクを設定する)を参照）が設定されていない場合、エクスポートの作成は 503 `EXPORT_STORAGE_UNAVAILABLE` を返します。
- ページの **Export** はこの流れで動作します。ポーリングで `ready` になると自動でダウンロードが始まり、生成された変更履歴の件数とダウンロード開始を知らせるメッセージが表示され、15 分以内であれば再ダウンロードできます。このメッセージはファイルが生成されてダウンロードが始まったことだけを表し、実際にディスクへ保存されたかどうかはブラウザー次第です。

### API とエラー処理

エンタープライズ版の API はすべて `/api/departmentPro` の下にあります。

| メソッド | パス | operationId | 権限 | 用途 |
| --- | --- | --- | --- | --- |
| GET | `/api/departmentPro/users/{userId}/superiorCandidates` | `departmentProListSuperiorCandidates` | read | 直属の上司の候補。`blockedReason` 付き |
| GET | `/api/departmentPro/users/{userId}/reportingChain` | `departmentProGetReportingChain` | read | 上方向のレポートグラフ |
| POST | `/api/departmentPro/imports/validate` | `departmentProValidateImport` | manage | インポート内容をチェック（書き込みなし） |
| POST | `/api/departmentPro/imports` | `departmentProCreateImport` | manage | インポートを実行 |
| GET | `/api/departmentPro/directSuperiors/conflicts` | `departmentProListDirectSuperiorConflicts` | read | 一時停止された直属の上司と部門責任者の循環 |
| POST | `/api/departmentPro/directSuperiors/revalidate` | `departmentProRevalidateDirectSuperiors` | manage | 再照合（一時停止のみで復元はしない） |
| GET | `/api/departmentPro/changeLogs` | `departmentProListChangeLogs` | manage | 変更履歴の一覧 |
| GET | `/api/departmentPro/changeLogOperators` | `departmentProListChangeLogOperators` | manage | 操作者の候補 |
| GET | `/api/departmentPro/changeLogDays` | `departmentProListChangeLogDays` | manage | 指定した月（`month=YYYY-MM`）で記録のある日付。カレンダーのドット表示用 |
| POST | `/api/departmentPro/changeLogExports` | `departmentProCreateChangeLogExport` | manage | エクスポートを作成 |
| GET | `/api/departmentPro/changeLogExports/{exportId}` | `departmentProGetChangeLogExport` | manage | エクスポートの状態 |
| GET | `/api/departmentPro/changeLogExports/{exportId}/file` | `departmentProDownloadChangeLogExport` | manage | エクスポートファイルをダウンロード |
| POST | `/api/departmentPro/changeLogExports/{exportId}/cancel` | `departmentProCancelChangeLogExport` | 作成者本人（元のセッションまたは元の Key）。manage は不要 | エクスポートを取り消す |

候補 API の `draft` パラメーターは、現在の編集パネルで未保存の主部門と責任者の設定です（JSON：`{ assignments: [{ departmentId, isPrimary, isLeader }] }`、2 KB 以内）。これにより、グレーアウトが未保存の変更に基づいて行われます。省略可能な `departmentId` は候補をその部門と下位部門の既存メンバーに限定し、`unassigned=true` は未割り当ての人だけを一覧表示します。検索語を指定した場合はすべての部門から探します。メンバー編集パネルの直属の上司を選ぶダイアログは、この 2 つのパラメーターで部門ごとに閲覧し、その人の主部門から始まります。

| ステータス | reason | 発生する場面 | 対処 |
| --- | --- | --- | --- |
| 400 | `REPORTING_CYCLE` | 通常の保存（メンバー編集での直属の上司の保存、主部門や責任者設定の変更、部門情報での責任者や上位部門の変更など）で循環レポートが生じる。`code` は `FAILED_PRECONDITION` | `metadata.chain` に沿って調整する |
| 400 | `IMPORT_INVALID` | インポート実行時の再検証で問題が見つかった（インポート後に新たに生じる循環レポートを含む） | `metadata.issues` を読み、修正してから検証 API でやり直す |
| 400 | `IMPORT_LIMIT_EXCEEDED` | 部門 2,000 件またはメンバー 20,000 行を超えた | 分割してインポートする |
| 413 | `BODY_TOO_LARGE` | リクエストボディが上限を超えた | リクエストを小さくする |
| 409 | `LOCK_TIMEOUT` | ほかの人が部門を変更中 | 少し待ってから再試行する |
| 400 | `INVALID_INPUT` | 直属の上司が 10 人を超えた、`draft` が長すぎるなど | `message` に従って修正する |
| 409 | `EXPORT_IN_PROGRESS` | このアカウントにはすでに生成中のエクスポートがある | 終了するか取り消してからエクスポートする |
| 503 | `EXPORT_STORAGE_UNAVAILABLE` | アプリにプライベートディスクが設定されていない | プライベートディスクを設定してからエクスポートする |
| 410 | `EXPORT_NOT_READY` | ダウンロード時にファイルが準備できていない、期限切れ、置き換え済み、取り消し済み、またはエクスポートが終了している | もう一度エクスポートする |
| 403 | `AUTHORIZATION_DENIED` | `department.read` / `manage` がない。`error.status` は `PERMISSION_DENIED` | 必要な権限を付与する |

## AI 開発の制約と検証

### 読むべき Skill と契約

エージェントには、まずコミュニティ版の Skill `nocobase-app-plugin-department` を、次にエンタープライズ版の Skill `nocobase-app-plugin-department-pro` を読ませます。後者はインポートテンプレートの形式と制限、直属の上司と `type: 'direct'`、ページのオプション、ダウングレード時の動作を説明しています。プラグインをアップグレードしたら読み直し、ルート id、operationId、`fallback` の値が変わっていないか確認してください。

### 守るべき境界

- アプリのコードで直属の上司テーブルを直接読み書きしないでください。必ずコミュニティ版の保存 API の `extensions.direct`、エンタープライズ版の API、または拡張ポイントを通します。
- 上司を利用するときは `fallback` を処理してください。エンタープライズ版が必ず有効だと仮定したり、`noDirectSuperior` をエラーとして扱ったりしないでください。
- インポートでは先に検証 API を呼び出してください。実行 API が失敗した場合は `IMPORT_INVALID` の問題を基準にし、全体の検証を回避するために複数のリクエストに分けないでください。
- コミュニティ版のルート、テーブル、データ範囲キーを上書きしないでください。エンタープライズ版のページはコミュニティ版の設定グループかアプリのメニューに配置します。
- 変更履歴は一覧 API でページングし、`asOf` を渡し返して読み取ってください。データを読むためにエクスポート API を呼び出さないでください。エクスポートファイルは開始した人のブラウザーでのダウンロード専用です。

### 検証方法

```prompt
エンタープライズ版を検証してください。無効にしてから再び有効にした後も、みんなの上司と見られる契約が変わっていないか。エラーのあるファイルをインポートしたときに、1 件も書き込まれていないか。
```

変更の大きさに見合った範囲で確認します。

- エンタープライズ版を有効・無効にする前後で、同じユーザーの `superiorsOf(..., { type: 'direct' })` の結果がフォールバックのルールに従い、`fallback` の値が正しいこと。見られる契約がまったく同じであること。
- エラーのあるインポートリクエストでは部門も所属も一切書き込まれず、同じリクエストを修正すると実行に成功すること。
- 循環レポートを生む直属の上司を設定すると、`REPORTING_CYCLE` と循環チェーンが返ること。
- 無効化している間に競合を作ってから再有効化すると、一時停止された直属の上司が競合一覧に表示され、`superiorsOf` に使われないこと。

テストの組み立て方は[テストと受け入れ](../../developing-apps/testing-and-acceptance.md)を参照してください。これらは組み込み後の受け入れ要件です。エージェントには、実際の変更、実行したチェック、未検証の項目を報告させてください。
