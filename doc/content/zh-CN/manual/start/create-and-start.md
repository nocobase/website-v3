---
title: 创建并启动应用
metaDescription: 准备好 Node.js 24+、pnpm、Git 和任意 Coding Agent，通过自然语言或命令行在几分钟内创建并启动你的第一个 NocoBase 应用。
---

下面以社区版默认模板和 SQLite 为例，几分钟在本地跑起一个 NocoBase 应用。如需换用 PostgreSQL、MySQL 等其他数据库，直接告诉 Coding Agent 即可；如需使用专业版或企业版，先登录 **NocoBase Customer Portal** 获取商业授权。

## 环境要求

需要 **Node.js 24+**、**pnpm 11.11+**、**Git**，以及至少一个已登录的 **Coding Agent**。所有命令都在类 Unix 终端里运行。

### Windows（WSL）

NocoBase 暂不支持在 Windows PowerShell 或 cmd 中直接开发。请先在管理员 PowerShell 中安装 WSL，按提示重启后打开 **Ubuntu**，之后所有环境安装、命令与 Coding Agent 操作都在 WSL 中完成，不要和 Windows 目录混用：

```powershell
wsl --install
```

### Node.js、pnpm 与 Git

推荐使用 [nvm](https://github.com/nvm-sh/nvm) 或 [fnm](https://github.com/Schniz/fnm) 安装 Node.js 24，再全局安装 pnpm：

```bash
nvm install 24
npm install -g pnpm@11.11
```

安装 Git（macOS 运行 `git --version` 按提示安装，Linux / WSL 运行 `sudo apt install git`），并配置提交署名：

```bash
git config --global user.name "你的名字"
git config --global user.email "you@example.com"
```

### Coding Agent

Claude Code、Codex、OpenCode、Cursor 等主流 Coding Agent 均可直接使用——NocoBase 不绑定特定工具或大模型，它们都会自动读取项目内的 `AGENTS.md` 与 Skills。

## 创建并启动

任选下面一种方式创建并启动应用。

### 使用 Coding Agent（推荐）

在一个空目录打开你常用的 Coding Agent，直接发送下面这段提示词（如需让 Agent 使用全局创建 Skill，也可先运行一次 `npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g`）：

```prompt
请阅读 https://docs.nocobase.com/zh-CN/manual/start/create-and-start/ ，按文档在当前目录创建一个本地开发用的 NocoBase 3 应用（使用默认模板和 SQLite），启动后告诉我访问地址和首次登录账号。
```

Agent 会检查本地环境、创建项目、初始化配置并启动服务，完成后返回访问地址和登录信息。

### 使用命令行

在存放项目的目录依次执行：

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

- NocoBase 3 当前处于 beta 阶段，`PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` 仅对本次命令生效，用于允许安装刚发布的版本；使用商业模板时追加 `--template pro` 或 `--template enterprise`。
- `config init` 会生成本地 `config.yml` 与加密主密钥（默认不提交到 Git）；`config check` 校验配置；`pnpm dev` 启动开发服务器并在终端输出访问地址。

## 首次登录与确认

在浏览器打开终端输出的地址（默认 `http://127.0.0.1:13000/main/`，**注意保留末尾的 `/main/`**），使用初始管理员账号登录：

- 用户名：`nocobase`
- 密码：`admin123`

![首次登录后的默认应用首页](https://static-docs.nocobase.com/v3/manual/start/home-zh.webp)

> [!TIP] 上线前提醒
> 对团队开放或部署到服务器前，请及时在个人设置中修改默认管理员密码，并妥善保管本地 `config.yml` 中的 `secrets.keys`。

**完成的标志**：成功登录并看到应用首页与左侧主菜单。

## 下一步

- 了解应用的四个核心界面区域：[认识应用界面](app-interface.md)
- 直接用自然语言让 Coding Agent 做出第一个业务功能：[开发第一个业务功能](first-feature.md)
