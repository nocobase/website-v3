---
title: NocoBase 3 是什么
metaDescription: 从使用指南视角了解 NocoBase 3：开箱即用的企业应用底座与三层 Agent 协作方式，以及快速开始、应用底座、部署运维与平台能力的完整导览。
---

NocoBase 3 是面向 AI 时代的企业业务系统开源平台：**人提需求、定规则、做验收；Agent 写代码、做执行；应用底座负责提供稳定统一的通用能力与安全边界**。

和从零手写代码或“拖拉拽”无代码工具不同，你在 NocoBase 3 中构建的是**标准、独立运行的业务应用**——页面、接口、数据模型和业务规则都是标准的 TypeScript / React / Node.js 源码，代码和数据完全归企业所有，同时无需在每个项目里让 AI 反复从零搭建权限、认证、数据库、通知、文件或 AI 调度等基础设施。

## 核心工作方式：应用底座 + 三层 Agent

使用 NocoBase 3 建设和运行业务系统，围绕两块协同展开：

### 1. 开箱即用的应用底座

创建一个新应用后，企业系统通用的基础能力已经就绪，并由 NocoBase 持续维护和随版本升级：

- **账号与权限**：用户、角色与页面/操作/行级数据权限、多种登录认证方式、最小权限 API 密钥、审计日志；
- **业务通用组件**：多数据库支持与数据库浏览、本地与 S3 文件存储、定时任务、站内信与多渠道通知、邮箱、插件管理；
- **内置 AI 底座**：模型服务接入、运行环境管理、在线 Agent、版本化技能（Skills）、按权限隔离的知识库与用量统计；
- **统一项目规范**：自带标准目录结构、`AGENTS.md` 规则与开发 Skills，无论换人、换模型还是换编码工具，Agent 产出的代码都遵循同一套架构，随时可以人工接手维护。

### 2. 三层 Agent 协作

在 NocoBase 3 里，人与 Agent 从搭建、日常使用到外部集成形成三层协作，且全程复用**同一套角色权限与行级数据规则**（详见[使用 Agent › 概述](agent/overview.md)）：

| 层次 | 解决什么问题 | 典型使用方式 |
| --- | --- | --- |
| **[用本地 Agent 搭建应用](agent/local-agent.md)** | 在源码目录开发和迭代业务功能 | 搭配 Codex、Claude Code、Antigravity、DeepSeek Harness、OpenCode 等工具建表、建页、建接口、[复用底座能力](agent/built-in-capabilities.md)并跑测试 |
| **[在线 Agent](agent/online-agent.md)** | 在运行中的应用里协助业务成员处理日常事务 | 在对话面板或业务详情页通过 Chat Agent / Coding Agent 查数、起草表单草稿、排查问题、按团队 Skill 回复客户 |
| **[应用 CLI](agent/app-cli.md)** | 让终端、CI 与外部编码 Agent 按权限操作运行中的应用 | 从账号菜单一键接入专属 CLI 与内置 Skill，按当前用户或受限 API 密钥调用动态暴露的业务命令 |

无论是人在页面点击按钮、在线 Agent 对话处理，还是通过应用 CLI 执行命令，后台都执行同一套认证、角色权限和行级数据范围校验，高风险操作可标记为 `humanOnly` 强制由人在界面亲自确认。

## 适合谁以及如何开始

- **首次上手或单人搭建业务系统**：先按[准备环境与 Agent](start/prepare-environment.md)配好运行环境与编码工具，几分钟[创建并启动应用](start/create-and-start.md)，熟悉[应用界面](start/app-interface.md)后即可开始用自然语言搭建首个业务模块。
- **已有业务模块，准备接入 AI 协作**：进入[使用 Agent](agent/overview.md)，了解如何[让 Agent 复用底座能力](agent/built-in-capabilities.md)，并按需启用[在线 Agent](agent/online-agent.md) 与[应用 CLI](agent/app-cli.md)。
- **系统管理员与运维负责人**：通过[应用底座](foundation/users.md)管理账号、权限、认证、AI 与存储等系统设置，参考[部署运维](operations/deployment.md)完成生产发布与集群扩展，或按需启用[平台能力](platform/multi-portal.md)。

## 本指南的组织结构

左侧目录按「上手 → 用 Agent 搭建与协同 → 配置应用底座 → 业务协同 → 部署运维 → 企业级平台能力」组织，你可以按当前阶段直接跳转：

| 板块 | 核心内容 | 常用入口 |
| --- | --- | --- |
| **快速开始** | 准备 Node.js 24+ 与编码工具、创建并启动应用、熟悉默认界面 | [准备环境与 Agent](start/prepare-environment.md) · [创建并启动应用](start/create-and-start.md) · [认识应用界面](start/app-interface.md) |
| **使用 Agent** | 三层 Agent 分工、搭建业务、复用底座、在线协同、应用 CLI 与提示词模板 | [概述](agent/overview.md) · [本地 Agent](agent/local-agent.md) · [在线 Agent](agent/online-agent.md) · [应用 CLI](agent/app-cli.md) · [常用提示词](agent/prompts.md) |
| **应用底座** | 系统设置中的各项开箱能力配置与管理 | [用户](foundation/users.md) · [角色与权限](foundation/roles-and-permissions.md) · [身份认证](foundation/authentication.md) · [API 密钥](foundation/api-keys.md) · [Agent](foundation/agents.md) · [知识库](foundation/knowledge.md) |
| **业务协同** | 用 Agent 或设计器搭建审批、随 Git 交付，在待办中心发起和处理审批单（专业版及以上） | [审批概览](collaboration/approval-flows/index.md) · [快速开始](collaboration/approval-flows/quickstart.md) · [发起与处理审批](collaboration/approval-flows/participate.md) |
| **部署运维** | 环境变量与配置管理、生产部署、版本升级与高可用集群 | [配置管理](operations/configuration.md) · [部署上线](operations/deployment.md) · [升级维护](operations/upgrade.md) · [集群部署](operations/cluster.md) |
| **平台能力** | 面向复杂组织与多业务线的企业级架构扩展 | [多门户](platform/multi-portal.md) · [多应用](platform/multi-app.md) · [多租户](platform/multi-tenant.md) |

## 指南与「开发」「Studio」的分工

- **指南（本栏目）**：面向应用使用者、搭建者与管理员，聚焦如何搭配 Agent 搭建和使用应用、配置内置底座能力及部署运维。
- **[开发](../core/index.md)**：面向深入源码与扩展研发的开发者，系统介绍项目结构、前后端框架 API、插件开发与技术参考。
- **[Studio](../studio/index.md)**：面向多人多项目团队的 Agent 协作工作台，用于统筹 Agent 团队、流程评审、质量检查与花费治理；个人或小团队可以直接从本指南独立起步，应用发布后始终独立运行，不依赖 Studio。

## 下一步

- 准备好本地运行环境与编码工具：[准备环境与 Agent](start/prepare-environment.md)
- 直接创建一个可运行的 NocoBase 3 应用：[创建并启动应用](start/create-and-start.md)
- 了解 NocoBase 3 与 Vibe Coding、低代码或 NocoBase 2 的区别：[常见问题](../faq/index.md)
