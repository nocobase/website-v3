---
title: File storage
metaDescription: Inspect configured storage disks and features using them under System settings › File storage, run four-step read/write connectivity checks, and understand object storage setup, upload limits, download security, and online preview boundaries.
---

Open **System settings › File storage** (`/settings/file-storage`, provided by the default-enabled `@nocobase/app-plugin-file` plugin) to see which storage disks are configured, which features store files on each disk, and whether every disk can actually read, write, and delete files.

## Why this page inspects and checks instead of editing directly

This page is a **read-only inspection and connectivity dashboard**. It does not edit storage settings inline and does not include a global file browser for two reasons:

- **Storage credentials belong to deployment configuration**: Object storage keys, buckets, private endpoints, and server paths live in `config.yml`, environment variables, or application code and take effect on restart or redeployment. The page only displays safe location summaries (relative paths inside the app directory, or bucket, region, and custom hostnames) and never exposes credentials or absolute server paths to the browser.
- **Files stay isolated under their owning feature's permissions**: There is no global file manager. Chat attachments, approval attachments, and custom business files belong to their respective features and follow each feature's own access rules instead of pooling private attachments into one shared admin folder.

## Viewing disks and running connectivity checks

### Disk list and setting sources

The default **Storage** tab lists every disk declared under the application's `drive` configuration (including the built-in `local` disk and plugin-specific disks such as `deploymentArtifacts`):

![System settings › File storage Storage tab showing configured disks, default badge, visibility, max file size, feature counts, check status, and Check all disks button](/assets/manual/foundation/file-storage-disks.webp)

Each row shows the disk **Name** (with a **Default** badge on the default disk), **Type and location summary**, **Visibility** (`Private` or `Public`), **Max file size** (default `20 MB`), how many **Features** write to it, and its latest **Status**.

- If a disk is missing required fields (such as bucket, region, credentials, or an Alibaba Cloud OSS region not formatted as `oss-<region>`), a warning notice appears at the top. **An incomplete disk does no harm while unused** and only fails if a feature selects it or a check runs against it.
- Click **Refresh** in the top-right corner to reload configuration and statistics; click **Check all disks** to test every disk in parallel without one failure blocking the others.

### Disk details and the four-step connectivity check

Click any disk name to open its detail page. It shows each setting's current value and where it comes from (application **Code**, `config.yml` or environment **Configuration**, or **Default value**). Expand **How to change** to copy a driver-specific `config.yml` snippet containing placeholders only (never live secrets):

![Local disk detail page showing settings and sources, collapsible How to change snippet, four-step Check results, and features using this disk](/assets/manual/foundation/file-storage-disk-detail.webp)

Clicking **Check** runs four end-to-end steps exclusively inside the disk's `nocobase-check/` directory without touching any business files:

1. **Write a temporary file**: Writes a tiny test object under `nocobase-check/`.
2. **Read it back and compare**: Reads the file back and verifies byte-for-byte content equality.
3. **Create a download link**: Verifies the disk can produce an application stream, public URL, or expiring signed URL as configured.
4. **Delete the temporary file**: Cleans up the test file; if deletion fails, the UI displays the leftover key so an operator can remove it manually.

Keep these boundaries in mind when running checks:

- **Timeouts and skipping**: Each step times out after 15 seconds. Incomplete disks are never contacted over the network and report missing fields immediately. Concurrent checks on the same disk coalesce into one run.
- **In-memory status and audit logs**: The latest check result is kept in the current instance's memory and resets to **Not checked** after restart. In multi-instance deployments, a check verifies only the instance handling the request. Every check is recorded in [Audit logs](audit-logs.md).
- **Safe error reporting**: The UI shows only fixed reason codes and standard error names; raw SDK messages stay in server logs so request signatures or credentials never reach the browser.

## Viewing features that store files

Switch to the **Features** tab to inspect every feature that has registered a file table, its owning plugin or application, database table name, target disk, download method, and file count with total size:

![System settings › File storage Features tab showing Chat attachments and Approval attachments file tables, target disk, Sign-in and permission download mode, file counts, and boundary notes](/assets/manual/foundation/file-storage-usages.webp)

- **Stored on**: Shows where new uploads go—whether the feature follows the global **Default** disk, pins a fixed disk name, or reads from a specific config key.
- **Download**: Distinguishes **Sign-in and permission** (served through the feature's own authenticated routes) from **Public link** (accessible to anyone holding the URL).
- **Read-only inventory**: Features are declared by enabled plugins or application code, so file tables cannot be created from this page. Enabling a plugin with attachments (such as Knowledge, Approvals, or Agents) lists it here automatically after startup.

## Connecting object storage and operational boundaries

### Supported storage drivers and applying changes

Disks are declared under `drive` in `config.yml` (or via environment variables) and take effect after **restarting or redeploying** the application. Three built-in drivers are supported alongside custom drivers defined in code:

| Driver | Best for | Key settings |
| --- | --- | --- |
| **Local disk (`fs`)** | Single-node servers, development, or mounted shared volumes | `location` (path relative to the app directory, default `storage/`), `visibility` |
| **S3-compatible storage (`s3`)** | AWS S3, MinIO, Cloudflare R2, Tencent COS, and other S3-compatible services | `bucket`, `region`, optional `endpoint` and `forcePathStyle`, credentials (omit to use the AWS SDK default credential chain such as an IAM role) |
| **Alibaba Cloud OSS (`oss`)** | Alibaba Cloud Object Storage Service | `bucket`, `region` (always `oss-<region>`), optional custom HTTPS `domain`, credentials via AccessKey or ECS RAM Role (never both) |

> [!TIP]
> In multi-instance or container deployments, each instance's local filesystem is isolated, so files written to `local` cannot be read by other instances. Use object storage (`s3` or `oss`) or a shared volume in production clusters; see [Cluster deployment](../operations/cluster/overview.md).

### Switching the default disk and adjusting upload size limits

- **Switching `drive.default` affects new uploads only**: Changing the default disk in `config.yml` directs only future uploads to the new disk—existing files are not moved automatically. Keep the previous disk declared under `drive.disks` so older files remain readable; migrating historical files requires copying objects and updating file table records separately.
- **Per-disk max file size**: Set `maxFileSizeMb` per disk (positive integer in MB, default `20`). Chat attachments, approval attachments, and standard file routes enforce this limit and return `413` when exceeded. Whenever you raise `maxFileSizeMb`, also raise your reverse proxy's request body limit (such as Nginx `client_max_body_size`) to at least the same size so large uploads are not rejected before reaching the app.

### Permissions, file deletion, and online preview boundaries

- **View and check permissions**: Under [Roles and permissions](roles-and-permissions.md), opening this page requires **File storage** page access plus **File storage › Read**; running **Check** or **Check all disks** requires **File storage › Check storage**. Both APIs also support scoped API keys.
- **Public links vs. private disks**: Any file served over a **Public link** can be opened without signing in; sensitive attachments should stay on private disks behind feature-level authenticated routes. Some platform features have specific visibility requirements—for example, brand logos uploaded in [Appearance](appearance.md) use the default disk for public login-page display, whereas [Audit logs](audit-logs.md) exports require a private disk.
- **Deleting records does not delete physical files**: Removing an attachment record deletes database metadata only and leaves the underlying object on disk unless the owning feature explicitly cleans it up. Back up your database and storage directories together.
- **Built-in online preview boundaries**: Common images, PDF, plain text and Markdown, audio/video, and **DOCX, XLSX, and PPTX** files render locally in the browser and work seamlessly with authenticated private files. Legacy `.doc`, `.xls`, `.ppt`, and OpenDocument files fall back to Office Online, which requires an internet-accessible public URL. HTML, SVG, and XML are not previewed inline for security reasons.

## Asking an Agent to configure storage and add attachments

You can ask your local Coding Agent in plain language to wire up object storage or add file attachments to business pages:

```prompt
Add an Alibaba Cloud OSS disk in config.yml as the default storage (using placeholder credentials and oss-cn-hangzhou), raise the max file size to 50 MB, keep the existing local disk configured so older files stay readable, and tell me how to verify read/write access in System settings after restarting.
```

```prompt
Add private attachment upload, listing, and online preview to the Contract details page using the default storage disk under the contracts/ prefix, ensuring only members authorized to view that contract can download its files.
```

## Related documentation

- Quick Q&A on Alibaba Cloud OSS and S3: [Can files be stored in Alibaba Cloud OSS or other object storage?](../../faq/object-storage.md)
- Granting view and check permissions: [Roles and permissions](roles-and-permissions.md)
- Tracking disk check history: [Audit logs](audit-logs.md)
- Configuration layers and multi-instance requirements: [Application configuration](../operations/configuration.md) and [Cluster deployment](../operations/cluster/overview.md)
- Developer guides for storage drivers and upload APIs: [File storage and drivers](../../core/framework/file-storage.md) and [Files](../../core/using-plugins/data-and-files/file-management.md)
