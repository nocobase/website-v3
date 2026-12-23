---
title: UI 组件库
metaDescription: "了解 NocoBase 3 官方 UI 组件库（NocoBase UI Library）与默认模板的关系：基于 shadcn Registry 分发的可编辑源码组件与业务区块，Coding Agent 如何自动查找、拉取与编排，以及如何预览和定制界面交互。"
---

**NocoBase UI 组件库（[NocoBase UI Library](https://ui.nocobase.com/)）**提供一套专为企业业务系统设计的开源前端组件与业务区块，遵循 **shadcn Registry** 规范分发。它不是只能按固定参数使用的黑盒 npm 包，而是直接把**可读、可改的 React 源码**拉进你的应用项目——让 Coding Agent 在开发页面时直接调用、组合，并按你的业务细节自由改写。

- **在线预览**：访问 **[ui.nocobase.com](https://ui.nocobase.com/)**，可在桌面、平板、手机视口及浅/深色主题下直接交互体验每个组件与业务区块。

![NocoBase UI Library 在线组件库预览，左侧列出 Agents、审批、认证、权限、数据表格等业务组件分类，顶部提供一键安装命令与多端视口切换](/assets/manual/foundation/ui-library-overview.webp)

## 与默认模板是什么关系

我们在[认识应用界面](../start/app-interface.md)和[页面与菜单](pages-and-menus.md)中提到的「默认模板」，**本身就是用这套 UI 组件库组装好的起点**。通过模板创建的应用已经默认包含了以下内容：

- **应用外框与页面骨架**：左侧主菜单、顶部菜单、系统设置与个人设置组成的默认外框（`AppLayout`），以及开箱即用的 `PageContainer`、`PageHeader`、`DataTable`、路由弹窗（`RouteDialog`）、路由抽屉（`RouteDrawer`）与子页面组件（位于 `client/components/`）。
- **常用业务区块源码**：登录认证表单与分栏登录页、设备授权页以及文件上传/列表/预览控件（位于 `client/extensions/`）。
- **基础组件与主题变量**：完整的 shadcn 基础组件（按钮、输入框、表单、对话框等，位于 `client/components/ui/`）及与[外观](appearance.md)联动的浅/深色 CSS 主题变量。
- **已配好的组件源与 MCP**：模板自带 `components.json` 中的 `@nocobase` Registry 配置、开发 Skill 与 shadcn MCP 服务，Coding Agent 开箱就能检索并安装更多官方区块。

正因为外框、骨架和业务区块**全都是落在你项目里的标准源码**，默认布局只是帮你起步的默认形态——你想改卡片样式、把侧栏换成顶部导航、或完全按照自己的 HTML 原型重画，直接告诉 Coding Agent 即可。

## 组件库包含哪些业务资产

除 shadcn 基础原语外，[NocoBase UI Library](https://ui.nocobase.com/) 持续提供围绕企业常见场景封装好的高层组件与业务区块：

| 分类 | 代表组件与区块 | 典型用途 |
| --- | --- | --- |
| **页面骨架与数据展示** | `PageContainer`、`PageHeader`、`DataTable`、`RouteDialog`、`RouteDrawer`、记录链接 | 快速搭建风格统一的列表页、筛选栏、弹窗/抽屉编辑与详情页 |
| **业务 Agent 交互** | `Agent Chat`、`Agent Queue`、`Agent Run History`、`Agent Composer`、`Agent Picker` | 把对话面板、Agent 运行队列、历史记录或自定义输入器嵌进业务工作区 |
| **审批与业务流转** | `Approval UI`（审批进度条、时间线、操作栏）、`Lifecycle` 状态流转条 | 在单据详情页直观呈现审批节点、流转进度与操作记录 |
| **身份认证与权限** | 登录表单、多种认证方式、居中/分栏登录布局、设备授权、权限编辑器、角色列表 | 定制企业登录体验或在业务模块中复用角色与权限勾选界面 |
| **文件、站内信与任务中心** | 文件上传与预览、站内信收件箱、通知投递日志、任务中心 | 在订单/合同页挂接附件预览，或把消息与异步任务放进自定义入口 |

## Coding Agent 如何自动调用与编排

日常开发业务功能时，你不需要手动查组件名或敲安装命令——Coding Agent 会按三步自动配合：

1. **优先复用项目已有组件**：先检查 `client/components/` 中已有的表格、标题、弹窗和基础组件，保持全站视觉、字体、圆角与深浅色主题天然一致，避免每次重复造轮子。
2. **按需拉取官方业务区块**：当需求涉及审批进度条、文件预览、Agent 队列等复杂区块时，Coding Agent 通过 `@nocobase` Registry / MCP 查阅示例，将源码拉进 `client/components/` 或 `client/extensions/nocobase-<名称>/`，并补齐多语言翻译与页面路由。
3. **接上真实业务数据并自由定制**：UI 区块本身只负责前端展示与交互（例如 `Approval UI` 不会自动创建审批流，按钮显隐也不能替代服务端权限校验）；Coding Agent 会把区块接到你的真实后端接口与[角色与权限](roles-and-permissions.md)上，并可按你的要求任意修改源码细节。

## 用自然语言让 Coding Agent 编排或定制组件

```prompt
请给「采购合同」详情页加上审批进度条、审批历史和底部附件上传预览区：优先复用项目已有组件和 NocoBase UI Library 里的审批与文件组件，接上我们现有的合同审批和文件存储接口，并适配浅色和深色主题。
```

```prompt
我更喜欢紧凑的高密度运营表格风格，请把项目里的默认表格行高调紧一点、表头固定，并给所有列表页加上统一的顶部筛选栏样式，先在订单页改好给我看效果。
```

## 相关文档

- 了解默认模板四区布局与菜单编排：[页面与菜单](pages-and-menus.md)
- 在线修改品牌、默认主题与侧栏样式：[外观](appearance.md)
- 先画 HTML 原型再让 AI 落地页面：[用 AI 开发 › 开发流程](../agent/workflow.md)
- 面向开发者的组件规范与布局示例：[开发 › UI 组件与交互](../../core/developing-apps/pages-and-interactions.md) · [开发 › 页面布局](../../core/developing-apps/page-layouts.md)
