---
title: 快速开始
description: 注册审批插件，用本地 Agent 生成费用报销审批，启用后发起一张审批单并审批通过。
---

下面从注册插件开始，用本地 Coding Agent 生成一个费用报销审批，启用后由员工发起、经理审批通过。

开始前准备：

- 一个 NocoBase 3 应用和它的源码目录。
- 应用里的几个账号：员工（申请人）、经理、财务和应付会计各一个，以及一个管理员账号。操作审批管理的账号需要审批的查看和配置权限，管理员账号默认都有。审批按用户名指定处理人，所以要先建好这些账号，再让应用导入审批。

做完后的结果和示例应用 [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/15566c541867c015ed1d24ad805983caf76b686f/apps/approvals-expense-claim) 相同，可以直接对照，示例里的四个演示账号也可以照着创建。

## 注册插件

默认应用模板已经带上社区版审批包，但不会自动启用。在应用根目录执行：

```bash
pnpm nocobase plugin register approvals
```

这条命令在服务端、客户端和命令行三处写入注册，新建审批的配置文件 `server/config/approvals.ts` 并登记到 `server/config/index.ts`，再把审批的 Skill 同步到应用仓库。想先看会改哪些文件，加 `--dry-run`。

<span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span>

要用设计器、在线 Agent 等专业版能力，按下面两步注册。专业版包从 NocoBase 商业包授权源安装，先在执行命令的机器上[配置授权源](../../../core/developing-apps/overview.md#配置商业包的授权源)。

1. 安装设计器代码编辑器用到的包。它们运行在应用自己的客户端里，应写进应用的依赖。pnpm 默认会自动补装缺少的 peer 依赖；关闭自动补装后，没有写上这些包时客户端构建会失败：

   ```bash
   pnpm add @codemirror/commands @codemirror/lang-javascript @codemirror/lang-json @codemirror/language @codemirror/merge @codemirror/search @codemirror/state @codemirror/view @lezer/highlight
   ```

2. 把两个插件放在同一条命令里注册，社区版写在前面：

   ```bash
   pnpm nocobase plugin register approvals approvals-pro
   ```

   已经注册过社区版的应用也用这条命令，`server/config/approvals.ts` 会换成专业版的配置。你改过这个文件时，命令会保留它并给出提示，按[命令行与配置](../../../core/using-plugins/approvals/cli.md#配置项与环境变量)手动换成 `defineApprovalsProConfig()`。

注册后检查下面几处，缺一处都不完整：

| 位置 | 应当看到 | 缺少时 |
| --- | --- | --- |
| `package.json` | `dependencies` 里有 `@nocobase/app-plugin-approvals`（专业版还有 `@nocobase/app-plugin-approvals-pro`） | 部署时装不上插件 |
| `server/plugins.ts`、`client/plugins.ts` | 两处都注册了审批插件；专业版两处都注册了专业版插件 | 没有审批中心、审批管理和审批接口；专业版能力只在一端生效 |
| `cli/plugins.ts` | 注册了 `@nocobase/app-plugin-approvals/cli`（专业版还有 `@nocobase/app-plugin-approvals-pro/cli`） | 没有 `approvals` 命令；构建可以成功，但产物里不带审批定义 |
| `server/config/approvals.ts`、`server/config/index.ts` | 前者导出 `defineApprovalsConfig()`（专业版为 `defineApprovalsProConfig()`），后者登记了 `approvals` | `config check` 不认识 `approvals` 配置；专业版启动时报缺少的配置项。重新运行上面的注册命令即可补上 |

重新启动应用。主菜单出现“审批”，系统设置里出现“审批管理”，说明注册成功。

## 用 Agent 生成费用报销审批

在应用仓库里对本地 Coding Agent（如 Claude Code、Codex）说，社区版和专业版都可以：

```prompt
帮我建一个费用报销审批：员工填写标题、费用类型（差旅、餐饮、办公用品）、美元金额、发生日期和说明。先由经理审批，金额超过 1000 美元时再由财务审批，通过后抄送应付会计。
```

应用里找不到对应的经理、财务或应付会计时，Agent 会先问你由谁处理。确认后，它在 `approvals/expense-claim/` 下写好审批目录，运行检查和测试用例，然后告诉你：

- 新审批的名称和 key；
- 检查和测试的结果；
- 它按常见做法补充的内容，例如字段说明和审批单标题；
- 需要你完成的事，例如给某个环节补人。

重新启动应用（开发时重启 `pnpm dev`），应用会导入这个审批。

<span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span>

专业版也可以在应用里用在线 Agent 完成这一步，不需要重启，见[用 Agent 创建和调整流程](design-with-agent.md#在应用里用在线-agent)。

## 启用审批

新审批导入后，V1 就是当前版本，但提交处于关闭状态，别人还看不到它：

1. 打开 **系统设置 › 审批管理**，在“流程”页签找到刚生成的费用报销审批（示例中为 Expense claim），点开它的版本页，查看字段、流程和处理人。社区版的版本页只能查看，不能编辑。
2. 点版本页页头的 **启用**，审批开放提交。专业版打开的是设计器，页头同样有 **启用**，确认弹窗里勾选同时启用审批。

![审批管理的“流程”页签，列出各审批的分类、当前版本和启用状态](/assets/manual/foundation/approvals/admin-flows.png)

之后再交付的修改不会直接生效，而是成为待启用的候选版本，见[版本与交付](versions.md)。

## 发起一单并审批通过

1. 用员工账号登录，打开主菜单的 **审批**，点 **发起审批**，选择这个费用报销审批。
2. 填写表单，点 **提交**。表单旁的审批流程显示这张审批单将经过哪些环节、由谁处理。

   ![费用报销的发起表单，右侧显示按当前金额将经过的审批环节](/assets/manual/foundation/approvals/start-form.png)

3. 用经理账号登录，在 **待我处理** 里打开这张审批单，填写意见后点 **同意**。
4. 回到员工账号，在 **我发起的** 里看到状态为“已通过”；应付会计在 **抄送我的** 里能看到它。金额超过 1000 美元时，经理同意后还要由财务账号同意。

下一步：按自己的业务调整这个审批，见[用 Agent 创建和调整流程](design-with-agent.md)；把审批随应用发布到其他环境，见[版本与交付](versions.md)。
