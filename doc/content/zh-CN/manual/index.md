---
title: NocoBase 是什么
metaDescription: NocoBase 是用 AI 开发业务系统的开源底座，内置认证、权限、组织架构、审批等 30 多项企业级通用能力，让 Coding Agent 交付更快、系统更可靠。
---

NocoBase 是用 AI 开发业务系统的开源底座。内置认证、权限、组织架构、审批等 30 多项企业级通用能力，让 Coding Agent 直接专注业务源码，交付更快、系统更可靠。

## 为什么从 NocoBase 开始

AI 写代码很快，但可靠的业务系统不能每次从零写起。

- **高风险通用能力开箱即用**：认证、精细权限、组织架构、审批、文件、通知、审计等模块经过反复验证并自带管理界面，不必让 AI 在每个项目里从零重写；系统上线后，管理员可直接在界面调整规则和配置。
- **统一规范，防止架构漂移**：项目自带标准目录结构、接口契约与开发 Skills，把不同开发者、编码工具和大模型约束在同一套工程架构下，长期迭代依然可审查、可交接。
- **自主可控，可随业务演进**：业务源码保存在企业自有代码仓库，不绑定特定编码工具、大模型或数据库；标准能力支持按页面或接口局部定制（`eject`），发布后独立运行，并可平滑扩展到多门户、多应用、多租户与集群高可用。

## 开箱即用的核心能力

创建一个 NocoBase 应用后，以下企业级模块可直接复用或按需启用：

| 能力域 | 包含能力 |
| --- | --- |
| **身份与权限** | [用户](foundation/users.md)、[组织架构](foundation/organization.md)、[角色与权限](foundation/roles-and-permissions.md)（页面、操作、行级数据与字段权限）、[身份认证](foundation/authentication.md)（SSO / LDAP / 2FA / 通行密钥）、[API 密钥](foundation/api-keys.md)、[审计日志](foundation/audit-logs.md) |
| **流程与协作** | [审批](../core/using-plugins/collaboration/approval.md)、[业务流转](foundation/lifecycles.md)、[通知](foundation/notifications.md)、[邮箱](foundation/mail.md)、[定时任务](foundation/schedules.md) |
| **数据与文件** | [数据库](foundation/database.md)（支持 8 种数据库与外部库接入、版本化迁移、只读浏览）、[文件存储](foundation/file-storage.md)（本地与 S3/OSS、在线预览）、[模板打印](foundation/template-print.md) |
| **内置 AI** | [业务 Agent](foundation/business-agents.md)（继承当前人权限、关键操作人工确认）、[知识库](foundation/knowledge.md)、[应用 CLI 与 MCP](foundation/cli-and-mcp.md) |
| **界面与扩展** | [页面与菜单](foundation/pages-and-menus.md)、[外观](foundation/appearance.md)、[插件](foundation/plugins.md)与局部接管 |
| **部署与多应用** | [应用配置](operations/configuration.md)、[生产部署](operations/deployment/overview.md)、[版本升级](operations/upgrade.md)、[集群部署](operations/cluster/overview.md)、[多门户 / 多应用 / 多租户](platform/overview.md) |

## 本指南的结构与入口

- **初次上手**：按[创建并启动应用](start/create-and-start.md)跑起本地应用，通过[认识应用界面](start/app-interface.md)了解四个核心区域，再通过[开发第一个业务功能](start/first-feature.md)完成从提需求到验收的闭环。
- **日常配置与管理**：在左侧查看身份权限、通知、邮箱、AI、文件存储、数据库与定时任务等内置能力的使用与治理方式。
- **上线与扩展**：参考[部署运维](operations/deployment/overview.md)完成单机或集群发布，需要拆分多业务入口、多独立应用或多客户交付时查看[平台能力](platform/overview.md)。
- **深入源码研发**：需要查阅框架 API、项目结构或编写自定义插件时，前往[开发文档](../core/index.md)。

## 下一步

- [创建并启动应用](start/create-and-start.md)
- [认识应用界面](start/app-interface.md)
- [常见问题](../faq/index.md)
