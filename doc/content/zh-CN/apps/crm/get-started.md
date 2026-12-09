---
title: 开始使用
description: "开始使用 NocoCRM：在线体验，在自己的电脑上用演示数据熟悉功能，或者部署到服务器正式使用。"
---

NocoCRM 有三种开始方式：

- **在线体验**：打开[在线体验](https://solutions-cn.nocobase.com/crm/)站点，自动登录演示账号，不用安装。数据都是虚构的，不能修改。
- **用演示数据熟悉功能**：在自己的电脑上运行一个带演示数据的 NocoCRM，可以随意操作，也能让 Agent 真正运行。
- **正式使用**：部署到服务器，填入你们公司的信息和客户数据，团队成员一起使用。

NocoCRM 是开源的 NocoBase 3 应用，代码在 [GitHub](https://github.com/nocobase/NocoCRM) 上。

## 用演示数据熟悉功能

### 获取代码并启动

需要 Node.js 24 或更高版本，以及 pnpm 11（运行 `corepack enable`）。数据默认存放在 SQLite 文件中，也支持 PostgreSQL 和 MySQL。你可以选用以下任意一种方式：

**交给编程 Agent**

这是最简单的方式：在准备存放 NocoCRM 的目录中打开 Claude Code、Codex、Cursor 或其他编程 Agent，告诉它：

```text
从 https://github.com/nocobase/NocoCRM 安装 NocoCRM，把默认语言设为简体中文，带上演示数据启动，按照它的 AGENTS.md 和 README 操作。
```

它会克隆代码、安装依赖、生成配置，并带上演示数据启动 NocoCRM。

**手动安装**

在终端中依次运行以下命令：

```bash
git clone https://github.com/nocobase/NocoCRM.git
cd NocoCRM
pnpm install
pnpm nocobase config init --dialect sqlite
APP_DEFAULT_LOCALE=zh-CN APP_SAMPLE_DATA=true pnpm dev
```

其中 `APP_DEFAULT_LOCALE=zh-CN` 把系统的默认语言设为简体中文，`APP_SAMPLE_DATA=true` 表示在首次启动时加入演示数据。

### 登录

启动完成后，编程 Agent 会告诉你访问地址；手动安装时，地址显示在终端中以 `Local:` 开头的那一行。地址默认是 `http://127.0.0.1:13000/main/`，如果 13000 端口已被占用，会自动换成其他端口。在浏览器中打开这个地址，用户名 `nocobase`，密码 `admin123`。

演示数据是一个虚拟的销售团队，已经设好币种、时区、业务指导和四位演示销售的账号，可以换成他们的账号登录看看；见[演示数据](demo-data.md)。演示数据不能移除，所以不要在这个系统中录入正式的数据。

### 配置 AI 模型

NocoCRM 的 AI 功能需要模型服务。新安装的系统里还没有，要先在**系统设置 › AI › 模型服务**中添加。

![模型服务页面，其中有 DeepSeek 服务](/assets/apps/crm/zh-CN/models.png)

然后打开 **AI › Agents**，在每个 Agent 页面的**设置**中选择它使用的模型；没有选择时，使用模型服务中的第一个模型。

## 正式使用

### 部署到服务器

正式使用的系统运行在服务器上，并且使用一个新的数据库，不加演示数据（不设置 `APP_SAMPLE_DATA`）。在本地配置过的内容不会随部署带过去，所以下面的配置都在服务器上的系统中完成。

像部署其他 NocoBase 应用一样部署 NocoCRM，见[选择部署方式](../../core/deployment/choose-a-deployment-method.md)。推荐[使用 PM2 部署（app-installer）](../../core/tutorials/deploy-with-app-installer.md)；放在 Nginx 或其他代理后面时，见[配置反向代理](../../core/deployment/reverse-proxy.md)。要使用 PostgreSQL 或 MySQL，在构建前配置好，见[使用 PostgreSQL 或 MySQL](#使用-postgresql-或-mysql)。也可以交给编程 Agent 完成。上线前，在应用的 `config.yml` 中，或通过对应的环境变量设置：

- **初始管理员**（`users.initialAdmin`，或 `INITIAL_ADMIN_USERNAME`、`INITIAL_ADMIN_EMAIL`、`INITIAL_ADMIN_PASSWORD`）：你首次登录使用的账号。请替换示例密码。
- **加密密钥**（`secrets.keys`，或 `SECRETS_KEYS`）：NocoCRM 用它加密存储的凭据，例如模型密钥、邮箱令牌和 WhatsApp 令牌。请在上线前设置好，并在升级时保持不变。

### 使用 PostgreSQL 或 MySQL

NocoCRM 默认把数据存在 SQLite 中，也可以运行在 PostgreSQL 和 MySQL 上（MariaDB 使用 MySQL 驱动）。在第一次启动前选定数据库：之后再换不会迁移数据，新数据库从空库开始。

1. 创建一个空数据库，以及一个可以在其中建表的账号。MySQL 使用 `utf8mb4` 字符集。
2. 在 NocoCRM 目录中为这个数据库生成配置：

   ```bash
   pnpm nocobase config init --dialect postgres   # 或 mysql
   ```

   NocoCRM 只在开发和测试时安装 PostgreSQL 和 MySQL 驱动，构建产物默认只带 SQLite；这条命令会同时把选中的驱动移入构建所带的依赖。如果 `config.yml` 已经存在，`--force` 会连同其中的加密密钥一起替换它，所以要在保存任何密钥之前做这一步。
3. 按[使用不同数据库创建应用](../../core/developing-apps/database-configuration.md#postgresql)在 `config.yml` 中填好连接，再用 `pnpm nocobase config check` 检查。在服务器上，环境变量 `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME` 和 `DB_PASSWORD` 会覆盖 `config.yml`。
4. 启动 NocoCRM，或构建并部署。第一次启动时会建好数据表。

### 登录并配置 AI 模型

用初始管理员登录，然后按[配置 AI 模型](#配置-ai-模型)添加模型服务，并为各个 Agent 选择模型。

### 描述你的业务

1. 在**系统设置 › 通用**中设置币种、业务时区和 AI 工作语言，并按需调整提醒天数；见[业务配置](settings.md#通用)。
2. 在 **AI › Agents** 页面右上角的**业务指导**中填写公司定位：你卖什么、有哪些版本和价格、目标客户是谁。没有写在这里的价格，Agent 不会报给客户；见[业务指导](agents.md#业务指导)。

### 添加成员

在**系统设置 › 用户**中新建或邀请成员，并分配**销售人员**或**销售经理**角色；见[角色与权限](roles-and-permissions.md#添加成员并分配角色)。

### 连接邮箱

每位成员在**沟通 › 邮件**中连接自己的邮箱。连接后，与客户的往来邮件会显示在相关记录上，Agent 跟进时也会读取；见[邮件](mail.md)。

### 导入数据

要迁入已有客户，[导入 CSV 文件](import-and-export.md)，包括线索、公司、联系人和商机。

成员开始创建线索、记录工作后，[线索跟进](lead-follow-up.md)和[商机跟进](opportunity-follow-up.md)的建议就会陆续出现在[收件箱](inbox.md)中。
