---
title: "通知"
description: "通过命名渠道与通知模板发送通知，管理渠道和运行配置，查询投递结果并处理重试。"
deprecated: true
---

## 提供的能力

`@nocobase/app-plugin-notification` 是通知投递运行时，负责消息校验、持久化、队列、幂等处理、通知模板、个人偏好、投递状态和有限重试。具体发送方式由[通知渠道](providers.md)、[站内信](in-app.md)、[浏览器推送](web-push.md)等插件提供。

Client 插件自动注册 **系统设置 › 通信 › 通知**（`/settings/notifications`，包含 **渠道**、**通知模板**、**发送记录**、**运行配置** 四个页签）与 **个人设置 › 账号 › 通知**（`/me/notifications`）；业务插件负责在代码中注册通知模板并触发发送。

## 使用场景与示例

### 示例：订单审批结果通知相关成员

在业务插件服务端注册通知模板，声明各渠道策略、可用变量和内容渲染函数，再在订单审批成功后调用 `notify()` 传入接收人用户 ID。运行时按成员的个人偏好解析出站内信、邮箱和推送设备，并按稳定的业务事件标识（`idempotencyKey`）去重。

各收件人对应独立投递记录，一路失败不等于全部失败，可在 **发送记录** 页签按收件人或状态排查并重试。直接向非应用用户目标（如运维群机器人、外部邮箱或一次性验证码）发信时使用 `send()` 或 `sendTransient()`。

**开发提示词**（交给当前应用目录中的 Coding Agent）：

```prompt
请给订单审批加上通知功能：审批成功后提醒下单人，站内信必发、邮件默认开启，点击站内信可以跳到对应订单详情页。同一订单重复触发审批事件不要重复发通知。
```

**完成标志**：通知模板出现在 **系统设置 › 通信 › 通知 › 通知模板** 与个人偏好页中，审批后可按偏好投递并在 **发送记录** 中追踪每条结果，重复触发不产生重复通知。

## 重要原理与实现

以下是实现本例时的接入位置与预期界面变化；它们是开发说明，具体文件名沿用当前应用结构。

| 接入位置 | 代码或配置变化 | 界面与行为变化 |
| --- | --- | --- |
| 服务端通知模板注册 | 在插件 `boot()` 解析 `notificationTemplateRegistryToken` 注册模板 | 模板出现在 **通知模板** 页签与 **个人设置 › 账号 › 通知** |
| 订单业务服务 | 解析 `notificationServiceToken` 并调用 `notify()`，传入稳定 `idempotencyKey` | 按用户偏好与语言渲染并向各已启用渠道投递 |
| 渠道与运行配置 | 在 **系统设置 › 通信 › 通知** 配置渠道与重试参数，或在 `config.yml` 声明 | 投递进入队列执行，失败可在 **发送记录** 排查与重试 |

### 接入与配置

注册 Server 与 Client 插件及所需渠道插件，执行迁移与种子数据，并保证应用的 Jobs 执行器运行。可通过 `notification({ settingsPage: false })` 或 `notification({ preferencesPage: false })` 关闭对应内置页面。

新建邮件渠道使用 `type: email` 并通过 `mailer` 引用 `mailers.<名称>`（省略时跟随 `mailers.default`）；旧版内联 `smtp`、`resend` 仅保留兼容，新建时不再提供。

管理员可在 **系统设置 › 通信 › 通知** 在线增删改渠道和运行配置（通过 `/settings/notifications?add=<type>` 可直接打开添加指定类型渠道的弹窗），对应接口如下：

- **渠道管理**：`POST /api/notifications/channels`、`PATCH` 与 `DELETE /api/notifications/channels/{name}`（修改携带配置 `revision`）。`config.yml` 中定义的渠道和发件服务可在页面修改覆盖，或通过 `PATCH` 传入 `{ restore: true }` 恢复原值；环境变量设置的字段为只读。仍被 **密码重置**、**邮箱验证**、**用户邀请** 或其他渠道使用的邮件渠道不能删除。
- **运行配置**：`GET` 与 `PATCH /api/notifications/runtimeSettings`，支持在线调整 `notification.retry.*`、`notification.rateLimits.*`、`push.privateKey` 与 `push.contact`；`notification.jobs`（任务队列）为只读。
- **通知模板与偏好**：模板只能在业务插件代码中注册（界面 **添加通知模板** 按钮给出交给开发 Agent 的提示词）；模板接口仍位于 `/api/notifications/kinds`（字段名 `kind` 不变），个人偏好接口位于 `/api/notifications/preferences`。

### 发送通知

面向应用用户时，在业务插件 `boot()` 中注册模板，再调用 `notify()`：

```ts
const notification = app.container.resolve(notificationServiceToken);
await notification.notify('order.approved', {
  to: [buyerUserId],
  data: { orderNo: order.no },
  target: { type: 'route', path: `/orders/${order.id}` },
  source: { type: 'order', referenceId: order.id },
  idempotencyKey: `order:${order.id}:approved`,
});
```

向非应用用户目标发送（如群机器人、外部邮箱）时，调用 `send()` 并为每个已配置渠道名构造完整消息：

```ts
await notification.send({
  idempotencyKey: 'order:123:ops-alert',
  source: { type: 'order', referenceId: '123' },
  messages: {
    'ops-feishu': {
      text: '订单 123 审批完成',
      target: { type: 'url', url: 'https://app.example.com/main/orders/123' },
    },
  },
});
```

## AI 开发的约束与验证

### 本插件的开发约束

- 业务成功与通知投递分别处理，重试保留稳定事件标识，不能在每次重试时生成新幂等键。
- 面向应用用户的业务提醒优先注册通知模板并调用 `notify()`；直接调用 `send()` 时，每个渠道按自身格式构造消息，不能把用户 ID 当作邮件地址。
- 验证部分失败、重试审计与设置权限；一次性凭据使用 `sendTransient()`，不能依赖其持久重试或幂等。

### 查看投递与敏感消息

后台设置页访问权限为 `page:settings.notifications/access`，`notification` 资源包含三个动作：`read`（查看渠道、模板、发送记录与运行配置）、`manage`（测试渠道、重试投递、编辑模板自定义文案）和 `configure`（增删改渠道与运行配置）。投递记录内置在 **发送记录** 页签（接口位于 `/api/notifications/deliveries`）。

一次性凭据等敏感内容使用 `sendTransient({ channel, message })`：只尝试一次，不写通知快照、队列或重试状态，超时返回结果未知，由业务决定恢复方式。

验证多收件人结果、重复事件、渠道失败与权限控制。相关文档：[通知渠道](providers.md)、[站内信](in-app.md)、[浏览器推送](web-push.md)。

上述检查是接入后的验收要求，不表示本文已完成运行验证。让 Agent 报告实际改动、执行过的检查和未验证项；项目指引、Skills 与通用检查流程见[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)和[测试](../../developing-apps/testing-and-acceptance.md)。

源码依据：[插件公开入口与实现](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-notification)。
