---
title: 文件存储
metaDescription: 了解 NocoBase 文件存储支持的本地磁盘、S3 兼容存储与阿里云 OSS，掌握业务附件权限隔离、在线预览、系统设置巡检与连通性检查以及切换存储的运维边界。
---

**文件存储**负责统一管理应用内所有业务附件、品牌图片与导出文件的底层存放、下载鉴权和在线预览。业务模块只对接统一的文件接口，不绑定具体存储介质——本地开发默认存到服务器目录，上线或扩容时切换到 S3 或阿里云 OSS 只需改配置，无需修改业务代码。

## 支持的存储类型

在 `config.yml` 的 `drive` 段（或环境变量）中声明存储磁盘，修改后重启应用或重新部署生效：

| 存储类型 | 适用场景 | 关键配置 |
| --- | --- | --- |
| **本地磁盘（`fs`）** | 本地开发、单机部署或挂载共享存储卷（默认内置 `local` 磁盘） | `location`（默认 `storage/`）、`visibility`（私有 / 公开） |
| **S3 兼容存储（`s3`）** | AWS S3、MinIO、Cloudflare R2、腾讯云 COS 等兼容服务 | `bucket`、`region`、可选 `endpoint` / `forcePathStyle`、凭据（支持 IAM 角色） |
| **阿里云 OSS（`oss`）** | 阿里云对象存储 | `bucket`、`region`（格式 `oss-<region>`）、可选 HTTPS `domain`，支持 AccessKey 或 ECS RAM Role（二选一） |

> [!TIP] 多实例集群部署
> 容器化或多节点集群下，各实例本地目录彼此隔离。生产多实例部署请使用 `s3` / `oss` 对象存储或共享存储卷，详见[集群部署](../operations/cluster/overview.md)。

## 权限隔离、在线预览与文本提取

- **按业务记录隔离权限**：NocoBase 不提供把全站附件混在一起的“全局文件管理器”。任意业务表均可挂载附件（内置上传进度、重试与取消），对话附件、审批附件、合同附件各自归属对应业务模块，下载前校验所属记录权限并采用短时效签名链接；业务写入失败时自动清理已上传文件，不留孤儿附件，受管文件也统一纳入备份归档。
- **内置在线预览与本地文本提取**：常见图片、PDF、纯文本 / Markdown、音视频以及 **DOCX、XLSX、PPTX** 均在浏览器本地直接渲染预览，兼容需要登录鉴权的私有文件（老版 `.doc/.xls/.ppt` 仅支持公网可访问链接回退预览；HTML、SVG、XML 出于安全原因不支持内嵌预览）。同时支持在自有服务器的隔离进程中提取 PDF 与 Office 文档正文（不传外部服务），供[知识库](knowledge.md)和业务检索使用。

## 存储巡检与连通性检查

打开 **系统设置 › 文件存储**（`/main/settings/file-storage`），管理员可以只读巡检当前已配置的存储磁盘和正在使用存储的业务功能（页面仅显示脱敏位置摘要，不暴露密钥明文）：

![系统设置 › 文件存储的存储页签：查看已配置的存储磁盘、可见性、单文件上限与连通性检查入口](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-disks-zh.webp)

- **存储与连通性检查**：查看各磁盘的可见性、单文件上限、使用方数量与配置来源；点击 **检查** 或 **检查全部磁盘**，服务端会在 `nocobase-check/` 目录内依次执行「写入测试文件 → 读回校验 → 生成下载链接 → 清理测试文件」四步实测，不触碰任何业务文件，检查记录写入[审计日志](audit-logs.md)。
- **使用方盘点**：切换到 **使用方** 页签，可一目了然核对哪些插件和业务模块登记了文件表、写入哪个磁盘、走私有鉴权还是公开链接，以及当前文件数与总大小。

![系统设置 › 文件存储的使用方页签：盘点各业务模块的文件表、目标磁盘与下载权限](https://static-docs.nocobase.com/v3/manual/agent/verify-file-storage-zh.webp)

## 日常运维边界

- **切换默认磁盘不影响历史文件**：修改 `drive.default` 后仅新上传文件写入新磁盘；只要保留旧磁盘定义，历史文件仍可正常读取。
- **单文件上限与代理对齐**：每个磁盘通过 `maxFileSizeMb` 设置单文件上限（默认 `20 MB`），调大时需同步调大 Nginx / Ingress 的 `client_max_body_size`。
- **删记录默认不删物理文件**：在业务界面移除附件默认只删除数据库元数据，防止误删不可恢复；需要清理底层对象时由对应业务显式处理。
- **后台权限拆分**：在[角色与权限](roles-and-permissions.md)中，打开本页需要 **文件存储** 页面访问权与 **查看** 权限，点击连通性检查需额外授予 **检查存储** 权限。

## 用自然语言让 Coding Agent 配置存储与接入附件

```prompt
在 config.yml 里新增一个阿里云 OSS 磁盘作为默认存储（先用占位凭据和 oss-cn-hangzhou），把单文件上限调到 50 MB，同时保留原来的 local 磁盘以免历史文件无法读取。
```

```prompt
给合同详情页加上私有附件上传、列表和在线预览功能，存到默认存储磁盘的 contracts/ 目录下，确保只有有权查看该合同的成员才能下载。
```

## 相关文档

- 对象存储常见问答：[文件可以存到阿里云 OSS 等对象存储吗？](../../guides/faq/object-storage.md)
- 配置本页权限与审计留痕：[角色与权限](roles-and-permissions.md) · [审计日志](audit-logs.md)
- 多实例部署与配置层级：[集群部署](../operations/cluster/overview.md) · [应用配置](../operations/configuration.md)
- 面向开发者的存储驱动与文件接口：[开发 › 文件存储与驱动](../../core/framework/file-storage.md) · [文件管理](../../core/using-plugins/data-and-files/file-management.md)
