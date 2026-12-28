---
title: 审批开发参考
description: 面向应用开发者的审批参考：插件包与注册、审批中心入口、公开的扩展接口，以及审批目录文件、钩子、自定义操作、自定义表单页和命令行的入口。
deprecated: true
---

审批的使用和管理见用户指南的[审批](../../../manual/foundation/approvals/overview.md)。本节面向在应用仓库里编写审批、或用插件代码扩展审批的开发者。

## 插件包与注册

| 包 | 版本 | 说明 |
| --- | --- | --- |
| `@nocobase/app-plugin-approvals` | 社区版 | 审批内核：引擎、审批中心、审批管理、本地命令。默认应用模板已带上，需要注册 |
| `@nocobase/app-plugin-approvals-pro` | 专业版 | 商业扩展，和社区版一起注册：设计器、在线 Agent、同步命令、自定义表单页等 |

`pnpm nocobase plugin register approvals`（专业版为 `approvals approvals-pro`）在 `server/plugins.ts`、`client/plugins.ts` 和 `cli/plugins.ts` 三处写入注册，并新建 `server/config/approvals.ts`、在 `server/config/index.ts` 里登记 `approvals` 配置段；同时注册专业版时，配置文件用 `defineApprovalsProConfig()`。命令行的注册同时登记了构建钩子：缺少时构建可以成功，但产物里不带审批定义。注册步骤见[手动安装与注册](#手动安装与注册)。

审批插件和已弃用的 `@nocobase/app-plugin-approval`、`@nocobase/app-plugin-task-center` 不共用数据表、路由和全局名称，可以装在同一个应用里；它不读取也不迁移这两个插件的数据。

## 手动安装与注册

通常让 Agent 完成，见[快速开始](../../../manual/foundation/approvals/quickstart.md)。要自己执行时按下面的步骤。

默认应用模板已经带上社区版审批包，但不会自动启用。在应用根目录执行：

```bash
pnpm nocobase plugin register approvals
```

这条命令在服务端、客户端和命令行三处写入注册，新建审批的配置文件 `server/config/approvals.ts` 并登记到 `server/config/index.ts`，再把审批的 Skill 同步到应用仓库。想先看会改哪些文件，加 `--dry-run`。

<span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span>

要用设计器、在线 Agent 等专业版能力，按下面两步注册。专业版包从 NocoBase 商业包授权源安装，先在执行命令的机器上[配置授权源](../../developing-apps/overview.md#配置商业包的授权源)。

1. 安装设计器代码编辑器用到的包。它们运行在应用自己的客户端里，应写进应用的依赖。pnpm 默认会自动补装缺少的 peer 依赖；关闭自动补装后，没有写上这些包时客户端构建会失败：

   ```bash
   pnpm add @codemirror/commands @codemirror/lang-javascript @codemirror/lang-json @codemirror/language @codemirror/merge @codemirror/search @codemirror/state @codemirror/view @lezer/highlight
   ```

2. 把两个插件放在同一条命令里注册，社区版写在前面：

   ```bash
   pnpm nocobase plugin register approvals approvals-pro
   ```

   已经注册过社区版的应用也用这条命令，`server/config/approvals.ts` 会换成专业版的配置。你改过这个文件时，命令会保留它并给出提示，按[配置项与环境变量](cli.md#配置项与环境变量)手动换成 `defineApprovalsProConfig()`。

注册后应用里会有下面这些内容；缺少时重新运行注册命令：

| 位置 | 应当看到 | 缺少时 |
| --- | --- | --- |
| `package.json` | `dependencies` 里有 `@nocobase/app-plugin-approvals`（专业版还有 `@nocobase/app-plugin-approvals-pro`） | 部署时装不上插件 |
| `server/plugins.ts`、`client/plugins.ts` | 两处都注册了审批插件；专业版两处都注册了专业版插件 | 没有审批中心、审批管理和审批接口；专业版能力只在一端生效 |
| `cli/plugins.ts` | 注册了 `@nocobase/app-plugin-approvals/cli`（专业版还有 `@nocobase/app-plugin-approvals-pro/cli`） | 没有 `approvals` 命令；构建可以成功，但产物里不带审批定义 |
| `server/config/approvals.ts`、`server/config/index.ts` | 前者导出 `defineApprovalsConfig()`（专业版为 `defineApprovalsProConfig()`），后者登记了 `approvals` | `config check` 不认识 `approvals` 配置；专业版启动时报缺少的配置项。重新运行上面的注册命令即可补上 |

重新启动应用后生效。

## 审批中心的入口

审批中心（`/approvals`）默认出现在主菜单，带待处理数量。需要调整时，在应用的客户端配置里修改：

- 在 `appMenu` 里用 `hide('@nocobase/app-plugin-approvals:approvals')` 隐藏主菜单入口。
- 在 `client/config/header-menu.ts` 里加上 `headerAction('approval-flows-todo')`，在页头显示待办按钮，数字是待处理的任务数。

审批管理在 `/settings/approvals`，角色要有打开这个页面的权限：“流程”页签（`/settings/approvals/flows`）和设计器需要“查看审批流程”，“单据”页签（`/settings/approvals/items`）需要“查看全部审批”。

## 扩展接口

| 入口 | 导出 | 用途 |
| --- | --- | --- |
| `@nocobase/app-plugin-approvals/hooks` | `defineHook` | 在审批目录的 `hooks/*.ts` 里声明钩子，见[钩子与通知事件](hooks.md) |
| `@nocobase/app-plugin-approvals/server` | `registerApprovalAction` | 注册自定义审批操作，见[审批操作](actions.md#添加自定义审批操作) |
| | `registerApprovalNoticeEvent` | 注册自定义通知事件，见[自定义通知事件](hooks.md#自定义通知事件) |
| | `defineApprovalFunction`、`approvalFunctionsToken` | 定义并注册钩子可以调用的服务端函数，见[调用服务端函数](hooks.md#调用服务端函数)和[调用外部服务](hooks.md#调用外部服务) |
| | `defineApprovalsConfig` | 在 `server/config/approvals.ts` 里定义 `approvals` 配置段，注册插件时自动生成，见[配置项与环境变量](cli.md#配置项与环境变量) |
| `@nocobase/app-plugin-approvals/client` | `registerApprovalActionButton` | 注册自定义操作的按钮 |
| | `ApprovalTaskBoxView`、`useTaskCounts` | 在扩展页面里复用审批中心的列表和计数 |

扩展在插件的 Provider 里注册，按钮、操作和通知事件的注册函数返回注销用的函数或句柄，在关闭时调用；服务端函数随应用容器释放，不用注销。不需要覆盖审批的页面或接口。

## 本节内容

| 页面 | 内容 |
| --- | --- |
| [审批目录文件](files.md) | `approvals/<key>/` 中各文件的格式和测试用例 |
| [钩子与通知事件](hooks.md) | 钩子的时机和写法、读写业务数据、调用外部服务、内置通知事件、自定义通知事件 |
| [审批操作](actions.md) | 各身份可用的内置操作和配置项，添加和测试自定义审批操作 |
| [自定义表单页](form-pages.md) | 专业版：用 `steps/*.tsx` 为环节编写表单页 |
| [命令行与配置](cli.md) | 本地命令和应用 CLI 命令、`config.yml` 配置项、权限、错误码 |
