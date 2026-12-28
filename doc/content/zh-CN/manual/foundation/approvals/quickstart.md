---
title: 快速开始
description: 用社区版完成一个费用报销审批：向 Agent 描述需求，启用审批，发起一单并审批通过；需要时再安装专业版。
---

下面用社区版做一个费用报销审批，从生成、启用到审批通过。开始前准备：

- 一个 NocoBase 3 应用和它的源码目录，以及可以在这个目录里工作的 Agent，如 Claude Code、Codex。
- 应用里的几个账号：管理员、员工、经理、财务和应付会计各一个。

完成后的审批和示例应用 [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim) 相同，可以对照。

## 向 Agent 描述需求

在应用源码目录里向 Agent 发送以下需求，将用户名替换为应用里的实际账号：

```prompt
帮我做一个费用报销审批：员工填写标题、费用类型（差旅、餐饮、办公用品）、美元金额、发生日期和说明。先由经理审批，金额超过 1000 美元时再由财务审批，通过后抄送应付会计。经理是 mike，财务是 fiona，应付会计是 carol。
```

Agent 会启用审批插件，生成审批并完成检查和测试，随后返回以下信息：

- 审批的名称，以及检查和测试的结论；
- 需求里未提及、按常见做法补充的内容；
- 仍需人工确认的决策，例如某一步由谁处理。

最后让 Agent 重启应用，新审批就会出现在审批管理里。

只想启用插件时，说“帮我启用审批插件”即可。想自己执行命令，见[手动安装与注册](../../../core/using-plugins/approvals/index.md#手动安装与注册)。

## 启用审批

新审批的 V1 就是当前版本，但审批还没有启用，别人不能发起：

1. 用管理员账号打开 **系统设置 › 审批管理**，在“流程”页签里点击刚生成的审批（示例中为 Expense claim）。
2. 核对字段、流程和处理人。
3. 点击页头的 **启用**。

![审批管理的“流程”页签，列出各审批的分类、当前版本和启用状态](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-flows-20261225-zh.webp)

## 发起并走完一单

1. 用员工账号登录，打开主菜单的 **审批**，点击 **发起审批**，选择费用报销。
2. 填写表单，核对右侧显示的步骤和处理人，点击 **提交**。

   ![费用报销的发起表单，右侧显示按当前金额将经过的审批步骤](https://static-docs.nocobase.com/v3/manual/foundation/approvals/start-form-20261225-zh.webp)

3. 用经理账号登录，在 **待我处理** 里打开它，填写意见后点击 **同意**。
4. 金额超过 1000 美元时，再用财务账号同意一次。
5. 回到员工账号，**我发起的** 里显示“已通过”。应付会计在 **抄送我的** 里能看到它。

接下来可结合实际业务[用 Agent 设计流程](design-with-agent.md)，或了解如何[随 Git 交付到其他环境](versions.md#git-交付)。

## 安装专业版（可选）

<span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span>

需要设计器、在线 Agent、转交、委托或打印时，再安装专业版。安装前准备：

- NocoBase 商业授权。
- 在 Agent 运行的机器上[配置商业包的授权源](../../operations/upgrade.md#切换为专业版或企业版)。授权令牌由管理员自行配置，不要发给 Agent。

然后对 Agent 说：

```prompt
帮我安装专业版审批插件。
```

重启后，**系统设置 › 审批管理** 里出现 **新建审批**，说明专业版已经生效。已有的审批和审批单会保留。

### 在设计器中模拟提交

沿用刚生成的费用报销审批，体验专业版的可视化设计器与不落库演练：

1. 在 **系统设置 › 审批管理** 中打开费用报销审批，进入流程设计器，查看经理审批与按金额分流的财务审批节点。

   ![“流程设计”页签的流程图：经理审批和按金额分支的财务审批，右侧是发起节点的设置](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261225-zh.webp)

2. 点击页头的 **模拟提交**，选择员工账号作为提交人，金额填 `1500`，确认右侧路径经过经理与财务审批；再改为 `800`，确认只经过经理审批。模拟提交不会产生真实审批单。

   ![模拟提交：填入一组数据后，显示会经过的步骤和处理人](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-sim-20261225-zh.webp)

### 用在线 Agent 补全能力

在线 Agent 需要对话模型。先在 **系统设置 › AI › 模型服务** 中[添加服务并启用对话模型](../models.md#接入步骤与运维要点)。新建的 Agent 默认没有审批管理权限，还要由管理员在 **系统设置 › AI › Agent** 中打开它，在 **操作权限** 里选择 **自定义范围**，勾选“查看审批流程”和“管理审批流程”，见[在线 Agent 权限与限制](design-with-agent.md#在线-agent-权限与限制)。完成后，在浏览器里直接通过在线 Agent 为现有审批补全专业版能力：

1. 在费用报销设计器中点击 **问 Agent**，发送需求：

   ```prompt
   把财务审批的金额门槛改成 1500 美元，并允许财务审批时加签。
   ```

2. 由于 V1 已发起过审批单，在线 Agent 会自动基于 V1 创建 V2 草稿并运行测试。在设计器中可直观核对版本号、更新后的金额条件以及带 `Changed` 标记的财务审批节点。

   ![设计器里的 V2 草稿，标出了版本号、金额条件和财务审批三处](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-version-20261226-zh.webp)

3. 核对测试结果并点击 **使用此版本** 启用 V2。之后财务账号在审批中心打开待办时，即可在任务卡片的 **更多** 菜单里使用 **转交** 和 **加签** 等专业版操作。

   ![两栏布局下的专业版任务卡片：更多菜单提供转签，节点开启加签或自定义操作时也会在此处或任务栏显示](https://static-docs.nocobase.com/v3/manual/foundation/approvals/task-more-menu-20261225-zh.webp)

## 下一步

- 用本地或在线 Agent 设计与调整审批流程：[用 Agent 设计流程](design-with-agent.md)
- 在可视化设计器中配置表单、条件、处理人与节点通知：[流程设计器](designer.md)
- 在日常使用中发起申请、处理待办与打印单据：[审批中心](center.md)
