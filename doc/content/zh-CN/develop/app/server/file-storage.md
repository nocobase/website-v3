---
title: 文件存储
metaDescription: "由浅入深在 NocoBase 3 服务端使用 @nocobase/drive（本地、S3 与阿里云 OSS 磁盘）与 @nocobase/app-plugin-file（业务文件表、流式上传与私有下载、事务回滚清理及生产配置）。"
---

NocoBase 3 将文件存储划分为两层：底层 `@nocobase/drive`（配合 `@nocobase/app-server/drive`）屏蔽本地文件系统、S3 兼容对象存储与阿里云 OSS 的差异，提供容器单例 `driveManagerToken`；上层内置插件 `@nocobase/app-plugin-file` 在此基础上提供业务文件表 Repository、流式上传与内容下载路由、按磁盘上传上限以及事务回滚清理能力。

默认模板已在 `server/app.ts` 注册 `DriveProvider`、在 `server/config/drive.ts` 预置私有本地磁盘 `local`（目录为 `paths.storage()`），并在 `server/plugins.ts` 注册 `@nocobase/app-plugin-file/server`——**本地开发无需额外配置即可直接读写对象或挂载业务附件接口**。

> [!TIP]
> 管理员在后台添加、修改和检查磁盘，以及查看使用方统计，见使用手册的 [文件存储](../../../manual/foundation/file-storage.md)；少量二进制字段与业务表字段取舍见 [数据表与字段](../database/collections.md)；多实例共享存储要求见 [部署](../deployment.md)。

## 两层分工与选型

| 维度 | 底层驱动（`@nocobase/drive`） | 业务文件层（`@nocobase/app-plugin-file`） |
| --- | --- | --- |
| 适用场景 | 临时导出报表、构建产物等无需独立文件表的原始对象读写 | 业务附件、头像、发票与合同等需要元数据表、HTTP 上传与前端预览的场景 |
| 核心入口 | `driveManagerToken` | `serverFileRepositoryManagerToken`、`defineFileRepositoryApiRoutes` |
| 元数据与路由 | 不写数据库记录，不提供 HTTP 路由 | 按业务域维护独立文件表，自动生成上传、查询与内容下载路由 |
| 限流与一致性 | 提供 `getUploadLimit(disk)` 查询上限，直接写入不做 HTTP 体积拦截 | 流式 multipart 大小与数量守卫、上传失败补偿与事务 `afterRollback` 清理 |

## 快速上手

### 场景一：直接读写原始对象（`@nocobase/drive`）

只需读写原始文件而无需文件元数据表时，从容器解析 `driveManagerToken` 并调用 `drive.use(diskName?)` 获取磁盘实例即可：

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
  const disk = drive.use(); // 省略磁盘名时使用 drive.default（默认模板为 local）
  const key = `reports/${reportDate}.csv`;

  await disk.put(key, csvContent, { contentType: 'text/csv; charset=utf-8' });
  return disk.getBytes(key);
}
```

- **对象键必须相对于磁盘根路径**：传 `reports/2026-09-10.csv` 这类相对路径，不要传操作系统绝对路径、完整 URL 或预先 URL 编码的路径。
- **复用单例且绕过文件插件**：`drive.use(name)` 惰性创建驱动实例，并缓存到该磁盘的配置改变为止。直接写入不会创建文件元数据记录，也不会触发文件插件的上传限制。
- **磁盘可能在运行中改变**：每次操作都重新调用 `drive.use()`，不要把磁盘实例或默认磁盘的名称保存在服务字段里。写文件时把磁盘名称和对象键一起记录，读取时用 `useRecorded()` 打开记录中的磁盘；如果该磁盘是另一个实例刚添加的，它会先重新加载一次配置。不要在数据库事务中调用它。

```ts
const name = app.config.get<AppDriveConfig>('drive')!.default;
await drive.use(name).put(key, content);
// 把 { disk: name, key } 写入业务记录

const disk = await drive.useRecorded(record.disk);
const stream = await disk.getStream(record.key);
```

### 场景二：业务附件上传与下载（`@nocobase/app-plugin-file`）

`@nocobase/app-plugin-file` 按业务域维护独立文件表，而不是把全站附件混在一张全局大表里。两步即可跑通闭环：

#### 第一步：创建业务文件表迁移

在 `database/main/migrations/` 中创建迁移，显式写出约定的 9 个固定列，并按需补充索引：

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

- **迁移中不要导入 `FILE_COLUMNS`**：迁移是历史快照，须显式逐列书写；运行时查询需要选取完整文件列时，再从 `@nocobase/app-plugin-file/server` 导入 `FILE_COLUMNS`（如 `select: (s) => s.fields(...FILE_COLUMNS)`）。`contentUrl` 在响应阶段动态派生，不会落库。
- **额外业务列须可空或有默认值**：上传接口不接收客户端业务字段；表单场景先上传获得文件 `id`，再在业务保存请求中关联到业务记录。

#### 第二步：声明并挂载受保护的附件路由

使用 `defineFileRepositoryApiRoutes()` 生成元数据、流式上传与内容路由，并为暴露的路径挂上认证守卫：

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
        // create 不声明 fields：拒绝客户端伪造元数据，同时允许上传路径写入受控文件列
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

  // 仅对暴露动作的精确路径挂载守卫，切勿使用 router.use('*', ...)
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

// 共享工作区登录可见时，保护内容路由前缀；若需按业务记录鉴权，请省略此项并改用下文专用下载接口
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

将 `...orderAttachmentRoutes` 合并进 `server/routes/index.ts` 后，即可使用：

- **上传与内容路由**：`POST /api/orderAttachments/uploadOne` 与 `uploadMany` 接收 `multipart/form-data`（字段名**必须为 `file`**），成功后返回 HTTP `201` 与自动拼接基础路径的 `contentUrl`；内容访问地址为 `GET /uploads/order-attachments/<uuid>.<ext>`（无扩展名时省略点号，`accessPath` 省略时默认为 `/uploads/<name>`，前缀冲突会在启动时报错）。
- **前端调用与内置组件**：前端从 `@nocobase/app-plugin-file/client` 解析 `clientFileRepositoryManagerToken` 调用 `manager.repository('orderAttachments')`，并用 `useFileUploadLimit(disk?)` 读取当前磁盘上限；默认模板已在 `client/extensions/nocobase-file-component-ui/` 预装上传、列表与预览组件（支持图片、PDF、纯文本、Markdown、音视频与本地 DOCX / XLSX / PPTX 渲染）。读策略需保留上述 7 个展示字段，`disk` 与 `key` 无需向前端暴露。

## 开发必知的三条核心边界

### 私有附件按业务记录鉴权

`defineFileRepositoryApiRoutes()` 生成的路由默认没有身份认证，且 **`entry.policy` 只作用于 `/api/<name>/<action>`，不作用于内容路由 `<accessPath>/:file`**。

- **登录成员共享可见**：按上文对 root 贡献的 `${accessPath}/*` 挂载 `auth.required()` 即可（切勿 `router.use('*', ...)` 误拦 SPA 与其他路由）。
- **按所属业务记录鉴权（如合同、发票）**：**不要挂载生成的 root 内容路由**（仅导出 `protectedApiRoutes`），而是编写自定义下载接口，先按业务数据策略校验记录归属，再优先用 `files.getDownloadUrl(record)` 302 跳转云端 5 分钟签名链接，本地磁盘则流式返回：

```ts
// 在自定义受保护的 API 路由中（已挂载 auth.required({ scopedKeys: true }) 与 authz.guard(ORDERS_VIEW)）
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

内置内容路由同样自带两道安全加固：

- **`stream` 与 `redirect` 模式**：默认 `accessMode: 'stream'` 由服务端附加安全头流式输出；`accessMode: 'redirect'` 仅对能强制返回 `Content-Disposition: attachment` 的 S3 / OSS 磁盘跳转 5 分钟签名链接，本地 `fs` 与自定义驱动自动回退为流式输出，防止上传的 HTML / SVG 在同源或存储域名下执行。
- **严格前缀与记录校验**：`storagePrefix` 默认 `'objects'`（传 `''` 表示磁盘根目录），必须是受信任的服务端静态配置，严禁拼接请求参数；内容路由仅放行 `record.disk === entry.disk` 且 `record.key` 严格等于 `<storagePrefix>/<id>.<ext>` 的记录。

### 上传大小、数量与类型边界

- **按磁盘与动作限流**：未配置时默认单文件上限为 **`20` MiB**（`drive.disks.<disk>.maxFileSizeMb`）；路由动作上的 `uploadOne.maxSize` / `uploadMany.maxSize`（字节）优先级更高，`uploadMany.maxFiles` 默认 `20`。超限按流式实时中止并返回 `413 FILE_TOO_LARGE`、`413 BODY_TOO_LARGE` 或 `400 TOO_MANY_FILES`。服务端直写不经过 HTTP 守卫，须先调用 `assertFileUploadSize(file, drive.getUploadLimit(disk))`。
- **写策略先于读请求体**：若 `policy` 为函数 `(principal) => RepositoryPolicy` 且未解析出主体，或 `policy.create === false`，会在读取任何上传字节前直接返回 `403 PRINCIPAL_REQUIRED` / `403 WRITE_FORBIDDEN`。上传路径自动继承 `create.scope` 与 `create.defaults`（如自动写入 `ownerId`），并将可写字段替换为 `FILE_COLUMNS`。
- **不内置 MIME 白名单与病毒扫描**：插件会自动清洗文件名并校验 `MIME` 语法（非法回退 `application/octet-stream`），但**不做白名单过滤、魔数嗅探或杀毒**；仅允许特定类型的业务应在入口显式校验文件头与扩展名。
- **同步调大反向代理上限**：调大 `maxFileSizeMb` 后，须同步放宽 Nginx / Ingress 的 `client_max_body_size`（为 multipart 封装头预留余量）。

### 事务上传回滚清理与孤儿文件

需要将「上传文件」与「写入业务表」放进同一个数据库事务时，把**最外层**事务连接 `tx` 传入文件 Repository：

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

    // 后续写库失败触发事务回滚时，afterRollback 会自动核验并清理本次上传对象
    const { record } = await files.uploadOne({ file });
    await tx.repository('orders').updateOne({
      filter: { id: orderId },
      values: { invoiceFileId: record.id },
    });
    return record.id;
  });
}
```

- **事务回滚与非事务补偿**：必须传最外层 `tx`（不要传嵌套 Savepoint，也不要捕获上传异常后继续提交外层事务）。事务回滚清理对象失败时，数据库事务层会捕获回调异常并记录告警，不会掩盖原始业务回滚错误；而**非事务上传**在写库失败时同步执行补偿删除，若清理或提交状态核验失败会抛出 `FileRepositoryError`（`FILE_CLEANUP_FAILED` / `FILE_COMMIT_UNCERTAIN`）。
- **删元数据不删物理对象**：调用 `deleteOne` / `deleteMany` 仅删除数据库记录，底层对象保留；同样地，前端先上传后取消提交也会产生孤儿文件，物理清理应结合保留期用后台定时任务处理。
- **修改 `disk` 或 `storagePrefix` 不迁移历史对象**：调整后仅影响新上传文件；修改 `storagePrefix` 后默认内容路由将不再匹配旧前缀记录，需同步迁移对象并更新记录 `key`。

## 生产配置与运维接入

### 配置 S3 兼容存储与阿里云 OSS

默认模板在 `server/config/drive.ts` 通过 `defineDriveConfig()` 声明受保护的 `local` 磁盘（目录为 `paths.storage()`，可通过环境变量 `APP_STORAGE_DIR` 重定向）并自动脱敏密钥字段。Amazon S3（及 MinIO、Cloudflare R2、腾讯云 COS 等兼容服务）与原生阿里云 OSS 驱动均内置在 `@nocobase/drive` 中，无需安装商业存储插件。

> [!IMPORTANT]
> `drive.disks.*` **没有内置的 `DRIVE_*`、`S3_*` 或 `OSS_*` 环境变量映射，且应用根目录的 `config.yml` 不会自动展开 `${VAR}`**；在 `config.yml` 或 `server/config/drive.ts` 中的修改需重启应用；在 **系统设置 › 文件存储** 中保存的修改立即生效。生产环境请优先使用 IAM Role 或 ECS RAM Role，密钥请写入受保护的部署配置文件或加密配置存储，切勿提交到代码仓库。

```yaml
# config.yml（位于应用根目录）
drive:
  default: ordersS3
  disks:
    # local 继承自 server/config/drive.ts，仅覆盖所需项，避免用相对路径覆盖 location
    local:
      maxFileSizeMb: 20

    # AWS S3（省略 credentials 时自动使用 AWS SDK 默认凭据链 / IAM Role）
    ordersS3:
      driver: s3
      bucket: acme-orders-attachments
      region: us-east-1
      visibility: private
      supportsACL: false
      maxFileSizeMb: 50
      # 连接 MinIO / Cloudflare R2 / 腾讯云 COS 等兼容服务时按需补充：
      # endpoint: https://s3.example.com
      # forcePathStyle: true
      # credentials:
      #   accessKeyId: your-access-key-id
      #   secretAccessKey: your-secret-access-key

    # 原生阿里云 OSS（推荐 ECS RAM Role，或静态密钥二选一）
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
      # 静态密钥模式（与 provider 严格二选一，不可混用）：
      # credentials:
      #   accessKeyId: your-access-key-id
      #   accessKeySecret: your-access-key-secret
```

三种内置驱动的关键参数与避坑点：

| 驱动 | 必填字段 | 常见配置与避坑点 |
| --- | --- | --- |
| `fs` | `location`、`visibility` | `url` 仅用于拼接 `getUrl()` 公开链接，不会挂载静态服务也不支持 `getSignedUrl()`；在设置页面新增的 `fs` 磁盘固定使用 `storage/uploads/<名称>`，且不能与其他磁盘的目录重叠；外部挂载卷请写在 `config.yml` 或代码配置中 |
| `s3` | `bucket`、`region`、`visibility` | 禁用对象 ACL 的存储桶须显式设置 `supportsACL: false`；`cdnUrl` 仅影响公开链接不改变签名地址；省略 `credentials` 时回退 AWS SDK 默认凭据链 / IAM Role |
| `oss` | `region`、`bucket`、`visibility`、`credentials` | `region` 须为 `oss-<region>` 格式；`credentials` 必填且在 `{ accessKeyId, accessKeySecret }`（注意字段名）与 `{ provider: 'aliyun-ecs-ram-role', roleName? }` 之间严格二选一；自定义 `domain` 须为无路径的 `https://` 源站（优先于 `internal`） |

**多实例集群注意**：容器或多节点部署中各实例本地目录彼此隔离，生产集群应使用 `s3`、`oss` 或共享挂载卷，并核对业务文件暴露是否仍硬编码了 `disk: 'local'`（修改 `drive.default` 不会覆盖显式 `disk`，迁移历史对象前请保留旧磁盘定义）。

### 按需进阶：用量登记、管理接口与自定义驱动

- **向系统设置登记自定义文件表**：通过 `defineFileRepositoryApiRoutes()` 暴露的文件表会自动登记到 **系统设置 › 数据与文件 › 文件存储**；仅当业务自行管理文件表时，在 `ServiceProvider.boot()` 中手动登记：

```ts
// 在 ServiceProvider.boot() 中
if (this.app.container.has(serverFileRepositoryManagerToken)) {
  this.app.container.resolve(serverFileRepositoryManagerToken).registerUsage({
    id: 'orders.invoices',
    title: 'Order invoices',
    collection: 'orderAttachments',
    disk: { default: true }, // 支持 { name: 'ordersS3' }、{ default: true } 或 { config: 'orders.disk' }
    download: 'authenticated', // 'authenticated' | 'public'
  });
}
```

文件表需要有记录磁盘名称的 `disk` 字段和以字节为单位的 `size` 字段，否则该功能的文件无法统计，且所有在设置页面上添加的磁盘都将无法删除。登记之后，只要该功能仍会写入某个磁盘，或仍有文件留在上面，这个磁盘就不能在设置页面删除。对象键不在 `key` 字段时，用 `objectKey: { field, prefix }` 指明。

如果插件的配置项保存的是磁盘名称，请声明引用，这样被指定的磁盘也不能删除。`fields` 中的路径相对于该配置段：顶层字段写 `disk`，嵌套字段写 `'artifacts.disk'`，不要带上配置段的名称。

```ts
defineAppConfig({
  fields: { disk: { type: 'string', references: 'drive.disks' } },
  // ...
});
```

- **关闭或弹出管理接口**：内置的存储管理页（`/settings/file-storage`）及其查看、检查和修改接口在同时启用认证与授权插件时自动注册（详细权限与管理说明见使用手册 [文件存储](../../../manual/foundation/file-storage.md)）；如需关闭这些内置管理接口，可在 `server/plugins.ts` 改用 `createFileServerPlugin({ storageManagementRoutes: false })`；如需定制页面或接口，运行 `pnpm nocobase plugin eject file`。
- **自定义存储**：只需要一个由代码固定配置的磁盘时，在 `server/config/drive.ts` 的 `disks` 中传入返回 `DriverContract` 的无参同步工厂函数；它在设置页面上只读。希望管理员能在页面上添加这种存储时，在插件中定义驱动：用 `defineDriveDriverVariant()` 声明配置并加入服务端插件的 `configVariants`，再在 `boot()` 中通过 `driveDriversToken` 注册驱动，两者都来自 `@nocobase/app-server/drive`。页面会根据驱动的 `fields` 生成表单；需要自己的图标或表单时，再用 `@nocobase/app-plugin-file/client` 的 `clientDriveDriversToken` 注册。

## 相关文档

- 管理员添加、修改和检查磁盘以及查看使用方统计的操作指南：[使用手册 › 文件存储](../../../manual/foundation/file-storage.md)
- 为上传和私有下载路由挂载认证守卫与记录级数据策略：[路由](routes.md)、[授权](authorization.md)
- 编写业务文件表迁移与事务回滚后的存储清理：[数据库迁移](../database/migrations.md)、[事务](../database/transactions.md)
- 配置 `drive.disks.*`、凭据脱敏与多实例共享存储要求：[配置](configuration.md)、[部署](../deployment.md)
