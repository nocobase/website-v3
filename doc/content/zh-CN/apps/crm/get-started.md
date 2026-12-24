---
title: 开始使用
description: "开始使用 NocoCRM：在线体验，用 Docker 或从源码安装，然后为团队做好准备。"
---

如果不想安装，只想先体验一下，可以打开[在线体验](https://solutions-cn.nocobase.com/crm/)：页面会自动登录演示账号，数据都是虚构的，只能查看。要自己运行 NocoCRM，按下面的方式安装。NocoCRM 是开源的 NocoBase 3 应用，代码在 [GitHub](https://github.com/nocobase/NocoCRM) 上。

## 安装

### 用 Docker 安装

推荐用这种方式，试用和正式使用都适合。在装好 Docker 的电脑或服务器上（Linux、macOS，或 Windows 的 WSL 中），一条命令就能连同 PostgreSQL 一起运行 NocoCRM：

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoCRM/main/scripts/get-nococrm/install.sh | sh -s -- --lang zh-CN
```

想先试用，改用下面这条，带上演示数据：一个虚拟的销售团队，有客户、商机、任务和审批，见[演示数据](demo-data.md)。演示数据不能移除，请不要把带演示数据的系统用于正式业务。

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoCRM/main/scripts/get-nococrm/install.sh | sh -s -- --lang zh-CN --sample-data
```

`--lang zh-CN` 把安装提示和默认语言设为简体中文。在中国大陆，再加上 `--mirror registry.cn-shanghai.aliyuncs.com`，从国内的镜像仓库拉取镜像。其他选项、让其他电脑访问、升级和卸载，见[用 Docker 部署](docker.md)。

### 从源码运行

要修改 NocoCRM 的代码时，从源码运行。需要 Node.js 24 或更高版本，以及 pnpm 11（运行 `corepack enable`）；数据默认存放在 SQLite 文件中。

**交给编程 Agent**：在准备存放 NocoCRM 的目录中打开 Claude Code、Codex、Cursor 或其他编程 Agent，告诉它：

```text
从 https://github.com/nocobase/NocoCRM 安装 NocoCRM，把默认语言设为简体中文，带上演示数据启动，按照它的 AGENTS.md 和 README 操作。
```

它会克隆代码、安装依赖、生成配置，并带上演示数据启动 NocoCRM。

**手动安装**：在终端中依次运行以下命令：

```bash
git clone https://github.com/nocobase/NocoCRM.git
cd NocoCRM
pnpm install
pnpm nocobase config init --dialect sqlite
APP_DEFAULT_LOCALE=zh-CN APP_SAMPLE_DATA=true pnpm dev
```

其中 `APP_DEFAULT_LOCALE=zh-CN` 把默认语言设为简体中文，`APP_SAMPLE_DATA=true` 表示在首次启动时加入演示数据；不加它，就在一个新的数据库上启动，不带演示数据。

要从源码部署到服务器，或者使用 PostgreSQL、MySQL，见[从源码部署](deploy-from-source.md)。

## 登录

- **Docker**：打开安装结束时显示的地址（通常是 `http://127.0.0.1:13000/`），用它显示的账号和密码登录：账号 `admin`，密码由安装程序生成。
- **源码**：编程 Agent 会告诉你访问地址；手动安装时，地址显示在终端中以 `Local:` 开头的那一行（通常是 `http://127.0.0.1:13000/main/`）。用户名 `nocobase`，密码 `admin123`。

如果 13000 端口已被占用，会自动换成其他端口。带演示数据时，还可以用四位演示销售的账号登录，见[演示数据](demo-data.md)。

## 配置 AI 模型

NocoCRM 的 AI 功能需要模型服务。新安装的系统里还没有，要先在**系统设置 › AI › 模型服务**中添加。

![模型服务页面，其中有 DeepSeek 服务](https://static-docs.nocobase.com/v3/apps/crm/zh-CN/models.webp)

然后打开 **AI › Agents**：

- 在**销售专家**的**设置**中选择**可用模型**，至少选一个，否则无法开始对话；
- 后台 Agent 没有选择模型时，使用模型服务中的第一个模型。要换用其他模型，在各 Agent 页面的**设置**中选择。

## 正式使用前的准备

正式使用的系统运行在服务器上，并且使用一个新的数据库，不加演示数据。在自己电脑上配置过的内容不会带过去，所以下面这些都在服务器上的系统中完成。

### 描述你的业务

1. 在**系统设置 › 业务设置**中设置币种、业务时区和 AI 工作语言，并按需调整提醒和停滞的天数；见[业务设置](settings.md)。
2. 在**系统设置 › AI › 业务指导**中填写公司定位：你卖什么、有哪些版本和价格、目标客户是谁。没有写在这里的价格，Agent 不会报给客户；见[业务指导](agents.md#业务指导)。
3. 需要记录 NocoCRM 没有的客户信息时，添加[自定义字段](custom-fields.md)。

### 添加成员

在**系统设置 › 用户**中新建或邀请成员，并分配**销售人员**或**销售经理**角色。商机的审批由销售经理处理，至少要有一位；见[角色与权限](roles-and-permissions.md#添加成员并分配角色)。

### 连接邮箱

每位成员在**沟通 › 邮箱**中连接自己的邮箱。连接后，与客户的往来邮件会显示在相关记录上，Agent 跟进时也会读取；见[邮件](mail.md)。

### 导入数据

要迁入已有客户，[导入 CSV 文件](import-and-export.md)，包括线索、公司、联系人和商机。

成员开始创建线索、记录工作后，[线索跟进](lead-follow-up.md)和[商机跟进](opportunity-follow-up.md)的建议就会陆续出现在[待决定](inbox.md)中。
