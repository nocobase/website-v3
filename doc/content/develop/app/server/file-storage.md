---
title: File storage
metaDescription: "Use @nocobase/drive (local, S3, and Alibaba Cloud OSS disks) and @nocobase/app-plugin-file (business file tables, streaming uploads, private downloads, transaction rollback cleanup, and production configuration) on the NocoBase 3 server."
---

NocoBase 3 divides file storage into two layers. The lower layer, `@nocobase/drive` (together with `@nocobase/app-server/drive`), abstracts differences across local filesystems, S3-compatible object storage, and Alibaba Cloud OSS, providing the container singleton `driveManagerToken`. Built on top of it, the built-in plugin `@nocobase/app-plugin-file` provides business file table repositories, streaming upload and content download routes, per-disk upload limits, and transaction rollback cleanup.

The default template already registers `DriveProvider` in `server/app.ts`, preconfigures a private local disk `local` (pointing to `paths.storage()`) in `server/config/drive.ts`, and registers `@nocobase/app-plugin-file/server` in `server/plugins.ts`. **In local development, you can read and write objects or mount business attachment endpoints directly with no extra configuration.**

> [!TIP]
> For adding, changing and checking disks and viewing usage statistics in the console, see [File storage](../../../manual/foundation/file-storage.md) in the user manual. For choosing between small binary columns and dedicated file tables, see [Collections and fields](../database/collections.md). For multi-instance shared storage requirements, see [Deployment](../deployment.md).

## Responsibilities and choosing a layer

| Dimension | Lower driver layer (`@nocobase/drive`) | Business file layer (`@nocobase/app-plugin-file`) |
| --- | --- | --- |
| Best for | Raw object reads and writes without a dedicated file table, such as temporary report exports or build artifacts | Business attachments, avatars, invoices, and contracts that need a metadata table, HTTP uploads, and frontend preview |
| Core entry points | `driveManagerToken` | `serverFileRepositoryManagerToken`, `defineFileRepositoryApiRoutes` |
| Metadata and routes | Writes no database records and exposes no HTTP routes | Maintains independent file tables per business domain and generates upload, query, and content download routes automatically |
| Limits and consistency | Provides `getUploadLimit(disk)` to query limits; direct writes do not run HTTP size guards | Streaming multipart size and count guards, upload failure compensation, and transactional `afterRollback` cleanup |

## Quick start

### Scenario 1: reading and writing raw objects directly (`@nocobase/drive`)

When you only need to read and write raw files without a metadata table, resolve `driveManagerToken` from the container and call `drive.use(diskName?)` to get a disk instance:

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
  const disk = drive.use(); // Uses drive.default when omitted (local in the default template)
  const key = `reports/${reportDate}.csv`;

  await disk.put(key, csvContent, { contentType: 'text/csv; charset=utf-8' });
  return disk.getBytes(key);
}
```

- **Object keys must be relative to the disk root**: pass relative paths like `reports/2026-09-10.csv`, never OS absolute paths, full URLs, or pre-URL-encoded paths.
- **Reuses singletons and bypasses the file plugin**: `drive.use(name)` creates a driver instance on first use and caches it until that disk's settings change. Direct writes neither create file metadata records nor enforce the file plugin's upload limits.
- **Disks can change while the application runs**: Call `drive.use()` for each operation, and do not keep a disk instance or the name of the default disk in a service field. Record the disk's name together with the object key, and open the recorded disk with `useRecorded()` when reading. If another instance has just added that disk, `useRecorded()` reloads the configuration once first. Do not call it inside a database transaction.

```ts
const name = app.config.get<AppDriveConfig>('drive')!.default;
await drive.use(name).put(key, content);
// Save { disk: name, key } with your business record

const disk = await drive.useRecorded(record.disk);
const stream = await disk.getStream(record.key);
```

### Scenario 2: uploading and downloading business attachments (`@nocobase/app-plugin-file`)

`@nocobase/app-plugin-file` maintains a dedicated file table per business domain rather than mixing all attachments across the site into one global table. Two steps complete the full flow:

#### Step 1: create a migration for the business file table

Create a migration under `database/main/migrations/` that explicitly declares the 9 standard columns and adds indexes as needed:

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

- **Do not import `FILE_COLUMNS` in migrations**: migrations are historical snapshots and must declare each column explicitly. When runtime queries need the full file column set, import `FILE_COLUMNS` from `@nocobase/app-plugin-file/server` (for example `select: (s) => s.fields(...FILE_COLUMNS)`). `contentUrl` is derived dynamically at response time and is never persisted.
- **Extra business columns must be nullable or have defaults**: upload endpoints do not accept client business fields. In form workflows, upload first to get the file `id`, then associate it with the business record in the form save request.

#### Step 2: declare and mount protected attachment routes

Use `defineFileRepositoryApiRoutes()` to generate metadata, streaming upload, and content routes, and attach authentication guards to the exposed paths:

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
        // Omit fields on create: rejects forged client metadata while letting the upload path write managed file columns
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

  // Mount guards only on the exact paths of exposed actions; never use router.use('*', ...)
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

// When files are visible to signed-in workspace members, protect the content route prefix;
// if per-record authorization is required, omit this and use a custom download endpoint instead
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

After spreading `...orderAttachmentRoutes` into `server/routes/index.ts`, the routes are ready to use:

- **Upload and content routes**: `POST /api/orderAttachments/uploadOne` and `uploadMany` accept `multipart/form-data` (the field name **must be `file`**) and return HTTP `201` with a `contentUrl` prefixed with the base path. File content is served at `GET /uploads/order-attachments/<uuid>.<ext>` (omitting the dot when there is no extension; omitting `accessPath` defaults to `/uploads/<name>`, and prefix conflicts throw at startup).
- **Frontend integration and built-in components**: on the client, resolve `clientFileRepositoryManagerToken` from `@nocobase/app-plugin-file/client` to call `manager.repository('orderAttachments')`, and use `useFileUploadLimit(disk?)` to read the active disk limit. The default template preinstalls upload, list, and preview components under `client/extensions/nocobase-file-component-ui/` (supporting images, PDF, plain text, Markdown, audio/video, and local DOCX / XLSX / PPTX rendering). Keep the 7 display fields above in your read policy; `disk` and `key` do not need to be exposed to the client.

## Three core development boundaries

### Authorizing private attachments by business record

Routes generated by `defineFileRepositoryApiRoutes()` have no authentication by default, and **`entry.policy` applies only to `/api/<name>/<action>`, not to the content route `<accessPath>/:file`**.

- **Shared among signed-in members**: attach `auth.required()` to `${accessPath}/*` on the root contribution as shown above (never use `router.use('*', ...)`, which intercepts the SPA and unrelated routes).
- **Authorized per owning business record (such as contracts or invoices)**: **do not mount the generated root content routes** (export only `protectedApiRoutes`). Instead, implement a custom download endpoint that checks record ownership against the business data policy first, then prefers redirecting `302` to a 5-minute signed cloud URL via `files.getDownloadUrl(record)`, falling back to streaming for local disks:

```ts
// Inside a custom protected API route (already guarded by auth.required({ scopedKeys: true }) and authz.guard(ORDERS_VIEW))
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

Built-in content routes also include two security hardenings:

- **`stream` vs `redirect` mode**: the default `accessMode: 'stream'` streams files from the server with security headers attached. `accessMode: 'redirect'` redirects to a 5-minute signed URL only for S3 / OSS disks that can enforce `Content-Disposition: attachment`; local `fs` and custom drivers automatically fall back to streaming so uploaded HTML / SVG files cannot execute under your origin or storage domain.
- **Strict prefix and record verification**: `storagePrefix` defaults to `'objects'` (pass `''` for the disk root) and must be trusted static server configuration; never build it from request parameters. Content routes serve only records where `record.disk === entry.disk` and `record.key` strictly equals `<storagePrefix>/<id>.<ext>`.

### Upload size, count, and type boundaries

- **Per-disk and per-action limits**: when unconfigured, the default per-file limit is **`20` MiB** (`drive.disks.<disk>.maxFileSizeMb`). Action-level `uploadOne.maxSize` / `uploadMany.maxSize` (in bytes) take higher precedence, and `uploadMany.maxFiles` defaults to `20`. Exceeding limits aborts streaming immediately and returns `413 FILE_TOO_LARGE`, `413 BODY_TOO_LARGE`, or `400 TOO_MANY_FILES`. Direct server-side writes bypass HTTP guards, so call `assertFileUploadSize(file, drive.getUploadLimit(disk))` first.
- **Write policy runs before reading the request body**: if `policy` is a function `(principal) => RepositoryPolicy` and no principal is resolved, or if `policy.create === false`, the route returns `403 PRINCIPAL_REQUIRED` / `403 WRITE_FORBIDDEN` before reading any uploaded bytes. The upload path inherits `create.scope` and `create.defaults` (for example auto-populating `ownerId`) and replaces writable fields with `FILE_COLUMNS`.
- **No built-in MIME allowlist or antivirus scanning**: the plugin sanitizes filenames and validates `MIME` syntax (falling back to `application/octet-stream` if invalid), but **does not enforce a MIME allowlist, perform magic-byte sniffing, or scan for viruses**. Endpoints restricted to specific file types must explicitly validate file headers and extensions at entry.
- **Align reverse-proxy body limits**: after increasing `maxFileSizeMb`, raise Nginx / Ingress `client_max_body_size` accordingly (leaving headroom for multipart framing overhead).

### Transactional upload rollback cleanup and orphan files

When uploading a file and updating a business table must happen in the same database transaction, pass the **outermost** transaction handle `tx` to the file repository:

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

    // If a subsequent DB write triggers rollback, afterRollback verifies and deletes the uploaded object automatically
    const { record } = await files.uploadOne({ file });
    await tx.repository('orders').updateOne({
      filter: { id: orderId },
      values: { invoiceFileId: record.id },
    });
    return record.id;
  });
}
```

- **Transactional rollback vs non-transactional compensation**: always pass the outermost `tx` (do not pass a nested savepoint, and do not catch an upload error and continue committing the outer transaction). If cleanup during rollback fails, the database transaction layer catches the callback error and logs a warning without masking the original rollback error. By contrast, **non-transactional uploads** perform synchronous compensating deletion when the database write fails, throwing `FileRepositoryError` (`FILE_CLEANUP_FAILED` / `FILE_COMMIT_UNCERTAIN`) if cleanup or commit verification fails.
- **Deleting metadata does not delete physical objects**: calling `deleteOne` / `deleteMany` removes only database rows while leaving underlying objects intact. Similarly, users who upload files and then cancel form submission leave orphan files behind; handle physical cleanup with a scheduled background job and a retention window.
- **Changing `disk` or `storagePrefix` does not migrate existing objects**: updates affect only newly uploaded files. After changing `storagePrefix`, the default content route no longer matches records using the old prefix, so migrate objects and update record `key` values together.

## Production configuration and operational integration

### Configuring S3-compatible storage and Alibaba Cloud OSS

The default template uses `defineDriveConfig()` in `server/config/drive.ts` to declare the protected `local` disk (located at `paths.storage()`, redirectable via `APP_STORAGE_DIR`) and automatically redact secret fields. Both Amazon S3 (including compatible services such as MinIO, Cloudflare R2, and Tencent Cloud COS) and native Alibaba Cloud OSS drivers are built into `@nocobase/drive`, with no commercial storage plugin required.

> [!IMPORTANT]
> `drive.disks.*` has **no built-in `DRIVE_*`, `S3_*`, or `OSS_*` environment variable mappings, and `config.yml` at the application root does not automatically expand `${VAR}`**. Changes in `config.yml` or `server/config/drive.ts` require a restart; changes saved in **System settings › File storage** apply at once. In production, prefer IAM Roles or ECS RAM Roles; place static credentials in protected deployment config files or encrypted config storage, and never commit them to source control.

```yaml
# config.yml (at the application root)
drive:
  default: ordersS3
  disks:
    # local inherits from server/config/drive.ts; override only needed fields and avoid overwriting location with a relative path
    local:
      maxFileSizeMb: 20

    # AWS S3 (omitting credentials automatically uses the AWS SDK default credential chain / IAM Role)
    ordersS3:
      driver: s3
      bucket: acme-orders-attachments
      region: us-east-1
      visibility: private
      supportsACL: false
      maxFileSizeMb: 50
      # Add as needed for S3-compatible services such as MinIO, Cloudflare R2, or Tencent Cloud COS:
      # endpoint: https://s3.example.com
      # forcePathStyle: true
      # credentials:
      #   accessKeyId: your-access-key-id
      #   secretAccessKey: your-secret-access-key

    # Native Alibaba Cloud OSS (ECS RAM Role recommended, or static keys exclusively)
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
      # Static key mode (strictly mutually exclusive with provider; cannot be mixed):
      # credentials:
      #   accessKeyId: your-access-key-id
      #   accessKeySecret: your-access-key-secret
```

Key options and pitfalls for the three built-in drivers:

| Driver | Required fields | Common settings and pitfalls |
| --- | --- | --- |
| `fs` | `location`, `visibility` | `url` only builds public links for `getUrl()`; it does not mount static file serving and does not support `getSignedUrl()`. An `fs` disk added on the settings page always uses `storage/uploads/<name>`, which cannot overlap another disk's directory; configure external mounted volumes in `config.yml` or code config. |
| `s3` | `bucket`, `region`, `visibility` | Buckets with object ACLs disabled must explicitly set `supportsACL: false`. `cdnUrl` affects only public URLs and does not alter signed URLs. Omitting `credentials` falls back to the AWS SDK default credential chain / IAM Role. |
| `oss` | `region`, `bucket`, `visibility`, `credentials` | `region` must use the `oss-<region>` format. `credentials` is required and strictly exclusive between `{ accessKeyId, accessKeySecret }` (note the field name) and `{ provider: 'aliyun-ecs-ram-role', roleName? }`. Custom `domain` must be a pathless `https://` origin (takes precedence over `internal`). |

**Multi-instance cluster note**: local directories are isolated across container replicas and cluster nodes. Production clusters should use `s3`, `oss`, or a shared mounted volume, and verify whether business file exposures still hardcode `disk: 'local'` (updating `drive.default` does not override an explicit `disk`; keep old disk definitions until historical objects are migrated).

### Optional advanced topics: usage registration, management routes, and custom drivers

- **Registering custom file tables in System settings**: file tables exposed via `defineFileRepositoryApiRoutes()` are automatically registered under **System settings › Data & files › File storage**. Register manually in `ServiceProvider.boot()` only when a business module manages its own file table:

```ts
// Inside ServiceProvider.boot()
if (this.app.container.has(serverFileRepositoryManagerToken)) {
  this.app.container.resolve(serverFileRepositoryManagerToken).registerUsage({
    id: 'orders.invoices',
    title: 'Order invoices',
    collection: 'orderAttachments',
    disk: { default: true }, // Supports { name: 'ordersS3' }, { default: true }, or { config: 'orders.disk' }
    download: 'authenticated', // 'authenticated' | 'public'
  });
}
```

The file table needs a `disk` field with the disk's name and a `size` field in bytes; otherwise its files cannot be counted, and no disk added on the settings page can be deleted. Once registered, a disk cannot be deleted on the settings page while the feature still writes to it or still has files on it. If object keys are not in a `key` field, name the field with `objectKey: { field, prefix }`.

If one of your plugin's settings holds a disk name, declare the reference, so the disk it names cannot be deleted either. Paths in `fields` are relative to the configuration section: write `disk` for a top-level field and `'artifacts.disk'` for a nested one, without the section's name.

```ts
defineAppConfig({
  fields: { disk: { type: 'string', references: 'drive.disks' } },
  // ...
});
```

- **Disabling or ejecting management routes**: the built-in storage management page (`/settings/file-storage`) and its endpoints for viewing, checking and changing disks are registered automatically when both the authentication and authorization plugins are enabled (see [File storage](../../../manual/foundation/file-storage.md) in the user manual for permissions and management details). To disable these endpoints, use `createFileServerPlugin({ storageManagementRoutes: false })` in `server/plugins.ts`. To customize the page or endpoints, run `pnpm nocobase plugin eject file`.
- **Custom storage**: For a single disk whose settings stay in code, pass a zero-argument synchronous factory function returning a `DriverContract` under `disks` in `server/config/drive.ts`; the settings page shows it as read-only. To let administrators add this kind of storage on the page, define a driver in a plugin: declare its configuration with `defineDriveDriverVariant()` and add it to the server plugin's `configVariants`, then register the driver in `boot()` with `driveDriversToken`, both from `@nocobase/app-server/drive`. The page builds the form from the driver's `fields`. To use an icon or a form of your own, also register it with `clientDriveDriversToken` from `@nocobase/app-plugin-file/client`.

## Related documentation

- Admin UI guide for disk management, usage tracking, and connectivity checks: [Manual › File storage](../../../manual/foundation/file-storage.md)
- Mount custom upload and private download routes with authentication and authorization guards: [Routes](routes.md), [Authorization](authorization.md)
- Write business file-table migrations and handle transaction rollback cleanup: [Database migrations](../database/migrations.md), [Transactions](../database/transactions.md)
- Configure `drive.disks.*`, secret redaction, and multi-instance shared storage: [Configuration](configuration.md), [Deployment](../deployment.md)
