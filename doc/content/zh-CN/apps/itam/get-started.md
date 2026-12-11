---
title: 开始使用
description: "开始使用 NocoITAM：在线体验，在自己的电脑上用演示数据熟悉功能，或者部署到服务器正式使用。"
---

NocoITAM 有三种开始方式：

- **在线体验**：打开[在线体验](https://solutions-cn.nocobase.com/itam/)站点，自动登录演示账号，不用安装。数据都是虚构的，不能修改。
- **用演示数据熟悉功能**：在自己的电脑上带演示数据运行 NocoITAM，可以随意操作，也能让 Agent 真正运行。
- **正式使用**：部署到服务器，录入你们公司的资产，IT 团队一起使用。

NocoITAM 是开源的 NocoBase 3 应用，代码在 [GitHub](https://github.com/nocobase/NocoITAM) 上。

## 用演示数据熟悉功能

### 获取代码并启动

需要 Node.js 24 或更高版本，以及 pnpm 11（运行 `corepack enable`）。数据默认存放在 SQLite 文件中，也支持 PostgreSQL 和 MySQL。你可以选用以下任意一种方式：

**交给编程 Agent**

这是最简单的方式：在准备存放 NocoITAM 的目录中打开 Claude Code、Codex、Cursor 或其他编程 Agent，告诉它：

```text
从 https://github.com/nocobase/NocoITAM 安装 NocoITAM，把默认语言设为简体中文，带上演示数据启动，按照它的 AGENTS.md 和 README 操作。
```

它会克隆代码、安装依赖、生成配置，并带上演示数据启动 NocoITAM。

**手动安装**

在终端中依次运行以下命令：

```bash
git clone https://github.com/nocobase/NocoITAM.git
cd NocoITAM
pnpm install
pnpm nocobase config init --dialect sqlite
pnpm nocobase config set i18n.defaultLocale=zh-CN
APP_SAMPLE_DATA=true pnpm dev
```

`i18n.defaultLocale=zh-CN` 把系统的默认语言设为简体中文：初始的分类、位置、部门、业务指导和演示数据用中文写入，币种和时区为人民币和上海。它只在第一次启动建库时生效，所以要在第一次运行 `pnpm dev` 之前设置。`APP_SAMPLE_DATA=true` 表示在首次启动时加入演示数据。

### 登录

启动完成后，编程 Agent 会告诉你访问地址；手动安装时，地址显示在终端中以 `Local:` 开头的那一行，通常是 `http://127.0.0.1:13000/main/`。在浏览器中打开这个地址，用户名 `nocobase`，密码 `admin123`。

演示数据是一家约四十人的虚构公司，带有设备、库存、授权、各个阶段的采购单、维修、盘点和报废，一位离职人员和两位新人，以及演示用的 Intune 和 Jamf 平台，不用连接真实平台就能试用 MDM 功能。其中还有 IT 团队的演示账号，可以换成他们的账号登录，体验不同角色看到的系统；见[演示数据](demo-data.md)。演示数据不能移除，所以不要在这个系统中录入正式的数据。

### 配置 AI 模型

资产管家和后台 Agent 需要模型服务，其他功能不需要。新安装的系统里还没有，要先在 **系统设置 › AI › 模型服务**中添加一个模型服务并填入密钥，比如 DeepSeek、OpenAI、Claude、Gemini 或通义千问。

资产管家、后台 Agent 和各处 AI 辅助使用系统的默认对话模型，除非你在 **Agent 团队 › Agents** 中某一项的页面上为它另选模型。联网搜索需要支持联网的模型，例如使用官方地址的 DeepSeek、OpenAI、Claude、Gemini 或通义千问；见[模型、技能和指令](agents.md#模型技能和指令)。

## 正式使用

### 部署到服务器

正式使用的系统运行在服务器上，并且使用一个新的数据库，不加演示数据（不设置 `APP_SAMPLE_DATA`）。在本地配置过的内容不会随部署带过去，所以下面的配置都在服务器上的系统中完成。

像部署其他 NocoBase 应用一样部署 NocoITAM，见[选择部署方式](../../core/deployment/choose-a-deployment-method.md)。推荐[使用 PM2 部署（app-installer）](../../core/tutorials/deploy-with-app-installer.md)；放在 Nginx 或其他代理后面时，见[配置反向代理](../../core/deployment/reverse-proxy.md)。要使用 PostgreSQL 或 MySQL，在构建前配置好，见[使用 PostgreSQL 或 MySQL](#使用-postgresql-或-mysql)。也可以交给编程 Agent 完成。第一次启动前，在应用的 `config.yml` 中，或通过对应的环境变量设置：

- **默认语言**（`i18n.defaultLocale`，或 `APP_DEFAULT_LOCALE`）：设为 `zh-CN`，初始数据才会用中文写入。
- **初始管理员**（`users.initialAdmin`，或 `INITIAL_ADMIN_USERNAME`、`INITIAL_ADMIN_EMAIL`、`INITIAL_ADMIN_PASSWORD`）：你首次登录使用的账号。请替换示例密码。
- **加密密钥**（`secrets.keys`，或 `SECRETS_KEYS`）：NocoITAM 用它加密存储的模型密钥和 MDM 凭据。请在上线前设置好并妥善备份，升级时保持不变；丢失后，这些凭据需要重新填写。
- **访问地址**（`app.publicOrigin`，或 `APP_PUBLIC_ORIGIN`）：系统对外的地址，不含路径。不设置时，浏览器中的保存操作会被拒绝。

### 使用 PostgreSQL 或 MySQL

NocoITAM 默认把数据存在 SQLite 中，也可以运行在 PostgreSQL 和 MySQL 上（MariaDB 使用 MySQL 驱动）。在第一次启动前选定数据库：之后再换不会迁移数据，新数据库从空库开始。

1. 创建一个空数据库，以及一个可以在其中建表的账号。MySQL 使用 `utf8mb4` 字符集。
2. 在 NocoITAM 目录中为这个数据库生成配置：

   ```bash
   pnpm nocobase config init --dialect postgres   # 或 mysql
   ```

   NocoITAM 只在开发和测试时安装 PostgreSQL 和 MySQL 驱动，构建产物默认只带 SQLite；这条命令会同时把选中的驱动移入构建所带的依赖。如果 `config.yml` 已经存在，`--force` 会连同其中的加密密钥一起替换它，所以要在保存任何密钥之前做这一步。
3. 按[使用不同数据库创建应用](../../core/developing-apps/database-configuration.md#postgresql)在 `config.yml` 中填好连接，再用 `pnpm nocobase config check` 检查。在服务器上，环境变量 `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME` 和 `DB_PASSWORD` 会覆盖 `config.yml`。
4. 启动 NocoITAM，或构建并部署。第一次启动时会建好数据表。

### 登录并配置 AI 模型

用初始管理员登录，然后按[配置 AI 模型](#配置-ai-模型)添加模型服务。

### 描述你的业务

1. 在**系统设置 › 资产管理设置 › 通用**中设置币种、时区和 AI 工作语言，按需调整编号规则和提醒阈值；在同一设置的**流程**中设置谁可以审批采购单和报废单，默认是 IT 资产经理。见[业务配置](settings.md)。
2. 在 **Agent 团队 › Agents** 中点击**业务指导**，写下公司的规则：公司规模和办公地点、各岗位的标准配置、更换周期、预算、什么情况需要审批。资产管家和每个 Agent 都按它工作；见[业务指导](agents.md#业务指导)。
3. 在**主数据**中补齐分类、型号、供应商、位置和部门，并为部门和职位设置入职配置；见[主数据](master-data.md)和[人员与入离职](people.md#入职配置与新人准备)。

### 添加成员

NocoITAM 没有自助注册。在**系统设置 › 用户管理**中为 IT 团队新建账号或发送邀请，并分配 **IT 资产经理**或 **IT 支持**角色；见[角色与权限](roles-and-permissions.md)。员工不需要账号，他们作为人员记录在**主数据 › 人员**中。

### 连接设备管理平台

如果你们用 Microsoft Intune 或 Jamf Pro 管理电脑和手机，在**系统设置 › 资产管理设置 › MDM**中连接。连接后，系统每晚同步一次设备清单，按序列号与台账匹配，不一致的设备出现在 **MDM 核对**中；见[连接 Intune 与 Jamf](device-sync.md)。

### 导入数据

要迁入已有台账，在各列表中[导入 CSV 文件](import-and-export.md)。关联的记录按名称填写，所以先导入主数据，比如位置、部门、人员和型号，再导入设备、库存和授权。

入职日期早于录入日期 30 天以上的人员会作为已入职员工录入，不会进入入职准备。资产录入后，到期、超量、低库存等风险就会出现在[待办](workbench-and-reports.md)的**需要关注**中。
