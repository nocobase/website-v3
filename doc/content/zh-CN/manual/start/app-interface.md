---
title: 认识应用界面
metaDescription: 快速了解默认 NocoBase 3 应用的四个组成部分：主菜单与首页、顶部工具栏、系统设置与个人设置。
---

## 界面总览

默认应用启动并登录后，界面由四个部分组成：

| 区域 | 入口路径 | 面向谁 | 主要用途 |
| --- | --- | --- | --- |
| 主菜单与首页 | `/` | 所有成员 | 承载业务页面导航与工作区，左下角提供系统设置入口 |
| 顶部工具栏 | 顶栏右侧 | 所有成员 | 随时打开在线 Agent、查看站内信、切换语言与主题或进入个人设置 |
| 系统设置 | `/settings` | 管理员 | 管理用户、角色权限、AI 能力、通知、定时任务、文件、数据库与插件 |
| 个人设置 | `/me` | 所有成员 | 管理个人账号与安全、界面偏好、个人通知、Agent 偏好与个人 API 密钥 |

## 主菜单与首页

左侧主菜单默认只有 **首页**（`/`），页面展示需求示例和内置能力入口，作为业务功能的主舞台。后续通过本地 Agent 搭建的业务页面，默认会挂载在主菜单中，并按角色控制谁能看到对应菜单和页面。

主菜单底部默认显示 **系统设置** 入口（位置可按配置调整或隐藏）以及应用品牌信息。

![默认应用首页，左侧为主菜单与系统设置入口，右上角为工具栏，主区域展示需求示例与内置能力](/assets/manual/start/home.png)

## 顶部工具栏

顶栏右侧集中了全局高频入口：

- **站内信**：显示未读数气泡，点击查看消息或进入 `/inbox` 处理全部站内通知。
- **AI Agent**：打开右侧对话面板，或切换到全屏对话页 `/chat`，在当前账号权限范围内让在线 Agent 协助处理业务（详见[在线 Agent](../agent/online-agent.md)）。
- **账号菜单**：查看当前账号信息、进入 **个人设置**、切换界面语言与明暗主题，或退出登录。

![从顶部工具栏打开右侧 AI Agent 对话面板](/assets/manual/start/agent-panel.png)

## 系统设置

`/settings` 是管理员的控制中心。界面只显示当前账号有权限访问的分类和模块；未授权的分类会自动隐藏。

默认模板包含以下 5 个分类：

| 分类 | 默认模块 | 说明与对应章节 |
| --- | --- | --- |
| 账号与权限 | 用户管理、角色与权限、身份认证、API 密钥 | 管理账号、权限、登录方式与密钥，见[用户](../foundation/users.md)、[角色与权限](../foundation/roles-and-permissions.md)、[身份认证](../foundation/authentication.md)和[API 密钥](../foundation/api-keys.md) |
| 流程与自动化 | 定时任务 | 查看与启停定时任务，见[定时任务](../foundation/schedules.md) |
| 通信 | 通知 | 配置通知渠道、类型与发送记录，见[通知](../foundation/notifications.md) |
| AI | Agent、模型服务、运行环境、技能、用量 | 统一配置 Agent、模型服务、技能与用量，见[Agent](../foundation/agents/index.md) |
| 系统 | 文件存储、数据库、插件 | 管理存储磁盘、浏览表结构、查看已启用插件，见[文件存储](../foundation/file-storage.md)、[数据库](../foundation/database.md)和[插件](../foundation/plugins.md) |

两点补充：

- **企业版默认差异**：企业版模板在 **系统** 分类下默认多出 **集群就绪检查**（下图即为企业版界面，详见[集群部署](../operations/cluster/index.md)）。
- **外观与全局配置**：应用名称、Logo、默认语言、主题与侧栏布局可在 **应用与外观 › 外观**（`/settings/appearance`，详见[外观](../foundation/appearance.md)）在线修改；其余运行时配置归属各自模块设置页，全局配置来源与节点状态统一通过 `pnpm nocobase config` 查看（详见[应用配置](../operations/configuration.md)）。

![系统设置界面，左侧按 5 个默认分类组织全部管理模块](/assets/manual/start/system-settings.png)

## 个人设置

从顶栏账号菜单进入 `/me`，供每个登录用户自助维护个人相关选项；这部分不受角色页面权限限制，只读写当前登录人自己的数据：

- **账号**：包含 **账号与安全**（资料、密码、活跃会话与第三方绑定）、**偏好设置**（主题、配色与语言）、**Agent** 偏好以及 **通知**（站内与浏览器推送设备）。
- **集成**：管理当前用户的个人 **API 密钥**。

![个人设置界面，分为账号与集成两个分组](/assets/manual/start/personal-settings.png)

## 下一步

- 让本地 Agent 在这个应用里搭建第一个业务功能：[用本地 Agent 搭建应用](../agent/local-agent.md)
- 管理团队成员与角色权限：[用户](../foundation/users.md)与[角色与权限](../foundation/roles-and-permissions.md)
