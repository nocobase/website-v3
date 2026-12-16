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

编码工具可以用 Codex、Claude Code 或 OpenCode 等常见的 Coding agent，提示词通用。按各工具的官方说明安装并登录。

## 选择模型

截止 2026 年底，推荐 Claude 和 GPT 系列的顶尖模型，开源模型推荐 DeepSeek：

| 模型          | 特点                                                                             |
| ------------- | -------------------------------------------------------------------------------- |
| Claude Opus   | 写出的页面更好看，综合能力更强                                                   |
| GPT Astra/Sol | 有相对完整的系统设计文档时，能写出完整的系统                                     |
| DeepSeek      | 速度快，成本低。可以在 OpenCode 里使用，也可以按 DeepSeek 的文档接入 Claude Code |

写设计文档、开发新功能，用强模型、调高思考强度；改文案、调样式这类小改动，可以换快一些、便宜一些的模型。

评审代码时换另一家厂商的模型，更容易发现问题。例如 Codex 用 GPT 写的功能，开一个 Claude Code 会话让 Opus 评审：

```prompt
评审当前未提交的改动，按 AGENTS.md 的约定找问题，按严重程度列出，不要改代码。
```

**完成的标志**：`node --version` 显示 `v24` 或更高，`pnpm --version` 显示 11.11 或更高，`git config user.name` 显示你的名字，并且已安装登录常用的 Coding Agent。
