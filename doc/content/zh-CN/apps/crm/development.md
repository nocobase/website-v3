---
title: 二次开发概览
description: NocoCRM 的源码结构、开发方式、常用命令和 API 文档，以及它从 NocoBase 3 底座得到了哪些能力。
---

NocoCRM 是一个完整的 NocoBase 3 应用：它由 NocoBase 应用模板生成，在底座之上有自己的数据模型、服务、接口和页面。全部源码都在 [GitHub 仓库](https://github.com/nocobase/NocoCRM)中，你可以直接修改它，按自己的业务增加字段、页面、报表或 Agent 能力。

本分组面向开发者。如何获取代码并在本地启动，见[开始使用](get-started.md#从源码运行)。

## NocoCRM 用到的底座能力

权限、Agent、邮件、通知、定时任务这些通用能力都来自 NocoBase 3，NocoCRM 没有重复建设。改动这些部分时，先读对应插件的文档。

| 来自 NocoBase 3 | NocoCRM 用它做什么 |
| --- | --- |
| 应用服务端、数据库层和命令行 | 服务端、迁移和种子数据、配置、构建和部署 |
| 应用模板和 UI 组件库 | 布局、路由、主题、登录页，以及每个页面使用的组件 |
| 认证、用户和 API 密钥 | 登录、用户账号和个人 API 密钥 |
| 授权（权限集、记录访问规则） | 三个角色、每条记录的可见和可编辑范围、页面授权，以及角色设置页 |
| Agents 插件 | Agent、对话、技能、模型服务、用量，以及 CRM 提供给 Agent 的命令 |
| 通知插件 | 站内信、其他通知渠道和发送记录 |
| 审批插件 | 商机审批的提交、撤回、审批任务和通知，以及系统设置中的审批管理 |
| 定时任务 | 每日巡检、任务准备和公司信号检查 |
| 邮件插件 | 每位成员的邮箱：同步、阅读、撰写和发送 |
| 文件和多语言插件 | 附件及其预览、12 种界面语言 |
| 数据库浏览器 | 只读浏览应用中的数据表 |

## 用编程 Agent 开发

推荐让 Claude Code、Codex 这类编程 Agent 来改代码。仓库根目录的 `AGENTS.md` 是写给它们的开发指南：代码放在哪里、迁移怎么写、接口和权限有哪些规则、改完要做哪些检查。`.agents/rules/crm-*.md` 按主题记录了 CRM 自己的约定，例如记录页、审批、Agent 和权限；`pnpm install` 还会把 NocoBase 3 的开发技能同步到 `.agents/skills/`。

交给 Agent 的需求说清楚业务目标即可，例如“给商机加一个合同编号字段，列表和详情页都要显示”。Agent 会按这些指南找到要改的位置。

## 代码结构

CRM 自己的代码主要在下面这些位置：

```text
client/
  routes.ts                 所有业务页面的路由和菜单
  pages/                    页面：工作台、各类记录的列表和详情、待决定、报表、Agents、WhatsApp、设置
  components/crm/           CRM 的组件：记录表单、动态、AI 卡片、导入导出、报表图表等
  components/ui/            shadcn/ui 基础组件，只用命令行添加
  locales/crm/              CRM 的界面文案，index.ts 是英文和中文，其余 10 种语言各一个文件
server/
  providers/crm/            CRM 的业务核心：CrmService、字段定义、权限、转化、合并、后台 AI、报表、通知
  providers/crm-agents/     CRM 接入 Agents 插件的部分：销售专家、后台 Agent、技能、对话规则
  routes/                   HTTP 接口
  config/                   各插件的配置
  locales/crm-ai/texts/     AI 写出的文字，12 种语言各一个文件
approvals/deal/             商机审批的流程定义
ai/skills/                  六个内置方法技能的 SKILL.md
database/main/migrations/   数据库迁移
database/main/seeds/        初始数据：两个销售权限集
tests/                      逻辑测试、组件测试和浏览器测试
```

其中最核心的两个文件：

- `server/providers/crm/schema.ts`：六类业务对象的字段定义。服务端校验、接口文档、表单、列表列、导入导出和 Agent 的命令说明都从这里生成；见[数据模型](data-model.md)。
- `server/providers/crm/service.ts`：`CrmService`，所有记录的读写都经过它，记录权限、字段规则和系统维护的字段都在这里处理。

这些目录是 NocoBase 3 应用的通用结构，见[项目结构](../../core/developing-apps/project-structure.md)；页面、接口、权限和测试的通用写法，见[应用开发概览](../../core/developing-apps/overview.md)。

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 启动服务端和客户端，支持热更新；启动时自动执行待处理的迁移 |
| `pnpm build` | 构建到 `dist/` |
| `pnpm start` | 运行构建结果 |
| `pnpm test` | 运行 `tests/` 中的测试 |
| `pnpm typecheck` | 对客户端和服务端做类型检查 |
| `pnpm lint` | 代码检查 |
| `pnpm nocobase db apply` | 不重启，执行待处理的迁移和种子数据 |
| `pnpm nocobase --help` | 列出其他所有命令 |

日常改动只需检查受影响的文件，例如 `pnpm exec vitest run tests/logic/crm/records.test.ts`；`pnpm check` 会跑全部检查和构建，适合发布前使用。

## 在 PostgreSQL 或 MySQL 上运行测试

测试默认在 SQLite 上运行，仓库的 CI 还会在 PostgreSQL 16 上运行一遍。要在 PostgreSQL 或 MySQL 服务器上运行数据库测试，设置 `NOCOBASE_TEST_DB_DIALECT`：

| 取值 | 连接信息读取自 | 每个测试运行在 |
| --- | --- | --- |
| `postgres` | `PGHOST`、`PGPORT`、`PGUSER`、`PGPASSWORD`、`PGDATABASE` | 各自的 schema |
| `mysql` | `MYSQL_HOST`、`MYSQL_PORT`、`MYSQL_ADMIN_USER`、`MYSQL_ADMIN_PASSWORD` | 各自的数据库 |

例如 `NOCOBASE_TEST_DB_DIALECT=postgres pnpm exec vitest run tests/logic/crm/records.test.ts`。

## 接口文档与 API 密钥

CRM 的每个接口都在 API 文档中声明，测试会检查这一点：

- OpenAPI 文档：`<应用地址>/api/swagger`
- 可交互的 Swagger 页面：`<应用地址>/api/swagger/docs`，本地开发时通常是 `http://127.0.0.1:13000/main/api/swagger/docs`

请求可以用登录后的会话，也可以在请求头中带 `x-api-key`。管理员在**系统设置 › API 密钥**中管理密钥，每位成员也可以在个人设置中创建自己的密钥；密钥以创建者的身份和权限访问接口。

CRM 的接口直接挂在 `/api` 下，例如 `/api/leads`、`/api/opportunities`。成功时返回 `{ data }`，列表另带 `meta`；出错时返回统一的错误结构。
