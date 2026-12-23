---
title: 定制
description: 按自己的业务调整 NocoITAM：哪些在界面中就能改，改页面、权限、流程和 Agent 时要动哪些代码。
---

很多调整在界面中就能完成，不用改代码。需要改代码时，建议交给编程 Agent，它会按仓库中的 `AGENTS.md` 完成细节和检查。改字段和加表，见[数据模型](data-model.md#修改数据模型)。

**在界面中就能改的**

| 想改什么 | 在哪里改 |
| --- | --- |
| 某一类资产多记几项信息 | **主数据 › 分类**：编辑分类的**扩展字段** |
| 新员工的标准配置 | **主数据 › 部门**：每个部门和职位的**入职配置** |
| 编号格式、提醒天数、币种和时区 | **系统设置 › 业务设置**，见[业务设置](settings.md) |
| 谁可以审批采购单和报废单 | **系统设置 › 业务设置 › 基本设置**，见[谁可以审批](settings.md#谁可以审批) |
| MDM 连接和核对规则 | **系统设置 › 业务设置 › MDM**，见[连接 Intune 与 Jamf](device-sync.md) |
| 每个人的角色，每个角色能做什么 | **系统设置 › 用户**和**系统设置 › 角色与权限**，见[角色与权限](roles-and-permissions.md) |
| 公司规则、标准配置、预算和更换周期 | **系统设置 › AI › 业务指导**，所有 Agent 都以它为准 |
| AI 的工作方法 | **系统设置 › AI › 技能**，以及 **Agents** 中每个 Agent 页面上的技能和指令；修改后立即生效 |
| 后台 Agent 何时自动运行，哪些表单提供 AI 整理 | **Agents** 中的开关 |
| 使用哪个模型 | **Agents** 中每个 Agent 的页面；默认是 **系统设置 › AI › 模型服务**中的系统默认对话模型 |
| AI 写作的语言 | **系统设置 › 业务设置 › 基本设置**中的 **AI 工作语言** |
| 列表默认显示的列、排序和筛选 | 列表上的**表格设置**，见[表格设置](devices.md#表格设置) |

修改过的内置技能不会再随升级更新；没改过的会在新版本启动时更新为新内容。

**改代码前的规则**

- **文案走翻译**：界面上的每个字符串都放在 `client/locales/` 中，12 种语言各一个文件。见[多语言](../../core/developing-apps/localization.md)。
- **接口自管安全**：新增的 `/api` 接口要自己做登录和权限检查，声明到 API 文档中，用统一的错误结构。业务逻辑放在 `server/providers/itam/` 的服务中。见 [HTTP 路由与接口](../../core/developing-apps/apis-and-services.md)和[认证、权限与数据范围](../../core/developing-apps/authentication-and-permissions.md)。
- **测试放在 `tests/`**：接口要测已登录、未登录和无权限三种情况。

**加一个页面**

1. 在 `client/pages/itam/` 中新建页面组件并默认导出，写法见[页面、路由与导航](../../core/developing-apps/pages-routes-and-navigation.md)。
2. 在 `client/routes.ts` 中声明路由和它在菜单中的位置。有菜单项的页面自动成为一项页面授权，以路由名称为标识。
3. 需要服务端数据时，在 `server/routes/itam/` 中加接口，业务逻辑放在服务中。
4. 让 IT 角色看到页面：已有系统的角色授权不会被改写，可以把页面加到 `server/providers/itam/reconcile-grants.ts` 的 `ADDED_PAGES` 中，启动时自动补上；也可以由管理员在**系统设置 › 角色与权限**中勾选。

**调整权限和流程**

- **新的业务操作**：在 `server/providers/itam/collections.ts` 中这张表的 `actions` 里加上它，并加上授权标题的文案。角色设置页根据它列出可以授予的操作。
- **状态和流转**：定义在 `server/lifecycles/` 中。已有记录引用了第 1 版定义，要改状态、流转或条件，新增一个版本，不要修改第 1 版。
- **审批流程**：采购单和报废单的审批由审批插件运行，流程定义在 `approvals/purchase-order` 和 `approvals/disposal` 中。流程的标识和其中的函数名随每份审批保存，不要重命名。流程的新版本要由管理员在**系统设置 › 审批管理**中启用。
- **两个业务角色的默认权限**：由种子数据在首次安装时写入一次，之后启动不会改写。改完权限要运行 `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts`。不要把业务权限授予所有登录用户，也不要扩大内置的成员角色。

**修改 Agent**

| 想改什么 | 在哪里 |
| --- | --- |
| 内置技能的初始内容 | `ai/skills/<名称>/SKILL.md`。改了已发布的技能时，把被替换版本的哈希加到 `server/providers/itam-agents/shipped-skills.ts`，没改过的已安装技能才会自动更新 |
| 资产管家的指令和工具 | `server/providers/itam-agents/`：基础指令在 `preset.ts`，工作方法在 `skill.ts`，工具在 `assistant.ts`，查询在 `reads.ts` |
| 后台 Agent 的默认指令（可在每个 Agent 的页面上改写） | 共同规则在 `server/providers/itam-agents/work-agents.ts`；审批助手在 `server/providers/itam/approval-review.ts`，MDM 差异跟进在 `device-sync-followup.ts` |
| AI 整理、诊断和读取单据 | `server/providers/itam/ai-reading.ts` |
| 计划可以包含的操作 | `server/providers/itam/ai-writes.ts` 和 `server/routes/itam/ai-records.ts` |

审批助手和 MDM 差异跟进各有一组评测用例（`server/providers/itam/evals/`）。修改技能、指令或更换模型之前，以有业务设置权限的账号调用 `POST /api/itam/ai/evals/approval-review` 或 `POST /api/itam/ai/evals/device-sync`，它会用当前的默认对话模型跑完所有用例，返回通过数量和每个用例的问题。

无论怎么改，Agent 写入数据都要经过计划或建议，由人确认后才执行；Agent 能看到的数据也和当前用户相同。更多见 [Agents](agents.md)。
