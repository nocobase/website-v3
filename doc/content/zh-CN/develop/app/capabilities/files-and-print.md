---
title: 文件存储与模板打印
metaDescription: 在 NocoBase 3 应用中集成文件 Repository、存储目录前缀、文档预览、存储用量注册，以及基于 Skill 实现 DOCX、XLSX、PPTX 与 PDF 模板打印。
---

NocoBase 3 将文件存储与模板打印拆分为两个职责清晰的包：

- **`@nocobase/app-plugin-file`**：提供文件 Repository、上传与内容路由辅助函数、客户端与服务端管理器、按磁盘限流，以及可弹出的 **文件存储** 诊断页（`/settings/file-storage`）。应用负责文件数据表、Drive 磁盘配置、业务关联与权限控制。
- **`@nocobase/app-plugin-template-print`**：是一个 **纯 Skill 指导包**（不含运行时插件），用于指导 Coding Agent 在应用内实现受权限保护的 DOCX、XLSX、PPTX 以及可选 PDF 模板渲染。

管理员在 **系统设置 › 数据与文件 › 文件存储** 查看磁盘状态与连接自检的说明见[文件存储](../../../manual/foundation/file-storage.md)；Drive 磁盘配置见[支持工具与文件存储](../../framework/support-utilities.md)。

## 文件存储与上传（`@nocobase/app-plugin-file`）

### 前置条件与文件数据表

注册 `@nocobase/app-plugin-file/server` 与 `@nocobase/app-plugin-file/client` 后，应用需完成三件事：

1. 配置 Drive 磁盘（如 `local` 或 S3/OSS 对象存储）。
2. 在 `database/main/migrations/` 中创建应用自有文件表，包含固定字段：`id`（UUID）、`disk`、`key`、`filename`、`ext`、`mimeType`、`size`、`createdAt`、`updatedAt`。`contentUrl` 在响应中动态派生，不落库。运行时查询可从 `@nocobase/app-plugin-file/server` 导入 `FILE_COLUMNS`；迁移文件应显式逐列书写。
3. 使用 `defineFileRepositoryApiRoutes()` 声明资源名、数据表、磁盘、`storagePrefix`、`accessPath`、`policy` 与开放的 `actions`。

### 声明文件路由与存储目录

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

核心路由规则：

- `disk` 选择 Drive 存储后端，`storagePrefix` 指定桶内经校验的静态目录前缀（切勿从客户端请求取值），`accessPath` 指定内容访问路径。
- 仅暴露声明在 `actions` 中的 `POST /api/<name>/<action>` 操作（如 `uploadOne`、`uploadMany`、`findMany`、`findOne`、`deleteOne`），并自动出现在 `/api/swagger` 文档中。
- `policy` 为必填项，上传同样受 `policy.create` 约束（`create: false` 会在读取请求体前直接返回 `403 WRITE_FORBIDDEN`；上传不接受任意业务字段，必填业务列应通过 `create.defaults` 注入）。
- **私有文件访问保护**：默认生成的 `GET <accessPath>/<uuid>.<ext>` 内容路由无内置认证且不受 Repository `policy` 控制。私有附件必须在 `/<name>/<action>` 与 `<accessPath>/*` 上挂载应用级认证与权限中间件（切勿在共享路由器上使用 `router.use('*', ...)`），或通过应用自建受保护下载路由返回字节流。
- `accessMode: 'stream'` 以附件方式流式输出；`'redirect'` 在 S3/OSS 磁盘上返回 5 分钟签名附件链接，在本地磁盘自动回退为流式输出。

### 调用服务端与客户端文件管理器

在服务端从 `@nocobase/app-plugin-file/server` 解析 `serverFileRepositoryManagerToken`（传入 `createCollection` 的逻辑表名、匹配的 `disk`/`storagePrefix`/`accessPath`，并可传入最外层 `transaction` 让文件记录与业务写入同事务提交）：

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

在客户端从 `@nocobase/app-plugin-file/client` 解析 `clientFileRepositoryManagerToken` 并传入声明的资源名：

```ts
const manager = useService(clientFileRepositoryManagerToken);
const files = manager.repository('invoiceAttachments');
const { record } = await files.uploadOne({ file });
const rows = await files.findMany({ limit: 20 });
```

### 注册存储用量与按磁盘大小限制

- **按磁盘上传限制**：通过 `drive.disks.<disk>.maxFileSizeMb`（默认 `20` MiB）配置。文件上传路由自动遵循该上限（除非显式指定 `maxSize`）；自定义上传接口可调用 `assertFileUploadSize`，前端通过 `useFileUploadLimit(disk?)` 同步读取。
- **文件存储设置页登记**：业务模块可在服务端 ServiceProvider 的 `boot()` 中调用 `serverFileRepositoryManagerToken.registerUsage({ id, title, plugin, collection, disk, download })`，使模块与文件统计出现在 **系统设置 › 数据与文件 › 文件存储**（`/settings/file-storage`，可弹出单元 `fileStorage`）。如需关闭 `GET /api/file/storage` 与 `POST /api/file/disks/{disk}/check`，可注册 `createFileServerPlugin({ storageManagementRoutes: false })`。

### UI Library 上传与预览组件

默认模板已在 `client/extensions/nocobase-file-component-ui/` 预装可编辑 UI 组件（`FileUploadField`、`FileList`、`FileThumbnail`、`FilePreviewDialog`）；缺失时可执行 `pnpm exec shadcn add @nocobase/file-component-ui` 或 `@nocobase/attachment-list` 安装。

| 文件格式 | 预览引擎 | 内容访问要求 |
| --- | --- | --- |
| DOCX、XLSX、PPTX | 本地 `@silurus/ooxml` 渲染器（无需第三方服务） | 同源会话 Cookie（Vite 配置 `optimizeDeps.exclude: ['@silurus/ooxml']`） |
| 位图、PDF、文本、Markdown、音视频 | 内置预览组件（PDF 使用同源 `blob:` 渲染） | 同源会话 Cookie 或 CORS |
| 旧版 DOC、XLS、PPT 与 OpenDocument | Office Online 回退预览 | 需公网可访问绝对 URL（无法携带应用会话） |

## 模板打印（`@nocobase/app-plugin-template-print`）

`@nocobase/app-plugin-template-print` 仅包含 **Coding Agent Skill 与实现参考**：不导出 Client、Server 或 CLI 运行时插件，也不自带模板表或通用渲染接口。请勿将其加入 `client/plugins.ts` 或 `server/plugins.ts`。

### 安装并同步 Skill

将兼容版本安装为 `devDependencies`，并同步 Skill：

```bash
pnpm nocobase skills sync
```

确认 Coding Agent 可读取 `nocobase-app-plugin-template-print` 后，按以下原则在应用内落地功能：

- 针对 **DOCX、XLSX 或 PPTX** 模板选择受支持渲染引擎，并将数据查询与渲染逻辑解耦在服务端受保护路由中。
- 严格复用当前调用者的记录、字段、关联与附件权限，不得把越权字段渲染进文档。
- 正确处理空明细、多行循环、区域语言与时区格式、图片/二维码嵌入，以及成功、失败、取消和超时后的临时文件清理。
- 仅在明确需要时接入 **PDF 转换**，并单独核验部署环境中的转换工具、中文字体和分页效果。

建议先从一个固定应用模板与同格式下载起步，再按需扩展模板上传管理或 PDF 转换。

## 使用场景与 Coding Agent 提示词

### 示例：私有订单附件上传与预览

```text
请使用 @nocobase/app-plugin-file 为订单详情页增加私有附件的上传、列表和预览。
通过迁移创建附件表，配置 Drive 磁盘和静态 storagePrefix，使用
defineFileRepositoryApiRoutes() 声明操作和 policy。
对元数据路由与内容下载路径同时施加订单访问权限校验（不要将私有附件暴露在公开 accessPath 下）。
复用 client/extensions/nocobase-file-component-ui/ 的 FileUploadField、FileList 与
FilePreviewDialog，单独设计物理对象清理策略，并测试无权上传、越权下载和 DOCX/PDF 预览。
```

### 示例：受权限控制的订单 DOCX/PDF 导出

```text
请按 nocobase-app-plugin-template-print Skill 在订单详情页增加“下载订单”功能。
使用固定 DOCX 模板填充订单主信息、明细行和汇总金额，严格复用当前用户的记录和字段权限。
先实现 DOCX 输出；若需 PDF 转换，请先确认部署环境的转换工具和字体再接入。
验证空明细、单行和多行明细、越权记录/字段拒绝、临时文件清理，并实际打开生成文件核验版式。
```

## 开发约束与验证

- **元数据与文件内容分别鉴权**：默认 `accessPath` 路由不受 Repository `policy` 保护。私有附件必须分别用匿名、无权和有权账号测试 API 与下载链接。
- **删除元数据不等于删除物理对象**：`deleteOne` 只删除数据库记录，修改 `disk` 或 `storagePrefix` 也不会自动迁移旧对象，清理和迁移需单独处理。
- **保持 `storagePrefix` 为静态服务端配置**：严禁从请求参数或客户端输入拼接存储目录。
- **打开真实产物验收**：模板打印不能只看 HTTP 200，需检查解压后的 XML/媒体以及在目标阅读器中实际打开 DOCX/XLSX/PPTX/PDF 验证数值、合计与分页。

相关文档：[权限与数据访问规则](authorization-and-data-rules.md)、[HTTP 路由与 Repository API](../../framework/http-and-repository-routes.md)、[管理插件](plugin-management.md)、[插件弹出与源码覆盖](plugin-eject.md)、[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)、[测试与验收检查](../engineering/testing-and-checks.md)。
