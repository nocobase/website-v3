---
title: 用 Core 开发第一个应用
metaDescription: "创建并启动 NocoBase 应用，以客户管理为例演示如何用 Coding Agent 开发业务功能、检查权限并持续迭代。"
deprecated: true
---

创建并启动一个 NocoBase 应用，并用自然语言让 Coding Agent 开发业务功能。下文以“客户管理”为例，演示如何提出需求、验证角色权限并持续迭代；你也可以直接换成自己的业务场景。

## 准备环境

- Node.js 24 或更高版本，pnpm 11（安装步骤见[准备开发环境](../manual/start/create-and-start.md)）。
- 至少一个已安装并登录的本地 Coding Agent，例如 Claude Code、Codex 或 Cursor。

> [!WARNING] Windows 用户必须使用 WSL
> NocoBase 3 暂不支持在 Windows PowerShell 或 cmd 中直接安装和开发。请先按[准备开发环境](../manual/start/create-and-start.md)安装并进入 WSL（Ubuntu），**后续所有操作——包括安装 Node.js / pnpm、安装 Skill、执行命令以及打开 Coding Agent（如 Cursor 需连接到 WSL）——都必须在 WSL 环境中完成**，不要在 Windows 和 WSL 之间混用。

以下使用 SQLite，无需单独安装数据库服务。使用其他数据库，请参阅[使用不同数据库创建应用](../core/developing-apps/database-configuration.md)。

## 创建并启动应用

任选下面一种方式创建并启动应用，完成后进入[登录应用](#登录应用)。

### 方式一：交给 Coding Agent 创建（推荐）

1. **安装创建应用的 Skill**（首次使用需要）

   在终端运行下面的命令，按提示选择你使用的 Coding Agent（Windows 用户请在 WSL 终端中执行）：

   ```bash
   npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g
   ```

   如果 Coding Agent 已经打开，安装完成后**重启**它，让新安装的 Skill 生效。

2. **打开 Coding Agent，发送提示词**

   在你打算存放项目的目录打开 Coding Agent（如 Claude Code、Codex 或 Cursor），发送：

   ```prompt
   在 my-app 目录创建一个 NocoBase 3 应用，数据库用 SQLite。
   启动后告诉我访问地址和登录账号。
   ```

   Coding Agent 会自动检查环境、新建 `my-app` 目录、生成配置并启动应用，完成后告诉你访问地址和首次登录账号。

### 方式二：手动执行命令创建

1. **创建应用并安装依赖**

   在存放项目的目录执行下面的命令（Windows 用户请在 WSL 终端中执行），会自动新建 `my-app` 目录并安装依赖：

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

   - `config init`：生成本机配置 `config.yml`（不提交到 Git）和应用密钥。使用 SQLite，无需单独安装数据库。
   - `config check`：按启动方式检查配置，有问题时会给出修复提示。
   - `pnpm dev`：启动开发服务器并在终端输出 `Local:` 地址。保持这个终端运行，关闭后应用会停止。

## 登录应用

在浏览器打开应用地址（例如 `http://127.0.0.1:13000/main/`），用默认管理员登录：用户名 `nocobase`，密码 `admin123`。

- **方式一**：使用 Coding Agent 告诉你的地址。
- **方式二**：使用终端输出的 `Local:` 地址。

地址末尾带有应用路径（如 `/main/`），打开时不要漏掉。登录后进入首页，可以看到应用自带的基础能力以及需求示例：

![刚创建的应用首页，还没有业务功能。](https://static-docs.nocobase.com/v3/core/tutorials/getting-started/home.png)

## 提出第一个业务需求

在刚创建的 `my-app` 目录中打开 Coding Agent 并开始新会话，以便加载项目自带的 `AGENTS.md` 和开发 Skill。如果刚才是手动执行命令启动的应用，保持 `pnpm dev` 终端继续运行，另开一个终端进入 `my-app` 目录启动 Coding Agent。

你可以直接用自然语言描述自己的业务需求（例如设备台账、订单审批、工单系统或客户管理）。下面以“客户管理”为例，把这段需求发给 Coding Agent：

```prompt
帮我做客户管理。客户有名称、联系方式、备注、负责销售、下次跟进日期，状态分潜在、跟进中、已成交。
可以新建、查看、编辑、删除客户，按名称搜索，按状态筛选。
销售主管管理全部客户；销售只能查看自己负责的客户，并更新它们的状态；只读用户可以查看全部客户，不能修改。
```

需求只写业务：要记录什么、能做哪些操作、谁能做什么。Coding Agent 会按项目自带的 Skill 处理用户和权限管理、多语言文案、测试和汇报。

开始编码前，Coding Agent 会先给出设计方案，请你确认页面结构、主要交互和需要决定的问题。回答并确认后，它会开始开发。

## 检查功能与权限

开发完成后，Coding Agent 会运行测试并在浏览器里逐项验收、截图，然后交给你一份报告，列出已完成项和未验证部分。验收需要登录时，它会请你自己登录。

以上面的客户管理为例，打开应用地址后，侧边栏会出现 **Customers**。在这里可以新建客户、指定负责销售和下次跟进日期、更新状态，也可以搜索和筛选：

![示例应用中的客户列表，包含状态、负责销售、下次跟进日期和分页。](https://static-docs.nocobase.com/v3/core/tutorials/crm/customer-list-en.png)

Coding Agent 会一并启用用户管理和权限管理。以示例中的“销售”角色为例，按下面的步骤验证权限范围：

1. 在 **System settings → Users** 添加一个用户，在 **Permission sets** 中加上销售角色（示例应用里叫 `Sales rep`）。
2. 新建一个客户，负责销售选这个用户。
3. 换这个账号登录。客户列表里只有这个用户负责的客户；可以更新状态，不能编辑资料或删除。

再分别用其他角色检查（例如示例中的销售主管应能管理全部客户；只读用户能查看全部客户，但不能新建、修改或删除）。若报告中有未验证项，先完成对应检查，再继续增加功能。

## 调整功能并继续迭代

如果结果不符合预期，或者想换一种做法，直接告诉 Coding Agent 你做了什么、看到了什么、期望什么，例如：

```prompt
我用只分配了销售角色的账号登录，仍能看到别人负责的客户。
销售应该只能看到自己负责的客户。
```

交互也可以直接提，例如“点击客户名称先打开详情，再决定是否编辑”。

接下来可以在应用根目录的 Coding Agent 会话中继续增量添加功能。仍以客户管理为例，继续加上跟进记录：

```prompt
给客户加上跟进记录。销售每次联系客户后记一条：日期、方式（电话、拜访或邮件）和内容。
客户详情里按时间倒序显示跟进记录。
销售只能给自己负责的客户记跟进；销售主管能看全部记录；只读用户只能查看。
已有的客户不用补历史记录。
```

同样先确认设计，再按不同角色分别检查结果。实际项目中需求较大时，按可独立使用的业务模块逐步拆分（例如在 CRM 中拆分为跟进记录、销售机会、报价和销售报表），每完成一部分就验证一次。

长期适用的约定可以让 Coding Agent 保存到项目规范，例如“以后所有日期都按公司所在的时区计算，保存到项目规范”。这些约定记录在 `.agents/rules/`，由 `AGENTS.md` 索引，供后续会话使用。

查看[CRM 示例源码](https://github.com/nocobase/docs-examples-v3/tree/8ad953049469ab6b1e703be2a1b07f80f28ed592/apps/crm)及其 [README](https://github.com/nocobase/docs-examples-v3/blob/8ad953049469ab6b1e703be2a1b07f80f28ed592/apps/crm/README.MD)。理解文件分工可查阅[项目结构](../core/developing-apps/project-structure.md)；下一步体验团队工作台，请继续阅读[安装并使用 Studio](collaborate-with-studio.md)，或查阅[学习路径](learning-path.md)。
