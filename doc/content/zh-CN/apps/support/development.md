---
title: 二次开发概览
description: NocoSupport 的源码结构、开发方式、常用命令和 API 文档，以及它从 NocoBase 3 底座得到了哪些能力。
---

NocoSupport 是一个完整的 NocoBase 3 应用：它由 NocoBase 应用模板生成，在底座之上有自己的数据模型、服务、接口和页面。全部源码都在 [GitHub 仓库](https://github.com/nocobase/NocoSupport)中，你可以直接修改它，按自己的业务增加字段、页面、渠道或 Agent 能力。如何获取代码并在本地启动，见[开始使用](get-started.md#从源码运行)。

**NocoSupport 用到的底座能力**

权限、Agent、知识库、通知、定时任务这些通用能力都来自 NocoBase 3，NocoSupport 没有重复建设。改动这些部分时，先读对应插件的文档。

| 来自 NocoBase 3 | NocoSupport 用它做什么 |
| --- | --- |
| 应用服务端、数据库层和命令行 | 服务端、迁移和种子数据、配置、构建和部署 |
| 应用模板和 UI 组件库 | 布局、路由、主题、登录页，以及每个页面使用的组件 |
| 认证、用户和 API 密钥 | 团队和客户的登录、成员账号、API 接入的服务账号 |
| 授权（权限集、记录访问规则） | 客服和主管两个角色、记录和字段权限、页面授权，以及角色设置页 |
| Agents 插件 | 工单上的各项 Agent 能力、工单助手、技能库、模型服务和用量 |
| 知识库插件 | 帮助中心和内部两个空间、外部文档 |
| 邮件插件 | 客服邮箱的收发 |
| 通知插件 | 站内信和工单推送 |
| 生命周期库 | 工单和任务的状态与流转 |
| 审批插件 | 审批流程、审批记录和审批通知 |
| 定时任务 | 邮件检查、SLA 提醒、等客户超时、外部文档同步、每周洞察 |
| 文件和多语言插件 | 附件，以及 12 种界面语言 |
| 演示模式插件 | 公开演示站的数据生成、重置和写保护 |

**本仓库中的本地插件**

`packages/` 下是 NocoSupport 自带的本地插件，它们只提供通用的能力，支持业务本身写在应用中：

| 插件 | 作用 |
| --- | --- |
| `app-plugin-connections` | 连接页面和各平台连接的公共部分 |
| `app-plugin-messaging` | 与聊天平台双向收发消息的公共部分 |
| `app-plugin-slack`、`-discord`、`-teams`、`-feishu`、`-whatsapp`、`-wechat` | 各聊天平台的连接、收发和通知 |
| `app-plugin-issue-tracking` | 跟随外部事项的公共部分 |
| `app-plugin-github`、`-linear`、`-jira`、`-nocobase-studio` | 各事项平台的连接和读写 |

**用编程 Agent 开发**

推荐让 Claude Code、Codex 这类编程 Agent 来改代码。仓库根目录的 `AGENTS.md` 是写给它们的开发指南：代码放在哪里、迁移怎么写、接口和权限有哪些规则、改完要做哪些检查。`.agents/rules/` 按主题记录了 NocoSupport 自己的约定和已做的决定，例如工单处理、Agent 运行、渠道、外部事项、生命周期和演示数据，`AGENTS.md` 中有一张索引说明改哪部分时读哪个文件。`pnpm install` 还会把 NocoBase 3 的开发技能同步到 `.agents/skills/`。

交给 Agent 的需求说清楚业务目标即可，例如“给工单加一个‘影响版本’字段，工单页和列表都要显示，分诊时也要参考它”。Agent 会按这些指南找到要改的位置。

**代码结构**

NocoSupport 自己的代码主要在下面这些位置：

```text
client/
  routes.ts                    所有页面的路由和菜单
  pages/support/               业务页面：工单、客户、任务、审批、渠道、知识、洞察、Agent、设置
  pages/portal/                客户工单中心
  pages/help/                  公开的帮助中心
  components/                  应用的组件；components/ui/ 是 shadcn/ui 基础组件，只用命令行添加
  locales/                     界面文案，12 种语言各一个文件
server/
  support/                     业务核心：工单、SLA、分配、渠道、门户、报表、演示数据等
  providers/support*.ts        服务和它们的生命周期，以及接入各插件的部分
  providers/support-agents/    Agent 的各项能力：分诊、找同类、调查、摘要、草稿、自动回复、翻译、洞察、工单助手
  routes/support/              /api 下的业务接口；integration.ts 是给客户系统的 API
  lifecycles/                  工单和任务的状态流转定义
approvals/support-request/     审批流程：字段、步骤、权限，以及审批有结果后做什么
ai/skills/                     内置技能的 SKILL.md
ai/evals/                      各项技能的评测集
cli/commands/                  应用自带的命令：评测和演示回放
database/main/migrations/      数据库迁移
database/main/seeds/           初始数据：工单状态、服务、角色和权限等
packages/                      本地插件
tests/                         逻辑测试、组件测试和浏览器测试
```

这些目录是 NocoBase 3 应用的通用结构，见[项目结构](../../core/developing-apps/project-structure.md)；页面、接口、权限和测试的通用写法，见[应用开发概览](../../core/developing-apps/overview.md)。

**常用命令**

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 启动服务端和客户端，支持热更新；启动时自动执行待处理的迁移 |
| `pnpm build` | 构建到 `dist/`；`--tar` 同时打包成部署用的压缩包 |
| `pnpm start` | 运行构建结果 |
| `pnpm test` | 运行 `tests/` 中的测试 |
| `pnpm typecheck` | 对客户端和服务端做类型检查 |
| `pnpm lint` | 代码检查 |
| `pnpm nocobase db apply` | 不重启，执行待处理的迁移和种子数据 |
| `pnpm nocobase db sample` | 在已有的系统中加入演示数据 |
| `pnpm nocobase app eval-triage --runs 3` | 运行一项技能的评测（会调用真实模型），见[评测](evaluations.md) |
| `pnpm nocobase --help` | 列出其他所有命令 |

日常改动只需检查受影响的文件，例如 `pnpm exec vitest run tests/server/support-github.test.ts`；`pnpm check` 会跑全部检查和构建，适合发布前使用。

**在 PostgreSQL 或 MySQL 上运行测试**

测试默认在 SQLite 上运行，服务端测试在三种数据库上都能通过。要在 PostgreSQL 或 MySQL 服务器上运行数据库测试，设置 `NOCOBASE_TEST_DB_DIALECT` 为 `postgres` 或 `mysql`，连接信息分别读自 `PGHOST`、`PGPORT`、`PGUSER`、`PGPASSWORD`、`PGDATABASE`，或 `MYSQL_HOST`、`MYSQL_PORT`、`MYSQL_ADMIN_USER`、`MYSQL_ADMIN_PASSWORD`。

**接口文档与 API 密钥**

NocoSupport 的每个接口都在 API 文档中声明：

- OpenAPI 文档：`<应用地址>/api/swagger`
- 可交互的 Swagger 页面：`<应用地址>/api/swagger/docs`，本地开发时通常是 `http://127.0.0.1:13000/main/api/swagger/docs`

请求可以用登录后的会话，也可以在请求头中带 `x-api-key`。每个人在**系统设置 › API 密钥**中管理自己的密钥，密钥以创建者的身份和权限访问接口。给客户系统用的接口是另一套，见 [API 接入](api.md)。

成功时返回 `{ data }`，出错时返回统一的错误结构。
