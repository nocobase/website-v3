---
title: 运行平台端
metaDescription: 准备环境、配置访问地址和管理员，启动多租户平台端并确认运行节点就绪。
---

平台端是服务商用来管理所有租户的应用。完成本文后，你可以用自己的管理员账号登录平台端，并确认它已经能运行租户实例。

## 准备环境

- Node.js 24 或更高版本，pnpm 11.11.0。
- 对私有仓库 [nocobase/nocobase3-pro](https://github.com/nocobase/nocobase3-pro) 的读权限。平台端通过子模块引用它，没有权限时初始化会失败。
- 一个浏览器和租户应用都能访问的 **HTTPS 地址**，例如 `https://tenants.example.com`。租户管理员用平台账号登录租户应用时走统一登录（SSO，一处登录、多个应用通用），这一步要求 HTTPS。只想先看看平台界面时，可以暂时用局域网地址。

获取代码并安装依赖：

```bash
git clone https://github.com/nocobase/multi-tenant-platform-app.git
cd multi-tenant-platform-app
git submodule update --init --recursive -- vendor/nocobase3-pro
pnpm install --frozen-lockfile
```

以后切换分支或拉取更新后，再执行一次 `git submodule update` 命令，然后重新安装依赖。

## 配置访问地址与管理员

首次运行时生成配置文件：

```bash
pnpm nocobase config init --dialect sqlite
```

打开生成的 `config.yml`，保留其中已生成的密钥和数据库配置，修改或补充以下几项：

```yaml
app:
  publicOrigin: https://tenants.example.com

users:
  initialAdmin:
    username: platform_admin
    email: admin@example.com
    password: <你的强密码>

i18n:
  defaultLocale: zh-CN
```

| 配置 | 说明 |
| --- | --- |
| `app.publicOrigin` | 平台对外的访问地址，只写协议、域名和端口，不带 `/main` 这样的路径 |
| `users.initialAdmin` | 第一个管理员账号。只在用户表为空时创建，之后修改这里不会改动已有账号 |
| `i18n.defaultLocale` | 界面默认语言 |

> [!NOTE]
> 在创建第一个租户之前确定访问地址和路径，之后不要再改。每个租户的访问地址都挂在平台地址下（例如 `https://tenants.example.com/main/tenant-xxx/`），当前版本不支持事后迁移这些地址。

HTTPS 代理或隧道应转发到平台的端口，并保留完整路径、支持 WebSocket 和 Cookie。

## 启动平台端

检查配置后启动：

```bash
pnpm nocobase config check
APP_BASE_PATH=/main pnpm dev
```

终端会打印实际访问地址，例如 `http://127.0.0.1:13000/main/`。用你配置的管理员账号登录。第一次登录时，租户列表为空，系统不会自动创建示例租户或账号。下图是开通了一个租户之后的租户管理页。

![平台端的租户管理页，左侧是运营和管理两组菜单。](/assets/core/multi-tenant/platform-tenants.png)

左侧菜单分两组：

| 菜单 | 用途 |
| --- | --- |
| 平台总览 | 今日简报和待办事项，例如实例离线、开通失败、即将到期的租户 |
| 租户管理 | 开通、查看和管理租户 |
| 应用与版本 | 上传版本包、发布版本、升级租户 |
| 门户目录 | 查看版本包中登记的门户，编辑门户的展示名称和简介，维护常用门户组合 |
| 运维监控 | 运行节点、实例和告警 |
| 账号、角色与权限 | 平台人员的账号和他们能做的事 |
| 日志 | 登录日志和操作日志 |
| 系统设置 | 品牌、登录安全、消息通知、备份、AI 模型等平台设置 |

正式运行时改用生产模式：

```bash
pnpm build
pnpm nocobase config check
APP_BASE_PATH=/main pnpm start
```

用进程管理器保持平台端运行。不要让开发进程和生产进程同时使用同一套数据库和存储目录。

## 检查运行节点

平台托管的租户实例由**运行节点**启动和运行。平台端启动时会自动启动默认的 `Local Host` 节点，它与平台运行在同一台机器上。

打开**运维监控**的「部署节点」页签，确认 `Local Host` 显示为就绪。节点只能在 `config.yml` 的 `deployment.nodes` 中配置，不能在页面上新建；修改节点配置后需要重启平台端。

节点就绪后，继续[发布租户应用版本](publish-versions.md)。
