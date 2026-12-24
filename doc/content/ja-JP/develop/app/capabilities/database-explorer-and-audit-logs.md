---
title: データベースブラウザと監査ログ
metaDescription: NocoBase 3 アプリで @nocobase/app-plugin-database-explorer による読み取り専用スキーマ参照と、@nocobase/audit および Enterprise 版 @nocobase/app-plugin-audit の監査ログを組み込む方法を解説します。
---

NocoBase 3 は、アプリケーションの診断と運用追跡のために 2 つの機能を提供します。

- **`@nocobase/app-plugin-database-explorer`**（Community エディション）：構成済みデータベース接続、論理 Collection、フィールド、物理スキーマを参照する読み取り専用 API と型付きクライアントを提供します。
- **`@nocobase/audit`** と **`@nocobase/app-plugin-audit`**（**Enterprise エディション**）：「誰が、いつ、どのレコードに対して何を行い、成功、失敗、拒否のいずれになったか」を記録します。JSON Lines ファイル出力（`driver: file`）はデフォルトテンプレート付属の `@nocobase/audit` で利用でき、データベース保存（`driver: database`）、**システム設定 › 監査ログ** 画面、保持期間設定、Excel エクスポートには Enterprise 版商用プラグイン `@nocobase/app-plugin-audit` が必要です。

管理画面での操作手順は[データベース](../../../manual/foundation/database.md)および[監査ログ](../../../manual/foundation/audit-logs.md)を参照してください。

## データベースブラウザ（`@nocobase/app-plugin-database-explorer`）

### 登録と読み取り専用スキーマ API の保護

Authentication と Authorization のあとに `@nocobase/app-plugin-database-explorer/server` と `@nocobase/app-plugin-database-explorer/client` を登録します。プラグインは API のみを提供し、ページは含みません（デフォルトテンプレートはアプリ所有のデータベースブラウザ画面を同梱しています）。

画面と 4 つのエンドポイントは共通して `DATABASE_EXPLORER_ACCESS`（`page:database-explorer/access`）を要求します。システム管理者は既に `page:*/access` を保持しており、他ロールへ許可する場合は `{ resource: { type: 'page', id: 'database-explorer' }, actions: [{ action: 'access' }] }` を付与します。

| 参照対象 | エンドポイント（`Cache-Control: private, no-store`） |
| --- | --- |
| 構成済み接続一覧 | `GET /api/databaseExplorer/connections` |
| Collection 一覧（`pageSize` 1〜500、不透明 `pageToken`、任意の `refresh=true`） | `GET /api/databaseExplorer/connections/:connection/collections` |
| 論理 Collection 定義、フィールド、解決警告 | `GET /api/databaseExplorer/connections/:connection/collections/:collection` |
| 物理カラム、インデックス、キー、制約 | `GET /api/databaseExplorer/connections/:connection/collections/:collection/physicalSchema` |

アプリ画面では `@nocobase/app-plugin-database-explorer/client` の `DatabaseExplorerClient`（`allCollections()` はページ巡回を行い上限到達時に `truncated` を返却）を、サーバー側では `listConnections`、`listCollections`、`readCollection`、`readPhysicalCollection`、`DATABASE_EXPLORER_PAGE` を利用できます。4 つのルートは `pnpm nocobase plugin eject database-explorer --list` でイジェクト可能です（[プラグインのイジェクトと上書き](plugin-eject.md)を参照）。

### セキュリティと読み取り専用の境界

- 接続要約は厳格な許可リスト（名前、方言、管理モードのみ）で生成され、パスワード、ユーザー名、ホスト、ポート、ソケットパス、SQLite ファイルパス、TLS 情報を一切返しません。許可リストを広げないでください。
- 書き込みエンドポイントは存在しません。スキーマ変更は必ず[マイグレーションとシード](../database/migrations-and-seeds.md)で行います。なお、管理対象接続での初回読み取り時に内部の `__nocobase_collection_metadata` が初期化されることがありますが、業務テーブルやレコードは変更されません。

## 監査ログ（`@nocobase/audit` と Enterprise 版 `@nocobase/app-plugin-audit`）

### `describeAudit` で業務操作を記録する

既存の認証、認可、入力検証ミドルウェアと並べて、`@nocobase/audit` の `describeAudit(...)` をサーバー業務ルートへ追加します（[ルートと API](../server/routes-and-apis.md)を参照）。

```ts
import { describeAudit } from '@nocobase/audit';

const auditProductUpdate = describeAudit({
  action: 'products.update',
  resource: 'products',
  operationName: {
    ns: 'my-app',
    key: 'audit.products.update',
    defaultValue: 'Update a product',
  },
  target: (context) => ({
    collection: 'products',
    key: context.req.param('id'),
  }),
  captureBody: false,
});

router.patch('/products/:id', auditProductUpdate, ...productUpdateHandlers);
```

- `target` では業務レコード全体ではなくコレクション名と主キーを返します。新規作成のように処理後に主キーが確定する場合は `resolveTargets` を使用します。
- 動的設定更新のように自身で監査記録を行うルートは `describeAudit(false)` で明示的に除外します。
- `operationName` の翻訳キーは `client/locales/`（一覧と詳細画面用）と `server/locales/`（サーバー側の Excel エクスポート用）の **双方** に追加し、`ns` にはアプリの `package.json` の `name`（プラグイン所有ルートではプラグインパッケージ名）を指定します。

### `config.yml` での複数出力先とマスキング設定

`audit.transports` は 1 件の監査イベントを複数の出力先へ配信できます。

```yaml
audit:
  enabled: true
  autoDetect: false
  captureBody: false
  retentionDays: 180
  transports:
    history:
      driver: database
    localFile:
      driver: file
      options:
        path: audit/events.jsonl
        maxFileSizeMB: 50
        retentionDays: 180
  redact:
    fields: [identityNumber, appSecret]
    paths:
      - payload.profile.mobile
      - data.payload.profile.mobile
```

- **`driver: database`**（Enterprise 版 `@nocobase/app-plugin-audit`）：管理画面での検索、絞り込み、Excel（`.xlsx`）エクスポート向けに DB へ保存します。重複書き込みを防ぐため DB 出力先はアプリごとに 1 つにしてください。保持日数は `audit.retentionDays`（`AUDIT_RETENTION_DAYS` または動的設定）で管理され、旧 `auditSettings` テーブルは参照されません。
- **`driver: file`**（`@nocobase/audit` 標準、商用プラグイン不要）：UTC 日付とサイズでローテーションする JSON Lines ファイルを出力します（既定 `maxFileSizeMB: 50`、`retentionDays: 180`）。複数インスタンスでは出力ディレクトリまたは接頭辞を分けてください。
- **機密情報のマスキング**：本文記録時はパスワードやトークンが自動で `******` に置換されます。`captureBody: true` は本当に必要なルートのみ有効化し（先に全体の `captureBody: false` を外す）、ルート単位の `redact: { fields, paths }` とアプリ全体の `audit.redact` を組み合わせて保護します。

![機密フィールドがマスクされ通常項目が保持された監査ログ詳細](https://static-docs.nocobase.com/v3/core/audit-logs/redacted-detail.png)

### 権限、エクスポート、カスタマイズ（Enterprise 版 `@nocobase/app-plugin-audit`）

Enterprise ライセンスを確認のうえ `@nocobase/app-plugin-audit/client` と `@nocobase/app-plugin-audit/server` を登録してマイグレーションを適用すると、**システム設定 › 監査ログ** が有効になります。

![フィルター、対象オブジェクト、結果を表示する監査ログ一覧](https://static-docs.nocobase.com/v3/core/audit-logs/list.png)

![実行者、影響レコード、結果、リクエスト ID を表示する監査ログ詳細](https://static-docs.nocobase.com/v3/core/audit-logs/detail.png)

- **認可**：ページ権限は `pageAccess('settings.auditLogs')`、操作権限は `actionAccess('audit.logs', 'read' | 'manage' | 'export')` です。保持期間を変更する `manage` は人間専用（`humanOnly`）で API キーを拒否し、更新時には空でない設定 `revision` が必須です。エクスポートファイルは要求者本人のみダウンロードできます（有効期限 24 時間、Excel には本文を含みません）。
- **イジェクト可能な画面と API**：`pnpm nocobase plugin eject audit --list` で `auditLogs`、`auditLogsList`、`auditLogDetail`、`auditLogsSettings`、`auditExportDownload` および 8 つの `/api/audit*` ルートをカスタマイズできます。`@nocobase/app-plugin-audit/client/page-kit` と `@nocobase/app-plugin-audit/server/route-kit` を再利用し、スキーマ拡張時は日付範囲検証を保つ `safeExtend()` を使ってください。

## シナリオと Coding Agent プロンプト

### 例：商品更新の監査マスキングと読み取り専用スキーマ参照の統合

```text
1. @nocobase/app-plugin-database-explorer が Authentication と Authorization の後に
   登録されていることを確認し、DatabaseExplorerClient 画面が DATABASE_EXPLORER_ACCESS、
   不透明 pageToken、truncated 表示を守り、接続シークレットや書き込み操作を含まないことを
   確認してください。
2. @nocobase/audit の describeAudit を商品の作成、更新、削除ルートへ追加し（作成では
   resolveTargets を使用し、機密項目をマスク）、client/locales/ と server/locales/ に
   多言語の operationName を追加してください。config.yml の audit.transports を構成し
   （Enterprise 版 @nocobase/app-plugin-audit が導入済みなら driver: database、必要に
   応じて driver: file）、明示的な要件がない限り captureBody は無効のままにしてください。
一般ユーザーによる 403 拒否、マスキング済み監査詳細、言語切替時の操作名翻訳を検証してください。
```

## 開発上の制約と検証

- **データベースブラウザの読み取り専用と非公開境界を守る**：無権限（`403 DATABASE_EXPLORER_FORBIDDEN`）、接続不能（`503`）、存在しない Collection（`404`）、複数ページ巡回をテストしてください。
- **重複監査や機密出力を避ける**：通常の参照クエリやパスワード、API キーを記録しないでください。成功、失敗、拒否の 3 パターンが意図どおり残ることを検証します。
- **ファイル出力と Enterprise 版 DB 監査を区別する**：アプリが標準の `@nocobase/audit` ファイル出力のみか、Enterprise 版 `@nocobase/app-plugin-audit` まで導入しているかを確認し、イジェクト済みユニットがある場合は `pnpm nocobase plugin eject --check` で整合性を検証してください。

関連ガイド：[データベースエンジン](../../framework/database-engine.md)、[マイグレーションとシード](../database/migrations-and-seeds.md)、[ルートと API](../server/routes-and-apis.md)、[動的設定、外観、多言語](config-appearance-and-i18n.md)、[プラグイン管理](plugin-management.md)、[アプリの開発を続ける](../../../getting-started/develop-your-first-app.md#改善して開発を続ける)、[テストと検証](../engineering/testing-and-checks.md)。
