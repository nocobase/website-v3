---
title: 创建并启动应用
metaDescription: 使用 Coding Agent 或命令行创建 NocoBase 3 应用，完成初始化配置并在本地启动、登录。
---

## 开始之前

- 已安装 Node.js 24+、pnpm 11.11+ 和 Git；准备用 Agent 创建时，还需至少一个已登录的本地 Coding Agent（详见[准备环境与 Agent](prepare-environment.md)）。
- Windows 用户请先安装并进入 WSL（Ubuntu），**后续所有命令与 Coding Agent 操作都在 WSL 内完成**，不要在 Windows 和 WSL 之间混用。

以下默认以社区版模板和 SQLite 快速启动，无需单独安装数据库服务。如需使用 PostgreSQL、MySQL 等其他数据库，请参阅[使用不同数据库创建应用](../../core/developing-apps/database-configuration.md)；如需使用专业版或企业版模板，先[配置商业包的授权源](../../core/developing-apps/overview.md#配置商业包的授权源)。

## 创建并启动

任选下面一种方式创建并启动应用，完成后进入[首次登录与确认](#首次登录与确认)。

### 使用 Coding Agent（推荐）

1. **安装创建应用的 Skill**（首次使用需要）

   在终端运行下面的命令，按提示选择你使用的 Coding Agent：

   ```bash
   npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g
   ```

   如果 Coding Agent 已经打开，安装完成后重启使其生效。

2. **发送提示词创建并启动**

   在存放项目的目录打开 Coding Agent，发送：

   ```prompt
   在 my-app 目录创建一个 NocoBase 3 应用，数据库用 SQLite。
   启动后告诉我访问地址和登录账号。
   ```

   Agent 会检查环境、创建项目、生成配置并启动应用，完成后返回访问地址与默认登录账号。

### 使用命令行

1. **创建项目并安装依赖**

   在存放项目的目录运行：

   ```bash
   PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
   ```

   NocoBase 3 目前处于 beta 阶段，`PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` 仅对本次命令生效，用于允许 pnpm 安装刚发布的版本。使用专业版或企业版模板时，可追加 `--template pro` 或 `--template enterprise`。

2. **初始化配置并启动**

   ```bash
   cd my-app
   pnpm nocobase config init --dialect sqlite
   pnpm nocobase config check
   pnpm dev
   ```

   - `config init`：生成本地配置 `config.yml` 与应用密钥。
   - `config check`：按启动规则校验配置，发现问题时给出修复提示。
   - `pnpm dev`：启动开发服务器并在终端输出 `Local:` 地址（保持该终端运行，关闭后应用会停止）。

## 首次登录与确认

在浏览器打开应用地址（例如 `http://127.0.0.1:13000/main/`，**不要漏掉末尾的 `/main/`**），使用默认管理员账号登录：用户名 `nocobase`，密码 `admin123`。

![首次登录后的默认应用首页](/assets/manual/start/home.webp)

登录后的两点提醒：

- 面向团队或对外提供服务前，请尽快在个人设置中修改默认管理员密码。
- `config.yml` 包含数据库连接与 `secrets.keys` 应用密钥，已被 `.gitignore` 排除、不会提交到 Git，请妥善保管；完整目录分工见[项目结构](../../core/developing-apps/project-structure.md)。

**完成的标志**：使用默认管理员成功登录，能看到应用首页与左侧导航栏。

## 下一步

- 浏览默认应用自带的界面与内置能力：[认识应用界面](app-interface.md)
- 直接用自然语言让本地 Agent 搭建第一个业务功能：[用本地 Agent 搭建应用](../agent/local-agent.md)
