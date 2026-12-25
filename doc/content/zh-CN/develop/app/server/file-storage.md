---
title: 文件存储
metaDescription: "在 NocoBase 3 服务端通过 @nocobase/drive（本地、S3、OSS 磁盘与 driveManagerToken）和 @nocobase/app-plugin-file（文件 Repository、路由、事务回滚清理、按磁盘大小限制与用量诊断）构建安全的文件上传与访问能力。"
---

NocoBase 3 的文件存储分为两层：底层 `@nocobase/drive` 统一屏蔽本地文件系统与云对象存储（S3、阿里云 OSS）差异；上层社区版插件 `@nocobase/app-plugin-file`（`pluginPolicy: "preinstall-and-enable"`）提供文件元数据 Repository、流式上传与下载路由、按磁盘上传大小限制、存储用量注册与诊断接口。

管理员在 **系统设置 › 数据与文件 › 文件存储** 中查看磁盘状态与发起连接自检的说明，见 [文件存储](../../../manual/foundation/file-storage.md)。

## 分层架构与职责边界

| 层级 / 包名 | 职责 |
| --- | --- |
| `@nocobase/drive` + `@nocobase/app-server/drive` | 磁盘驱动（`fs`、`s3`、`oss` 或自定义同步工厂）、`defineDriveConfig` 配置校验与容器单例 `driveManagerToken` |
| `@nocobase/app-plugin-file` | 业务文件元数据封装（`FILE_COLUMNS`、`defineFileRepositoryApiRoutes`）、`serverFileRepositoryManagerToken`、`clientFileRepositoryManagerToken`、上传大小校验与 `/settings/file-storage` 可弹出管理页 |
| 业务应用 / 插件 | 编写自有文件表迁移、配置业务磁盘、定义记录级与文件内容访问权限，并负责物理对象生命周期清理 |

## 底层存储驱动（@nocobase/drive）

### 使用 defineDriveConfig 配置本地、S3 与 OSS 磁盘

默认模板在 `server/app.ts` 中注册 `DriveProvider`，并在 `server/config/drive.ts` 中使用 `defineDriveConfig()` 声明默认本地磁盘 `local`：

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

可在 `config/config.yaml` 中添加本地或云对象存储磁盘（修改磁盘配置后需重启生效，`apply: 'restart'`）：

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
      # 省略 credentials 时自动使用 AWS SDK 默认凭据链 / IAM Role
      credentials:
        accessKeyId: ${S3_ACCESS_KEY_ID}
        secretAccessKey: ${S3_SECRET_ACCESS_KEY}
    ordersOss:
      driver: oss
      region: oss-cn-hangzhou
      bucket: acme-orders-cn
      visibility: private
      timeout: 600000
      # 支持密钥对，或 { provider: 'aliyun-ecs-ram-role', roleName?: '...' }
      credentials:
        accessKeyId: ${OSS_ACCESS_KEY_ID}
        accessKeySecret: ${OSS_ACCESS_KEY_SECRET}
```

三种内置驱动关键参数说明：

- **`fs`**：`location`、`visibility`（`'public' | 'private'`）、`url?`、`maxFileSizeMb?`（底层自动包裹为 `BackupAwareFsDriver`）。
- **`s3`**：`bucket`、`region`、`endpoint?`、`cdnUrl?`、`forcePathStyle?`、`supportsACL?`、`encryption?`、`credentials?`（省略时走 AWS IAM Role）、`visibility`、`maxFileSizeMb?`。配置占位中 `bucket` 为空字符串的 `s3` 项会被 `resolveAppDriveConfig` 自动忽略。
- **`oss`**：`region`、`bucket`、`internal?`、`domain?`、`timeout?`（默认 `600000` ms）、`visibility`、`supportsACL?`、`credentials`（AK/SK 或 `{ provider: 'aliyun-ecs-ram-role', roleName? }`）、`maxFileSizeMb?`。
- **自定义驱动**：也可在代码配置中传入同步的 `DriveDriverFactory` 函数。

### 受保护磁盘、上传大小上限与 driveManagerToken

- **受保护磁盘**：`defineDriveConfig(defaults, { protected? })` 默认将 `'local'` 标记为只读受保护磁盘，防止在动态配置中被误删或覆盖，同时自动对磁盘密钥字段做配置脱敏。
- **按磁盘上传大小上限**：默认上限由 `DEFAULT_FILE_UPLOAD_LIMIT` 定义为 **`20` MiB**（`maxFileSizeMb * 1024 * 1024` 字节）。每个磁盘可独立配置 `maxFileSizeMb`，服务端通过 `driveManager.getUploadLimit(disk)` 与 `assertFileUploadSize(file, limit)` 读取与校验（注意 `limit` 参数为 `DriveUploadLimit` 对象 `{ maxFileSizeMb }`，而非原始字节数）。
- **直接读写底层对象**：只需存储原始对象而无需元数据表时，直接从 `@nocobase/app-server/drive` 解析 `driveManagerToken` 调用 `drive.use(diskName)`（如 `put`、`getBytes`、`delete`、`exists`）。

## 文件 Repository 与路由接入（@nocobase/app-plugin-file）

### 业务文件表结构与推荐索引

`@nocobase/app-plugin-file` 不强制所有业务共用一张大文件表，而是由应用在 `database/main/migrations/` 中为各业务域创建独立文件表，固定包含 `FILE_COLUMNS` 中的 9 列：

| 列名 | 说明 |
| --- | --- |
| `id` | UUID 主键 |
| `disk`、`key` | 磁盘名与物理对象键（强烈建议建立 `disk` 单列索引及 `(disk, key)` 联合索引） |
| `filename`、`ext`、`mimeType`、`size` | 原始文件名、扩展名、MIME 类型与字节大小 |
| `createdAt`、`updatedAt` | 创建与更新时间 |

`contentUrl` 在 API 响应中按 `accessPath` 动态派生，不落库。迁移文件应显式逐列书写；运行时查询可从 `@nocobase/app-plugin-file/server` 导入 `FILE_COLUMNS`。

### 使用 defineFileRepositoryApiRoutes 声明上传与内容路由

通过 `defineFileRepositoryApiRoutes()` 为业务文件表快速挂载受保护的列表、上传、删除与内容访问路由：

```ts
import { defineFileRepositoryApiRoutes } from '@nocobase/app-plugin-file/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';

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

使用 `defineFileRepositoryApiRoutes()` 须明确以下运行时契约：

- **`principal` 与 `policy`**：当 `policy` 为函数 `(principal) => RepositoryPolicy` 时，未解析出主体会返回 `403 PRINCIPAL_REQUIRED`。
- **`storagePrefix` 与 `accessPath`**：`storagePrefix` 默认为 `'objects'`（传 `''` 表示磁盘根目录），必须是服务端静态配置，严禁拼接请求参数；`accessPath` 默认为 `/uploads/${name}`，互相重叠的前缀会在启动时被拒绝。
- **上传字段名与状态码**：单文件与多文件上传（`uploadMany` 默认 `maxFiles: 20`）的 multipart 表单字段名**必须为 `file`**，其他字段名会直接返回 `400 INVALID_FILE` / `INVALID_FILES`。上传成功返回 HTTP **`201`**，流式守卫 `guardMultipart` 检测到超出磁盘 `maxFileSizeMb` 时立即中断并返回 `413 FILE_TOO_LARGE` / `BODY_TOO_LARGE`。
- **内容路由安全响应头**：`GET <accessPath>/:file` 会校验数据库记录满足 `record.disk === entry.disk` 且 `record.key` 匹配 `storagePrefix`，并强制返回 `Cache-Control: private, no-store`、`X-Content-Type-Options: nosniff`、`Content-Security-Policy: sandbox; default-src 'none'` 与 `Content-Disposition: attachment`。

### 事务回滚清理、服务端与客户端管理器

在自定义服务或路由中操作文件元数据时，从 `@nocobase/app-plugin-file/server` 解析 `serverFileRepositoryManagerToken`：

```ts
import { serverFileRepositoryManagerToken } from '@nocobase/app-plugin-file/server';

await database.transaction(async (tx) => {
  const fileManager = container.resolve(serverFileRepositoryManagerToken);
  // 传入 transaction 后，若业务事务回滚，框架通过 tx.afterRollback 自动清理刚上传的物理对象
  const repo = fileManager.repository('orderAttachments', { transaction: tx });
  const uploaded = await repo.upload(file);

  await tx.getRepository('orders').updateOne({
    filterByTk: orderId,
    values: { invoiceFileId: uploaded.id },
  });
});
```

- **删除元数据不等于删除物理对象**：调用 `deleteOne` 仅删除数据库元数据记录；修改 `disk` 或 `storagePrefix` 也不会自动迁移历史物理对象，物理对象清理与迁移需结合业务保留期独立设计。
- **前端配套工具**：`@nocobase/app-plugin-file/client` 导出 `clientFileRepositoryManagerToken`、`useFileUploadLimit(disk?)`，默认模板在 `client/extensions/nocobase-file-component-ui/` 预装了上传、列表与预览组件。

### 存储用量注册与文件存储诊断接口权限

为了在 **系统设置 › 文件存储** 页面中展示各个磁盘被哪些业务表使用，插件维护了一份存储用量清单：

- 通过 `defineFileRepositoryApiRoutes()` 暴露的文件表会**自动注册**用量（默认 `download: 'public'`）。
- 仅当业务自行管理文件表而未使用 `defineFileRepositoryApiRoutes()` 时，才需从容器解析后手动调用 `registerUsage`：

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

文件存储诊断页与内置接口（均可经 `nocobase plugin eject file` 弹出）采用分离权限：

| 单元 | 路径 / 页面 ID | 所需权限 |
| --- | --- | --- |
| 管理页 | `fileStorage`（`/settings/file-storage`） | `FILE_STORAGE_PAGE`（`page:settings.fileStorage`） |
| 磁盘与用量查询 | `GET /api/file/storage`（`fileGetStorage`） | `FILE_STORAGE_READ`（`resource:fileStorage/read`） |
| 磁盘连接自检 | `POST /api/file/disks/:disk/check`（`fileCheckDisk`） | `FILE_STORAGE_CHECK`（`resource:fileStorage/check`；向 `nocobase-check/` 写入临时探针，单步超时 15 秒并合并并发自检） |

## 安全边界与验证测试

1. **元数据与文件内容分别鉴权**：默认 `accessPath` 内容路由不受 Repository `policy` 约束。凡是私有附件（如发票、合同），必须显式挂载认证与记录级鉴权中间件，或通过受控下载路由按当前主体校验后签发/流式输出，严禁把私有附件暴露在公开 `accessPath` 下。
2. **完整验证清单**：使用集成测试分别覆盖匿名、无权与有权账号访问上传和下载路由、表单字段非 `file` 返回 `400`、超磁盘 `maxFileSizeMb` 返回 `413`、业务事务回滚后物理对象已清理，以及 `GET <accessPath>/:file` 的 `nosniff` / `sandbox` 安全头。
