---
title: 开始使用
description: 安装 NocoReach，创建项目，配置 AI 模型和数据源，连接本地 Agent，并完成第一个任务。
---

如果不想安装，只想先体验一下，可以打开[在线体验](https://solutions-cn.nocobase.com/reach/)：页面会自动登录演示账号，数据都是虚构的。要自己运行 NocoReach，按下面的方式安装。NocoReach 是开源的 NocoBase 3 应用，代码在 [GitHub](https://github.com/nocobase/NocoReach) 上。

## 安装

### 用 Docker 安装

推荐用这种方式，试用和正式使用都适合。在装好 Docker 的电脑或服务器上（Linux、macOS，或 Windows 的 WSL 中），一条命令就能连同 PostgreSQL 一起运行 NocoReach：

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh -s -- --lang zh-CN
```

想先试用，改用下面这条，带上[演示数据](demo-data.md)。首次启动要生成演示数据，需要几分钟。演示数据不能移除，请不要把带演示数据的系统用于正式业务。

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh -s -- --lang zh-CN --sample-data
```

`--lang zh-CN` 把安装提示和默认语言设为简体中文。在中国大陆，再加上 `--mirror registry.cn-shanghai.aliyuncs.com`，从国内的镜像仓库拉取镜像。其他选项、让其他电脑访问、升级和卸载，见[用 Docker 部署](docker.md)。

### 从源码运行

要修改 NocoReach 的代码时，从源码运行。需要 Node.js 24 或更高版本，以及 pnpm 11（运行 `corepack enable`）；数据默认存放在 SQLite 文件中。

**交给编程 Agent**：在准备存放 NocoReach 的目录中打开 Claude Code、Codex、Cursor 或其他编程 Agent，告诉它：

```text
从 https://github.com/nocobase/NocoReach 安装 NocoReach，把默认语言设为简体中文，带上演示数据启动，按照它的 AGENTS.md 和 README 操作。
```

**手动安装**：在终端中依次运行以下命令：

```bash
git clone https://github.com/nocobase/NocoReach.git
cd NocoReach
pnpm install
pnpm nocobase config init --dialect sqlite
APP_DEFAULT_LOCALE=zh-CN APP_SAMPLE_DATA=true pnpm dev
```

其中 `APP_DEFAULT_LOCALE=zh-CN` 把默认语言设为简体中文，`APP_SAMPLE_DATA=true` 表示在首次启动时加入演示数据；不加它，就在一个新的数据库上启动，不带演示数据。

要从源码部署到服务器，或者使用 PostgreSQL、MySQL，见[从源码部署](deploy-from-source.md)。

## 登录

- **Docker**：打开安装结束时显示的地址（通常是 `http://127.0.0.1:13000/`），用它显示的账号和密码登录：账号 `admin`，密码由安装程序生成。
- **源码**：地址显示在终端中以 `Local:` 开头的那一行（通常是 `http://127.0.0.1:13000/main/`）。用户名和密码在 `config.yml` 的 `users.initialAdmin` 中，用户名默认是 `nocobase`。

如果 13000 端口已被占用，会自动换成其他端口。

## 创建项目

一个项目对应一个网站或产品，有自己的数据源、每日分析、机会和任务。

1. 点击页面顶部的项目名称，选择**添加新项目**。
2. 填写**项目名称**和**官网地址**，选择 **AI 内容语言**。每日分析、机会、任务文档和项目记忆都用这种语言写。
3. 点击**创建并去接入数据**。

![添加新项目的弹窗，填写项目名称、官网地址和 AI 内容语言](https://static-docs.nocobase.com/v3/apps/reach/zh-CN/new-project.webp)

## 配置 AI 模型

每日分析、编辑与建议和对话栏使用云端模型，按调用量付费给模型服务商。

1. 打开 **AI 团队 › Agent**，点击**接入模型服务**。
2. 选择服务商，粘贴 API Key，测试通过后保存。

保存后，三项工作立即可用。要为其中一项单独换模型，点击它右侧的**设置**，见 [Agent 管理](agents.md#模型服务)。

## 接入第一个数据源

打开**设置 › 数据接入**。有三种开始的方式：

- **从官网找可接入的数据**：填写官网地址，点击**发现数据**。NocoReach 读取首页和链接，列出找到的文档站、GitHub 仓库和社区论坛，由你确认后接入。
- **交给电脑上的 Agent**：点击**复制指引给 Agent**，把内容粘贴给电脑上的 Claude Code 或 Codex。它会列出接入计划，你确认后一次接好；授权和 token 仍由你在浏览器中填写。
- **逐个接入**：在页面上选择数据源，点击**接入**。

建议先接入**网站内容**和 [Google](google.md)：前者只需要网址，后者提供访问和搜索数据，是大部分分析的基础。其他数据源见[数据接入概览](connections.md)。

数据同步完成后，在**洞察**中点击**更新分析**，得到第一次分析结果。之后每天 09:00 自动分析。

## 连接本地 Agent

写文章、修改网站这类任务，由你电脑或服务器上的 Claude Code 或 Codex 执行，使用那台电脑上登录的账号。

1. 在一台保持开机、联网的电脑上装好 Claude Code 或 Codex，并登录。
2. 打开 **AI 团队 › Agent**，点击**添加运行环境**，把显示的命令复制到那台电脑上运行。
3. 运行环境上线后，启用本地 Agent，并设为项目默认。

要让 Agent 修改网站，还需要在**数据接入**中接入**网站源码（Git 仓库）**；要把文章发布到 CMS，接入**博客 CMS**。见[发布目标](publishing-targets.md)。

## 完成第一个任务

1. 打开**机会**，选择一条，阅读增长空间和依据。
2. 点击**交给 Agent**。NocoReach 建好任务并打开任务页，任务说明和依据已经写好。
3. 核对任务说明、做法和要修改的页面，点击**确定开始执行**。
4. Agent 完成后，任务变为**待确认**，你会收到通知。检查结果，直接修改、提修改意见，或者通过。
5. 通过后，改动合并上线，或者文章存入 CMS 草稿。上线后第 7 天和第 28 天，NocoReach 自动对比前后数据，见[成果](results.md)。
