---
title: File storage
metaDescription: Learn what NocoBase File storage does, which storage backends it supports (local disk, S3-compatible, Alibaba Cloud OSS), how attachment isolation and browser preview work, and how to inspect disks in System settings.
---

**File storage** manages underlying storage, download authorization, and browser preview for every business attachment, brand asset, and export across your app. Business code talks to one standard file interface rather than a specific vendor—develop locally on disk and switch to S3 or Alibaba Cloud OSS in production through configuration alone.

## Supported storage backends

Declare disks under `drive` in `config.yml` (or via environment variables), then restart or redeploy to apply:

| Backend | Best for | Key settings |
| --- | --- | --- |
| **Local filesystem (`fs`)** | Local dev, single-node servers, or shared volumes (built-in `local` disk by default) | `location` (default `storage/`), `visibility` (private / public) |
| **S3-compatible (`s3`)** | AWS S3, MinIO, Cloudflare R2, Tencent COS, and other S3-compatible stores | `bucket`, `region`, optional `endpoint` / `forcePathStyle`, credentials (or IAM role) |
| **Alibaba Cloud OSS (`oss`)** | Alibaba Cloud OSS | `bucket`, `region` (`oss-<region>`), optional HTTPS `domain`, AccessKey or ECS RAM Role (not both) |

> [!TIP] Multi-instance deployments
> Containerized and clustered nodes have isolated local disks. Use `s3`, `oss`, or a shared volume for multi-instance production clusters; see [Cluster deployment](../operations/cluster/overview.md).

## Permission isolation, browser preview, and text extraction

- **Record-level permission isolation**: NocoBase intentionally has no global file browser dumping attachments from every module into one folder. Any business table can attach files (with built-in upload progress, retry, and cancel), and downloads verify record permissions using short-lived signed URLs. Failed business writes automatically clean up uploaded files to prevent orphans, and managed files are included in unified backup archives.
- **Built-in browser preview & local text extraction**: Common images, PDF, plain text / Markdown, audio/video, and **DOCX, XLSX, PPTX** render directly in the browser—even for private authenticated files (legacy `.doc/.xls/.ppt` fall back to external preview for public links only; HTML, SVG, and XML never render inline for security). Document text from PDFs and Office files can also be extracted locally inside an isolated server process (never sent to external services) for [Knowledge base](knowledge.md) and business search.

## Disk inspection and checks

Open **System settings › File storage** (`/main/settings/file-storage`) for a read-only view of configured disks and registered features (showing only redacted location summaries, never raw secrets):

![System settings › File storage showing configured disks, visibility, size limit, feature count, and Check action](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-disks-v2.webp)

- **Storage & connectivity checks**: Inspect each disk's visibility, per-file size limit, usage count, and config source. Click **Check** or **Check all disks** to run a four-step verification inside `nocobase-check/` (write temp file → read back and verify → generate download URL → delete temp file) without touching business files; every check is logged in [Audit logs](audit-logs.md).
- **Registered features**: Switch to **Features** to audit which plugins and modules own file tables, which disk they write to, whether downloads require authentication or use public links, and total file counts/sizes.

![System settings › File storage › Features listing registered attachment tables, target disks, and access policies](https://static-docs.nocobase.com/v3/manual/agent/verify-file-storage-v2.webp)

## Operational boundaries

- **Switching default disk preserves history**: Updating `drive.default` affects only new uploads; keep old disk entries in `drive.disks` so existing files stay readable.
- **Align proxy body limits**: Each disk enforces `maxFileSizeMb` (default `20 MB`). Raise Nginx / Ingress limits (such as `client_max_body_size`) accordingly when increasing it.
- **Deleting records keeps physical files by default**: Removing an attachment record deletes metadata only to prevent accidental data loss; explicit object cleanup is handled per feature when needed.
- **Admin permissions**: Under [Roles & permissions](roles-and-permissions.md), viewing this screen requires **File storage** page access and **View**; running checks also requires **Check storage**.

## Ask your Coding Agent to configure storage or add attachments

```prompt
Add an Alibaba Cloud OSS disk as the default storage in config.yml (using placeholder credentials and oss-cn-hangzhou), raise the per-file limit to 50 MB, and keep the existing local disk so old files stay accessible.
```

```prompt
Add private attachment upload, list, and browser preview to the Contract detail page using the default disk under contracts/, allowing downloads only for members authorized to view that contract.
```

## Related docs

- Object storage FAQ: [Can files be stored in Alibaba Cloud OSS or S3?](../../guides/faq/object-storage.md)
- Permissions and audit trail: [Roles & permissions](roles-and-permissions.md) · [Audit logs](audit-logs.md)
- Cluster & config: [Cluster deployment](../operations/cluster/overview.md) · [Configuration](../operations/configuration.md)
- Developer references: [Develop › File storage](../../core/framework/file-storage.md) · [File management](../../core/using-plugins/data-and-files/file-management.md)
