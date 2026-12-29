---
title: 二次开发
description: NocoReach 的源码结构、数据模型、常用命令、常见的定制位置和接口文档。
---

NocoReach 是一个完整的 NocoBase 3 应用，在应用模板的基础上有自己的数据表、服务、接口和页面。全部源码都在 [GitHub 仓库](https://github.com/nocobase/NocoReach)中，可以增加数据源、页面、规则和报表。

推荐让 Claude Code、Codex 这类编程 Agent 修改代码。仓库根目录的 `AGENTS.md` 说明了开发约定，`pnpm install` 还会把 NocoBase 3 的开发 Skills 同步到 `.agents/skills/`。获取代码并在本地启动，见[开始使用](get-started.md#从源码运行)。

## 代码结构

NocoReach 自己的代码主要在下面这些位置：

```text
client/
  nocoreach-routes.ts          业务页面的路由和菜单
  pages/                       业务页面：洞察、机会、任务、数据页面和设置
server/
  nocoreach/                   业务核心：数据源、每日分析、关键词、任务执行和发布
  nocoreach/demo-data/         演示数据
  providers/                   把业务服务接入 NocoBase
  routes/                      HTTP 接口
  access/                      角色、能力、邀请和 API 密钥
shared/                        客户端和服务端共用的代码
  playbook-catalog.ts          内置做法
  analysis-rule-categories.ts  分析规则的分类
  event-taxonomy.ts            GA4 事件的分层规则
  i18n/                        业务界面和 AI 文字的翻译
database/main/migrations/      数据库迁移
collectors/                    Bilibili 和小红书采集器
tests/                         测试
```

其余目录是 NocoBase 3 应用的通用结构，见[项目结构](../../develop/app/start/project-structure.md)。

## 数据模型

业务表在代码中以 `nr` 开头，在数据库中以 `nr_` 开头。主要的几张：

| 表 | 保存什么 |
| --- | --- |
| `nrTasks` | 任务 |
| `nrSnapshots` | 各数据源同步的数据和分析结果 |
| `nrSyncJobs`、`nrSyncPartitions` | 同步任务和进度 |
| `nrKeywordRuns`、`nrKeywordCandidates` | 关键词研究和结果 |
| `nrPageDays` | 每个页面每天的访问和搜索数据 |
| `nrProjectMembers`、`nrMemberInvitations` | 项目成员和邀请 |
| `nrVariables` | 设置和加密保存的凭据 |

修改表结构要新增迁移，不要修改已经发布的迁移，见[数据库迁移](../../develop/app/database/migrations.md)。表中的数据有自己的结构和校验，通过服务或接口写入，不要直接修改数据库。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 启动服务端和客户端，支持热更新；启动时自动执行待处理的迁移 |
| `pnpm build` | 构建到 `dist/` |
| `pnpm start` | 运行构建结果 |
| `pnpm test` | 运行 `tests/` 中的测试 |
| `pnpm typecheck` | 对客户端和服务端做类型检查 |
| `pnpm lint` | 代码检查 |
| `pnpm check` | 运行全部检查、测试和构建，适合发布前使用 |
| `pnpm nocobase db apply` | 不启动应用，执行待处理的迁移和种子数据 |

日常改动只需运行相关的测试，例如 `pnpm exec vitest related --run server/nocoreach/signals.ts`。

## 常见的定制

很多调整不需要改代码：[分析规则](daily-analysis.md)、[做法](playbooks.md)、[Skills](skills.md)、[项目知识](project-knowledge.md)、[角色](members-and-keys.md#自定义角色)和[发布目标](publishing-targets.md)都在界面中修改。

需要改代码时，从下面的位置开始：

| 想做什么 | 从哪里开始 |
| --- | --- |
| 增加一个页面 | 在 `client/pages/` 中新建页面，在 `client/nocoreach-routes.ts` 中声明路由和菜单，见[页面与菜单](../../develop/app/client/pages-and-menus.md) |
| 增加一个数据源 | 参照 `server/nocoreach/` 中已有的 `*-source.ts`，例如 `hackernews-source.ts` |
| 增加内置的分析规则 | `server/nocoreach/` 中的信号代码，以及 `shared/analysis-rule-categories.ts` |
| 修改内置做法 | `shared/playbook-catalog.ts` |
| 修改事件的自动分层 | `shared/event-taxonomy.ts` |
| 增加一个接口 | `server/routes/`，自行检查登录和权限，见[路由](../../develop/app/server/routes.md)和[授权](../../develop/app/server/authorization.md) |
| 修改界面文字 | `shared/i18n/`，见[多语言](../../develop/app/client/i18n.md) |

更多约定见仓库中的 [`docs/DEVELOPMENT.md`](https://github.com/nocobase/NocoReach/blob/main/docs/DEVELOPMENT.md)。

## 接口文档

登录后，可以在应用中查看接口文档：

- OpenAPI 文档：`<应用地址>/api/swagger`
- 可交互的 Swagger 页面：`<应用地址>/api/swagger/docs`，本地开发时通常是 `http://127.0.0.1:13000/main/api/swagger/docs`

业务接口的地址是 `/api/nocoreach/<资源>/<操作>`。请求使用登录后的会话，或者在请求头中携带 `x-api-key`，见[个人与组织密钥](members-and-keys.md#个人与组织密钥)。
