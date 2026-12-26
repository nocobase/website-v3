---
title: File storage
metaDescription: "Build secure file storage and uploads in NocoBase 3 using @nocobase/drive (local FS, S3, OSS, driveManagerToken) and @nocobase/app-plugin-file (file repositories, streaming routes, transaction rollback cleanup, per-disk upload limits, and storage diagnostics)."
---

File storage in NocoBase 3 has two layers: `@nocobase/drive` abstracts local filesystems and object storage (S3, Aliyun OSS), while the Community plugin `@nocobase/app-plugin-file` (`pluginPolicy: "preinstall-and-enable"`) provides metadata repositories, streaming upload/content routes, per-disk upload size enforcement, usage registration, and storage diagnostics.

For the administrator guide to **System settings › Data & files › File storage**, see [File storage](../../../manual/foundation/file-storage.md).

## Layered architecture and responsibilities

| Layer / package | Responsibility |
| --- | --- |
| `@nocobase/drive` + `@nocobase/app-server/drive` | Storage drivers (`fs`, `s3`, `oss`, or custom sync factories), `defineDriveConfig` validation, and container singleton `driveManagerToken` |
| `@nocobase/app-plugin-file` | File metadata repositories (`FILE_COLUMNS`, `defineFileRepositoryApiRoutes`), `serverFileRepositoryManagerToken`, `clientFileRepositoryManagerToken`, upload size checks, and the ejectable `/settings/file-storage` diagnostics page |
| Application / plugin | File table migrations, disk configuration, record and content authorization, and physical object lifecycle cleanup |

## Underlying storage drivers (@nocobase/drive)

### Configuring local, S3, and OSS disks with defineDriveConfig

The default template registers `DriveProvider` in `server/app.ts` and declares the built-in `local` disk in `server/config/drive.ts` using `defineDriveConfig()`:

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

Add local or cloud disks in `config/config.yaml` (disk changes require a restart, `apply: 'restart'`):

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
      # Omit credentials to use the AWS SDK default credential chain / IAM role
      credentials:
        accessKeyId: ${S3_ACCESS_KEY_ID}
        secretAccessKey: ${S3_SECRET_ACCESS_KEY}
    ordersOss:
      driver: oss
      region: oss-cn-hangzhou
      bucket: acme-orders-cn
      visibility: private
      timeout: 600000
      # Accepts AK/SK or { provider: 'aliyun-ecs-ram-role', roleName?: '...' }
      credentials:
        accessKeyId: ${OSS_ACCESS_KEY_ID}
        accessKeySecret: ${OSS_ACCESS_KEY_SECRET}
```

Built-in driver options:

- **`fs`**: `location`, `visibility` (`'public' | 'private'`), `url?`, `maxFileSizeMb?` (wrapped in `BackupAwareFsDriver`).
- **`s3`**: `bucket`, `region`, `endpoint?`, `cdnUrl?`, `forcePathStyle?`, `supportsACL?`, `encryption?`, `credentials?` (omitting uses AWS IAM roles), `visibility`, `maxFileSizeMb?`. Placeholder `s3` entries with an empty `bucket` string are stripped automatically by `resolveAppDriveConfig`.
- **`oss`**: `region`, `bucket`, `internal?`, `domain?`, `timeout?` (default `600000` ms), `visibility`, `supportsACL?`, `credentials` (access keys or `{ provider: 'aliyun-ecs-ram-role', roleName? }`), `maxFileSizeMb?`.
- **Custom drivers**: supply a synchronous `DriveDriverFactory` function in code config.

### Protected disks, upload size caps, and driveManagerToken

- **Protected disks**: `defineDriveConfig(defaults, { protected? })` marks `'local'` readonly by default so dynamic settings cannot delete or overwrite it, and automatically redacts secret credential paths.
- **Per-disk upload size limit**: `DEFAULT_FILE_UPLOAD_LIMIT` defaults to **`20` MiB** (`maxFileSizeMb * 1024 * 1024` bytes). Each disk can set its own `maxFileSizeMb`; validate custom uploads with `driveManager.getUploadLimit(disk)` and `assertFileUploadSize(file, limit)` (note that `limit` is a `DriveUploadLimit` object `{ maxFileSizeMb }`, not a raw byte count).
- **Direct object access**: when you need raw storage without a metadata table, resolve `driveManagerToken` from `@nocobase/app-server/drive` and call `drive.use(diskName)` (`put`, `getBytes`, `delete`, `exists`).

## File repositories and routes (@nocobase/app-plugin-file)

### File table schema and recommended indexes

Rather than forcing every domain into one global table, each application creates its own file collections in `database/main/migrations/` containing the 9 fixed columns from `FILE_COLUMNS`:

| Column | Description |
| --- | --- |
| `id` | UUID primary key |
| `disk`, `key` | Disk name and physical object key (add indexes on `disk` and `(disk, key)`) |
| `filename`, `ext`, `mimeType`, `size` | Original filename, extension, MIME type, and byte size |
| `createdAt`, `updatedAt` | Timestamps |

`contentUrl` is derived dynamically from `accessPath` at response time and is never persisted. Write migrations with explicit column definitions; runtime queries may import `FILE_COLUMNS` from `@nocobase/app-plugin-file/server`.

### Declaring upload and content routes with defineFileRepositoryApiRoutes

Expose list, upload, delete, and content routes for a file collection using `defineFileRepositoryApiRoutes()`:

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

Key runtime contracts of `defineFileRepositoryApiRoutes()`:

- **`principal` and `policy`**: when `policy` is a function `(principal) => RepositoryPolicy`, an unresolved principal returns `403 PRINCIPAL_REQUIRED`.
- **`storagePrefix` and `accessPath`**: `storagePrefix` defaults to `'objects'` (use `''` for the disk root) and must be static server config—never construct it from client input. `accessPath` defaults to `/uploads/${name}`, and overlapping prefixes are rejected at boot.
- **Form field name and HTTP status**: single and batch uploads (`uploadMany` defaults to `maxFiles: 20`) require the multipart form field name **`file`**; other field names fail with `400 INVALID_FILE` / `INVALID_FILES`. Successful uploads return HTTP **`201`**, and the streaming `guardMultipart` guard aborts oversize uploads with `413 FILE_TOO_LARGE` / `BODY_TOO_LARGE`.
- **Content security headers**: `GET <accessPath>/:file` verifies `record.disk === entry.disk` and that `record.key` matches `storagePrefix`, then serves the object with `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy: sandbox; default-src 'none'`, and `Content-Disposition: attachment`.

### Transaction rollback cleanup and server/client managers

Resolve `serverFileRepositoryManagerToken` from `@nocobase/app-plugin-file/server` when handling uploads inside custom business services:

```ts
import { serverFileRepositoryManagerToken } from '@nocobase/app-plugin-file/server';

await database.transaction(async (tx) => {
  const fileManager = container.resolve(serverFileRepositoryManagerToken);
  // Passing transaction registers tx.afterRollback to delete the uploaded object if the tx fails
  const repo = fileManager.repository('orderAttachments', { transaction: tx });
  const uploaded = await repo.upload(file);

  await tx.getRepository('orders').updateOne({
    filterByTk: orderId,
    values: { invoiceFileId: uploaded.id },
  });
});
```

- **Deleting metadata does not delete physical objects**: `deleteOne` removes only the database row, and changing `disk` or `storagePrefix` does not migrate existing objects. Implement physical cleanup and migration separately.
- **Client utilities**: `@nocobase/app-plugin-file/client` exports `clientFileRepositoryManagerToken` and `useFileUploadLimit(disk?)`, paired with preinstalled UI components in `client/extensions/nocobase-file-component-ui/`.

### Usage registration and storage diagnostics permissions

To display which business collections use each disk on **System settings › File storage**, the plugin tracks registered usages:

- Collections exposed via `defineFileRepositoryApiRoutes()` register their usage **automatically** (`download: 'public'`).
- Register usages manually only for custom file tables not wired through `defineFileRepositoryApiRoutes()`, after resolving the manager from the container:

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

The ejectable diagnostics page and APIs (`nocobase plugin eject file`) separate page, read, and probe permissions:

| Unit | Route / page ID | Permission |
| --- | --- | --- |
| Settings page | `fileStorage` (`/settings/file-storage`) | `FILE_STORAGE_PAGE` (`page:settings.fileStorage`) |
| Storage status & usages | `GET /api/file/storage` (`fileGetStorage`) | `FILE_STORAGE_READ` (`resource:fileStorage/read`) |
| Disk connectivity probe | `POST /api/file/disks/:disk/check` (`fileCheckDisk`) | `FILE_STORAGE_CHECK` (`resource:fileStorage/check`; writes a temporary probe under `nocobase-check/` with a 15 s step timeout and single-flight deduplication) |

## Security boundaries and testing

1. **Authorize metadata and file content separately**: the default `accessPath` content route is not protected by repository `policy`. Private attachments (such as invoices or contracts) must attach explicit authentication and record-level authorization middleware or stream through an authorized download endpoint—never expose private files on a public `accessPath`.
2. **Verification checklist**: write integration tests covering anonymous, unauthorized, and authorized upload/download calls, `400` when the multipart field is not `file`, `413` when exceeding disk `maxFileSizeMb`, object cleanup on transaction rollback, and `nosniff` / `sandbox` headers on `GET <accessPath>/:file`.
