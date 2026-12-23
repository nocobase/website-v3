---
title: 二次开发概览
description: NocoITAM 的源码结构、开发方式、常用命令和 API 文档，以及它从 NocoBase 3 底座得到了哪些能力。
---

NocoITAM 是一个完整的 NocoBase 3 应用：它由 NocoBase 应用模板生成，在底座之上有自己的数据模型、服务、接口和页面。全部源码都在 [GitHub 仓库](https://github.com/nocobase/NocoITAM)中，你可以直接修改它，按自己的业务增加字段、页面、报表或 Agent 能力。如何获取代码并在本地启动，见[开始使用](get-started.md#从源码运行)。

**NocoITAM 用到的底座能力**

权限、Agent、通知、定时任务这些通用能力都来自 NocoBase 3，NocoITAM 没有重复建设。改动这些部分时，先读对应插件的文档。

| 来自 NocoBase 3 | NocoITAM 用它做什么 |
| --- | --- |
| 应用服务端、数据库层和命令行 | 服务端、迁移和种子数据、配置、构建和部署 |
| 应用模板和 UI 组件库 | 布局、路由、主题、登录页，以及每个页面使用的组件 |
| 认证、用户和 API 密钥 | 登录、IT 团队的账号和个人 API 密钥 |
| 授权（权限集、记录访问规则） | 两个业务角色、记录和字段权限、页面授权，以及角色设置页 |
| Agents 插件 | 资产管家、对话、技能、模型服务、用量，以及 NocoITAM 提供给 Agent 的命令 |
| 审批插件 | 采购单和报废单的审批，以及审批管理页面 |
| 通知插件 | 站内信、其他通知渠道和通知设置 |
| 表格设置插件 | 主要列表上每个人自己的列、排序和默认筛选 |
| 生命周期库 | 设备、采购单、维修单、盘点和报废单的状态与流转 |
| 定时任务 | 每晚的 MDM 同步、在职状态更新、每日维护和每月折旧 |
| 文件和多语言插件 | 附件、型号图片、AI 读取的单据，以及 12 种界面语言 |
| 数据库浏览器 | 只读浏览应用中的数据表 |

**用编程 Agent 开发**

推荐让 Claude Code、Codex 这类编程 Agent 来改代码。仓库根目录的 `AGENTS.md` 是写给它们的开发指南：代码放在哪里、迁移怎么写、接口和权限有哪些规则、改完要做哪些检查。`.agents/rules/itam-*.md` 按主题记录了 NocoITAM 自己的约定和已做的决定，例如设备、采购、MDM 同步、资产管家和权限，`AGENTS.md` 中有一张索引说明改哪部分时读哪个文件。`pnpm install` 还会把 NocoBase 3 的开发技能同步到 `.agents/skills/`。

交给 Agent 的需求说清楚业务目标即可，例如“给设备加一个资产标签颜色字段，列表和详情页都要显示”。Agent 会按这些指南找到要改的位置。

**代码结构**

NocoITAM 自己的代码主要在下面这些位置：

```text
client/
  routes.ts                    所有页面的路由和菜单
  pages/itam/                  页面：工作台、待决定、各类记录的列表和详情、报表、Agents、业务指导、设置
  components/itam/             NocoITAM 的组件：页头、数据表格、详情页、表单、AI 卡片等
  components/ui/               shadcn/ui 基础组件，只用命令行添加
  lib/itam/                    接口调用、字段元数据、格式化等
  layouts/agent-chat.tsx       资产管家的对话面板和页头按钮
  locales/                     界面文案，12 种语言各一个文件
server/
  providers/itam/              业务核心：设置、编号、动态、主数据、设备、采购、MDM 同步、后台 AI 等服务
  providers/itam/collections.ts  授权看到的数据表：操作、字段和成本字段
  providers/itam-agents/       接入 Agents 插件的部分：资产管家的工具、规则和技能，后台 Agent
  routes/itam/                 /api/itam/* 接口；http.ts 是共用的鉴权和错误处理
  routes/itam/agent-commands.ts  Agent 调用的 itam 命令（/api/assistant/*）
  lifecycles/                  设备、采购单、维修单、盘点和报废单的状态流转定义
approvals/                     采购单和报废单的审批流程
ai/skills/                     七个内置方法技能的 SKILL.md
database/main/migrations/      数据库迁移
database/main/seeds/           初始数据：设置、分类、型号、软件产品、位置、部门、入职配置和两个角色
tests/                         逻辑测试、组件测试和浏览器测试
```

这些目录是 NocoBase 3 应用的通用结构，见[项目结构](../../core/developing-apps/project-structure.md)；页面、接口、权限和测试的通用写法，见[应用开发概览](../../core/developing-apps/overview.md)。

**常用命令**

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 启动服务端和客户端，支持热更新；启动时自动执行待处理的迁移 |
| `pnpm build` | 构建到 `dist/` |
| `pnpm start` | 运行构建结果 |
| `pnpm test` | 运行 `tests/` 中的测试 |
| `pnpm typecheck` | 对客户端和服务端做类型检查 |
| `pnpm lint` | 代码检查 |
| `pnpm nocobase db apply` | 不重启，执行待处理的迁移和种子数据 |
| `pnpm --silent data:reset --demo` | 本地开发用：清空 NocoITAM 的数据，重新执行种子数据并生成演示数据（不创建演示账号） |
| `pnpm nocobase --help` | 列出其他所有命令 |

日常改动只需检查受影响的文件，例如 `pnpm exec vitest run tests/logic/devices.test.ts`；`pnpm check` 会跑全部检查和构建，适合发布前使用。

**在 PostgreSQL 或 MySQL 上运行测试**

测试默认在 SQLite 上运行。要在 PostgreSQL 或 MySQL 服务器上运行数据库测试，设置 `NOCOBASE_TEST_DB_DIALECT`：

| 取值 | 连接信息读取自 | 每个测试运行在 |
| --- | --- | --- |
| `postgres` | `PGHOST`、`PGPORT`、`PGUSER`、`PGPASSWORD`、`PGDATABASE` | 各自的 schema |
| `mysql` | `MYSQL_HOST`、`MYSQL_PORT`、`MYSQL_ADMIN_USER`、`MYSQL_ADMIN_PASSWORD` | 各自的数据库 |

例如 `NOCOBASE_TEST_DB_DIALECT=postgres pnpm exec vitest run tests/logic/approver-range.test.ts`。

**接口文档与 API 密钥**

NocoITAM 的每个接口都在 API 文档中声明：

- OpenAPI 文档：`<应用地址>/api/swagger`
- 可交互的 Swagger 页面：`<应用地址>/api/swagger/docs`，本地开发时通常是 `http://127.0.0.1:13000/main/api/swagger/docs`

请求可以用登录后的会话，也可以在请求头中带 `x-api-key`。每个人在**系统设置 › API 密钥**中管理自己的密钥，密钥以创建者的身份和权限访问接口。

NocoITAM 的接口在 `/api/itam/` 下，例如 `/api/itam/devices`。成功时返回 `{ data }`，出错时返回统一的错误结构。
