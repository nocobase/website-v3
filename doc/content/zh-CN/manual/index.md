---
title: NocoBase 是什么
metaDescription: NocoBase 是用 AI 开发业务系统的开源底座，内置认证、权限、组织架构、审批等 30 多项企业级通用能力，让 Coding Agent 交付更快、系统更可靠。
---

NocoBase 是用 AI 开发业务系统的开源底座。它把企业系统里最耗时、也最容易写崩的通用能力——认证、精细权限、组织架构、审批、通知、邮箱、文件存储、定时任务、审计日志与业务 Agent——做成开箱即用、自带管理界面的标准模块，让 Coding Agent 从第一天起就专注写你的业务源码。

![基于 NocoBase 构建的销售订单应用，左侧同时承载业务页面与审批、邮箱、知识库和系统设置](/assets/manual/start/first-feature-orders-zh.webp)

## 为什么选 NocoBase

AI 写业务代码已经很快，但真正的企业系统经不起每次从零手搓基础设施。

- **高风险通用能力开箱即用**：登录认证、行级与字段级权限、组织架构、审批流、文件存储与审计日志都经过生产验证并自带管理界面；AI 不用重复造轮子，上线后管理员也能直接在界面调规则。
- **统一工程规范，长期迭代不失控**：项目内置标准目录结构、接口契约与 Skills，把不同成员、编码工具和大模型约束在同一套架构里，代码始终可审查、可交接。
- **代码完全归你，平滑扩展到多租户**：源码保存在企业自有仓库，不绑定特定 Coding Agent、大模型或数据库；任何内置页面和接口都支持局部定制（`eject`），发布后独立运行，需要时可直接扩展到多门户、多应用、多租户与集群高可用。

## 核心能力

创建一个 NocoBase 应用后，以下企业级模块可直接复用或按需启用：

| 能力域 | 包含能力 |
| --- | --- |
| **身份与权限** | [用户](foundation/users.md)、[组织架构](foundation/organization.md)、[角色与权限](foundation/roles-and-permissions.md)（页面、操作、行级与字段权限）、[身份认证](foundation/authentication.md)（SSO / LDAP / 2FA / 通行密钥）、[API 密钥](foundation/api-keys.md)、[审计日志](foundation/audit-logs.md) |
| **流程与协作** | [审批](foundation/approvals/overview.md)、[业务流转](foundation/lifecycles.md)、[通知](foundation/notifications.md)、[邮箱](foundation/mail.md)、[定时任务](foundation/schedules.md) |
| **数据与文件** | [数据库](foundation/database.md)（8 种数据库与外部库接入、版本化迁移、只读浏览）、[文件存储](foundation/file-storage.md)（本地与 S3/OSS、在线预览）、[模板打印](foundation/template-print.md) |
| **AI** | [业务 Agent](foundation/business-agents.md)（继承当前人权限、关键操作人工确认）、[模型服务](foundation/models.md)、[运行环境](foundation/runtimes.md)、[技能](foundation/skills.md)、[知识库](foundation/knowledge.md)、[用量](foundation/usage.md)、[应用 CLI 与 MCP](foundation/cli-and-mcp.md) |
| **界面与扩展** | [组件库](foundation/ui-components.md)、[页面与菜单](foundation/pages-and-menus.md)、[外观](foundation/appearance.md)、[插件](foundation/plugins.md)与局部接管 |
| **部署与平台** | [应用配置](operations/configuration.md)、[生产部署](operations/deployment/overview.md)、[版本升级](operations/upgrade.md)、[集群部署](operations/cluster/overview.md)、[多门户 / 多应用 / 多租户](platform/overview.md) |

## 手册结构

- **快速开始**：按[创建并启动应用](start/create-and-start.md)跑起本地应用，通过[认识应用界面](start/app-interface.md)看清四个核心区域，跟着[开发第一个业务功能](start/first-feature.md)完成从提需求到验收的闭环；遇到任何问题先看[遇到问题直接问 Coding Agent](agent/ask-coding-agent.md)。
- **用 AI 开发**：掌握先出 HTML 原型、抽查内置能力复用、局部定制与跨模型评审的方法。
- **内置能力**：按左侧分组查阅身份权限、流程协作、数据文件、AI 与界面等全部内置能力的配置、边界和提示词。
- **部署与平台**：从单机上线、版本升级到集群高可用，以及多门户、多应用与多租户 SaaS 交付。
- **深入源码研发**：需要查阅框架 API、项目结构或编写插件时，前往[开发](../core/index.md)。

## 下一步

- [创建并启动应用](start/create-and-start.md)
- [认识应用界面](start/app-interface.md)
- [常见问题](../faq/index.md)
