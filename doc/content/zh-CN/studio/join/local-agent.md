---
title: 在本地 Coding Agent 中使用
metaDescription: 把自己电脑上的 Claude Code、Codex、OpenCode 等 Coding Agent 通过 nb-studio 连接到 NocoBase Studio，直接用自然语言查任务、提需求并跟进交付。
---

如果你平时习惯在**自己电脑上的 Coding Agent**（如本机安装的 Claude Code、Codex、OpenCode、Pi）里工作，可以通过命令行工具 `nb-studio` 将它连接到团队的 NocoBase Studio。连接后，无需切回浏览器，直接在自己电脑的对话里就能用自然语言查询待办任务、把本机文档整理为项目需求、查看任务阻塞原因或回复评论；实际的代码开发、自动检查与跨模型评审依然交由团队共享运行环境推进。

如果你是团队管理员，想在自己电脑上用 Coding Agent 统一完成执行机部署、集群巡检、日志排查与系统调优，见[用本地 Agent 运维 Studio](../admin/local-agent-ops.md)。

## 安装前提

- 本机已安装 **Node.js 24+** 与 **npm**；
- 已安装并登录至少一个本地 Coding Agent；
- 当前网络可访问团队 Studio 地址，且你已拥有 Studio 账号。

## 一键接入 Studio

1. 登录 Studio，点击右上角头像菜单，选择「在 agent 中使用 Studio」。
2. 复制页面生成的配置指令，直接发送给你的本地 Coding Agent。
3. Agent 会从当前 Studio 实例下载匹配版本的 `nb-studio` CLI，并输出浏览器授权链接；在浏览器中确认登录（授权完成前保持终端命令运行）。
4. 授权通过后，Agent 会校验当前登录身份，并自动安装官方 `nb-studio-cli` Skill。

![复制 Studio 生成的配置指令，交给本地 Coding Agent](https://static-docs.nocobase.com/v3/studio/local-agent-connect-zh-20261225.webp)

> [!NOTE] 安装链接有效期与权限
> 配置指令中的下载链接有效期为 30 分钟，过期后在头像菜单重新获取即可。登录凭据保存在系统钥匙串中，不落明文文件；`nb-studio` 严格使用你的个人账号权限，无法访问未授权项目。

## 常用自然语言用法

接入完成后无需记忆命令行参数，直接用日常语言向本地 Coding Agent 下达需求即可：

```prompt
看看我在 Studio 里有哪些等我处理的任务，按紧急程度列出来。
```

```prompt
阅读 docs/supplier-rating.md，把其中的需求建到「供应商管理」项目，先留在待规划不要开始。
```

```prompt
看看 PUR-23 现在卡在哪里，告诉我需要补充什么业务规则，先不要回复评论。
```

也可以直接把浏览器里的 Studio 任务链接粘贴给本地 Coding Agent，让它读取任务上下文并协助分析或起草回复。

## 检查状态与多环境切换

如需在终端手动确认登录身份、查看当前服务端支持的命令，或在多个 Studio 实例间切换，可执行：

```bash
nb-studio whoami
nb-studio docs
nb-studio profile list
nb-studio profile use <profile-name>
nb-studio update
```

完整子命令与参数见 [nb-studio 命令参考](../reference/cli.md)。如果更希望直接在浏览器里与团队执行机上的 Agent 边聊代码边建任务，可使用[我的会话](runner-agent.md)。
