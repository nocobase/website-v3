---
title: File storage
metaDescription: Learn what NocoBase File storage does, which storage backends it supports (local disk, S3-compatible, Alibaba Cloud OSS), how attachment isolation and browser preview work, and how to manage and check disks in System settings.
---

**File storage** manages underlying storage, download authorization, and browser preview for every business attachment, brand asset, and export across your app. Business code talks to one standard file interface rather than a specific vendor—develop locally on disk and switch to S3 or Alibaba Cloud OSS in production through configuration alone.

## Supported storage backends

Administrators add and change disks in **System settings › File storage**, and changes apply as soon as they are saved, without a restart. You can also declare disks under `drive` in `config.yml`; those changes need a restart:

| Backend | Best for | Key settings |
| --- | --- | --- |
| **Local filesystem (`fs`)** | Local dev, single-node servers, or shared volumes (built-in `local` disk by default) | `visibility` (private / public). A local disk added on the page is always kept in `storage/uploads/<name>`; to use another directory or a mounted volume, set `location` in `config.yml` |
| **S3-compatible (`s3`)** | AWS S3, MinIO, Cloudflare R2, Tencent COS, and other S3-compatible stores | `bucket`, `region`, optional `endpoint` / `forcePathStyle`, credentials (or IAM role) |
| **Alibaba Cloud OSS (`oss`)** | Alibaba Cloud OSS | `bucket`, `region` (`oss-<region>`), optional HTTPS `domain`, AccessKey or ECS RAM Role (not both) |

> [!TIP] Multi-instance deployments
> Containerized and clustered nodes have isolated local disks. Use `s3`, `oss`, or a shared volume for multi-instance production clusters; see [Cluster deployment](../operations/cluster/overview.md).

## Permission isolation, browser preview, and text extraction

- **Record-level permission isolation**: NocoBase intentionally has no global file browser dumping attachments from every module into one folder. Any business table can attach files (with built-in upload progress, retry, and cancel), and downloads verify record permissions using short-lived signed URLs. Failed business writes automatically clean up uploaded files to prevent orphans, and managed files are included in unified backup archives.
- **Built-in browser preview & local text extraction**: Common images, PDF, plain text / Markdown, audio/video, and **DOCX, XLSX, PPTX** render directly in the browser—even for private authenticated files (legacy `.doc/.xls/.ppt` fall back to external preview for public links only; HTML, SVG, and XML never render inline for security). Document text from PDFs and Office files can also be extracted locally inside an isolated server process (never sent to external services) for [Knowledge base](knowledge.md) and business search.

## Manage storage disks

Open **System settings › File storage** (`/main/settings/file-storage`) to manage storage disks and see which features store files. The page never shows saved secrets.

- **Add storage**: Choose a local disk, S3-compatible storage, Alibaba Cloud OSS, or a type provided by a plugin, then fill in its settings. Before saving, the server writes, reads, links to and deletes a temporary file with those settings. If any step fails, nothing is saved.
- **Edit**: The type, a local disk's directory, and the bucket and region of S3 and OSS cannot change after the disk is added. Add another disk instead. If the disk already holds files, the server also reads one of them before saving, so a change cannot leave old files unreadable.
- **Set as default**: The disk is checked first, and the default does not change if the check fails. After the switch, new uploads that follow the default go to the new disk. Existing files stay where they are and can still be downloaded. Only a private disk can be the default.
- **Change visibility**: Any disk other than the default and the built-in `local` disk can switch between private and public. The switch does not update the permissions of existing files, but it can affect who can open them. Once a disk is public, old private files may be exposed, and new uploads are public too. Once it is private, old public links may stop working, and a local disk's public address is no longer served. Before making a disk public, make sure it holds nothing that should stay private.
- **The built-in `local` disk**: Only its maximum file size can change, whether or not it is the default, and it cannot be deleted.
- **Restore deployment settings**: Returns a disk that comes from the deployment, and was changed on this page, to its deployed settings. The disk is checked first here too.

![System settings › File storage: 1 buttons to check all disks and add storage, 2 check result of each disk, 3 row menu with the actions for one disk](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-disks-v3.webp)

### Check that a disk works

When someone with the **Check storage** permission opens the page, every fully configured disk without a result is checked once. You can also choose **Check storage** from a disk's row menu, or click **Check all disks**, at any time. A check only writes, reads and deletes a temporary file in the disk's `nocobase-check/` directory, never touches business files, and is recorded in [Audit logs](audit-logs.md). With several instances, only the instance that answers is checked.

### Disks that cannot be deleted

Built-in disks, and disks that come from the application's code or `config.yml`, have no **Delete** action.

For a disk added on the page, **Delete** is unavailable, and the page says why, when:

- it is the default disk;
- a setting names it, such as the disk for build artifacts or backups in application hosting;
- a feature stores new files on it, or files are still stored on it;
- the files of a feature could not be counted.

Deleting a disk removes its configuration only. It does not move files.

### See which features store files

The **Features** tab lists each feature that stores files, the disk it uses, whether downloads need sign-in and permission, and the number and total size of its files. With the matching plugins enabled, audit exports and the build artifacts of application hosting are listed too.

![System settings › File storage › Features: 1 Features tab, 2 disk each feature uses, 3 download method, 4 number and total size of files](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-features-v3.webp)

## Operational boundaries

- **Switching the default disk leaves existing files alone**: Only new uploads go to the new disk. Existing files are still read from the disk that holds them, which is why the page does not delete a disk that still has files. Disks declared in `config.yml` do not have this protection, so do not remove one by hand while it is in use.
- **Align proxy body limits**: Each disk enforces `maxFileSizeMb` (default `20 MB`). Raise Nginx / Ingress limits (such as `client_max_body_size`) accordingly when increasing it.
- **Deleting records keeps physical files by default**: Removing an attachment record deletes metadata only to prevent accidental data loss; explicit object cleanup is handled per feature when needed.
- **Admin permissions**: Under [Roles & permissions](roles-and-permissions.md), opening this page requires **File storage** page access and **View**. Checking a disk requires **Check storage**. Adding, changing or deleting disks and choosing the default requires **Configure storage**, a sensitive permission to grant only to administrators who run the system.

## Ask your Coding Agent to configure storage or add attachments

You can do this on the page. To keep storage settings with your deployment instead, ask your Coding Agent to edit `config.yml`:

```prompt
Add an Alibaba Cloud OSS disk as the default storage in config.yml (using placeholder credentials and oss-cn-hangzhou), raise the per-file limit to 50 MB, and keep the existing local disk so old files stay accessible.
```

```prompt
Add private attachment upload, list, and browser preview to the Contract detail page using the default disk under contracts/, allowing downloads only for members authorized to view that contract.
```

## Related docs

- Permissions and audit trail: [Roles & permissions](roles-and-permissions.md) · [Audit logs](audit-logs.md)
- Cluster & config: [Cluster deployment](../operations/cluster/overview.md) · [Configuration](../operations/configuration.md)
- Developer reference: [Develop › File storage](../../develop/app/server/file-storage.md)
