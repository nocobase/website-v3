---
title: 开发概览
metaDescription: NocoBase 3 开发手册入口：了解技术栈与代码归属边界，按开发应用、开发插件、开发门户与框架参考四大板块查阅源码开发指南。
---

NocoBase 3 应用是标准、独立运行的 TypeScript / React / Node.js 工程。业务代码（数据迁移、接口、服务、页面与测试）完全由应用自身持有；认证、权限、文件存储、通知、定时任务等通用能力以框架包和组合式插件的形式提供，随版本演进。

## 技术栈

| 层次 | 核心技术与包 |
| --- | --- |
| **数据库** | `@nocobase/db`，支持 SQLite、PostgreSQL、MySQL / MariaDB、SQL Server、Oracle 及商业国产库方言，内置迁移、种子、Repository 与 Query |
| **服务端** | Node.js 24+、Hono、`@nocobase/app-server`、`@nocobase/service-provider` 容器与 Token、Zod 校验与 OpenAPI |
| **客户端** | React 19、React Router 7、TanStack Query、shadcn / Base UI、Tailwind CSS、`@nocobase/app-client` |
| **命令行** | `@nocobase/app-cli`（本地运维与自定义应用命令）、`@nocobase/app-cli-client`（面向用户和 Agent 的应用专属 CLI） |
| **工程工具** | pnpm、TypeScript、Vite、Vitest、Playwright、ESLint、Prettier |

## 代码归属边界

开发时先分清每类代码的归属：优先在应用目录编码，必要时局部接管插件源码，不直接修改 `node_modules/`。

| 层次 | 目录位置 | 归属与修改方式 |
| --- | --- | --- |
| **应用自有代码** | `database/`、`server/`、`client/`、`cli/`、`tests/` | 归业务团队所有，直接编写和版本管理 |
| **局部接管的插件源码** | `client/overrides/`、`server/overrides/` | 通过 `pnpm nocobase plugin eject` 复制单个页面或接口覆盖默认实现，插件其余部分照常升级 |
| **框架与官方插件** | `node_modules/@nocobase/*` | 由包版本维护，不直接修改，通过公开导出、ServiceToken 与配置扩展 |

## 文档导航

本手册面向直接阅读和编写源码的开发者，按四个板块组织：

| 板块 | 适用场景 | 常用入口 |
| --- | --- | --- |
| **开发应用** | 搭建单个业务应用，涵盖起步、数据库、服务端、客户端、命令行、配置、测试、构建与部署 | [项目结构](app/start/project-structure.md) · [建表与迁移](app/database/migrations.md) · [服务端服务与容器](app/server/services-and-container.md) · [页面与菜单](app/client/pages-and-menus.md) |
| **开发插件** | 将跨应用复用的能力封装为独立插件包，包含分端扩展、开放源码定制、Skills、测试与发布 | [何时开发插件](plugins/start/when-to-write.md) · [创建与包结构](plugins/start/create-and-structure.md) · [编写第一个插件](plugins/start/first-plugin.md) |
| **开发门户**（企业版） | 在单应用内构建拥有独立布局、路由命名空间、权限总控与安装生命周期的业务门户 | [创建与注册](portal/create-and-register.md) · [页面与布局](portal/pages-and-layout.md) · [业务接口与调用](portal/api-and-client.md) |
| **框架与参考** | 进阶理解底层运行机制，或速查核心包、Token、HTTP API、配置项与 CLI 命令 | [启动生命周期](framework/startup-lifecycle.md) · [核心包与插件索引](reference/packages-and-plugins.md) · [服务 Token 索引](reference/service-tokens.md) · [HTTP API 规范](reference/http-api.md) |

## 下一步

- [项目结构](app/start/project-structure.md)：了解应用目录布局、组合根与核心文件职责
- [解剖第一个业务功能](app/start/first-feature.md)：从数据表、服务端接口到前端页面拆解一个完整功能
- [使用手册](../manual/index.md)：面向自然语言与 Agent 搭建、界面配置以及生产部署运维
