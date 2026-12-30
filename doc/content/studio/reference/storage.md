---
title: Storage configuration
metaDescription: Configure local disk, S3-compatible object storage, or Alibaba Cloud OSS for Studio task attachments, skills, and release artifacts with upload size limits.
---

Studio can store task and conversation attachments, skill library files, and release build artifacts on local disk, S3-compatible object storage, or Alibaba Cloud OSS. You can separate user uploads from build artifacts to fit your deployment architecture and configure per-disk file size limits independently.

For general rules on editing, merging, and recreating containers after changing `config.yml`, see the [Configuration reference](config.md). Below are the supported storage drivers and ready-to-merge configurations:

| Driver (`driver`) | Target storage | Attachment uploads | Release artifacts |
| --- | --- | --- | --- |
| `fs` | Local persistent disk or shared mount | Supported | Supported |
| `s3` | Amazon S3 and S3-compatible services (MinIO, R2, etc.) | Supported | Supported |
| `oss` | Alibaba Cloud OSS native API | Supported | Not supported by disk-name reference yet |

## Local disk storage

Studio defaults to local filesystem storage (`driver: fs`). In Docker deployments, always mount `/app/storage` to a persistent host directory and ensure the Studio process has read/write permissions:

```yaml
drive:
  default: local
  disks:
    local:
      driver: fs
      location: /app/storage
      visibility: private
```

For non-Docker deployments, set `location` to your persistent storage directory.

## S3-compatible object storage

For Amazon S3, MinIO, Cloudflare R2, and other S3-compatible services, configure `driver: s3` with private visibility:

```yaml
drive:
  default: s3
  disks:
    s3:
      driver: s3
      bucket: example-studio-files
      region: us-east-1
      supportsACL: false
      visibility: private
      credentials:
        accessKeyId: replace-with-access-key-id
        secretAccessKey: replace-with-access-key-secret
```

| Field | Description |
| --- | --- |
| `bucket` / `region` | Bucket name and region |
| `endpoint` | Service endpoint URL for MinIO, Cloudflare R2, or other S3-compatible services; omit for Amazon S3 |
| `forcePathStyle` | Set to `true` when the service requires path-style bucket URLs |
| `supportsACL` | Set to `false` for buckets with object ACLs disabled |
| `credentials` | Access key pair; set to `{}` to use the AWS SDK default credential chain (such as an IAM role) |

Make sure the bucket itself is configured as private in your cloud console—`visibility: private` does not modify the remote bucket policy.

## Alibaba Cloud OSS

Alibaba Cloud OSS uses the native `driver: oss` driver. Note that its secret field is named `accessKeySecret` (unlike S3's `secretAccessKey`):

```yaml
drive:
  default: oss
  disks:
    oss:
      driver: oss
      bucket: example-studio-files
      region: oss-cn-hangzhou
      visibility: private
      credentials:
        accessKeyId: replace-with-access-key-id
        accessKeySecret: replace-with-access-key-secret
```

| Field | Description |
| --- | --- |
| `region` | Region identifier with the `oss-` prefix, such as `oss-cn-hangzhou` |
| `internal` | Set to `true` to connect over Alibaba Cloud's internal endpoint (requires network reachability) |
| `domain` | Custom HTTPS domain bound to the bucket (without path) |
| `timeout` | Request timeout in milliseconds (default: `600000`) |
| `supportsACL` | Whether to control object access through ACLs |

If Studio runs on an Alibaba Cloud ECS instance with an attached RAM role, use instance-role authentication instead of storing static keys (do not mix static keys with `provider`):

```yaml
credentials:
  provider: aliyun-ecs-ram-role
  # roleName: studio-storage # Optional; auto-detected from instance metadata when omitted
```

## Size limits

### Single-file attachment limit

Attachment size limits for tasks, comments, and Agent conversations are controlled per destination disk via `maxFileSizeMb` (positive integer in MiB; default `20`):

```yaml
drive:
  disks:
    local:
      maxFileSizeMb: 50
```

- Each disk can define its own limit; setting a non-positive integer on any disk prevents Studio from starting.
- When raising the upload limit, also increase your reverse proxy body size limit (such as Nginx `client_max_body_size`) and `api.bodyLimit` in `config.yml` (if enabled), leaving headroom for multipart form encoding. Restart Studio and refresh your browser after applying changes.

### Release artifact storage and size limit

Release build artifacts are configured independently from user uploads: changing `drive.default` does not relocate artifacts (which default to `/app/storage/releases/artifacts`). To store artifacts in object storage, reference an existing private `fs` or `s3` disk under `releases.artifact`:

```yaml
releases:
  maxArtifactSizeMB: 256 # Single build artifact limit in MiB (default: 256)
  artifact:
    disk: s3
    prefix: releases/artifacts
```

- **Reachability from both tiers**: Both the Studio server and the hosted preview service must be able to read artifact storage. When a file disk issues direct browser download URLs, that storage domain must also be reachable from users' browsers.
- **No automatic migration**: Switching disks or changing `prefix` does not copy existing files or artifacts. Copy existing objects while preserving their keys before updating `config.yml`. Even when using object storage for everything, keep the Studio container's `storage` directory persistently mounted.

After switching storage, verify end-to-end access in three steps:

1. Upload a test file to a task or knowledge base entry, refresh the page, and download it.
2. Run an application build and confirm the artifact uploads successfully.
3. Open the corresponding PR preview or test app and confirm the hosted preview service downloads the artifact and starts cleanly.
