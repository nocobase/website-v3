---
title: "浏览器推送"
description: "配置浏览器订阅、设备管理和 Web Push 通知。"
deprecated: true
---

## 提供的能力

`@nocobase/app-plugin-notification-web-push` 将通知发送到已订阅的浏览器设备，提供 VAPID 配置、设备订阅、Service Worker 与设备管理区块。投递与重试由[通知](notification.md)运行时负责。

Client 插件自动将 **接收推送的设备** 区块挂载到 **个人设置 › 账号 › 通知**；默认模板已集成安装 manifest、`push` 配置、`webPush` 渠道与登出时的 `unsubscribeDevice()` 清理。需要把设备管理放到自定义页面时，再单独挂载导出的 `PushPreferences`。

## 使用场景与示例

### 示例：订单提醒

面向应用用户推送时，推荐在业务插件中注册包含 `'web-push'` 策略的通知模板并调用 `notify()`，运行时会自动解析成员已启用的设备、补齐应用公开挂载前缀并按 payload 限制截断过长文本。

需要直接发送给指定设备时，通过 `webPushServiceToken.subscriptions.forUser(userId)` 查询设备，再调用 `notification.send()`：

```ts
messages: {
  webPush: {
    to: [{ id: deviceId, userId }],
    title: '订单待处理',
    body: '请查看订单详情。',
    url: '/main/orders/123',
    dedupeKey: 'order:123:pending',
  },
}
```

直接发送时，`url` 必须包含应用公开挂载前缀且只允许应用内路径，超限 payload 会被拒绝而非截断。

**开发提示词**（交给当前应用目录中的 Coding Agent）：

```prompt
请给订单待处理事件加上浏览器推送提醒：沿用应用内置的推送设备设置，点击系统推送后打开对应订单详情页，并验证设备订阅、暂停、测试推送与权限被拒时的表现。
```

**完成标志**：订阅用户的测试设备实际收到提醒，点击进入正确订单，暂停设备不再接收。

## 重要原理与实现

以下是实现本例时的接入位置与预期界面变化；它们是开发说明，具体文件名沿用当前应用结构。

| 接入位置 | 代码或配置变化 | 界面与行为变化 |
| --- | --- | --- |
| 推送密钥与联系地址 | 在 **系统设置 › 通信 › 通知 › 运行配置 › 浏览器推送** 生成或配置，或通过环境变量设置 | 浏览器可读取公钥并建立推送订阅 |
| 通知模板与触发逻辑 | 在模板中声明 `'web-push'` 策略并调用 `notify()` | 个人设置中可开关推送并管理设备，系统通知打开应用内订单 |
| 非默认模板接入（可选） | 组合 `pushConfig`、manifest 与登出时调用 `unsubscribeDevice()` | 补齐自定义宿主所需的推送运行时与清理 |

### 接入与配置

默认模板已注册插件、配置 `server/config/push.ts` 与 `channels.webPush`，并在 HTML 中引入 manifest、登出时调用 `unsubscribeDevice()`。在非默认模板中手动接入时按以下步骤配置：

1. 在身份认证、权限管理及通知之后注册 Server 插件，同时注册 Client 插件并执行迁移。
2. 将 `/server` 导出的 `pushConfig` 组合到应用配置的 `push` 下，并声明 `notification.channels.webPush: { type: 'web-push' }`。
3. 提供应用安装 manifest，并在登出流程调用 `unsubscribeDevice(api, base, userId)`；若未使用内置的 **个人设置 › 账号 › 通知**，再在自定义页面挂载 `/client` 导出的 `PushPreferences`。

`push.privateKey` 与 `push.contact` 可直接在 **系统设置 › 通信 › 通知 › 运行配置 › 浏览器推送** 在线生成或修改（也可以通过 `WEB_PUSH_PRIVATE_KEY`、`WEB_PUSH_CONTACT` 固定在部署中）；保留 `SECRETS_KEYS` 用于加密设备订阅。更换私钥保存后，原有订阅不再收到推送，浏览器在下次打开应用时自动重新订阅。此外还支持配置：

- `push.maxDevices` / `WEB_PUSH_MAX_DEVICES`：单人最大订阅设备数（默认 `20`）。
- `push.proxyUrl` / `WEB_PUSH_PROXY_URL`：出站推送使用的 HTTP、HTTPS 或 SOCKS5 代理地址。

生产环境需要 HTTPS（`localhost` 可用于本地开发）。Worker 位于应用挂载路径下的 `/push-worker.js`。

### 使用设备订阅

成员在 **个人设置 › 账号 › 通知** 的 **接收推送的设备** 中订阅当前设备，并可暂停、恢复、发送测试或移除；iOS/iPadOS 需先将应用添加到主屏幕后开启。

设备 API 位于 `/api/webPush`，包括 `/key`、`/subscriptions` 和 `/subscriptions/:id/test`，返回当前用户的设备摘要。

## AI 开发的约束与验证

### 本插件的开发约束

- 保持 VAPID 私钥持久，不在设备 API 中返回订阅 endpoint 或加密密钥。
- 直接发送时 `url` 仅指向应用内并包含挂载前缀；`dedupeKey` 只替换可见通知，不替代事件幂等。
- 测试权限拒绝、暂停和失效设备，并在真实设备确认展示；推送网关接受不代表浏览器已展示。

### 验证与边界

检查未授权、无订阅、暂停设备、订阅过期和实际设备收到推送的情况。`POST /api/webPush/subscriptions/:id/test` 为单次发送，返回 `202` 表示推送网关已接受（不等于浏览器已展示），同一用户每 30 秒最多测试一次。`404`/`410` 的失效订阅会被移除；其他投递错误按通知运行时处理。

`dedupeKey` 用于替换同标签的可见通知，不能代替业务幂等。直接发送的最终 payload 超限会拒绝；插件不提供离线缓存，也不决定前台提醒与系统推送之间的协调方式。

相关文档：[通知](notification.md)、[站内信](in-app.md)、[管理插件](../../developing-apps/manage-plugins.md)。

上述检查是接入后的验收要求，不表示本文已完成运行验证。让 Agent 报告实际改动、执行过的检查和未验证项；项目指引、Skills 与通用检查流程见[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)和[测试](../../developing-apps/testing-and-acceptance.md)。

源码依据：[插件公开入口与实现](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-notification-web-push)。
