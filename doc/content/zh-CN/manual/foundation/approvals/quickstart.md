---
title: 快速开始
description: 注册审批插件，用本地 Agent 生成费用报销审批，启用后发起一张审批单并审批通过。
---

下面从注册插件开始，用本地 Coding Agent 生成一个费用报销审批，启用后由员工发起、经理审批通过。需要一个 NocoBase 3 应用和它的源码目录。操作审批管理的账号需要审批的查看和配置权限，管理员账号默认都有。

## 注册插件

默认应用模板已经带上社区版审批包，但不会自动启用。在应用根目录执行：

```bash
pnpm nocobase plugin register approvals
```

这条命令在服务端、客户端和命令行三处写入注册，并把审批的 Skill 同步到应用仓库。想先看会改哪些文件，加 `--dry-run`。

<span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span>

要用设计器、在线 Agent 等专业版能力，把两个插件放在同一条命令里注册，社区版写在前面。专业版包从 NocoBase 商业包授权源安装，先在执行命令的机器上[配置授权源](../../../core/developing-apps/overview.md#配置商业包的授权源)：

```bash
pnpm nocobase plugin register approvals approvals-pro
```

注册后检查下面几处，缺一处都不完整：

| 位置 | 应当看到 | 缺少时 |
| --- | --- | --- |
| `package.json` | `dependencies` 里有 `@nocobase/app-plugin-approvals`（专业版还有 `@nocobase/app-plugin-approvals-pro`） | 部署时装不上插件 |
| `server/plugins.ts`、`client/plugins.ts` | 两处都注册了审批插件；专业版两处都注册了专业版插件 | 没有审批中心、审批管理和审批接口；专业版能力只在一端生效 |
| `cli/plugins.ts` | 注册了 `@nocobase/app-plugin-approvals/cli`（专业版还有 `@nocobase/app-plugin-approvals-pro/cli`） | 没有 `approvals` 命令；构建可以成功，但产物里不带审批定义 |

建议同时在 `server/config/index.ts` 里登记审批的配置段，让 `pnpm nocobase config check` 能检查 `config.yml` 里的 `approvals` 配置，写法见[命令行与配置](../../../core/using-plugins/approvals/cli.md#配置项与环境变量)。

重新启动应用。主菜单出现“审批”，系统设置里出现“审批管理”，说明注册成功。

## 用 Agent 生成费用报销审批

在应用仓库里对本地 Coding Agent（如 Claude Code、Codex）说，社区版和专业版都可以：

```prompt
帮我建一个费用报销审批：员工填写标题、费用类型（差旅、餐饮、办公）、金额、发生日期和说明。先由经理审批，金额超过 1000 美元时再由财务审批，通过后抄送行政。
```

应用里没有对应的经理、财务或行政人员时，Agent 会先问你由谁处理。确认后，它在 `approvals/expense-claim/` 下写好审批目录，运行检查和测试用例，然后告诉你：

- 新审批的名称和 key；
- 检查和测试的结果；
- 它按常见做法补充的内容，例如字段说明和审批单标题；
- 需要你完成的事，例如给某个环节补人。

重新启动应用（开发时重启 `pnpm dev`），应用会导入这个审批。

<span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span>

专业版也可以在应用里用在线 Agent 完成这一步，不需要重启，见[用 Agent 创建和调整流程](design-with-agent.md#在应用里用在线-agent)。

## 启用审批

新审批导入后，V1 就是当前版本，但提交处于关闭状态，别人还看不到它：

1. 打开 **系统设置 › 审批管理**，在“流程”页签找到“Expense claim”，点开查看字段、流程和处理人。
2. 点设计器页头的 **启用**，确认后审批开放提交。

![审批管理的“流程”页签，列出各审批的分类、当前版本和启用状态](/assets/manual/foundation/approvals/admin-flows.png)

之后再交付的修改不会直接生效，而是成为待启用的候选版本，见[版本与交付](versions.md)。

## 发起一单并审批通过

1. 用员工账号登录，打开主菜单的 **审批**，点 **发起审批**，选择“Expense claim”。
2. 填写表单，点 **提交**。表单旁的审批流程显示这张审批单将经过哪些环节、由谁处理。

   ![费用报销的发起表单，右侧显示按当前金额将经过的审批环节](/assets/manual/foundation/approvals/start-form.png)

3. 用经理账号登录，在 **待我处理** 里打开这张审批单，填写意见后点 **同意**。
4. 回到员工账号，在 **我发起的** 里看到状态为“已通过”；行政在 **抄送我的** 里能看到它。

下一步：按自己的业务调整这个审批，见[用 Agent 创建和调整流程](design-with-agent.md)；把审批随应用发布到其他环境，见[版本与交付](versions.md)。
