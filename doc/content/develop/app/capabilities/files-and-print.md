---
title: File storage and template printing
metaDescription: Integrate file repositories, storage prefixes, previews, disk usage registration, and Skill-guided DOCX/XLSX/PPTX/PDF template printing in NocoBase 3.
---

File handling and document generation in NocoBase 3 split cleanly across two packages:

- **`@nocobase/app-plugin-file`** supplies file Repositories, upload/content route helpers, client and server repository managers, per-disk upload limits, and the ejectable **File storage** diagnostics page (`/settings/file-storage`). The application owns file Collections, Drive disk configuration, business associations, and authorization.
- **`@nocobase/app-plugin-template-print`** is a **Skill-only guidance package** (no runtime plugin) that guides Coding Agents to build application-owned DOCX, XLSX, PPTX, and optional PDF generation using authorized business data.

For administrator guidance on inspecting disks, file usages, and storage health checks in **System settings › Data and files › File storage**, see [File storage](../../../manual/foundation/file-storage.md). For Drive disk configuration, see [Support utilities](../../framework/support-utilities.md).

## File storage and uploads (`@nocobase/app-plugin-file`)

### Prerequisites and file collection

After registering `@nocobase/app-plugin-file/server` and `@nocobase/app-plugin-file/client`:

1. Configure a Drive disk (for example `local` or an S3/OSS bucket).
2. Create an application-owned file Collection in `database/main/migrations/` containing the fixed file columns: `id` (UUID), `disk`, `key`, `filename`, `ext`, `mimeType`, `size`, `createdAt`, and `updatedAt`. `contentUrl` is derived in responses and never stored. Runtime code can import `FILE_COLUMNS` from `@nocobase/app-plugin-file/server` when selecting columns, while migrations always spell out each column explicitly.
3. Declare resource routes, `storagePrefix`, `accessPath`, `policy`, and exposed `actions` with `defineFileRepositoryApiRoutes()`.

### Declare file repository routes and directories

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

Key route semantics:

- `disk` selects the Drive backend, `storagePrefix` selects a validated static directory inside that disk (never derive `storagePrefix` from client input), and `accessPath` sets the content URL path.
- Only declared `POST /api/<name>/<action>` operations (`uploadOne`, `uploadMany`, `findMany`, `findOne`, `deleteOne`, and other Repository actions) are exposed and documented in `/api/swagger`.
- `policy` is required and governs uploads through `policy.create` (`create: false` denies uploads before reading multipart bytes; `create.defaults` stamps required server-side columns because upload requests accept no arbitrary business fields).
- **Private file access**: the generated `GET <accessPath>/<uuid>.<ext>` content route is public and sits outside Repository `policy`. For restricted files, attach application authentication and authorization middleware to both `/<name>/<action>` and `<accessPath>/*` (never `router.use('*', ...)` on a shared router), or serve bytes through an application-owned protected route.
- `accessMode: 'stream'` streams bytes as an attachment; `'redirect'` returns a 5-minute signed attachment URL on S3/OSS disks and falls back to streaming on local disks.

### Use server and client repository managers

On the server, resolve `serverFileRepositoryManagerToken` from `@nocobase/app-plugin-file/server` (passing the logical Collection name from `createCollection`, matching `disk`, `storagePrefix`, and `accessPath`, plus an optional outermost `transaction` so uploaded metadata commits with the business write):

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

On the client, resolve `clientFileRepositoryManagerToken` from `@nocobase/app-plugin-file/client` with the declared resource name:

```ts
const manager = useService(clientFileRepositoryManagerToken);
const files = manager.repository('invoiceAttachments');
const { record } = await files.uploadOne({ file });
const rows = await files.findMany({ limit: 20 });
```

### Register storage usages and per-disk limits

- **Per-disk upload limits**: configure `drive.disks.<disk>.maxFileSizeMb` (default `20`). Upload routes honor this limit unless an exposure specifies `maxSize`; custom upload routes can enforce it with `assertFileUploadSize`, and client UI reads it synchronously with `useFileUploadLimit(disk?)`.
- **File storage settings page**: features that store files register themselves in a server ServiceProvider's `boot()` via `serverFileRepositoryManagerToken.registerUsage({ id, title, plugin, collection, disk, download })` so they appear in **System settings › Data and files › File storage** (`/settings/file-storage`, ejectable unit `fileStorage`). Pass `createFileServerPlugin({ storageManagementRoutes: false })` to disable `GET /api/file/storage` and `POST /api/file/disks/{disk}/check`.

### UI Library upload and preview components

Default templates preinstall editable UI Library components under `client/extensions/nocobase-file-component-ui/` (`FileUploadField`, `FileList`, `FileThumbnail`, `FilePreviewDialog`). Install `@nocobase/file-component-ui` or `@nocobase/attachment-list` via `pnpm exec shadcn add` when absent.

| File format | Preview engine | Access requirements |
| --- | --- | --- |
| DOCX, XLSX, PPTX | Local `@silurus/ooxml` viewer (no third-party upload) | Same-origin session cookies (`optimizeDeps.exclude: ['@silurus/ooxml']` in Vite) |
| Raster images, PDF, text, Markdown, audio, video | Built-in preview components (PDF uses same-origin `blob:`) | Same-origin session cookies or CORS |
| Legacy DOC, XLS, PPT, OpenDocument | Office Online fallback | Internet-accessible absolute URL (cannot use app session) |

## Template printing (`@nocobase/app-plugin-template-print`)

`@nocobase/app-plugin-template-print` contains **Coding Agent Skills and references only**: it ships no Client, Server, or CLI runtime plugin, no template table, and no built-in HTTP rendering route. Do not add it to `client/plugins.ts` or `server/plugins.ts`.

### Install and synchronize the Skill

Install a compatible version in `devDependencies` and synchronize Skills:

```bash
pnpm nocobase skills sync
```

Confirm the Coding Agent can read `nocobase-app-plugin-template-print`, which covers:

- Choosing and wrapping a document renderer for **DOCX, XLSX, or PPTX** templates in application-owned server routes.
- Keeping data loading separate from rendering while enforcing the caller's record, field, relation, and attachment permissions.
- Handling repeating rows, locale/timezone formatting, embedded images, QR codes, and temporary-file cleanup on success, failure, cancellation, or timeout.
- Adding optional **PDF conversion** only when requested, explicitly documenting and verifying the deployment converter (fonts, CJK glyphs, pagination).

Start with one fixed application-owned template and same-format download before adding managed template uploads or PDF conversion.

## Scenarios and Coding Agent prompts

### Example: private order attachments

```text
Use @nocobase/app-plugin-file to add private order attachments with upload, list,
and preview. Create the attachment Collection through a migration, configure a
Drive disk and static storagePrefix, and declare actions and policy with
defineFileRepositoryApiRoutes(). Protect both metadata routes and the content
download path with order authorization checks (do not leave accessPath public).
Reuse FileUploadField, FileList, and FilePreviewDialog from
client/extensions/nocobase-file-component-ui/. Define physical cleanup policy
separately and test denied uploads, unauthorized downloads, and DOCX/PDF previews.
```

### Example: authorized order DOCX and PDF export

```text
Use the nocobase-app-plugin-template-print Skill to add a Download order action
on the order detail page. Render the fixed DOCX template with order details,
repeating line items, and totals using the signed-in user's record and field
policies. Implement DOCX output first; add PDF conversion only after confirming
the deployment converter and fonts. Verify zero, one, and multiple line items,
denied record/field access, temporary file cleanup, and opening the generated files.
```

## Constraints and verification

- **Protect content bytes independently of metadata**: default `accessPath` routes do not enforce authentication or Repository `policy`. Test anonymous, denied-user, and permitted-user calls against both API routes and download URLs.
- **Metadata deletion does not delete storage objects**: `deleteOne` removes database rows only, and changing `disk` or `storagePrefix` does not move existing objects. Implement explicit orphan/referenced-file cleanup when required.
- **Keep `storagePrefix` static and server-owned**: never derive storage paths from request parameters.
- **Verify real generated documents**: for template printing, never rely solely on HTTP 200; inspect unzipped XML/media and open actual DOCX/XLSX/PPTX/PDF outputs in target viewers.

Related guides: [Authorization and data access rules](authorization-and-data-rules.md), [Repository routes](../../framework/http-and-repository-routes.md), [Managing plugins](plugin-management.md), [Plugin eject and overrides](plugin-eject.md), [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing), and [Testing and checks](../engineering/testing-and-checks.md).
