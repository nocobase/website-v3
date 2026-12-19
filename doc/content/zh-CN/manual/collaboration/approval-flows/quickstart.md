---
title: 快速开始
description: 注册审批插件，用 Agent 一句话生成请假审批，激活后发起一张审批单并审批通过。
---

下面从注册插件开始，用 Agent 生成一个请假审批，激活后由员工发起、部门经理审批通过。需要一个 NocoBase 3 应用和它的源码目录；只用社区版功能时注册社区版插件，要用专业版功能时两个插件都注册。操作审批管理的账号需要审批的查看和发布权限（管理员账号默认都有）。

## 注册插件

两个审批包都从 NocoBase 的商业包授权源安装，公共 npm 源上没有。注册前，在执行命令的机器上配置授权源，令牌需要有这两个包的下载权限，见[配置商业包的授权源](../../../core/developing-apps/overview.md#配置商业包的授权源)。用专业版或企业版模板创建的应用已经预装了两个包，但预装不会启用插件，仍要注册。

只用社区版功能时，在应用根目录执行：

```bash
pnpm nocobase plugin register approvals
```

要用设计器、在线 Agent 等专业版功能，把两个插件放在同一条命令里注册，社区版插件写在前面：

```bash
pnpm nocobase plugin register approvals approvals-pro
```

这条命令会安装插件包（已预装的包按 `package.json` 里记录的版本装进 `dependencies`），在服务端、客户端和命令行三处写入注册，并把插件带的审批 Skill 同步到应用仓库。想先看会改哪些文件，加 `--dry-run`。

不是用专业版或企业版模板创建的应用，注册专业版插件前还要装上设计器代码编辑器用到的包，版本以专业版插件的 `peerDependencies` 为准；缺少时前端构建会报找不到这些包：

```bash
pnpm add @codemirror/commands @codemirror/lang-javascript @codemirror/lang-json @codemirror/language @codemirror/merge @codemirror/search @codemirror/state @codemirror/view @lezer/highlight
```

注册后检查下面几处，缺一处都不完整：

| 位置 | 应当看到 | 缺少时 |
| --- | --- | --- |
| `package.json` | `dependencies` 里有 `@nocobase/app-plugin-approvals`（专业版还有 `@nocobase/app-plugin-approvals-pro`） | 部署时装不上插件 |
| `server/plugins.ts`、`client/plugins.ts` | 都注册了审批插件；专业版两处都注册了专业版插件 | 没有待办中心、审批管理和审批接口；专业版功能只在一端生效 |
| `cli/plugins.ts` | 默认导出了 `@nocobase/app-plugin-approvals/cli`（专业版还有 `@nocobase/app-plugin-approvals-pro/cli`） | 没有 `approvals` 命令；构建可以成功，但产物里不带审批定义。专业版没有登记时，离线检查不认识专业版的配置 |

建议同时在 `server/config/index.ts` 里登记审批的配置段，让 `pnpm nocobase config check` 能检查 `config.yml` 里的 `approvals` 配置，写法见[参考](reference.md#配置项与环境变量)。

重新启动应用。页头右上角出现“待办中心”按钮，系统设置里出现“审批”，说明注册成功。

## 用 Agent 一句话生成请假审批

在应用仓库里对本地 Coding Agent（如 Claude Code、Codex）说，社区版和专业版都可以：

```prompt
帮我建一个请假审批：员工填写请假类型、开始日期、结束日期、天数和事由，可以上传证明材料。先由部门经理审批，通过后抄送人事。
```

应用里没有对应的“部门经理”或“人事”角色时，Agent 会先问你由谁处理，确认后再继续。Agent 在 `approvals/leave/` 下写好审批目录，运行检查和测试，然后回复：

- 新审批的名称和 key；
- 检查和测试的结果；
- 它按常见做法补充的内容，例如字段说明和审批单标题，供你调整；
- 需要你完成的事，例如给某个环节补人。

重新启动应用（开发时重启 `pnpm dev`），应用会导入这个审批。

专业版也可以用应用内的在线 Agent 完成这一步：打开 **系统设置 › 审批**，在“流程”页签点 **✦ 和 Agent 说需求**，说同样的需求。在线 Agent 直接在应用里生成候选版本，不需要重启。两种用法的区别见[用 Agent 创建和调整流程](design-with-agent.md#两种用法)。

## 激活并开启提交

新审批导入后，V1 就是当前版本，但审批处于停用状态，别人还看不到它：

1. 打开 **系统设置 › 审批** 的“流程”页签，找到“请假”，点开查看字段、流程和处理人。
2. 打开“请假”这一行的启用开关。

专业版在可在线修改的环境里（开发环境默认如此），导入或在线 Agent 生成的是一个待启用的候选版本：打开设计器，页头提示还有问题要处理时点开逐项修复；然后点页头的 **启用**，在确认弹窗里核对变更摘要、要访问的数据和最近一次测试结果，保持勾选 **同时启用此审批流程** 后确认。只启用版本、不勾选这一项时，审批仍然关闭。

## 发起一单并审批通过

1. 用一位员工的账号登录，点页头的 **待办中心**，再点 **发起审批**，选择“请假”。
2. 填写表单，点 **提交**。表单旁的审批流程会显示这张审批单将经过哪些环节、由谁处理。
3. 用部门经理的账号登录，在待办中心的 **待我处理** 里打开这张审批单，点 **同意**。
4. 回到员工账号，在 **我发起的** 里看到这张审批单的状态为“已通过”；人事在 **抄送我的** 里能看到它。

下一步：按自己的业务调整这个审批，见[用 Agent 创建和调整流程](design-with-agent.md)；准备把审批随应用发布到其他环境，见[版本、发布与交付](versions.md)。
