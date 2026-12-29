---
title: "站内信"
description: "投递用户站内信，提供内置收件箱页面、顶栏入口、未读数和实时刷新。"
deprecated: true
---

## 提供的能力

`@nocobase/app-plugin-notification-in-app` 提供 `in-app` 通知渠道及当前用户的收件箱，支持未读数、分类筛选、已读/未读、全部标为已读和删除消息。

Client 插件自动注册 **站内信** 页面（`/inbox`）与顶栏 **站内信** 按钮，并提供消息渲染器（`inboxRenderersToken`）与待处理来源（`inboxSourcesToken`）两个扩展点；需要自建收件箱界面时，可使用 `/client/inbox` 导出的 hooks。

## 使用场景与示例

### 示例：为订单审批接入站内信提醒与快捷处理

注册站内信插件后，顶栏按钮和 `/inbox` 页面即可使用。业务插件注册通知模板并发送 `in-app` 通知，同时可注册条目渲染器和待处理来源，在站内信右侧详情区展示订单摘要与快捷操作。

消息点击目标使用 `{ type: 'route', path: '/orders/123' }`（不含 `/main` 等部署前缀，Router 会补上），外部地址使用 `{ type: 'url', url: 'https://example.com/...' }`。需要自建收件箱 UI 时，在应用现有的 `QueryClientProvider` 内组合 `useInboxUnreadCount()`、`useInboxItems()`、`useInboxActions()` 与 `useInboxRefresh()`。

**开发提示词**（交给当前应用目录中的 Coding Agent）：

```prompt
请把订单审批通知接入站内信：审批待办显示在顶栏站内信和收件箱的待处理列表里，点击可以直接跳转到订单详情，并支持在详情里标记已读或直接审批。
```

**完成标志**：消息只出现在接收者的收件箱，阅读后未读数正确变化，点击链接进入对应订单页，登出后接口拒绝访问。

## 重要原理与实现

以下是实现本例时的接入位置与预期界面变化；它们是开发说明，具体文件名沿用当前应用结构。

| 接入位置 | 代码或配置变化 | 界面与行为变化 |
| --- | --- | --- |
| client/plugins.ts 与 server/plugins.ts | 注册站内信插件（默认模板已声明受保护的 `inbox` 渠道） | 顶栏出现 **站内信** 按钮，`/inbox` 页面可用 |
| 客户端扩展点（可选） | 注册 `inboxRenderersToken` 与 `inboxSourcesToken` | 特定通知在收件箱内展示自定义卡片与待处理操作 |
| 业务通知发送 | 注册模板调用 `notify()`，传入应用内 `route` target | 消息落入收件箱，点击打开对应业务页 |

### 接入与配置

需要通知投递时，在通知 Server 插件之后注册站内信 Server 插件并执行数据库迁移。默认模板的 `config.yml` 已声明 `inbox: { type: 'in-app' }`，该渠道在设置页受保护，不能删除。

Client 插件通过 `notificationInApp()` 注册 `/inbox` 路由和顶栏按钮，支持以下选项：

- `inboxRoute: false`：不注册内置 `/inbox` 路由；
- `headerButton: false`：不注册顶栏按钮（同步关闭 `appBadge`）；
- `inboxPath`：更改收件箱路径（默认 `/inbox`）；
- `appBadge: (count) => ...`：将未读数同步给已安装应用的图标角标。

需要替换整页或顶栏按钮时，可使用 `routeComponentOverrides`（`INBOX_ROUTE_ID`）、`headerActionOverrides`（`inbox`）或 `pnpm nocobase plugin eject notification-in-app --list`；完全自建收件箱 UI 时使用 `/client/inbox` 的 hooks。

### 发送与阅读

向应用用户发站内信时，优先通过[通知服务](notification.md)注册通知模板并调用 `notify()`，运行时会自动填充消息的 `kind`、`category`、`sourceType` 与 `sourceId`。直接发送时调用 `notification.send()` 并构造 `messages.inbox`，指定 `to`（真实用户 ID 或非空数组）、`title`、`body`。

| 操作 | 接口 |
| --- | --- |
| 列表 | `GET /api/notificationInApp/messages`（支持 `pageToken`、`unreadOnly=true`、`category`） |
| 未读数 | `GET /api/notificationInApp/messages/unreadCount`（传 `byCategory=true` 返回各分类未读数） |
| 全部已读 | `POST /api/notificationInApp/messages/markAllRead` |
| 标记单条 | `POST /api/notificationInApp/messages/:id/markRead` 或 `/markUnread` |
| 删除单条 | `DELETE /api/notificationInApp/messages/:id` |

接口以当前登录用户为准，读取他人的消息返回 404。收件箱发生变更时，服务端发布用户级实时事件 `inbox.changed` 并附带最新 `unreadCount`，客户端更新角标并刷新列表，最终状态以 HTTP 接口为准。

## AI 开发的约束与验证

### 本插件的开发约束

- 接口使用当前登录身份，不能新增接收任意 `userId` 的不受保护查询。
- 实时事件用于同步角标和触发刷新，操作结果以 HTTP 为准；失败时恢复原已读状态。
- 验证分页、分类筛选、跨用户访问与登出，内部路径不能重复拼接 `/main`。

### 使用边界

收件箱存储和接口可在没有通知 Server 插件时使用，但不会注册通知渠道。收件箱消息只在应用中展示，离开页面后的系统通知见[浏览器推送](web-push.md)。

验证用户隔离、未读数、分页及登出后访问。每个接收者独立投递与重试；不存在的接收者会导致该投递失败。

上述检查是接入后的验收要求，不表示本文已完成运行验证。让 Agent 报告实际改动、执行过的检查和未验证项；项目指引、Skills 与通用检查流程见[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)和[测试](../../developing-apps/testing-and-acceptance.md)。

源码依据：[插件公开入口与实现](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-notification-in-app)。
