---
title: 本机快速体验
metaDescription: 在自己电脑上用 Coding Agent 或一条命令安装并启动 NocoBase Studio 社区版试用环境，完成登录并直接体验第一个任务。
---

下面在自己电脑上用几分钟启动一个 NocoBase Studio 社区版试用环境，无需准备服务器或配置域名。正式部署到自有服务器，请查看[生产环境部署](install.md)。

## 安装并启动

开始前确认本机已启动 Docker（含 Compose v2），安装好 Node.js 24+、Git 与 curl，且至少登录了一个 Coding Agent（Claude Code、Codex、OpenCode 或 Pi；Windows 请在 WSL 中执行），然后任选一种方式安装并启动。

### 用 Coding Agent 自动安装（推荐）

打开你电脑上的 Coding Agent，直接发送下面这段提示词，让它替你检查本机依赖、运行安装脚本并验证服务已启动：

```prompt
请阅读 https://docs.nocobase.com/zh-CN/studio/setup/quick-try/ ，检查我本机的 Docker、Node.js 24、Git 和已登录的 Coding Agent，帮我执行中文版一键安装并确认 Studio 正常启动，完成后告诉我登录地址、管理员邮箱和初始密码。
```

### 用命令行安装

也可以直接在终端运行一键安装脚本：

```bash
curl -fsSL https://get.nocobase.com/studio | sh -s -- --lang zh-CN --mirror registry.cn-shanghai.aliyuncs.com --npm-registry https://registry.npmmirror.com/
```

<span id="安装选项"></span>

常用安装选项：

| 选项 | 作用 |
| --- | --- |
| `--lang <语言>` | 设置安装程序与 Studio 默认语言：`en-US`（默认）、`zh-CN`、`zh-TW`、`ja-JP`、`ko-KR`、`es-ES`、`fr-FR`、`de-DE`、`pt-BR`、`ru-RU`、`id-ID`、`vi-VN` |
| `--mirror <镜像仓库>` | 指定镜像加速仓库（替代 Docker Hub），中国大陆可用 `registry.cn-shanghai.aliyuncs.com` |
| `--npm-registry <地址>` | 指定初始化首个项目使用的 npm 源，例如 `https://registry.npmmirror.com/` |
| `--dry-run` | 仅预览将要执行的动作，不实际修改系统 |
| `--uninstall` | 卸载容器、执行机与 `nb-studio`，保留 `~/.nocobase-studio/` 中的数据 |
| `--purge` | 配合 `--uninstall` 使用，彻底删除 `~/.nocobase-studio/` 目录 |

## 登录并开始体验

安装脚本首次运行会随机生成管理员密码，请先保存终端（或 Coding Agent）输出的访问地址、管理员邮箱和初始密码。

1. 在浏览器打开输出的地址（默认 `http://localhost:13000/main/`，**注意保留末尾的 `/main/`**）。
2. 输入管理员邮箱和初始密码登录 Studio。

![使用初始管理员账号登录 Studio](https://static-docs.nocobase.com/studio-zh-login-20261111-normal-2x.webp)

3. 登录后进入初始会话，看到 Agent 为 **My first project** 整理好的计划以及带「开始」按钮的建议任务卡片，即表示本机环境已准备就绪。
4. 直接点击「开始」，体验由调度 Agent 安排开发、检查、独立评审并交付验收的完整流程。

> [!TIP] 登录后建议修改初始密码
> 可点击右上角头像进入「个人设置 › 账号与安全」修改密码。修改 Studio 密码不会同步修改本地 Gitea 的登录密码。

## 安装完成后本机包含什么

一键脚本已经在 `~/.nocobase-studio/` 中自动准备好一整套开箱即用的本地试用环境：

- **Studio 服务与数据库**：通过 Docker Compose 运行 Studio 社区版与 PostgreSQL；
- **本地 Git 服务（Gitea）**：托管试用项目的代码仓库，默认使用与 Studio 相同的初始管理员邮箱和密码；
- **本机运行环境**：将当前电脑接入为个人[运行环境](../configure/runtimes.md)，自动安装执行机 `nocobase-runner` 与命令行工具 `nb-studio`（本机体验建议将并发上限控制在 **2** 以内，避免同时跑太多任务占满本机内存，详情参考[硬件与容量规划](hardware.md)）；
- **示例项目与初始会话**：预置包含 NocoBase 应用的 **My first project**，以及一条附带建议任务的初始会话，打开即可上手。

## 修改配置与升级卸载

| `~/.nocobase-studio/` 中的文件 | 说明 | 修改后生效命令 |
| --- | --- | --- |
| `config/config.yml` | Studio 核心配置（数据库、邮件、文件存储等） | `docker compose -f ~/.nocobase-studio/compose.yml restart studio` |
| `.env` | 镜像地址、端口、默认语言、初始管理员、`SECRETS_KEYS` 与 `POSTGRES_PASSWORD` | `docker compose -f ~/.nocobase-studio/compose.yml up -d` |

再次运行安装脚本不会覆盖已有修改；`.env` 中的同名变量优先级高于 `config.yml`。请妥善保存 `SECRETS_KEYS`，丢失后已加密凭据无法解密。

<span id="升级停止和卸载"></span>

需要升级时重新运行一键安装命令即可：脚本会保留现有配置，并在镜像变化前自动将 `data/` 备份到 `backups/`。

```bash
# 停止与重新启动
docker compose -f ~/.nocobase-studio/compose.yml down
docker compose -f ~/.nocobase-studio/compose.yml up -d

# 卸载并保留数据（加上 --purge 会同时删除数据）
curl -fsSL https://get.nocobase.com/studio | sh -s -- --uninstall
```

## 常见安装问题

| 现象 | 排查与处理方式 |
| --- | --- |
| 安装中止并提示缺少依赖 | 按终端提示安装缺失工具后重新运行脚本 |
| 提示运行环境未检测到已登录的编码工具 | 先在终端完成对应工具登录；使用 Claude Code 且在 shell 配置中设置了 `ANTHROPIC_*` 变量时，移至 `~/.claude/settings.json` 的 `env` 中，再到「Agent 管理 › 运行环境」点击重新检测 |
| 镜像拉取超时 | 检查 Docker 代理设置或网络连通性，并使用 `--mirror` 指定加速源 |
| 容器反复重启 | 运行 `docker compose -f ~/.nocobase-studio/compose.yml logs --tail=100 studio` 排查配置与端口冲突 |
| 打不开登录页 | 确认浏览器地址包含 `/main/`，且本机 `13000` 端口未被其他程序占用 |

体验完成后，可以继续阅读[我的会话](../join/runner-agent.md)与[提出需求](../use/raise-a-request.md)；准备正式部署上线时，前往[生产环境部署](install.md)。
