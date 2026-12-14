---
title: 开始使用
description: "开始使用 NocoSupport：在线体验，在自己的电脑上用演示数据熟悉功能，或者部署到服务器正式使用。"
---

NocoSupport 有三种开始方式：

- **在线体验**：打开[在线体验](https://solutions-cn.nocobase.com/support/)站点，自动登录演示账号，不用安装。数据都是虚构的，不能修改。
- **用演示数据熟悉功能**：在自己的电脑上带演示数据运行 NocoSupport，可以随意操作，也能让 Agent 真正运行。
- **正式使用**：部署到服务器，接入你们的邮箱和聊天渠道，支持团队一起使用。

NocoSupport 是开源的 NocoBase 3 应用，代码在 [GitHub](https://github.com/nocobase/NocoSupport) 上。

## 用演示数据熟悉功能

### 获取代码并启动

需要 Node.js 24 或更高版本，以及 pnpm 11（运行 `corepack enable`）。数据默认存放在 SQLite 文件中，也支持 PostgreSQL 和 MySQL。你可以选用以下任意一种方式：

**交给编程 Agent**

这是最简单的方式：在准备存放 NocoSupport 的目录中打开 Claude Code、Codex、Cursor 或其他编程 Agent，告诉它：

```text
从 https://github.com/nocobase/NocoSupport 安装 NocoSupport，把默认语言设为简体中文，带上演示数据启动，按照它的 AGENTS.md 和 README 操作。
```

它会克隆代码、安装依赖、生成配置，并带上演示数据启动 NocoSupport。

**手动安装**

在终端中依次运行以下命令：

```bash
git clone https://github.com/nocobase/NocoSupport.git
cd NocoSupport
pnpm install
pnpm nocobase config init --dialect sqlite
pnpm nocobase config set i18n.defaultLocale=zh-CN
APP_SAMPLE_DATA=true pnpm dev
```

`i18n.defaultLocale=zh-CN` 把系统的默认语言设为简体中文，演示数据也用简体中文写入；它只在第一次启动建库时生效，所以要在第一次运行 `pnpm dev` 之前设置。不设置时默认语言是英文，演示数据也是英文。`APP_SAMPLE_DATA=true` 表示在首次启动时加入演示数据。

### 登录

启动完成后，编程 Agent 会告诉你访问地址；手动安装时，地址显示在终端中以 `Local:` 开头的那一行，通常是 `http://127.0.0.1:13000/main/`。在浏览器中打开这个地址，用户名 `nocobase`，密码 `admin123`。

演示数据是一家虚构软件厂商的支持团队：15 家客户公司和它们的联系人、服务，来自各个渠道的近百张工单，任务、审批和知识库文章，以及连接各聊天平台的演示连接，不连接真实平台也能试用这些渠道。其中还有支持团队的演示账号和客户的门户账号，可以换成他们的账号登录，体验不同角色看到的系统；见[演示数据](demo-data.md)。演示数据不能移除，所以不要在这个系统中录入正式的数据。

### 配置 AI 模型

Agent 需要模型服务，其他功能不需要。

1. 在 **系统设置 › AI › 模型**中添加一个模型服务并填入密钥，比如 DeepSeek、OpenAI、Claude、Gemini 或通义千问。
2. 在侧栏打开 **Agent**，选择模型并保存。

Agent 默认是开启的，选好模型后就开始工作，工单内容会发给所选模型的服务商。各项能力的说明见 [Agent 页面](agents.md)。

## 正式使用

### 部署到服务器

正式使用的系统运行在服务器上，并且使用一个新的数据库，不加演示数据（不设置 `APP_SAMPLE_DATA`）。在本地配置过的内容不会随部署带过去，所以下面的配置都在服务器上的系统中完成。

像部署其他 NocoBase 应用一样部署 NocoSupport，见[选择部署方式](../../core/deployment/choose-a-deployment-method.md)。推荐[使用 PM2 部署（app-installer）](../../core/tutorials/deploy-with-app-installer.md)；放在 Nginx 或其他代理后面时，见[配置反向代理](../../core/deployment/reverse-proxy.md)。要使用 PostgreSQL 或 MySQL，在构建前配置好，见[使用 PostgreSQL 或 MySQL](#使用-postgresql-或-mysql)。也可以交给编程 Agent 完成。第一次启动前，在应用的 `config.yml` 中，或通过对应的环境变量设置：

- **默认语言**（`i18n.defaultLocale`，或 `APP_DEFAULT_LOCALE`）：设为 `zh-CN`，新成员第一次看到的界面就是简体中文。
- **初始管理员**（`users.initialAdmin`，或 `INITIAL_ADMIN_USERNAME`、`INITIAL_ADMIN_EMAIL`、`INITIAL_ADMIN_PASSWORD`）：你首次登录使用的账号。请替换示例密码。
- **加密密钥**（`secrets.keys`，或 `SECRETS_KEYS`）：NocoSupport 用它加密保存的模型密钥、邮箱密码和各平台连接的凭据。请在上线前设置好并妥善备份，升级时保持不变；丢失后，这些凭据需要重新填写。
- **访问地址**（`app.publicOrigin`，或 `APP_PUBLIC_ORIGIN`）：系统对外的地址，不含路径。不设置时，浏览器中的保存操作会被拒绝；回复中指向帮助中心文章的链接和各平台的回调地址也依赖它。

客户工单中心忘记密码、通知邮件等功能需要能发信的邮件服务，在 `config.yml` 的 `mail.providers` 中配置。

### 使用 PostgreSQL 或 MySQL

NocoSupport 默认把数据存在 SQLite 中，也可以运行在 PostgreSQL 和 MySQL 上（MariaDB 使用 MySQL 驱动）。在第一次启动前选定数据库：之后再换不会迁移数据，新数据库从空库开始。

1. 创建一个空数据库，以及一个可以在其中建表的账号。MySQL 使用 `utf8mb4` 字符集。
2. 在 NocoSupport 目录中为这个数据库生成配置：

   ```bash
   pnpm nocobase config init --dialect postgres   # 或 mysql
   ```

   如果 `config.yml` 已经存在，`--force` 会连同其中的加密密钥一起替换它，所以要在保存任何密钥之前做这一步。
3. 按[使用不同数据库创建应用](../../core/developing-apps/database-configuration.md#postgresql)在 `config.yml` 中填好连接，再用 `pnpm nocobase config check` 检查。在服务器上，环境变量 `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME` 和 `DB_PASSWORD` 会覆盖 `config.yml`。
4. 启动 NocoSupport，或构建并部署。第一次启动时会建好数据表。

### 登录并配置 AI 模型

用初始管理员登录，然后按[配置 AI 模型](#配置-ai-模型)添加模型服务，并在 Agent 页面选择模型。

### 设置服务和规则

1. 在 **系统设置 › 业务配置 › 服务目录**中按你们卖的服务设置工作时间和各优先级的时限，并指定一个默认服务；见[服务与 SLA](services-and-sla.md)。
2. 在**标签**中建好常用标签，在**分配规则**中设置新工单分给谁；见[业务配置](settings.md)。
3. 在**系统设置 › 流程与自动化 › 工作流管理**中按需调整重新打开的期限、等客户超时的提醒和自动关闭，以及审批人；见[工作流](workflows.md)。
4. 在侧栏 **Agent** 中写下**业务背景**：公司、产品与版本、服务政策等，Agent 为团队工作时会参考它；见 [Agent 页面](agents.md#基础)。

### 添加成员

NocoSupport 没有自助注册。在**系统设置 › 用户管理**中为支持团队新建账号或发送邀请，并分配**客服**或**主管**角色；见[角色与权限](roles-and-permissions.md)。

### 录入客户

在侧栏**客户**中新建公司和联系人，并在公司的**服务**标签中记下它购买的服务和生效期；见[公司与联系人](customers.md)。要让客户在网上提交和跟进工单，在联系人上打开**登录工单中心**；见[客户工单中心](customer-portal.md)。

### 接入渠道

在**系统设置 › 业务配置 › 连接**中接入客服邮箱、网页表单、各聊天平台和 API；见[渠道与群绑定](channels.md)。聊天平台的群或会话要绑定到公司，之后群里的消息才会成为这家公司的工单。

### 准备知识库

在侧栏**知识库**中编写帮助文章，或者在**外部文档**中读入你们已有的产品文档；见[知识库](knowledge.md)。Agent 起草回复和自动回复都依赖这些内容。
