---
title: ファイルストレージ
metaDescription: "NocoBase 3 サーバーで @nocobase/drive（ローカル、S3、Alibaba Cloud OSS ディスク）と @nocobase/app-plugin-file（業務ファイルテーブル、ストリーミングアップロードと非公開ダウンロード、トランザクションロールバック時のクリーンアップ、本番設定）を使うための実践ガイドです。"
---

NocoBase 3 ではファイルストレージを 2 層に分けて設計しています。下層の `@nocobase/drive`（`@nocobase/app-server/drive` と連携）がローカルファイルシステム、S3 互換オブジェクトストレージ、Alibaba Cloud OSS の差異を吸収し、コンテナのシングルトン `driveManagerToken` を提供します。上層の組み込みプラグイン `@nocobase/app-plugin-file` はその上で、業務ファイルテーブルの Repository、ストリーミングアップロードとコンテンツ配信ルート、ディスク別のアップロード上限、トランザクションロールバック時のクリーンアップ機能を提供します。

既定テンプレートでは `server/app.ts` に `DriveProvider` が登録され、`server/config/drive.ts` に非公開ローカルディスク `local`（ディレクトリは `paths.storage()`）が事前設定されており、`server/plugins.ts` には `@nocobase/app-plugin-file/server` も登録済みです。**ローカル開発では追加設定なしで、そのままオブジェクトの読み書きや業務添付ファイル API の組み込みを始められます**。

> [!TIP]
> 管理画面でディスクの追加・変更・チェックや利用状況の確認を行う手順は、ユーザーマニュアルの [ファイルストレージ](../../../manual/foundation/file-storage.md) を参照してください。小容量バイナリカラムとファイルテーブルの使い分けは [コレクションとフィールド](../database/collections.md)、マルチインスタンスの共有ストレージ要件は [デプロイ](../deployment.md) を参照してください。

## 2 層の役割分担と選び方

| 観点 | 下層ドライバー層（`@nocobase/drive`） | 業務ファイル層（`@nocobase/app-plugin-file`） |
| --- | --- | --- |
| 適した用途 | 一時エクスポート帳票やビルド成果物など、独立したファイルテーブルが不要な生オブジェクトの読み書き | 業務添付ファイル、アバター、請求書、契約書など、メタデータテーブル、HTTP アップロード、フロントエンドプレビューが必要な場面 |
| 主な入り口 | `driveManagerToken` | `serverFileRepositoryManagerToken`、`defineFileRepositoryApiRoutes` |
| メタデータとルート | DB レコードを書き込まず、HTTP ルートも提供しない | 業務ドメインごとに独立したファイルテーブルを管理し、アップロード、照会、コンテンツ配信ルートを自動生成 |
| 上限管理と整合性 | `getUploadLimit(disk)` で上限参照は可能だが、直接書き込みには HTTP サイズガードが掛からない | ストリーミング multipart のサイズおよび件数ガード、アップロード失敗時の補償削除、トランザクション `afterRollback` クリーンアップ |

## クイックスタート

### シナリオ 1：生オブジェクトを直接読み書きする（`@nocobase/drive`）

ファイルメタデータテーブルを持たずに生ファイルだけを読み書きしたい場合は、コンテナから `driveManagerToken` を解決し、`drive.use(diskName?)` でディスクインスタンスを取得します。

```ts
// server/services/export-report.ts
import type { Application } from '@nocobase/app-server/application';
import { driveManagerToken } from '@nocobase/app-server/drive';

export async function saveDailyReport(
  app: Application,
  reportDate: string,
  csvContent: string,
): Promise<Uint8Array> {
  const drive = app.container.resolve(driveManagerToken);
  const disk = drive.use(); // ディスク名を省略すると drive.default を使用（既定テンプレートでは local）
  const key = `reports/${reportDate}.csv`;

  await disk.put(key, csvContent, { contentType: 'text/csv; charset=utf-8' });
  return disk.getBytes(key);
}
```

- **オブジェクトキーはディスクルートからの相対パスにする**：`reports/2026-09-10.csv` のような相対パスを渡し、OS の絶対パス、完全な URL、事前に URL エンコードしたパスは渡さないでください。
- **シングルトンを再利用しファイルプラグインを経由しない**：`drive.use(name)` は初回利用時にドライバーインスタンスを生成し、そのディスクの設定が変更されるまでキャッシュします。直接書き込みではファイルメタデータレコードは作成されず、ファイルプラグインのアップロード上限も適用されません。
- **ディスクは実行中に変更される可能性がある**：操作ごとに `drive.use()` を呼び出し、ディスクインスタンスや既定ディスク名をサービスのフィールドに保持しないでください。ファイル書き込み時はディスク名とオブジェクトキーを一緒に記録し、読み込み時は `useRecorded()` で記録されたディスクを開きます。別のインスタンスがそのディスクを追加した直後であれば、`useRecorded()` が先に設定を 1 回再読み込みします。データベースのトランザクション内では呼び出さないでください。

```ts
const name = app.config.get<AppDriveConfig>('drive')!.default;
await drive.use(name).put(key, content);
// { disk: name, key } を業務レコードに保存

const disk = await drive.useRecorded(record.disk);
const stream = await disk.getStream(record.key);
```

### シナリオ 2：業務添付ファイルのアップロードとダウンロード（`@nocobase/app-plugin-file`）

`@nocobase/app-plugin-file` はサイト全体の添付ファイルを 1 つの巨大テーブルに混在させず、業務ドメインごとに独立したファイルテーブルを管理します。次の 2 ステップで一連の流れを構築できます。

#### ステップ 1：業務ファイルテーブルのマイグレーションを作成する

`database/main/migrations/` にマイグレーションを作成し、規約で定められた 9 個の固定列を明示的に記述して必要なインデックスを追加します。

```ts
// database/main/migrations/202609100001_create_order_attachments.ts
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202609100001_create_order_attachments',
  async up({ builder }) {
    await builder.createCollection('orderAttachments', (collection) => {
      collection.uuid('id').primary().notNull();
      collection.string('disk', { length: 255 }).notNull();
      collection.string('key', { length: 512 }).notNull();
      collection.text('filename').notNull();
      collection.string('ext', { length: 32 }).notNull();
      collection.string('mimeType', { length: 255 }).notNull();
      collection.bigInt('size').notNull();
      collection.datetime('createdAt').notNull();
      collection.datetime('updatedAt').notNull();

      collection.index(['disk']);
      collection.index(['disk', 'key']);
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orderAttachments');
  },
});

export default migration;
```

- **マイグレーションでは `FILE_COLUMNS` をインポートしない**：マイグレーションは履歴スナップショットであるため、列を 1 つずつ明示的に記述してください。実行時クエリで全ファイル列を取得したい場合は、`@nocobase/app-plugin-file/server` から `FILE_COLUMNS` をインポートして使います（例：`select: (s) => s.fields(...FILE_COLUMNS)`）。`contentUrl` はレスポンス時に動的生成され、DB には保存されません。
- **追加する業務列は NULL 許容または既定値付きにする**：アップロード API はクライアントからの業務フィールドを受け取りません。フォーム画面では先にファイルをアップロードして `id` を取得し、業務データの保存リクエストでレコードに紐付けます。

#### ステップ 2：保護された添付ファイルルートを宣言してマウントする

`defineFileRepositoryApiRoutes()` でメタデータ、ストリーミングアップロード、コンテンツ配信の各ルートを生成し、公開パスに認証ガードを掛けます。

```ts
// server/routes/order-attachments.ts
import type { Application } from '@nocobase/app-server/application';
import {
  defineApiRoutes,
  defineRootRoutes,
  type AppRouteContribution,
} from '@nocobase/app-server/router';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import {
  defineFileRepositoryApiRoutes,
  type FileRepositoryApiActions,
} from '@nocobase/app-plugin-file/server';
import { Hono } from 'hono';

const attachmentActions: FileRepositoryApiActions = {
  findMany: { maxLimit: 100 },
  findOne: {},
  deleteOne: {},
  uploadOne: {},
  uploadMany: { maxFiles: 10 },
};

const generatedRoutes = defineFileRepositoryApiRoutes({
  repositories: [
    {
      name: 'orderAttachments',
      collection: 'orderAttachments',
      disk: 'local',
      storagePrefix: 'orders/attachments',
      accessPath: '/uploads/order-attachments',
      accessMode: 'stream',
      policy: {
        read: {
          scope: true,
          fields: [
            'id',
            'filename',
            'ext',
            'mimeType',
            'size',
            'createdAt',
            'updatedAt',
          ],
        },
        // create で fields を宣言しないことでクライアントのメタデータ偽装を拒否しつつ、アップロード経路による管理ファイル列の書き込みを許可
        create: { scope: true },
        update: false,
        delete: { scope: true },
      },
      actions: attachmentActions,
    },
  ],
});

const protectedApiRoutes = defineApiRoutes<Application>(async (app) => {
  const auth = app.container.resolve(authenticationToken);
  const router = new Hono();

  // 公開アクションの正確なパスにのみガードを適用し、router.use('*', ...) は使わない
  for (const action of Object.keys(attachmentActions)) {
    router.use(`/orderAttachments/${action}`, auth.required());
  }
  for (const contribution of generatedRoutes) {
    if (contribution.scope === 'api') {
      router.route('/', await contribution.createRouter(app));
    }
  }
  return router;
});

// ログイン済みメンバー間で共有閲覧できる場合はコンテンツルート接頭辞を保護。
// 業務レコード単位の認可が必要な場合はこれを省略し、後述の専用ダウンロード API を使用
const protectedContentRoutes = defineRootRoutes<Application>(async (app) => {
  const auth = app.container.resolve(authenticationToken);
  const router = new Hono();

  router.use('/uploads/order-attachments/*', auth.required());
  for (const contribution of generatedRoutes) {
    if (contribution.scope === 'root') {
      router.route('/', await contribution.createRouter(app));
    }
  }
  return router;
});

export const orderAttachmentRoutes: readonly AppRouteContribution<Application>[] =
  [protectedApiRoutes, protectedContentRoutes];
```

`...orderAttachmentRoutes` を `server/routes/index.ts` に組み込むと利用できるようになります。

- **アップロードとコンテンツ配信ルート**：`POST /api/orderAttachments/uploadOne` と `uploadMany` は `multipart/form-data`（フィールド名は **必ず `file`**）を受け取り、成功時に HTTP `201` とベースパス付きの `contentUrl` を返します。コンテンツ取得パスは `GET /uploads/order-attachments/<uuid>.<ext>` です（拡張子がない場合はドットを省略します。`accessPath` 省略時の既定値は `/uploads/<name>` で、接頭辞が衝突すると起動時にエラーになります）。
- **フロントエンド連携と組み込みコンポーネント**：フロントエンドでは `@nocobase/app-plugin-file/client` から `clientFileRepositoryManagerToken` を解決して `manager.repository('orderAttachments')` を呼び出し、`useFileUploadLimit(disk?)` で現在ディスクの上限を取得できます。既定テンプレートの `client/extensions/nocobase-file-component-ui/` にはアップロード、一覧、プレビューコンポーネントが同梱されています（画像、PDF、プレーンテキスト、Markdown、音声／動画、およびローカルでの DOCX / XLSX / PPTX 表示に対応）。読み取りポリシーには上記の表示用 7 列を含め、`disk` と `key` はフロントエンドへ露出しないようにします。

## 開発時に把握しておくべき 3 つの核心境界

### 業務レコード単位での非公開添付ファイルの認可

`defineFileRepositoryApiRoutes()` が生成するルートには既定で認証が掛かっておらず、**`entry.policy` が適用されるのは `/api/<name>/<action>` のみで、コンテンツルート `<accessPath>/:file` には適用されません**。

- **ログインメンバー間で共有閲覧する場合**：上記の例のように root 貢献ルートの `${accessPath}/*` へ `auth.required()` を設定してください（SPA や他ルートまで誤って遮断するため、`router.use('*', ...)` は使わないでください）。
- **所属する業務レコード単位で認可する場合（契約書、請求書など）**：**生成された root コンテンツルートはマウントせず**（`protectedApiRoutes` のみエクスポート）、専用のダウンロード API を実装します。まず業務データポリシーでレコードの帰属を検証し、クラウドストレージなら `files.getDownloadUrl(record)` で 5 分間有効な署名付き URL へ 302 リダイレクト、ローカルディスクならストリーミング返却します。

```ts
// 保護されたカスタム API ルート内で使用（auth.required({ scopedKeys: true }) と authz.guard(ORDERS_VIEW) を適用済み）
const orderPolicy = await c.var.authz.policy(ORDERS_VIEW);
const order = await db
  .repository<{ id: string; invoiceFileId?: string | null }>('orders')
  .withPolicy(orderPolicy)
  .findOne({ filter: { id: orderId } });
if (!order || order.invoiceFileId !== fileId) {
  throw new ApiError({ status: 'NOT_FOUND', reason: 'ATTACHMENT_NOT_FOUND', domain: 'orders', message: 'Attachment not found.' });
}

const files = fileManager.repository('orderAttachments', {
  disk: 'local',
  storagePrefix: 'orders/attachments',
  accessPath: '/uploads/order-attachments',
  policy: { read: true, create: false, update: false, delete: false },
});
const record = await files.findOne({ filter: { id: fileId } });
const disk = record ? drive.use(record.disk) : undefined;
if (!record || !disk || !(await disk.exists(record.key))) {
  throw new ApiError({ status: 'NOT_FOUND', reason: 'ATTACHMENT_NOT_FOUND', domain: 'orders', message: 'Attachment not found.' });
}

c.header('Cache-Control', 'private, no-store');
const signedUrl = await files.getDownloadUrl(record);
if (signedUrl) {
  return c.redirect(signedUrl, 302);
}

const encodedName = encodeURIComponent(record.filename).replace(
  /['()*]/g,
  (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
);
const stream = await disk.getStream(record.key);
c.header('Content-Type', record.mimeType || 'application/octet-stream');
c.header('Content-Length', String(record.size));
c.header('X-Content-Type-Options', 'nosniff');
c.header('Content-Security-Policy', "sandbox; default-src 'none'");
c.header('Content-Disposition', `attachment; filename*=UTF-8''${encodedName}`);
return c.body(Readable.toWeb(stream) as ReadableStream<Uint8Array>);
```

組み込みのコンテンツルートにも次の 2 つのセキュリティ強化が備わっています。

- **`stream` と `redirect` モード**：既定の `accessMode: 'stream'` はサーバー側でセキュリティヘッダーを付与してストリーミング配信します。`accessMode: 'redirect'` は `Content-Disposition: attachment` を強制できる S3 / OSS ディスクに対してのみ 5 分間の署名付き URL へリダイレクトし、ローカル `fs` やカスタムドライバーは自動でストリーミング配信にフォールバックします。これにより、アップロードされた HTML や SVG が同一オリジンやストレージドメイン上で実行されるのを防ぎます。
- **厳格な接頭辞とレコード検証**：`storagePrefix` の既定値は `'objects'`（ディスク直下は `''`）であり、必ず信頼できるサーバー側の静的設定としてください。リクエストパラメーターを連結してはなりません。コンテンツルートは `record.disk === entry.disk` かつ `record.key` が `<storagePrefix>/<id>.<ext>` に厳密一致するレコードのみを通過させます。

### アップロードサイズ、ファイル数、ファイル形式の境界

- **ディスク別とアクション別の上限**：未設定時の 1 ファイル上限は既定で **`20` MiB**（`drive.disks.<disk>.maxFileSizeMb`）です。ルートアクションの `uploadOne.maxSize` / `uploadMany.maxSize`（バイト単位）がより高い優先順位を持ち、`uploadMany.maxFiles` の既定値は `20` です。上限超過時はストリーミング中に即座に中断し、`413 FILE_TOO_LARGE`、`413 BODY_TOO_LARGE`、または `400 TOO_MANY_FILES` を返します。サーバー側の直接書き込みは HTTP ガードを通らないため、事前に `assertFileUploadSize(file, drive.getUploadLimit(disk))` を呼び出してください。
- **ボディ読み込み前に書き込みポリシーを評価**：`policy` が関数 `(principal) => RepositoryPolicy` でプリンシパルを解決できない場合や `policy.create === false` の場合、アップロードデータを 1 バイトも読み込む前に `403 PRINCIPAL_REQUIRED` / `403 WRITE_FORBIDDEN` を返します。アップロード経路では `create.scope` と `create.defaults`（例：`ownerId` の自動設定）が自動で引き継がれ、書き込み可能フィールドが `FILE_COLUMNS` に置き換えられます。
- **MIME ホワイトリストやウイルススキャンは非内蔵**：プラグインはファイル名をサニタイズし `MIME` 構文を検証します（不正時は `application/octet-stream` にフォールバック）が、**MIME ホワイトリスト制限、マジックバイト検査、ウイルススキャンは行いません**。特定形式のみ許可する業務では、入り口でファイルヘッダーと拡張子を明示的に検証してください。
- **リバースプロキシの上限も連動して引き上げる**：`maxFileSizeMb` を引き上げたら、Nginx や Ingress の `client_max_body_size` も合わせて引き上げてください（multipart のカプセル化ヘッダー分の余裕を含めます）。

### トランザクションアップロードのロールバック時クリーンアップと孤立ファイル

「ファイルのアップロード」と「業務テーブルへの書き込み」を同一の DB トランザクションに含めたい場合は、**最外層** のトランザクション接続 `tx` をファイル Repository に渡します。

```ts
// server/services/attach-order-invoice.ts
import type { Application } from '@nocobase/app-server/application';
import { driveManagerToken } from '@nocobase/app-server/drive';
import {
  assertFileUploadSize,
  serverFileRepositoryManagerToken,
} from '@nocobase/app-plugin-file/server';
import { databaseManagerToken } from '@nocobase/db';

export async function attachOrderInvoice(
  app: Application,
  orderId: string,
  file: File,
): Promise<string> {
  const db = app.container.resolve(databaseManagerToken);
  const drive = app.container.resolve(driveManagerToken);
  const fileManager = app.container.resolve(serverFileRepositoryManagerToken);

  assertFileUploadSize(file, drive.getUploadLimit('local'));

  return db.transaction(async (tx) => {
    const files = fileManager.repository('orderAttachments', {
      disk: 'local',
      storagePrefix: 'orders/attachments',
      accessPath: '/uploads/order-attachments',
      policy: { read: true, create: true, update: false, delete: false },
      transaction: tx,
    });

    // 後続の DB 書き込み失敗でロールバックが発生すると、afterRollback が自動で検証して今回のアップロードオブジェクトを削除
    const { record } = await files.uploadOne({ file });
    await tx.repository('orders').updateOne({
      filter: { id: orderId },
      values: { invoiceFileId: record.id },
    });
    return record.id;
  });
}
```

- **トランザクションロールバックと非トランザクション時の補償処理**：必ず最外層の `tx` を渡してください（ネストされた Savepoint は渡さず、アップロード例外を握りつぶして外側のトランザクションをコミットしないでください）。ロールバック時のオブジェクト削除に失敗した場合、DB トランザクション層がコールバック例外を捕捉して警告ログを記録するため、元の業務ロールバックエラーが上書きされることはありません。一方、**非トランザクションのアップロード** では DB 書き込み失敗時に同期で補償削除を実行し、削除またはコミット状態の検証に失敗すると `FileRepositoryError`（`FILE_CLEANUP_FAILED` / `FILE_COMMIT_UNCERTAIN`）を送出します。
- **メタデータ削除で物理オブジェクトは削除されない**：`deleteOne` / `deleteMany` を呼んでも削除されるのは DB レコードのみで、下層のオブジェクトは残ります。同様に、フロントエンドでアップロード後に送信をキャンセルした場合も孤立ファイルが発生するため、物理削除は保持期間を設けたバックグラウンドの定期ジョブで処理してください。
- **`disk` や `storagePrefix` の変更で既存オブジェクトは移行されない**：変更後に影響を受けるのは新規アップロード分のみです。`storagePrefix` を変更すると既定のコンテンツルートは旧接頭辞のレコードに一致しなくなるため、オブジェクトの移行とレコード `key` の更新を合わせて行ってください。

## 本番設定と運用連携

### S3 互換ストレージと Alibaba Cloud OSS の設定

既定テンプレートは `server/config/drive.ts` の `defineDriveConfig()` で保護対象の `local` ディスク（ディレクトリは `paths.storage()`、環境変数 `APP_STORAGE_DIR` で変更可能）を宣言し、機密キーフィールドを自動でマスクします。Amazon S3（および MinIO、Cloudflare R2、Tencent Cloud COS などの互換サービス）とネイティブの Alibaba Cloud OSS ドライバーはどちらも `@nocobase/drive` に内蔵されており、商用ストレージプラグインの追加は不要です。

> [!IMPORTANT]
> `drive.disks.*` には **`DRIVE_*`、`S3_*`、`OSS_*` の環境変数マッピングは組み込まれておらず、アプリルートの `config.yml` も `${VAR}` を自動展開しません**。`config.yml` または `server/config/drive.ts` の変更はアプリの再起動が必要ですが、**System settings › File storage** で保存した変更は即座に反映されます。本番環境では IAM Role または ECS RAM Role の利用を優先してください。静的キーを使用する場合は保護されたデプロイ設定ファイルまたは暗号化された設定ストアに保存し、コードリポジトリへコミットしないでください。

```yaml
# config.yml（アプリルートに配置）
drive:
  default: ordersS3
  disks:
    # local は server/config/drive.ts から継承。必要な項目のみ上書きし、相対パスで location を上書きしないこと
    local:
      maxFileSizeMb: 20

    # AWS S3（credentials を省略すると AWS SDK の既定認証チェーン / IAM Role を自動使用）
    ordersS3:
      driver: s3
      bucket: acme-orders-attachments
      region: us-east-1
      visibility: private
      supportsACL: false
      maxFileSizeMb: 50
      # MinIO、Cloudflare R2、Tencent Cloud COS などの互換サービス接続時は必要に応じて追加：
      # endpoint: https://s3.example.com
      # forcePathStyle: true
      # credentials:
      #   accessKeyId: your-access-key-id
      #   secretAccessKey: your-secret-access-key

    # ネイティブ Alibaba Cloud OSS（ECS RAM Role を推奨、または静的キーとの二者択一）
    ordersOss:
      driver: oss
      region: oss-cn-hangzhou
      bucket: acme-orders-cn
      internal: false
      visibility: private
      supportsACL: false
      timeout: 600000
      maxFileSizeMb: 50
      credentials:
        provider: aliyun-ecs-ram-role
        # roleName: your-ecs-ram-role
      # 静的キーモード（provider と厳密に排他。混在不可）：
      # credentials:
      #   accessKeyId: your-access-key-id
      #   accessKeySecret: your-access-key-secret
```

3 種類の組み込みドライバーの主要パラメーターと注意点は次のとおりです。

| ドライバー | 必須フィールド | よく使う設定と注意点 |
| --- | --- | --- |
| `fs` | `location`、`visibility` | `url` は `getUrl()` の公開リンク生成にのみ使われ、静的配信のマウントや `getSignedUrl()` には非対応です。設定画面から追加した `fs` ディスクは常に `storage/uploads/<name>` を使用し、他ディスクのディレクトリと重複できません。外部マウントボリュームは `config.yml` またはコード設定に記述してください |
| `s3` | `bucket`、`region`、`visibility` | オブジェクト ACL が無効なバケットでは `supportsACL: false` を明示してください。`cdnUrl` は公開リンクのみに影響し署名付き URL は変更しません。`credentials` を省略すると AWS SDK 既定認証チェーン / IAM Role にフォールバックします |
| `oss` | `region`、`bucket`、`visibility`、`credentials` | `region` は `oss-<region>` 形式が必須です。`credentials` は必須で、`{ accessKeyId, accessKeySecret }`（フィールド名に注意）と `{ provider: 'aliyun-ecs-ram-role', roleName? }` の厳密な二者択一です。カスタム `domain` はパスなしの `https://` オリジンである必要があります（`internal` より優先） |

**マルチインスタンスクラスターでの注意**：コンテナーや複数ノード構成では各インスタンスのローカルディレクトリが互いに分離されています。本番クラスターでは `s3`、`oss`、または共有マウントボリュームを使用し、業務ファイルの公開定義に `disk: 'local'` がハードコードされたままになっていないか確認してください（`drive.default` を変更しても明示指定された `disk` は上書きされません。既存オブジェクトを移行するまでは旧ディスク定義を残してください）。

### 応用設定：利用状況の登録、管理 API、カスタムドライバー

- **カスタムファイルテーブルをシステム設定へ登録する**：`defineFileRepositoryApiRoutes()` で公開したファイルテーブルは **システム設定 › データとファイル › ファイルストレージ** に自動登録されます。業務側で独自にファイルテーブルを管理している場合にのみ、`ServiceProvider.boot()` で手動登録してください。

```ts
// ServiceProvider.boot() 内で実行
if (this.app.container.has(serverFileRepositoryManagerToken)) {
  this.app.container.resolve(serverFileRepositoryManagerToken).registerUsage({
    id: 'orders.invoices',
    title: 'Order invoices',
    collection: 'orderAttachments',
    disk: { default: true }, // { name: 'ordersS3' }、{ default: true }、{ config: 'orders.disk' } を指定可能
    download: 'authenticated', // 'authenticated' | 'public'
  });
}
```

ファイルテーブルにはディスク名を記録する `disk` フィールドとバイト単位の `size` フィールドが必要です。どちらかがないとその機能のファイルを集計できず、設定画面から追加したすべてのディスクが削除できなくなります。登録後は、その機能が書き込み先として使っている間やファイルが残っている間、設定画面から該当ディスクを削除できなくなります。オブジェクトキーを `key` 以外のフィールドに保存している場合は `objectKey: { field, prefix }` で指定してください。

プラグインの設定項目にディスク名を保存する場合は参照を宣言してください。これにより指定されたディスクも削除保護の対象になります。`fields` のパスは設定セクションからの相対指定とし、トップレベルなら `disk`、ネスト項目なら `'artifacts.disk'` のようにセクション名を付けずに記述します。

```ts
defineAppConfig({
  fields: { disk: { type: 'string', references: 'drive.disks' } },
  // ...
});
```

- **管理 API の無効化またはイジェクト**：組み込みのストレージ管理ページ（`/settings/file-storage`）と、参照・チェック・変更用の各 API は、認証および認可プラグインがともに有効な場合に自動登録されます（権限詳細や管理手順はユーザーマニュアルの [ファイルストレージ](../../../manual/foundation/file-storage.md) を参照）。これらの組み込み管理 API を無効化する場合は、`server/plugins.ts` で `createFileServerPlugin({ storageManagementRoutes: false })` を使用します。ページや API をカスタマイズしたい場合は `pnpm nocobase plugin eject file` を実行してください。
- **カスタムストレージ**：コードに固定した設定のディスクが 1 つだけ必要な場合は、`server/config/drive.ts` の `disks` に `DriverContract` を返す引数なしの同期ファクトリー関数を渡します（設定画面では読み取り専用表示になります）。管理者が設定画面からその種類のストレージを追加できるようにしたい場合は、プラグインでドライバーを定義します。`@nocobase/app-server/drive` の `defineDriveDriverVariant()` で設定を宣言してサーバープラグインの `configVariants` に追加し、`boot()` 内で同じく `driveDriversToken` を使ってドライバーを登録します。設定画面はドライバーの `fields` からフォームを自動生成します。独自アイコンや独自フォームを使う場合は、`@nocobase/app-plugin-file/client` の `clientDriveDriversToken` でも登録してください。

## 関連ドキュメント

- 管理画面でのディスク設定、利用状況確認、接続テストガイド：[マニュアル › ファイルストレージ](../../../manual/foundation/file-storage.md)
- アップロードおよび非公開ダウンロードルートへの認証と認可ガード設定：[ルート](routes.md)、[認可](authorization.md)
- 業務ファイルテーブルのマイグレーションとロールバック時の後処理：[データベースマイグレーション](../database/migrations.md)、[トランザクション](../database/transactions.md)
- `drive.disks.*` 設定、認証情報マスク、マルチインスタンス共有ストレージ要件：[設定](configuration.md)、[デプロイ](../deployment.md)
