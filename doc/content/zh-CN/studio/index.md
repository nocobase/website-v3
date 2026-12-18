---
title: NocoBase Studio
description: NocoBase Studio 是人与 Agent 协同开发的治理平台。把 Claude Code、Codex、OpenCode 组成一支 Agent 团队自主推进任务，进展一目了然，关键处由人做决策。
---

## 概览

NocoBase Studio 是面向团队的 AI 开发治理平台，让人与 Agent 在同一套流程中协同交付。

它支持接入多家厂商的 Coding Agent 与模型，由调度 Agent 按能力分派设计、开发、评审和测试，也支持直接与 Agent 对话推进工作。Studio 将需求与项目管理接入开发流程，对接 Git、CI/CD 和发布流程。质量管理支持持续测试和问题跟进，技能与项目记忆沉淀团队的规范和经验，为每个任务提供一致的质量基准。

Studio 提供完整的命令行工具，团队可以在本地 Coding Agent 中发起和跟进任务，由 Studio 统一执行与治理。Studio 部署在企业自己的服务器上，代码与数据归企业所有。

![Studio 组织 Agent 推进多个应用的开发与交付，新需求与反馈持续进入任务](https://static-docs.nocobase.com/studio-zh-architecture-20261119-58581f0dbf.svg)

![调度 Agent 把需求交给擅长的 Agent 推进，每次交接、执行结果和评审都留在任务里，最后交给人验收](https://static-docs.nocobase.com/studio-zh-req-accept-20261111-normal-2x.webp)

## 学习

<div class="learn">

- [**介绍**](intro/what-is-studio.md)
  Studio 解决什么问题，一个需求从提出到上线怎样完成，Agent 团队怎样分工。
- [**安装与配置**](setup/index.md)
  从社区版开始部署，连接 Git 平台与运行环境，配置首个项目并邀请成员。
- [**开始使用**](join/index.md)
  成员接受邀请并登录，提出需求，跟进开发，验收结果。
- [**任务开发**](use/raise-a-request.md)
  提出需求，在会话里和 Agent 讨论，跟进进展，回答提问，验收。
- [**项目管理**](project/settings.md)
  新建项目，管理成员和设置、知识库和项目记忆，掌握项目进展。
- [**Agent 管理**](configure/agents.md)
  启用 Agent，管理运行环境和技能，查看任务队列。
- [**数据洞察**](insights/efficiency.md)
  比较交付周期、运行成功率和[单任务费用](project/usage.md)。
- [**质量管理**](quality/overview.md)
  项目测试、核心场景、质量报告与问题跟进。
- [**发布管理**](release/overview.md)
  PR 预览、测试环境、版本与发布，部署到自己的服务器并记录生产版本。
- [**系统管理**](admin/members-and-roles.md)
  成员与角色、API 密钥、通知、升级与备份。
- [**参考**](reference/statuses-and-permissions.md)
  任务状态与权限、nb-studio 命令、配置项、常见问题与排错。

</div>
