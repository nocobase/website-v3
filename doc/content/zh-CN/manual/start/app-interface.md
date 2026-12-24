---
title: 认识应用界面
metaDescription: 快速了解 NocoBase 应用的四个核心区域：主菜单与首页、顶部菜单、系统设置与个人设置。
---

登录后，NocoBase 应用默认采用四个固定区域的布局，后续启用的内置插件和 Coding Agent 开发的业务页面都会自动挂进这里。这是默认模板自带的初始布局，如果想调整布局结构、导航方式或主题风格，直接告诉 Coding Agent 即可。

## 界面的四个区域

![NocoBase 应用的四个核心区域：1 主菜单与首页、2 顶部菜单、3 系统设置、4 个人设置](https://static-docs.nocobase.com/v3/manual/start/interface-regions-zh.webp)

1. **主菜单与首页**（`/main/`）：面向所有成员，承载首页、业务页面与内置工作区（如审批、邮箱、知识库）。后续开发的业务页面会自动挂入这里，并按角色权限控制可见性。
2. **顶部菜单**：面向所有成员，承载跨页面随时可用的快捷入口，包括站内信通知、业务 Agent 对话面板（快捷键 `⌘J` / `Ctrl+J`），以及审批中心或其他插件与业务按需挂入的快捷按钮。
3. **系统设置**（`/main/settings`）：面向管理员，集中配置用户、组织、权限、认证、AI、通知、审批、存储、数据库、外观与插件。
4. **个人设置**（`/main/me`）：面向所有成员，自助维护账号安全、语言主题偏好、Agent 偏好、通知订阅与个人 API 密钥。

## 顶部菜单

顶部菜单位于页面右上角，方便成员在任意业务页随时处理跨页面事项，无需离开当前工作界面：

- **站内信与提醒**：查看未读通知、直达待办审批或业务单据；
- **业务 Agent 对话面板**：点击 AI 图标（或按 `⌘J` / `Ctrl+J`）在右侧滑出对话面板，在当前账号权限范围内查数、提问或协助处理业务；
- **扩展快捷入口**：审批中心或其他业务模块也可按需把高频入口挂到顶部菜单（详见[页面与菜单](../foundation/pages-and-menus.md)）。

![通过顶部菜单随时查看站内信通知并展开右侧业务 Agent 对话面板](https://static-docs.nocobase.com/v3/manual/start/agent-panel-zh.webp)

## 系统设置

`/main/settings` 是管理员的控制中心，按当前账号权限显示可管理的内置模块，所有用户、权限、通知、邮箱、存储、数据库、AI、外观和插件配置都在这里集中完成。

![系统设置界面](https://static-docs.nocobase.com/v3/manual/start/system-settings-zh.webp)

## 个人设置

通过右上角账号菜单进入 **个人设置**（`/main/me`），成员只读写本人数据，可独立覆盖全站默认语言和主题，并管理账号安全、Agent 偏好、通知推送设备与个人 API 密钥。

![个人设置界面](https://static-docs.nocobase.com/v3/manual/start/personal-settings-zh.webp)

## 下一步

- 让 Coding Agent 做出你的第一个业务功能：[开发第一个业务功能](first-feature.md)
- 调整菜单结构、分组与入口位置：[页面与菜单](../foundation/pages-and-menus.md)
