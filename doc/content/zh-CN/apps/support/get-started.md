---
title: 开始使用
description: "开始使用 NocoSupport：在线体验，用 Docker 或从源码安装，然后为支持团队做好准备。"
---

不想安装，只想先看看，可以打开[在线体验](https://solutions-cn.nocobase.com/support/)：自动登录演示账号，数据都是虚构的，不能修改。要自己运行 NocoSupport，按下面的方式安装。NocoSupport 是开源的 NocoBase 3 应用，代码在 [GitHub](https://github.com/nocobase/NocoSupport) 上。

## 安装

### 用 Docker 安装

推荐用这种方式，试用和正式使用都适合。在装好 Docker 的电脑或服务器上（Linux、macOS，或 Windows 的 WSL 中），一条命令就能连同 PostgreSQL 一起运行 NocoSupport：

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh -s -- --lang zh-CN
```

想先试用，改用下面这条，带上演示数据：一家虚构软件厂商的支持团队，有客户、来自各个渠道的工单、任务、审批和知识库文章，见[演示数据](demo-data.md)。演示数据不能移除，所以不要用这个系统做正式的工作。

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh -s -- --lang zh-CN --sample-data
```

`--lang zh-CN` 把安装提示和默认语言设为简体中文，演示数据也用简体中文写入。在中国大陆，再加上 `--mirror registry.cn-shanghai.aliyuncs.com`，从国内的镜像仓库拉取镜像。其他选项、让其他电脑访问、升级和卸载，见[用 Docker 部署](docker.md)。

### 从源码运行

要修改 NocoSupport 的代码时，从源码运行。需要 Node.js 24 或更高版本，以及 pnpm 11（运行 `corepack enable`）；数据默认存放在 SQLite 文件中。

**交给编程 Agent**：在准备存放 NocoSupport 的目录中打开 Claude Code、Codex、Cursor 或其他编程 Agent，告诉它：

```text
从 https://github.com/nocobase/NocoSupport 安装 NocoSupport，把默认语言设为简体中文，带上演示数据启动，按照它的 AGENTS.md 和 README 操作。
```

它会克隆代码、安装依赖、生成配置，并带上演示数据启动 NocoSupport。

**手动安装**：在终端中依次运行以下命令：

```bash
git clone https://github.com/nocobase/NocoSupport.git
cd NocoSupport
pnpm install
pnpm nocobase config init --dialect sqlite
pnpm nocobase config set i18n.defaultLocale=zh-CN
APP_SAMPLE_DATA=true pnpm dev
```

`i18n.defaultLocale=zh-CN` 把系统的默认语言设为简体中文，演示数据也用简体中文写入；它只在第一次启动建库时生效，所以要在第一次运行 `pnpm dev` 之前设置。`APP_SAMPLE_DATA=true` 表示在首次启动时加入演示数据；不加它，就在一个新的数据库上启动，不带演示数据。

要从源码部署到服务器，或者使用 PostgreSQL、MySQL，见[从源码部署](deploy-from-source.md)。

## 登录

- **Docker**：打开安装结束时显示的地址（通常是 `http://127.0.0.1:13000/`），用它显示的账号和密码登录：账号 `admin`，密码由安装程序生成。
- **源码**：编程 Agent 会告诉你访问地址；手动安装时，地址显示在终端中以 `Local:` 开头的那一行（通常是 `http://127.0.0.1:13000/main/`）。用户名 `nocobase`，密码 `admin123`。

如果 13000 端口已被占用，会自动换成其他端口。带演示数据时，还可以用支持团队的演示账号登录，或用客户的账号打开客户工单中心，见[演示数据](demo-data.md)。

## 配置 AI 模型

Agent 需要模型服务，其他功能不需要。

1. 在 **系统设置 › AI › 模型**中添加一个模型服务并填入密钥，比如 DeepSeek、OpenAI、Claude、Gemini 或通义千问。
2. 在侧栏打开 **Agent**，选择模型并保存。

Agent 默认是开启的，选好模型后就开始工作，工单内容会发给所选模型的服务商。各项能力的说明见 [Agent 页面](agents.md)。

## 正式使用前的准备

正式使用的系统运行在服务器上，并且使用一个新的数据库，不加演示数据。在自己电脑上配置过的内容不会带过去，所以下面这些都在服务器上的系统中完成，先在那里[配置 AI 模型](#配置-ai-模型)。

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
