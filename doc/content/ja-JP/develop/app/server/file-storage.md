---
title: ファイルストレージ
metaDescription: "NocoBase 3 サーバーで @nocobase/drive（ローカル FS・S3・OSS・driveManagerToken）と @nocobase/app-plugin-file（ファイル Repository・ストリーミングルート・トランザクションロールバック掃除・ディスク別サイズ上限・診断 API）を用いて安全なファイル管理を実装します。"
---

NocoBase 3 のファイルストレージは 2 層構成です。下層の `@nocobase/drive` がローカルファイルシステムとオブジェクトストレージ（S3・Aliyun OSS）の差異を吸収し、上層のコミュニティプラグイン `@nocobase/app-plugin-file`（`pluginPolicy: "preinstall-and-enable"`）がファイルメタデータ Repository・ストリーミングアップロード／配信ルート・ディスク別アップロードサイズ上限・利用状況登録・診断機能を提供します。

管理画面の **システム設定 › データとファイル › ファイルストレージ** での操作方法は [ファイルストレージ](../../../manual/foundation/file-storage.md) を参照してください。

## 階層構成と責務の境界

| 階層 / パッケージ | 責務 |
| --- | --- |
| `@nocobase/drive` + `@nocobase/app-server/drive` | ストレージドライバー（`fs`・`s3`・`oss`・カスタム同期ファクトリー）、`defineDriveConfig` 検証、コンテナシングルトン `driveManagerToken` |
| `@nocobase/app-plugin-file` | ファイルメタデータ Repository（`FILE_COLUMNS`、`defineFileRepositoryApiRoutes`）、`serverFileRepositoryManagerToken`、`clientFileRepositoryManagerToken`、サイズ上限検証、イジェクト可能な `/settings/file-storage` 診断ページ |
| アプリ / プラグイン | 独自ファイルテーブルのマイグレーション、ディスク設定、レコード／コンテンツ認可、物理オブジェクトのクリーンアップ |

## 下層ストレージドライバー（@nocobase/drive）

### defineDriveConfig によるローカル・S3・OSS ディスク設定

既定テンプレートは `server/app.ts` で `DriveProvider` を登録し、`server/config/drive.ts` の `defineDriveConfig()` でローカルディスク `local` を定義しています。

```ts
// server/config/drive.ts
import { defineDriveConfig } from '@nocobase/app-server/drive';
import type { AppDriveConfig } from '@nocobase/drive';

const drive = defineDriveConfig(({ paths }) => {
  const disks: AppDriveConfig['disks'] = {
    local: {
      driver: 'fs',
      location: paths.storage(),
      visibility: 'private',
    },
  };
  return {
    default: 'local',
    disks,
  };
});

export default drive;
```

`config/config.yaml` に追加ディスクを定義できます（ディスク変更の反映には再起動が必要、`apply: 'restart'`）。

```yaml
drive:
  default: ordersS3
  disks:
    local:
      driver: fs
      location: ./storage
      visibility: private
      maxFileSizeMb: 20
    ordersS3:
      driver: s3
      bucket: acme-orders-attachments
      region: us-east-1
      visibility: private
      maxFileSizeMb: 50
      # credentials を省略すると AWS SDK 既定認証チェーン / IAM Role を使用
      credentials:
        accessKeyId: ${S3_ACCESS_KEY_ID}
        secretAccessKey: ${S3_SECRET_ACCESS_KEY}
    ordersOss:
      driver: oss
      region: oss-cn-hangzhou
      bucket: acme-orders-cn
      visibility: private
      timeout: 600000
      # AK/SK または { provider: 'aliyun-ecs-ram-role', roleName?: '...' } を指定可能
      credentials:
        accessKeyId: ${OSS_ACCESS_KEY_ID}
        accessKeySecret: ${OSS_ACCESS_KEY_SECRET}
```

組み込みドライバーの主要オプション：

- **`fs`**：`location`、`visibility`（`'public' | 'private'`）、`url?`、`maxFileSizeMb?`（内部的に `BackupAwareFsDriver` でラップ）。
- **`s3`**：`bucket`、`region`、`endpoint?`、`cdnUrl?`、`forcePathStyle?`、`supportsACL?`、`encryption?`、`credentials?`（省略時は IAM Role）、`visibility`、`maxFileSizeMb?`。`bucket` が空文字のプレースホルダー項目は `resolveAppDriveConfig` により自動除外されます。
- **`oss`**：`region`、`bucket`、`internal?`、`domain?`、`timeout?`（既定 `600000` ms）、`visibility`、`supportsACL?`、`credentials`（AK/SK または `{ provider: 'aliyun-ecs-ram-role', roleName? }`）、`maxFileSizeMb?`。
- **カスタムドライバー**：コード設定で同期的な `DriveDriverFactory` 関数を指定できます。

### 保護ディスク、アップロードサイズ上限、driveManagerToken

- **保護ディスク**：`defineDriveConfig(defaults, { protected? })` は既定で `'local'` を読み取り専用保護対象とし、動的設定による削除や上書きを防ぎつつ認証情報パスを自動マスクします。
- **ディスク別アップロードサイズ上限**：既定値は `DEFAULT_FILE_UPLOAD_LIMIT` の **`20` MiB**（`maxFileSizeMb * 1024 * 1024` バイト）です。ディスクごとに `maxFileSizeMb` を設定でき、カスタム処理では `driveManager.getUploadLimit(disk)` と `assertFileUploadSize(file, limit)` で検証します（`limit` はバイト数ではなく `{ maxFileSizeMb }` 形式の `DriveUploadLimit`）。
- **オブジェクトへの直接アクセス**：メタデータテーブル不要で生オブジェクトを扱う場合は、`@nocobase/app-server/drive` から `driveManagerToken` を解決して `drive.use(diskName)`（`put`・`getBytes`・`delete`・`exists`）を呼びます。

## ファイル Repository とルート組み込み（@nocobase/app-plugin-file）

### 業務ファイルテーブル構造と推奨インデックス

業務領域ごとに `database/main/migrations/` で独立したファイルテーブルを作成し、`FILE_COLUMNS` に準拠した固定 9 列を定義します。

| 列名 | 説明 |
| --- | --- |
| `id` | UUID 主キー |
| `disk`・`key` | ディスク名と物理オブジェクトキー（`disk` 単体および `(disk, key)` 複合インデックスの作成を推奨） |
| `filename`・`ext`・`mimeType`・`size` | 元ファイル名、拡張子、MIME タイプ、バイトサイズ |
| `createdAt`・`updatedAt` | 作成・更新日時 |

`contentUrl` はレスポンス時に `accessPath` から動的生成されるため DB には保存しません。マイグレーションでは列を明示記述し、実行時クエリでは `@nocobase/app-plugin-file/server` の `FILE_COLUMNS` を利用できます。

### defineFileRepositoryApiRoutes によるアップロード・配信ルート宣言

`defineFileRepositoryApiRoutes()` で一覧・アップロード・削除・配信ルートを宣言します。

```ts
import { defineFileRepositoryApiRoutes } from '@nocobase/app-plugin-file/server';

export default defineFileRepositoryApiRoutes({
  principal: (c) => c.get('auth')?.user,
  routes: [
    {
      name: 'orderAttachments',
      collection: 'orderAttachments',
      disk: 'ordersS3',
      storagePrefix: 'orders/attachments',
      accessPath: '/uploads/order-attachments',
      uploadMany: { maxFiles: 10 },
      policy: (principal) => ({
        list: { allowed: Boolean(principal) },
        create: { allowed: Boolean(principal) },
        delete: { allowed: Boolean(principal) },
      }),
    },
  ],
});
```

`defineFileRepositoryApiRoutes()` の実行時規約：

- **`principal` と `policy`**：`policy` が関数 `(principal) => RepositoryPolicy` のとき、プリンシパル未解決なら `403 PRINCIPAL_REQUIRED` を返します。
- **`storagePrefix` と `accessPath`**：`storagePrefix` の既定値は `'objects'`（ディスク直下は `''`）で、必ずサーバー側の静的設定としクライアント入力を連結しないでください。`accessPath` の既定値は `/uploads/${name}` で、重複する接頭辞は起動時に拒否されます。
- **フォームフィールド名とステータスコード**：単一・複数アップロード（`uploadMany` の既定 `maxFiles: 20`）の multipart フィールド名は **`file`** 固定で、別フィールド名は `400 INVALID_FILE` / `INVALID_FILES` になります。成功時は HTTP **`201`** を返し、ディスクの `maxFileSizeMb` を超えるとストリーミングガード `guardMultipart` が即座に `413 FILE_TOO_LARGE` / `BODY_TOO_LARGE` を返します。
- **配信ルートのセキュリティヘッダー**：`GET <accessPath>/:file` は `record.disk === entry.disk` と `storagePrefix` 一致を検証したうえで、`Cache-Control: private, no-store`、`X-Content-Type-Options: nosniff`、`Content-Security-Policy: sandbox; default-src 'none'`、`Content-Disposition: attachment` を付与して返却します。

### トランザクションロールバック掃除とサーバー／クライアントマネージャー

カスタムサービス内でファイルを扱う場合は、`@nocobase/app-plugin-file/server` から `serverFileRepositoryManagerToken` を解決します。

```ts
import { serverFileRepositoryManagerToken } from '@nocobase/app-plugin-file/server';

await database.transaction(async (tx) => {
  const fileManager = container.resolve(serverFileRepositoryManagerToken);
  // transaction を渡すとロールバック時に tx.afterRollback で物理オブジェクトを自動削除
  const repo = fileManager.repository('orderAttachments', { transaction: tx });
  const uploaded = await repo.upload(file);

  await tx.getRepository('orders').updateOne({
    filterByTk: orderId,
    values: { invoiceFileId: uploaded.id },
  });
});
```

- **メタデータ削除は物理オブジェクトを削除しない**：`deleteOne` は DB 行のみを削除し、`disk` や `storagePrefix` の変更でも既存オブジェクトは移動されません。物理削除や移行は別途設計してください。
- **クライアント連携**：`@nocobase/app-plugin-file/client` は `clientFileRepositoryManagerToken` と `useFileUploadLimit(disk?)` を提供し、既定テンプレートの `client/extensions/nocobase-file-component-ui/` にアップロード・一覧・プレビューコンポーネントが同梱されています。

### 利用状況登録とファイルストレージ診断 API の権限

**システム設定 › ファイルストレージ** で各ディスクの利用元コレクションを表示するため、プラグインが利用状況レジストリを保持しています。

- `defineFileRepositoryApiRoutes()` で公開したコレクションは **自動登録** されます（`download: 'public'`）。
- 独自のファイルテーブルを使う場合のみ、コンテナから解決したマネージャーで手動登録します。

```ts
import { serverFileRepositoryManagerToken } from '@nocobase/app-plugin-file/server';

const manager = container.resolve(serverFileRepositoryManagerToken);
manager.registerUsage({
  id: 'orders.invoices',
  title: 'Order invoices',
  plugin: 'orders',
  collection: 'orderInvoices',
  disk: { name: 'ordersS3' }, // FileUsageDisk: { name } | { default: true } | { config }
  download: 'authenticated',  // 'authenticated' | 'public'
});
```

イジェクト可能な診断ページと API（`nocobase plugin eject file`）の権限は次のとおりです。

| ユニット | パス / ページ ID | 必要権限 |
| --- | --- | --- |
| 管理ページ | `fileStorage`（`/settings/file-storage`） | `FILE_STORAGE_PAGE`（`page:settings.fileStorage`） |
| ストレージ状態・利用一覧 | `GET /api/file/storage`（`fileGetStorage`） | `FILE_STORAGE_READ`（`resource:fileStorage/read`） |
| ディスク疎通チェック | `POST /api/file/disks/:disk/check`（`fileCheckDisk`） | `FILE_STORAGE_CHECK`（`resource:fileStorage/check`。`nocobase-check/` 配下に一時プローブを書き込み、各ステップ 15 秒タイムアウト＋同時実行統合） |

## セキュリティ境界と検証テスト

1. **メタデータとファイル実体の認可を分離して守る**：既定の `accessPath` 配信ルートは Repository `policy` で保護されません。請求書や契約書などの非公開添付ファイルは、認証・レコード単位認可ミドルウェアまたは認可済みダウンロードルート経由で配信し、公開 `accessPath` に露出しないでください。
2. **検証項目**：匿名・権限なし・権限ありユーザーでのアップロード／ダウンロード、multipart フィールド名が `file` 以外での `400`、`maxFileSizeMb` 超過での `413`、トランザクションロールバック後の物理オブジェクト削除、`GET <accessPath>/:file` の `nosniff` / `sandbox` ヘッダーを統合テストで確認します。
