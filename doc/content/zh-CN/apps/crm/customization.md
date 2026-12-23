---
title: 常见的定制
description: 给 NocoCRM 加页面和报表、调整审批与权限、修改 Agent 的技能和指令：每种改动要动哪些地方。
---

本页列出最常见的几种定制，以及每种需要改动的位置。改字段、改选项和加表，见[数据模型](data-model.md#修改数据模型)。很多调整在界面中就能完成，不用改代码；需要改代码时，建议交给编程 Agent，它会按仓库中的 `AGENTS.md` 完成细节和检查。

## 改代码前的规则

- **文案走翻译**：界面上的每个字符串都放在 `client/locales/crm/` 中。`index.ts` 是英文和中文，其余 10 种语言各一个文件，缺一个类型检查就不通过。AI 写出的文字（任务名称、阶段名称、计划标题、内置业务指导等）在 `server/locales/crm-ai/texts/` 中，12 种语言各一个文件，由测试检查每种语言是否齐全。见[多语言](../../core/developing-apps/localization.md)。
- **接口自管安全**：新增的 `/api` 接口要自己做登录和权限检查，声明到 API 文档中，用统一的错误结构。见[HTTP 路由与接口](../../core/developing-apps/apis-and-services.md)和[认证、权限与数据范围](../../core/developing-apps/authentication-and-permissions.md)。
- **测试放在 `tests/`**：接口要测已登录、未登录和无权限三种情况。

## 加一个页面或报表

**页面**

1. 在 `client/pages/` 中新建页面组件并默认导出，写法见[页面、路由与导航](../../core/developing-apps/pages-routes-and-navigation.md)。页面有子页面或自己的辅助文件时，用一个文件夹加 `index.tsx`。
2. 在 `client/routes.ts` 中声明路由：名称、路径、`auth: 'required'`、`authz: page('<名称>')`、懒加载的 `componentLoader`，以及放在哪个菜单分组的 `navigation`。设置页在 `client/pages/settings/routes.ts` 中声明。
3. 需要服务端数据时，在 `server/routes/` 中加接口，在 `server/routes/crm.ts` 中注册，并把路径加到 `server/routes/crm-paths.ts`，让登录检查覆盖它。业务逻辑放在 `server/providers/crm/` 的服务中，通过 `CrmService` 按当前用户读取数据，这样记录权限才会生效。
4. **让销售角色看到页面**：没有授权的页面只有管理员能打开。把页面加到 `server/providers/crm/resources.ts` 的 `crmPages` 中，新安装的系统会自动授权；已有系统的权限集不会被改写，需要管理员在**系统设置 › 角色与权限**中勾选。

**报表**

现有报表在 `server/providers/crm/reports.ts`、`statistics.ts` 和 `dashboard.ts` 中计算，通过 `/api/dashboard` 返回，由 `client/components/crm/dashboard-reports.tsx` 绘制。新增一张报表，就是在这里加一个计算函数、把结果加入接口响应、加一张图表卡片，再补上文案。

## 调整审批和权限

**在界面中就能改的**

| 想改什么 | 在哪里改 |
| --- | --- |
| 谁可以审批 | **系统设置 › 用户**：给成员分配**销售经理**角色，拥有它的人都是审批人 |
| 给公司和联系人加字段 | **系统设置 › 自定义字段**，见[自定义字段](custom-fields.md) |
| 每个人的角色 | **系统设置 › 用户** |
| 每个角色能做什么 | **系统设置 › 角色与权限**：每类记录的查看、新建、编辑、删除及记录范围，分配、审批、导出、发送 WhatsApp 等能力，以及页面授权 |
| 什么情况需要审批 | **系统设置 › AI › 技能**：修改 `opportunity-follow-up` 和 `approval-review` 两个技能中的审批标准，两处保持一致。商机跟进据此判断哪些条款需要审批，审批辅助据此给出建议 |

审批标准是给 Agent 的指导，不是强制规则：代码中没有要求商机推进前必须审批。

**需要改代码的**

- **审批的步骤和审批人**：流程定义在 `approvals/deal/` 中，由 Approvals 插件运行。修改后，新版本会作为候选版本出现，由管理员在**系统设置 › 审批管理**中启用；进行中的申请仍按原来的版本走完。
- **审批的状态和流转**：在 `server/providers/crm/approvals.ts` 中，它和流程的衔接在 `approval-flow.ts` 中。
- **审批主题**：改 `schema.ts` 中的主题选项、`client/locales/crm/` 中的文案，以及 `server/locales/crm-ai/texts/` 中各语言的主题名称（`topicNames`）。
- **默认的销售权限集**：定义在 `resources.ts` 的 `crmPermissionSet` 中，由种子数据在首次安装时写入一次，之后启动不会改写。新增对象或操作时，还要加到角色设置页的选项中（`client/pages/settings/permission-workspace.ts`）。
- **改完权限要运行** `pnpm exec vitest run tests/logic/authorization-assignment-safety.test.ts`。不要把业务权限授予所有登录用户，也不要扩大内置的 member 角色。

更多见[角色与权限](roles-and-permissions.md)和[审批](approvals.md)。

## 修改 Agent 的技能和指令

NocoCRM 有七个 Agent：对话中的销售专家，以及六个后台 Agent，分别是线索跟进、商机跟进、审批辅助、任务准备、公司信号和表单整理。它们都运行在 Agents 插件上。

**在界面中就能改的**

| 想改什么 | 在哪里改 |
| --- | --- |
| 方法技能的内容 | **系统设置 › AI › 技能**，修改后立即生效 |
| 后台 Agent 用哪个模型、哪些技能和指令 | **AI › Agents**，打开 Agent 后在**设置**中修改 |
| 后台 Agent 何时自动运行 | **AI › Agents** 中各个 Agent 的开关 |
| 公司介绍、产品价格、跟进节奏 | **系统设置 › AI › 业务指导**，除公司信号外，对话和后台运行都以它为准 |
| AI 工作语言 | **系统设置 › 业务设置** |
| 对话可以用哪些模型 | **AI › Agents** 中销售专家的**可用模型** |
| 模型服务 | **系统设置 › AI › 模型服务** |

修改过的内置技能不会再随 NocoCRM 升级而更新；没改过的技能，会在新版本启动时更新到新内容。

**需要改代码的**

- **内置技能的初始内容**：在 `ai/skills/<名称>/SKILL.md` 中，共六个。新增技能要新建一个文件夹，把名称加到 `server/providers/crm-agents/skill.ts` 的 `METHOD_SKILLS` 中，并写好读取它的代码。
- **销售专家的系统提示**：在代码中拼装，界面中不能修改。基础指令在 `crm-agents/preset.ts`，对话规则在 `rules.ts`，查询和提出改动计划的方法在 `skill.ts`。
- **后台 Agent 的工作方式**：共同规则在 `crm-agents/background.ts`；各自的提示词在 `server/providers/crm/` 下的 `lead-evaluation.ts`、`opportunity-evaluation.ts`、`approval-review.ts`、`task-preparation.ts`、`company-signals.ts` 和 `form-capture.ts` 中；新线索、新商机表单各自的部分在 `lead-capture.ts` 和 `opportunity-capture.ts` 中。

无论怎么改，Agent 写入数据都要经过改动计划，由人确认后才执行；Agent 能看到的数据也和当前用户相同。

更多见 [Agents 管理](agents.md)。
