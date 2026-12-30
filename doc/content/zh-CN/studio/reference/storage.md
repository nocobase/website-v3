---
title: 存储配置
metaDescription: 为 Studio 配置本地磁盘、S3 兼容对象存储或阿里云 OSS，统一管理任务附件、技能文件与发布构建产物及其体积上限。
---

Studio 支持将任务与会话附件、技能库文件以及构建发布产物存放在本地磁盘、S3 兼容对象存储或阿里云 OSS 中。团队可以按部署架构将用户上传文件与构建产物分开托管，并针对不同磁盘独立设置单文件大小上限。

配置文件的通用修改、合并与容器重启规则见[配置项参考](config.md)。下面按存储驱动列出可直接合并到 `config.yml` 的核心配置：

| 驱动（`driver`） | 适用存储 | 附件上传 | 构建产物存储 |
| --- | --- | --- | --- |
| `fs` | 本地持久化磁盘或共享挂载目录 | 支持 | 支持 |
| `s3` | Amazon S3 及 MinIO、R2 等 S3 兼容服务 | 支持 | 支持 |
| `oss` | 阿里云 OSS 原生接口 | 支持 | 暂不支持按磁盘名直接引用 |

## 本地磁盘存储

Studio 默认使用本地磁盘存储（`driver: fs`）。Docker 部署时务必将容器内的 `/app/storage` 挂载到宿主机持久化目录，并确保 Studio 进程拥有读写权限：

```yaml
drive:
  default: local
  disks:
    local:
      driver: fs
      location: /app/storage
      visibility: private
```

非 Docker 部署时，将 `location` 改为实际持久化路径即可。

## S3 兼容对象存储

使用 Amazon S3、MinIO、Cloudflare R2 等 S3 兼容服务时，将驱动设为 `s3` 并设为私有访问：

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

| 字段 | 说明 |
| --- | --- |
| `bucket` / `region` | Bucket 名称与所在地域 |
| `endpoint` | 使用 MinIO、Cloudflare R2 等 S3 兼容服务时填写接入点地址；Amazon S3 可省略 |
| `forcePathStyle` | 兼容服务要求路径风格访问时设为 `true` |
| `supportsACL` | 禁用对象 ACL 的 Bucket 需设为 `false` |
| `credentials` | 填写访问密钥；设为 `{}` 时自动使用 AWS SDK 默认凭据链（如 IAM 角色） |

请同时在对象存储控制台将 Bucket 权限设为私有——`visibility: private` 不会自动修改云端 Bucket 策略。

## 阿里云 OSS

阿里云 OSS 使用原生 `driver: oss`。注意其密钥字段名为 `accessKeySecret`（与 S3 的 `secretAccessKey` 不同）：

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

| 字段 | 说明 |
| --- | --- |
| `region` | 带 `oss-` 前缀的地域标识，例如 `oss-cn-hangzhou` |
| `internal` | 设为 `true` 时通过阿里云内网接入点通信，需保证部署网络可达 |
| `domain` | Bucket 绑定的自定义 HTTPS 域名（不含路径） |
| `timeout` | 请求超时时间（毫秒），默认 `600000` |
| `supportsACL` | 是否通过对象 ACL 控制权限 |

若 Studio 部署在已绑定 RAM 角色的阿里云 ECS 上，可直接替换为实例角色鉴权，避免保存长期密钥（切勿与固定密钥混写）：

```yaml
credentials:
  provider: aliyun-ecs-ram-role
  # roleName: studio-storage # 可选，省略时自动从实例元数据获取
```

## 体积上限设置

### 附件单文件大小上限

任务、评论与 Agent 会话附件的单文件上限按写入磁盘的 `maxFileSizeMb` 字段控制（正整数，单位 MiB，默认 `20`）：

```yaml
drive:
  disks:
    local:
      maxFileSizeMb: 50
```

- 不同磁盘可以配置不同上限；任意磁盘配置了非正整数都会阻止 Studio 启动。
- 调大上传上限后，需同步调大反向代理请求体限制（如 Nginx `client_max_body_size`）及 `config.yml` 中的 `api.bodyLimit`（若已开启），并为 multipart 表单封装留出额外余量。修改后重启 Studio 并刷新浏览器页面。

### 构建产物存储与上限

构建发布产物与用户附件分开配置：修改 `drive.default` 不会改变产物存放位置（默认保存于 `/app/storage/releases/artifacts`）。如需将产物存放到对象存储，可在 `releases.artifact` 中引用已定义的私有 `fs` 或 `s3` 磁盘：

```yaml
releases:
  maxArtifactSizeMB: 256 # 单个构建产物上限（MiB），默认 256
  artifact:
    disk: s3
    prefix: releases/artifacts
```

- **双端可达**：Studio 服务端与托管预览服务都需要能够读取产物存储；文件磁盘签发浏览器直达下载链接时，存储域名也必须能从用户浏览器直接访问。
- **切换存储不自动迁移**：更改磁盘或调整 `prefix` 不会搬迁历史文件与产物；请先按原对象键完整复制数据再切换配置。即使全面改用对象存储，仍需持久化挂载 Studio 容器的 `storage` 目录。

切换存储后，按三步完成验收：

1. 在任务或知识库中上传测试文件，刷新后正常下载。
2. 触发一次应用构建，确认构建产物上传成功。
3. 打开对应的 PR 预览或测试应用，确认托管预览服务能顺利拉取产物并启动。
