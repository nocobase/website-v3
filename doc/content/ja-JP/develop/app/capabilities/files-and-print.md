---
title: ファイルストレージとテンプレート印刷
metaDescription: NocoBase 3 アプリでファイル Repository、ストレージ接頭辞、プレビュー、利用状況登録、および Skill ベースの DOCX/XLSX/PPTX/PDF テンプレート印刷を組み込む方法を解説します。
---

NocoBase 3 では、ファイル管理とテンプレート帳票出力を 2 つのパッケージで扱います。

- **`@nocobase/app-plugin-file`**：ファイル Repository、アップロードと配信のルートヘルパー、クライアントとサーバーのマネージャー、ディスク単位のサイズ制限、イジェクト可能な **ファイルストレージ** 診断画面（`/settings/file-storage`）を提供します。ファイルコレクション、Drive ディスク設定、業務リレーション、認可はアプリ側が所有します。
- **`@nocobase/app-plugin-template-print`**：ランタイムプラグインを含まない **Skill 専用パッケージ** です。Coding Agent が認可済みデータから DOCX、XLSX、PPTX および任意の PDF を生成するアプリ機能を実装するための仕様と検証手順を提供します。

管理画面（**システム設定 › データとファイル › ファイルストレージ**）でのディスク状態確認や接続テストについては[ファイルストレージ](../../../manual/foundation/file-storage.md)を、Drive ディスク設定は[サポートユーティリティ](../../framework/support-utilities.md)を参照してください。

## ファイルストレージとアップロード（`@nocobase/app-plugin-file`）

### 前提条件とファイルコレクション

`@nocobase/app-plugin-file/server` と `@nocobase/app-plugin-file/client` を登録したあと、アプリ側で次を準備します。

1. Drive ディスク（`local` や S3/OSS バケットなど）を設定する。
2. `database/main/migrations/` にアプリ所有のファイルコレクションを作成する。必須カラムは `id`（UUID）、`disk`、`key`、`filename`、`ext`、`mimeType`、`size`、`createdAt`、`updatedAt` で固定です。`contentUrl` はレスポンス時に導出され、DB には保存しません。実行時クエリでは `@nocobase/app-plugin-file/server` の `FILE_COLUMNS` を利用できますが、マイグレーションでは各カラムを明示してください。
3. `defineFileRepositoryApiRoutes()` でリソース名、コレクション、ディスク、`storagePrefix`、`accessPath`、`policy`、公開する `actions` を宣言する。

### ファイルルートと格納ディレクトリを宣言する

```ts
import { defineFileRepositoryApiRoutes } from '@nocobase/app-plugin-file/server';

const fileRoutes: ReturnType<typeof defineFileRepositoryApiRoutes> =
  defineFileRepositoryApiRoutes({
    repositories: [
      {
        name: 'invoiceAttachments',
        collection: 'invoice_files',
        connection: 'main',
        disk: 'local',
        storagePrefix: 'invoices',
        accessPath: '/uploads/invoices',
        accessMode: 'stream',
        policy: {
          read: {
            scope: true,
            fields: ['id', 'filename', 'ext', 'mimeType', 'size', 'createdAt', 'updatedAt'],
          },
          create: { scope: true },
          update: false,
          delete: { scope: true },
        },
        actions: {
          findMany: { maxLimit: 100 },
          findOne: {},
          deleteOne: {},
          uploadOne: {},
          uploadMany: { maxFiles: 10 },
        },
      },
    ],
  });

export default fileRoutes;
```

主なルート仕様：

- `disk` は Drive バックエンド、`storagePrefix` はディスク内の静的な格納ディレクトリ（クライアント入力から組み立てないこと）、`accessPath` は配信 URL パスを指定します。
- `actions` に列挙した `POST /api/<name>/<action>`（`uploadOne`、`uploadMany`、`findMany`、`findOne`、`deleteOne` など）のみが公開され、`/api/swagger` に自動記載されます。
- `policy` は必須で、アップロードも `policy.create` に従います（`create: false` はリクエスト本文を読む前に `403 WRITE_FORBIDDEN` で拒否され、アップロードは任意の業務フィールドを受け付けないため必須列は `create.defaults` で補います）。
- **非公開ファイルの保護**：標準の `GET <accessPath>/<uuid>.<ext>` 配信ルートは公開扱いで Repository `policy` の対象外です。非公開添付ファイルでは `/<name>/<action>` と `<accessPath>/*` の双方にアプリ側の認証と認可ミドルウェアを適用する（共有ルーターでの `router.use('*', ...)` は避ける）か、アプリ所有の保護済みダウンロードルートで配信してください。
- `accessMode: 'stream'` は添付としてストリーミング返却し、`'redirect'` は S3/OSS ディスクで 5 分間有効な署名付き添付 URL へリダイレクトします（ローカルディスクではストリームにフォールバック）。

### サーバーとクライアントのマネージャーを使う

サーバー側では `@nocobase/app-plugin-file/server` の `serverFileRepositoryManagerToken` を解決します（`createCollection` の論理名、一致する `disk`/`storagePrefix`/`accessPath`、必要に応じて最外層の `transaction` を渡します）。

```ts
import { serverFileRepositoryManagerToken } from '@nocobase/app-plugin-file/server';

const manager = container.resolve(serverFileRepositoryManagerToken);
const files = manager.repository('invoice_files', {
  connection: 'main',
  disk: 'local',
  storagePrefix: 'invoices',
  accessPath: '/uploads/invoices',
  policy: { read: true, create: true, update: false, delete: false },
});
const { record } = await files.uploadOne({ file });
```

クライアント側では `@nocobase/app-plugin-file/client` の `clientFileRepositoryManagerToken` に宣言済みリソース名を渡します。

```ts
const manager = useService(clientFileRepositoryManagerToken);
const files = manager.repository('invoiceAttachments');
const { record } = await files.uploadOne({ file });
const rows = await files.findMany({ limit: 20 });
```

### 利用状況の登録とディスク単位のサイズ上限

- **ディスクごとのアップロード上限**：`drive.disks.<disk>.maxFileSizeMb`（既定 `20` MiB）を設定します。ファイルルートは `maxSize` 未指定時にこの値を参照し、独自アップロードルートでは `assertFileUploadSize`、クライアントでは `useFileUploadLimit(disk?)` で参照できます。
- **ファイルストレージ設定画面への登録**：サーバー ServiceProvider の `boot()` で `serverFileRepositoryManagerToken.registerUsage({ id, title, plugin, collection, disk, download })` を呼び出すと、**システム設定 › データとファイル › ファイルストレージ**（`/settings/file-storage`、イジェクト可能ユニット `fileStorage`）に機能ごとのファイル数と容量が表示されます。`GET /api/file/storage` と `POST /api/file/disks/{disk}/check` を省略したい場合は `createFileServerPlugin({ storageManagementRoutes: false })` を使用します。

### UI Library のアップロードとプレビューコンポーネント

デフォルトテンプレートには `client/extensions/nocobase-file-component-ui/`（`FileUploadField`、`FileList`、`FileThumbnail`、`FilePreviewDialog`）が事前導入されています。未導入の場合は `pnpm exec shadcn add @nocobase/file-component-ui` または `@nocobase/attachment-list` で追加します。

| ファイル形式 | プレビュー方式 | アクセス要件 |
| --- | --- | --- |
| DOCX、XLSX、PPTX | ローカル `@silurus/ooxml` ビューアー（外部送信なし） | 同一オリジンセッション Cookie（Vite で `optimizeDeps.exclude: ['@silurus/ooxml']`） |
| 画像、PDF、テキスト、Markdown、音声、動画 | 標準プレビューコンポーネント（PDF は同一オリジン `blob:`） | 同一オリジンセッション Cookie または CORS |
| 旧形式 DOC、XLS、PPT、OpenDocument | Office Online フォールバック | インターネットから到達可能な絶対 URL（アプリセッション不可） |

## テンプレート印刷（`@nocobase/app-plugin-template-print`）

`@nocobase/app-plugin-template-print` は **Coding Agent 向けの Skill とリファレンスのみ** を含みます。Client、Server、CLI のランタイムプラグイン、テンプレートテーブル、共通描画エンドポイントは提供しません。`client/plugins.ts` や `server/plugins.ts` には登録しないでください。

### Skill の導入と同期

互換バージョンを `devDependencies` に導入し、Skill を同期します。

```bash
pnpm nocobase skills sync
```

Coding Agent が `nocobase-app-plugin-template-print` を読み込めることを確認したうえで、アプリ内に以下の方針で実装します。

- **DOCX、XLSX、PPTX** テンプレートに適したレンダラーをサーバー側の保護済みルートに組み込み、データ取得と描画を分離する。
- 呼び出しユーザーのレコード、フィールド、リレーション、添付ファイルの権限をそのまま適用する。
- 空明細、繰り返し行、ロケールとタイムゾーン書式、画像や QR コード埋め込み、成功や失敗やタイムアウト時の一時ファイル削除を実装する。
- **PDF 変換**は要件がある場合のみ追加し、デプロイ環境の変換ツール、日本語を含む CJK フォント、改ページを実機検証する。

まずはアプリ所有の固定テンプレート 1 件と同形式ダウンロードから着手し、必要に応じてテンプレート管理や PDF 変換へ拡張してください。

## シナリオと Coding Agent プロンプト

### 例：非公開の注文添付ファイル

```text
@nocobase/app-plugin-file を使い、注文詳細ページに非公開添付ファイルのアップロード、
一覧、プレビューを追加してください。マイグレーションで添付コレクションを作成し、
Drive ディスクと静的な storagePrefix を設定し、defineFileRepositoryApiRoutes() で
操作と policy を宣言してください。
メタデータ API とコンテンツ配信パスの両方に注文アクセス権限チェックを適用し、
非公開ファイルを公開 accessPath のままにしないでください。
client/extensions/nocobase-file-component-ui/ の FileUploadField、FileList、
FilePreviewDialog を再利用し、物理オブジェクト削除方針を別途定義して、
無権限アップロード、不正ダウンロード、DOCX と PDF プレビューを検証してください。
```

### 例：権限連動の注文 DOCX / PDF 出力

```text
nocobase-app-plugin-template-print Skill に従って、注文詳細ページに「注文書をダウンロード」
機能を追加してください。固定 DOCX テンプレートに注文情報、明細行、合計を差し込み、
サインイン中ユーザーのレコードとフィールド権限を再利用してください。
まず DOCX 出力を実装し、PDF 変換は変換ツールとフォントの前提を確認してから追加してください。
0 件と複数件の明細、権限外レコードとフィールドの拒否、一時ファイル削除、実際の出力ファイルの
表示確認まで検証してください。
```

## 開発上の制約と検証

- **メタデータとファイル本体を個別に保護する**：標準の `accessPath` ルートは認証と Repository `policy` の対象外です。未認証、無権限、許可済みアカウントで API とダウンロード URL の両方をテストしてください。
- **メタデータ削除では物理オブジェクトは消えない**：`deleteOne` は DB 行のみ削除します。また `disk` や `storagePrefix` の変更は既存ファイルを移動しません。必要に応じて孤立ファイルのクリーンアップを実装してください。
- **`storagePrefix` は静的なサーバー設定に限定する**：リクエストパラメーターから保存先パスを受け取らないでください。
- **生成ファイルを実際に開いて検証する**：HTTP 200 のみで完了とせず、展開した XML とメディア、さらに対象ビューアーで実ファイルの値、合計、改ページ、フォントを確認してください。

関連ガイド：[権限とデータアクセスルール](authorization-and-data-rules.md)、[HTTP と Repository ルート](../../framework/http-and-repository-routes.md)、[プラグイン管理](plugin-management.md)、[プラグインのイジェクトと上書き](plugin-eject.md)、[アプリの開発を続ける](../../../getting-started/develop-your-first-app.md#改善して開発を続ける)、[テストと検証](../engineering/testing-and-checks.md)。
