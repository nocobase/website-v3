---
title: 开始使用
description: "开始使用 NocoITAM：在线体验，用 Docker 或从源码安装，然后为 IT 团队做好准备。"
---

不想安装，只想先看看，可以打开[在线体验](https://solutions-cn.nocobase.com/itam/)：自动登录演示账号，数据都是虚构的，不能修改。要自己运行 NocoITAM，按下面的方式安装。NocoITAM 是开源的 NocoBase 3 应用，代码在 [GitHub](https://github.com/nocobase/NocoITAM) 上。

## 安装

### 用 Docker 安装

推荐用这种方式，试用和正式使用都适合。在装好 Docker 的电脑或服务器上（Linux、macOS，或 Windows 的 WSL 中），一条命令就能连同 PostgreSQL 一起运行 NocoITAM：

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh -s -- --lang zh-CN
```

想先试用，改用下面这条，带上演示数据：一家约四十人的虚构公司，有设备、库存、授权、采购单、维修、盘点和报废，以及演示用的 Intune 和 Jamf 平台，见[演示数据](demo-data.md)。演示数据不能移除，所以不要用这个系统做正式的工作。

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh -s -- --lang zh-CN --sample-data
```

`--lang zh-CN` 把安装提示和默认语言设为简体中文，初始的分类、位置、部门和业务指导用中文写入，币种和时区为人民币和上海。在中国大陆，再加上 `--mirror registry.cn-shanghai.aliyuncs.com`，从国内的镜像仓库拉取镜像。其他选项、让其他电脑访问、升级和卸载，见[用 Docker 部署](docker.md)。

### 从源码运行

要修改 NocoITAM 的代码时，从源码运行。需要 Node.js 24 或更高版本，以及 pnpm 11（运行 `corepack enable`）；数据默认存放在 SQLite 文件中。

**交给编程 Agent**：在准备存放 NocoITAM 的目录中打开 Claude Code、Codex、Cursor 或其他编程 Agent，告诉它：

```text
从 https://github.com/nocobase/NocoITAM 安装 NocoITAM，把默认语言设为简体中文，带上演示数据启动，按照它的 AGENTS.md 和 README 操作。
```

它会克隆代码、安装依赖、生成配置，并带上演示数据启动 NocoITAM。

**手动安装**：在终端中依次运行以下命令：

```bash
git clone https://github.com/nocobase/NocoITAM.git
cd NocoITAM
pnpm install
pnpm nocobase config init --dialect sqlite
pnpm nocobase config set i18n.defaultLocale=zh-CN
APP_SAMPLE_DATA=true pnpm dev
```

`i18n.defaultLocale=zh-CN` 把默认语言设为简体中文：初始的分类、位置、部门、业务指导和演示数据用中文写入，币种和时区为人民币和上海。它只在第一次启动建库时生效。`APP_SAMPLE_DATA=true` 表示在首次启动时加入演示数据；不加它，就在一个新的数据库上启动，不带演示数据。

要从源码部署到服务器，或者使用 PostgreSQL、MySQL，见[从源码部署](deploy-from-source.md)。

## 登录

- **Docker**：打开安装结束时显示的地址（通常是 `http://127.0.0.1:13000/`），用它显示的账号和密码登录：账号 `admin`，密码由安装程序生成。
- **源码**：编程 Agent 会告诉你访问地址；手动安装时，地址显示在终端中以 `Local:` 开头的那一行（通常是 `http://127.0.0.1:13000/main/`）。用户名 `nocobase`，密码 `admin123`。

如果 13000 端口已被占用，会自动换成其他端口。带演示数据时，还可以用 IT 团队的演示账号登录，体验不同角色看到的系统，见[演示数据](demo-data.md)。

## 配置 AI 模型

资产管家和后台 Agent 需要模型服务，其他功能不需要。新安装的系统里还没有，要先在 **系统设置 › AI › 模型服务**中添加一个模型服务并填入密钥，比如 DeepSeek、OpenAI、Claude、Gemini 或通义千问。

资产管家、后台 Agent 和各处 AI 辅助使用系统的默认对话模型，除非你在 **Agent 团队 › Agents** 中某一项的页面上为它另选模型。联网搜索需要支持联网的模型，例如使用官方地址的 DeepSeek、OpenAI、Claude、Gemini 或通义千问；见[模型、技能和指令](agents.md#模型技能和指令)。

## 正式使用前的准备

正式使用的系统运行在服务器上，并且使用一个新的数据库，不加演示数据。在自己电脑上配置过的内容不会带过去，所以下面这些都在服务器上的系统中完成。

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
