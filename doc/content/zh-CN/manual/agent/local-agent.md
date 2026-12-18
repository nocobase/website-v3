---
title: 用本地 Agent 搭建应用
metaDescription: 以客户支持工单为例，掌握用本地 Coding Agent 提需求建表、建页、建权限与接通知，并在数据库浏览、主菜单和角色权限中实机验收与治理的方法。
---

本地 Coding Agent（如 Codex、Claude Code、Antigravity、DeepSeek Harness、OpenCode 等）用于在应用源码目录中建表、建页、建接口与复用内置能力；三层 Agent 的整体分工与权限边界见[概述](overview.md)。

本组文档统一以**客户支持工单（Support Tickets）**为例，依次演示如何用本地 Agent 从零搭出工单功能、再把它接入[在线 Agent](online-agent.md)与[应用 CLI](app-cli.md)，并叠加更多[底座能力](built-in-capabilities.md)。

## 提需求、确认方案与持续迭代

应用创建并启动后（见[创建并启动应用](../start/create-and-start.md)），在应用根目录打开本地 Coding Agent 并开启新会话。它会自动读取项目里的 `AGENTS.md` 与随依赖同步的 `.agents/skills/`，按统一架构开发。

日常推进按四步循环即可：

1. **只描述业务目标和规则**：说明谁来用、记录哪些数据、能做哪些操作、谁能看哪些数据，例如：

   ```prompt
   帮我做一个客户支持工单功能：包含工单号、问题标题、客户名、优先级、状态、负责人、问题描述和排查记录。
   客服专员（Support agent）只能查看和更新分配给自己的工单，也可以新建工单；客服主管（Support lead）可以查看全队工单并在客户确认后关闭工单。
   关闭工单时标记为敏感操作，关闭后通过站内信通知工单负责人并附带工单详情链接。
   先给我设计方案，我确认后再改代码。
   ```

2. **先确认方案再改代码**：核对页面结构、数据字段和权限边界，确认无误后再让 Agent 实现。
3. **运行验收，不只看汇报**：除了 Agent 跑完的测试，亲自在浏览器里切换不同角色的账号实际操作一遍；有问题直接按“用什么账号、做了什么、看到什么、期望什么”打回修改。
4. **沉淀长期约定**：项目里需要反复遵守的业务规则或习惯（例如工单编号规则、分级 SLA 约定），直接让 Agent 写入 `.agents/rules/` 并在 `AGENTS.md` 中登记，后续新会话会自动沿用。

更多常见场景（聊设计、打回、评审、交接新会话、升级与部署）的模板见[常用提示词](prompts.md)。

## 在应用界面验收与治理搭建结果

本地 Agent 在代码层搭好客户支持工单模块后，对应的结构、入口、权限和通知会自动接入应用界面，你可以直接在后台逐项验收和调整：

### 建表与数据库浏览验收

本地 Agent 新增或调整数据表时，会在 `database/main/migrations/` 中编写迁移脚本并在启动时建表。功能就绪后，打开 **系统设置 › 系统 › 数据库**（`/settings/database-explorer`），直接核对：

- 在左侧表列表中确认新的业务表 `supportTickets` 已与系统内置表一并出现，说明迁移已成功执行；
- 在右侧 **逻辑定义（Logical definition）** 和 **物理结构（Physical structure）** 视图中核对字段类型、默认值（如 `priority` 默认 `medium`、`status` 默认 `open`）、非空约束、主键 `id` 与唯一索引 `ticketNo` 是否与业务设计一致。

![在系统设置的数据库浏览页面中验收新建的 supportTickets 表字段、主键、唯一索引与默认值](/assets/manual/agent/database-explorer.png)

### 建页、主菜单与页面权限

本地 Agent 在 `client/routes.ts` 注册业务页面路由后，**Support tickets** 页面会自动挂载到左侧 **主菜单**，自带搜索、状态与优先级筛选、新建工单和列表操作；新增的管理配置类页面则会归入 **系统设置**（`/settings`）对应分类下。

![客户支持工单列表页已自动挂载到左侧主菜单，支持搜索、状态与优先级筛选、新建工单与查看详情](/assets/manual/agent/support-tickets-page.png)

打开 **系统设置 › 账号与权限 › 角色与权限**，在各角色的 **页面访问（Page access）** 页签中可以控制哪些角色能在主菜单看到并打开该页面，未授权的页面与菜单会自动隐藏。

![在角色与权限的页面访问页签中核对 Support agent 角色的 Support tickets 页面权限](/assets/manual/agent/page-permissions.png)

### 建接口、操作权与行级数据规则

本地 Agent 在服务端声明业务对象、接口和权限策略后，**角色与权限** 的 **业务操作（Business operations）** 页签会自动列出客户支持工单的全部业务操作（`View`、`Create`、`Update triage notes`、`Close ticket`）以及每项操作的数据范围：

- **操作权**：决定某个角色能调用哪些接口动作，高风险动作（如 `Close ticket`）会自动带出 `Sensitive` 标识；
- **行级数据规则**：按数据范围（如 `All Records`、`Own assigned tickets`、`Active tickets` 或自定义条件）收窄可见与可操作记录。

![在角色与权限的业务操作页签中核对 Support lead 角色的查看、新建、更新与敏感关单权限及数据范围](/assets/manual/agent/action-permissions.png)

调整规则后，建议用实际分配了该角色的普通成员账号登录验证：不仅确认页面按钮是否受控，也要确认列表中不会出现越权数据（权限配置细节见[角色与权限](../foundation/roles-and-permissions.md)）。例如以客服专员 `Maya Lin`（`support-agent`）登录后，主菜单不再显示 **System settings**，列表仅返回分配给她本人的 3 条工单（`TK-2026-0001`、`TK-2026-0002`、`TK-2026-0005`），不会看到同事 `Liam Park` 的工单，也没有关单入口：

![以客服专员 Maya Lin 登录后验收，仅能看到分配给本人的 3 条工单且无系统设置与关单权限](/assets/manual/agent/support-agent-view.png)

### 复用内置通知能力

业务涉及状态提醒时，本地 Agent 会按随包同步的 `nocobase-app-plugin-notification` Skill 直接接入 NocoBase 通知底座，不再重复建表和手写消息中心；接入后自动纳入 **系统设置** 统一治理，成员侧也直接复用顶栏收件箱。

以工单关闭通知为例，验收分两步：

1. **后台登记验收**：打开 **系统设置 › 通信 › 通知 › 通知模板（Notification templates）**，核对 `Support ticket closed` 已自动归入 `Customer support` 分类，渠道策略（站内信必达 `Always`）与近 7 天发送统计可见：

   ![在系统设置的通知模板列表中验收自动注册的 Support ticket closed 通知策略与发送统计](/assets/manual/agent/notification-kinds.png)

2. **成员端闭环实测**：客服主管 `Nora Chen` 关闭工单 `TK-2026-0005` 后，切回客服专员 `Maya Lin` 打开顶栏 **收件箱（Inbox）**（`/inbox`），确认收到未读提醒并可点击直达该工单详情：

   ![主管 Nora Chen 关闭工单 TK-2026-0005 后，负责人 Maya Lin 在站内信收件箱收到提醒并可直达工单详情](/assets/manual/agent/inbox-notification.png)

通知之外，整个客户支持工单还复用了应用壳子、权限、文件存储、定时任务与扩展插件等底座能力——详见[让 Agent 复用底座能力](built-in-capabilities.md)。

## 下一步

- 让同一个客户支持工单接上应用内 AI 协同与辅助填表：[在线 Agent](online-agent.md)
- 把客户支持工单命令开放给终端与外部编码 Agent：[应用 CLI](app-cli.md)
- 看清 Agent 只写业务逻辑、其余全部复用底座的分工与全景：[让 Agent 复用底座能力](built-in-capabilities.md)
- 收藏高频场景的提示词模板：[常用提示词](prompts.md)
