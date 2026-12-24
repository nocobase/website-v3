---
title: 快速开始
description: 用社区版完成一个费用报销审批：向 Agent 描述需求，启用审批，发起一单并审批通过；需要时再安装专业版。
---

下面用社区版做一个费用报销审批，从生成、启用到审批通过。开始前准备：

- 一个 NocoBase 3 应用和它的源码目录，以及可以在这个目录里工作的 Agent，如 Claude Code、Codex。
- 应用里的几个账号：管理员、员工、经理、财务和应付会计各一个。

完成后的审批和示例应用 [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim) 相同，可以对照。

## 向 Agent 描述需求

在应用源码目录里对 Agent 说，用户名换成你应用里的账号：

```prompt
帮我做一个费用报销审批：员工填写标题、费用类型（差旅、餐饮、办公用品）、美元金额、发生日期和说明。先由经理审批，金额超过 1000 美元时再由财务审批，通过后抄送应付会计。经理是 mike，财务是 fiona，应付会计是 carol。
```

Agent 会启用审批插件，生成审批并完成检查和测试，然后告诉你：

- 审批的名称，以及检查和测试的结论；
- 需求里没说、它按常见做法补充的内容；
- 还需要你决定的事，例如某一步由谁处理。

最后让 Agent 重启应用，新审批就会出现在审批管理里。

只想启用插件时，说“帮我启用审批插件”即可。想自己执行命令，见[手动安装与注册](../../../core/using-plugins/approvals/index.md#手动安装与注册)。

## 启用审批

新审批的 V1 就是当前版本，但审批还没有启用，别人不能发起：

1. 用管理员账号打开 **系统设置 › 审批管理**，在“流程”页签里点开刚生成的审批（示例中为 Expense claim）。
2. 核对字段、流程和处理人。
3. 点页头的 **启用**。

![审批管理的“流程”页签，列出各审批的分类、当前版本和启用状态](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-flows.png)

## 发起并走完一单

1. 用员工账号登录，打开主菜单的 **审批**，点 **发起审批**，选择费用报销。
2. 填写表单，核对右侧显示的步骤和处理人，点 **提交**。

   ![费用报销的发起表单，右侧显示按当前金额将经过的审批步骤](https://static-docs.nocobase.com/v3/manual/foundation/approvals/start-form.png)

3. 用经理账号登录，在 **待我处理** 里打开它，填写意见后点 **同意**。
4. 金额超过 1000 美元时，再用财务账号同意一次。
5. 回到员工账号，**我发起的** 里显示“已通过”。应付会计在 **抄送我的** 里能看到它。

接下来可以按自己的业务[用 Agent 设计流程](design-with-agent.md)，或了解怎样[随 Git 交付到其他环境](versions.md#git-交付)。

## 安装专业版（可选）

<span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span>

需要设计器、在线 Agent、转交、委托或打印时，再安装专业版。安装前准备：

- NocoBase 商业授权。
- 在 Agent 运行的机器上[配置商业包的授权源](../../../core/developing-apps/overview.md#配置商业包的授权源)。授权令牌由你自己配置，不要发给 Agent。

然后对 Agent 说：

```prompt
帮我安装专业版审批插件。
```

重启后，**系统设置 › 审批管理** 里出现 **新建审批**，说明专业版已经生效。已有的审批和审批单会保留。
