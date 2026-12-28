---
title: 开发概览
metaDescription: "NocoBase 3 开发手册入口：按开发应用、开发插件、开发审批、开发门户与框架参考五大板块查阅全栈源码开发指南，了解代码归属、定制边界与技术栈。"
---

NocoBase 3 应用是标准、独立运行的 TypeScript、React 与 Node.js 工程。业务代码（数据迁移、接口、服务、页面与测试）完全由应用自身持有；认证、权限、文件存储、通知、定时任务等通用能力由框架包和组合式插件提供，随版本持续演进。

本手册面向需要读懂和编写源码、审查或接管 Coding Agent 代码、局部定制官方插件，以及开发独立插件与业务门户的工程师。如果只需安装启动、用自然语言搭配 Coding Agent 搭建应用、配置内置能力或执行生产运维，请先阅读 [使用手册](../manual/index.md)。

## 手册板块

本手册与左侧目录一致，分为五个板块：

<div class="learn">

- [**开发应用**](app/start/project-structure.md)
  围绕单个业务应用的完整全栈开发：项目结构、数据库迁移与读写、服务端、客户端、命令行、配置、测试、构建与部署。
- [**开发插件**](plugins/start/when-to-write.md)
  将跨应用复用的能力封装为独立插件包，涵盖分端扩展、开放源码定制、Plugin Skills、测试、构建与发布。
- [**开发审批**](approvals/index.md)
  在应用仓库中通过声明式审批目录、业务联动钩子、自定义审批操作、自定义表单页与命令行工具开发、测试与交付审批流程。
- [**开发门户（企业版）**](portal/start/when-to-write.md)
  在单个企业版应用内构建具备独立布局、路由命名空间、权限隔离与安装生命周期的业务门户。
- [**框架与参考**](framework/startup-lifecycle.md)
  理解启动生命周期、依赖注入、插件装配、配置加载与 App Host 机制，并速查核心包、Token、HTTP API、配置项与 CLI。

</div>

## 代码归属与定制边界

动手开发前先明确三类代码的归属，优先在应用目录编码，必要时按需接管插件单个页面或接口，不要直接修改 `node_modules/`（完整目录说明见 [项目结构](app/start/project-structure.md)）：

| 层次 | 典型位置 | 归属与修改方式 |
| --- | --- | --- |
| **应用自有代码** | `database/`、`server/`、`client/`、`cli/`、`tests/` | 归业务团队所有，直接编写与版本管理；`client/components/ui/` 也由应用持有，拆分本地插件时再按需创建 `packages/` |
| **局部接管的插件源码** | `client/overrides/`、`server/overrides/` | 通过 `pnpm nocobase plugin eject` 仅复制需要改造的单个页面或接口覆盖默认实现，插件其余部分照常随版本升级 |
| **框架与官方插件** | `node_modules/@nocobase/*` | 由包版本统一维护，不直接修改，通过公开导出、`ServiceToken`、配置与扩展点集成 |

## 技术栈与环境要求

本地源码开发要求 **Node.js 24+** 与 **pnpm 11**（Windows 请在 WSL 中运行）。核心技术栈如下（完整包清单见 [核心包与插件索引](reference/packages-and-plugins.md)）：

| 层次 | 核心技术与主包 |
| --- | --- |
| **数据库** | `@nocobase/db`，支持 SQLite、PostgreSQL、MySQL / MariaDB、SQL Server、Oracle 及达梦、人大金仓、OceanBase 等企业级数据库，内置迁移、初始数据、Repository 与 Query |
| **服务端** | Node.js 24+、Hono、`@nocobase/app-server`、依赖注入容器与 `ServiceToken`、Zod 校验与 OpenAPI |
| **客户端** | React 19、React Router 7、TanStack Query、Base UI / shadcn、Tailwind CSS、`@nocobase/app-client` |
| **命令行** | `@nocobase/app-cli`（运维与自定义应用命令）、应用专属 CLI 与 MCP |
| **工程工具** | pnpm 11、TypeScript、Vite、Vitest、Playwright、Oxlint、Prettier |

## 常用直达入口

- **刚建好项目，先看清全栈骨架**：按顺序阅读 [项目结构](app/start/project-structure.md) 与 [解剖第一个业务功能](app/start/first-feature.md)。
- **只改官方插件里的个别页面或接口**：使用 `pnpm nocobase plugin eject` 覆盖前端页面或服务端接口，详见 [页面与菜单](app/client/pages-and-menus.md) 与 [路由](app/server/routes.md)。
- **封装跨应用插件或企业版门户**：从 [编写第一个插件](plugins/start/first-plugin.md) 或 [编写第一个门户](portal/start/first-portal.md) 开始。
- **速查接口契约与命令**：直接检索 [服务 Token 索引](reference/service-tokens.md)、[HTTP API 规范](reference/http-api.md)、[配置参考](reference/configuration.md) 与 [CLI 参考](reference/cli.md)。
