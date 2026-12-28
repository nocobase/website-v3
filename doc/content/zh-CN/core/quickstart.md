---
title: 快速开始
metaDescription: "通过 Coding Agent 或命令行创建并启动 NocoBase Core 应用，在几分钟内进入本地开发。"
deprecated: true
---

通过 Coding Agent 或命令行创建一个 NocoBase Core 应用并在本地运行。

## 准备环境

- Node.js 24 或更高版本，pnpm 11（安装步骤见[准备开发环境](../manual/start/create-and-start.md)）。
- 如需让 Coding Agent 自动创建并开发应用，准备至少一个已安装并登录的本地 Coding Agent，例如 Claude Code、Codex 或 Cursor。

> [!WARNING] Windows 用户必须使用 WSL
> NocoBase 3 暂不支持在 Windows PowerShell 或 cmd 中直接安装和开发。请先按[准备开发环境](../manual/start/create-and-start.md)安装并进入 WSL（Ubuntu），**后续所有操作——包括安装 Node.js / pnpm、安装 Skill、执行命令以及打开 Coding Agent（如 Cursor 需连接到 WSL）——都必须在 WSL 环境中完成**，不要在 Windows 和 WSL 之间混用。

以下示例使用 SQLite，无需单独安装数据库服务。如需使用 PostgreSQL、MySQL、SQL Server、Oracle 或商业数据库，请参见[使用不同数据库创建应用](developing-apps/database-configuration.md)；如需安装商业插件或商业驱动，请先[配置商业包的授权源](developing-apps/overview.md#配置商业包的授权源)。

## 创建并启动应用

任选下面一种方式创建并启动应用，完成后进入[登录并开始开发](#登录并开始开发)。

### 使用 Coding Agent 创建（推荐）

1. **安装创建应用的 Skill**（首次使用需要）

   在终端运行下面的命令，按提示选择你使用的 Coding Agent（Windows 用户请在 WSL 终端中执行）：

   ```bash
   npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g
   ```

   如果 Coding Agent 已经打开，安装完成后**重启**它，让新安装的 Skill 生效。

2. **打开 Coding Agent，发送提示词**

   在你打算存放项目的目录打开 Coding Agent，发送：

   ```prompt
   在 my-app 目录创建一个 NocoBase 3 应用，数据库用 SQLite。
   启动后告诉我访问地址和登录账号。
   ```

   Coding Agent 会自动检查环境、新建 `my-app` 目录、生成配置并启动应用，完成后返回访问地址和默认登录账号。

### 使用命令行手动创建

1. **创建应用并安装依赖**

   在存放项目的目录执行下面的命令（Windows 用户请在 WSL 终端中执行），自动新建 `my-app` 目录并安装依赖：

   ```bash
   PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
   ```

   NocoBase 3 目前处于 beta 阶段，`PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` 仅对本次命令生效，用于允许 pnpm 安装刚发布的版本。

2. **初始化配置并启动**

   ```bash
   cd my-app
   pnpm nocobase config init --dialect sqlite
   pnpm nocobase config check
   pnpm dev
   ```

   - `config init`：生成本机配置 `config.yml`（不提交到 Git）和应用密钥。
   - `config check`：按启动方式检查配置，有问题时给出修复提示。
   - `pnpm dev`：启动开发服务器并在终端输出 `Local:` 地址。保持这个终端运行，关闭后应用会停止。

## 登录并开始开发

1. **登录新应用**

   在浏览器打开应用地址（例如 `http://127.0.0.1:13000/main/`，注意保留末尾的 `/main/` 路径），使用默认管理员账号登录：用户名 `nocobase`，密码 `admin123`。登录后可以看到应用首页，包含自带基础能力与需求示例。

2. **在应用目录中用 Coding Agent 开发业务功能**

   进入新创建的 `my-app` 目录打开 Coding Agent 并开启新会话，让它自动加载项目自带的 `AGENTS.md` 和开发 Skill（手动启动时保留 `pnpm dev` 终端运行，另开终端启动 Coding Agent）。然后直接用自然语言描述你的业务需求，例如：

   ```prompt
   帮我在这个应用里加一个客户管理页面，能新建、编辑、搜索客户，并按状态筛选。
   ```

   Coding Agent 会先给出设计方案请你确认，再按统一的项目结构完成页面、接口、数据模型、权限与测试，并交付验证报告。

## 下一步

- 跟随完整示例走完首个业务功能、多角色权限验收与迭代：[用 Core 开发第一个应用](../getting-started/develop-your-first-app.md)
- 了解应用组成、代码目录分工与人工开发方式：[应用开发概览](developing-apps/overview.md)与[项目结构](developing-apps/project-structure.md)
- 查阅 30 多项开箱即用的基础能力：[内置能力与插件](using-plugins/overview.md)
- 准备发布上线或私有部署：[选择部署方式](deployment/choose-a-deployment-method.md)
