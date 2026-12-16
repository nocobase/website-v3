---
title: 准备环境与 Agent
metaDescription: 装好 Node.js 24、pnpm 11.11 和 Git（Windows 用户先准备好 WSL），并选好编码工具和模型。
---

需要 Node.js 24 及以上、pnpm 11.11 及以上和 Git，命令都在类 Unix 终端里运行。

## Windows 用户：先装 WSL

在以管理员身份打开的 PowerShell 中运行，按提示重启后打开“Ubuntu”，之后所有工具、命令和应用目录都放在 WSL 里。见 [微软的 WSL 安装文档](https://learn.microsoft.com/zh-cn/windows/wsl/install)。

```powershell
wsl --install
```

## 安装 Node.js 和 pnpm

先按 [nvm 的说明](https://github.com/nvm-sh/nvm#installing-and-updating) 安装 nvm，再运行：

```bash
nvm install 24
```

如果用 fnm，先按 [fnm 的说明](https://github.com/Schniz/fnm#installation) 安装 fnm，再运行：

```bash
fnm install 24
```

然后安装 pnpm：

```bash
npm install -g pnpm@11.11
```

装完打开一个新终端。

## 安装 Git

macOS 运行 `git --version`，按提示安装命令行开发工具；Linux 和 WSL 用包管理器安装，例如 `sudo apt install git`。然后设置署名：

```bash
git config --global user.name "你的名字"
git config --global user.email "you@example.com"
```

## 选择编码工具

编码工具可以用 Codex、Claude Code、Antigravity、DeepSeek Harness 或 OpenCode 等常见的 Coding Agent，它们都会读取项目里的 `AGENTS.md` 和 Skills，提示词通用。其中前四者分别是 OpenAI、Anthropic、Google 和 DeepSeek 的官方配套工具，OpenCode 则支持自由接入多家模型。按各工具的官方说明安装并登录即可。

## 选择模型

截至 2026 年 12 月，各主流模型系列的推荐型号与常用工具如下：

| 模型系列 | 推荐型号 | 常用工具 | 特点与适用场景 |
| --- | --- | --- | --- |
| **Claude** | **Claude Opus 5.5**（主力）；日常轻量可用 Sonnet 5.5，超复杂推理可用 Fable 5.2 | Claude Code / OpenCode | 写出的页面更好看，长程编码与综合能力强；日常小改动切 Sonnet 5.5 更省更快 |
| **GPT** | **GPT-6.2 Astra**（设计、重度排查、评审）；**GPT-6.2 Sol**（日常开发主力） | Codex / OpenCode | 工程和架构理解稳，有较完整设计文档时能写出完整系统；Sol 兼顾速度与性价比 |
| **Gemini** | **Gemini 4 Neon**（日常开发主力）；**Gemini 4 Carbon**（复杂架构与疑难排查） | Antigravity / OpenCode | 大上下文与多文件重构能力强；Neon 性价比均衡，Carbon 适合重度架构和深排查 |
| **DeepSeek** | **DeepSeek-V4.1-Flash**（主力）；可选 DeepSeek-V4-Pro | DeepSeek Harness / OpenCode / 接入 Claude Code | 开源高性价比、速度快，支持原生视觉与长程编码，适合高频迭代与成本敏感场景 |

写设计文档、开发新功能，用强模型、调高思考强度；改文案、调样式这类小改动，可以换快一些、便宜一些的模型。

评审代码时换另一家厂商的模型，更容易发现问题。例如 Codex 用 GPT-6.2 写的功能，开一个 Claude Code 会话让 Opus 5.5 评审：

```prompt
评审当前未提交的改动，按 AGENTS.md 的约定找问题，按严重程度列出，不要改代码。
```

**完成的标志**：`node --version` 显示 `v24` 或更高，`pnpm --version` 显示 11.11 或更高，`git config user.name` 显示你的名字，并且已安装登录常用的 Coding Agent。
