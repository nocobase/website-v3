---
title: 通知
metaDescription: "在 NocoBase 3 服务端开发通知能力：调用 notify() / send() / sendTransient() 与追踪投递状态、扩展通知模板（含在线可编辑文案与按渠道分版本），以及通过 ChannelInstance、defineConfigVariant 与 smsProviderRegistryToken 扩展通知渠道。"
---

NocoBase 3 默认模板已内置通知核心以及站内信、邮件、短信、群机器人、浏览器推送等常用通知渠道。服务端开发围绕三件事展开：**调用发送与追踪状态**、**扩展通知模板**，以及**扩展通知渠道**。

> [!TIP]
> 在后台界面配置内置渠道、查看发送记录与个人接收偏好，见 [通知](../../../manual/foundation/notifications.md)；成员连接个人或团队工作邮箱收发往来邮件见 [邮箱](../../../manual/foundation/mail.md)；短信验证码与手机号绑定在安装 `@nocobase/app-plugin-verification` 时优先使用验证插件。

## 发送通知与状态追踪

从容器解析 `notificationServiceToken`（`@nocobase/app-plugin-notification/server`），按接收方与敏感度选择对应的发送方法：

| 方法 | 接收方 | 投递机制与适用场景 |
| --- | --- | --- |
| `notify(kind, input)` | 应用内用户 ID | **首选**。按通知模板策略与个人偏好路由，经 [后台任务](jobs.md) 异步重试并记录发送记录 |
| `send(input)` | 原生地址或群 Webhook | 直接指定命名渠道，适合外部邮箱、手机号或固定群机器人 |
| `sendTransient(input)` | 原生地址 | **不落库、不入队、不自动重试**，仅用于一次性敏感凭据或临时登录链接 |

```ts
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';

const notifications = app.container.resolve(notificationServiceToken);

// 1. 面向系统用户：走通知模板（推荐）
await notifications.notify('orders.approved', {
  to: [order.ownerId],
  data: { orderNo: order.orderNo },
  target: { type: 'route', path: `/orders/${order.id}` },
  source: {
    type: 'orders',
    referenceId: order.id,
    label: order.orderNo,
    path: `/orders/${order.id}`,
  },
  idempotencyKey: `orders.approved:${order.id}:${order.version}`,
});

// 2. 面向外部地址或固定群机器人：按渠道名直发
await notifications.send({
  idempotencyKey: `deploy:${releaseId}`,
  messages: {
    'ops-feishu': {
      title: '发布完成',
      text: `版本 ${releaseTag} 已上线。`,
      target: { type: 'url', url: 'https://apps.example.com/deployments/42' },
    },
  },
});

// 3. 一次性敏感凭据：仅内存直发（严禁走 notify / send）
const [result] = await notifications.sendTransient({
  channel: 'system-sms',
  message: {
    to: '+8613800138000',
    template: 'code',
    params: { code: oneTimeCode },
  },
});
```

- **幂等与冲突保护**：重复事件须复用同一个 `idempotencyKey`；相同键但修改了接收人、数据或消息体，会抛出 `NotificationIdempotencyConflictError`（`IDEMPOTENCY_KEY_CONFLICT`）。
- **跳转地址与来源关联**：`target` 传站内相对路径时须省略部署前缀，配置 `app.publicOrigin` 后平台会自动拼出完整 `targetUrl` 供邮件模板使用；`source.label` 用于发送记录检索展示，切勿放入消息正文。
- **状态观测与重试**：入队成功不等于对方已送达，可通过 `getByIdempotencyKey()`、`getNotification()` 与 `onStatusChanged()` 追踪状态。仅终态 `failed` 可调用 `retryDelivery({ deliveryId, reason })`；因网络超时产生的 `unknown` 须先核对外部结果，再决定是否重新发起。

## 扩展通知模板

**通知模板（代码与 API 中称为 `kind`）**由拥有业务事件的模块在代码中注册，注册后自动出现在 **系统设置 › 通知 › 通知模板** 与 **个人设置 › 通知**。

### 1. 注册基础通知模板

在 `ServiceProvider.boot()` 中解析 `notificationTemplateRegistryToken`（别名 `notificationKindRegistryToken`）调用 `register()`，并在 `shutdown()` 中调用返回的注销函数：

```ts
// server/providers/order-notifications.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { notificationTemplateRegistryToken } from '@nocobase/app-plugin-notification/server';

export class OrderNotificationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'orders.notifications';
  private unregister?: () => void;

  public override boot(): Promise<void> {
    const registry = this.app.container.resolve(
      notificationTemplateRegistryToken,
    );
    this.unregister = registry.register({
      id: 'orders.approved',
      contributor: 'orders',
      category: '订单',
      categoryKey: 'orders',
      name: '订单审批通过',
      trigger: '订单审批通过时发送',
      recipients: '订单负责人',
      businessRule: '每次审批通过时触发',
      locales: ['zh-CN', 'en-US'],
      languagePolicy: '按收件人语言发送，默认回退到简体中文',
      variables: [{ name: 'orderNo', description: '订单号' }],
      channels: { 'in-app': 'required', email: 'on', 'web-push': 'off' },
      content: ({ locale, data, channelType, targetUrl }) => {
        const orderNo = String(data.orderNo);
        const link =
          channelType === 'email' && targetUrl ? `\n${targetUrl}` : '';
        if (locale === 'en-US') {
          return {
            title: `Order ${orderNo} approved`,
            body: `Order ${orderNo} has been approved.${link}`,
          };
        }
        return {
          title: `订单 ${orderNo} 已审批通过`,
          body: `订单 ${orderNo} 已通过审批，可继续后续处理。${link}`,
        };
      },
      sample: { orderNo: 'ORD-2026-0001' },
    });
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.unregister?.();
    this.unregister = undefined;
    return Promise.resolve();
  }
}
```

- **`content()` 与 `sample` 约束**：`content()` 必须是纯函数（只返回 `{ title, body, html? }`，禁止查库或请求外部接口）；同时必须提供合成预览数据 `sample`（或 `render` / `applicationTemplate`），否则 `register()` 会抛出校验错误。
- **`categoryKey`**：用于站内信按分类筛选；省略时会从 `category` 默认文本推导，文案可能变化时建议显式固定。

### 2. 控制渠道路由模式与多语言

根据业务场景，通知模板支持三种渠道声明方式：

| 模式 | `channelSelection` 与 `channels` 写法 | 适用场景 |
| --- | --- | --- |
| **用户偏好（默认）** | 省略或 `'recipient'`，`channels: { 'in-app': 'required', email: 'on', 'web-push': 'off' }` | 常规用户提醒；`'required'` 必发，`'on'` / `'off'` 由用户自选，其中 **`in-app` 始终必发** |
| **发送方指定** | `channelSelection: 'sender'`，`channels: ['in-app', 'email']` | 每次发送由业务规则或流程节点决定渠道；调用 `notify()` 必传 `channelTypes`，不进入个人偏好 |
| **仅目录登记** | `channels: () => [...]` 并提供 `render(locale, 'definition' \| 'sample', channelType?)` | 面向无账号外部邮箱（如用户邀请），由业务自行调用 `send()`，仅在后台展示与预览 |

管理界面展示字段（`category`、`name`、`trigger`、`variables[].description`、`variables[].group`）除纯字符串外，也支持传 `{ ns, key, defaultValue }`，由前端对应命名空间的语言包按界面语言翻译；若单封通知正文同时包含全部声明语言，可设 `localeMode: 'combined'`。

### 3. 支持后台在线编辑文案（`applicationTemplate`）

默认注册的模板文案为代码只读。若希望管理员在 **系统设置 › 通知 › 通知模板** 中在线微调标题与正文、插入变量并实时预览，可在注册时提供 `applicationTemplate`：

```ts
applicationTemplate: {
  byChannel: true, // 可选：按「渠道类型 + 语言」分别保存独立版本
  async read(locale, channelType) {
    // 返回当前持久化覆盖、内置默认文案与版本号
    const stored = await loadOverride('orders.approved', locale, channelType);
    return {
      revision: stored.revision,
      defaults: defaultText(locale, channelType),
      overrides: stored.overrides, // { title?, body? }
    };
  },
  async save(locale, overrides, revision, actor, channelType) {
    // 校验变量合法性并按 revision 做乐观锁保存
    if (!isValidPlaceholders(overrides)) return 'invalid';
    const updated = await saveOverride({
      id: 'orders.approved',
      locale,
      channelType,
      overrides,
      expectedRevision: revision,
      updatedBy: actor?.userId,
    });
    return updated ? 'saved' : 'conflict';
  },
  sample(locale, source, channelType) {
    // 用同一套渲染逻辑将合成示例数据替换到 source（用于草稿预览）
    return renderWithData(source, { orderNo: 'ORD-2026-0001' }, channelType);
  },
}
```

- 管理员清空 `title` 或 `body` 时即恢复内置文案；后台保存会携带 `revision` 防并发覆盖，返回 `'conflict'` 时接口自动响应 HTTP `409`。
- 覆盖文案的持久化与投递期应用由模板贡献方负责：`content()` 中应优先读取已保存的覆盖文案再渲染。

## 扩展通知渠道

通知渠道通过实现 `ChannelInstance` 接口的类向核心注册，无需继承抽象基类。核心运行时会自动管理每条命名渠道的实例缓存、队列调度、租约与重试。

### 1. 实现并注册最小自定义渠道

一个最小自定义渠道包含静态标识 `type`、可选同步配置校验 `validateConfig()`，以及三个实例方法 `validateMessage()`、`prepare()` 和 `send()`：

```ts
// server/channels/team-webhook.ts
import {
  notificationExtensionRegistryToken,
  type ChannelConfig,
  type ChannelContext,
  type ChannelInstance,
  type ChannelPreparationInput,
  type ChannelSendInput,
  type ChannelSendResult,
  type ValidatedChannelMessage,
} from '@nocobase/app-plugin-notification/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

export interface TeamWebhookConfig extends ChannelConfig {
  readonly type: 'team-webhook';
  readonly endpoint: string;
  readonly apiKey: string;
}

export interface TeamMessage {
  readonly text: string;
}

export interface TeamRecipient {
  readonly webhook: true;
}

export class TeamWebhookChannel implements ChannelInstance<
  TeamMessage,
  TeamRecipient,
  TeamMessage
> {
  static readonly type = 'team-webhook';
  static readonly label = '团队 Webhook';

  static validateConfig(config: TeamWebhookConfig): void {
    const url = new URL(config.endpoint);
    if (url.protocol !== 'https:' || url.hostname !== 'hooks.example.com') {
      throw new Error('Webhook 地址必须使用受信任的 HTTPS 域名。');
    }
    if (!config.apiKey?.trim()) {
      throw new Error('缺少 apiKey 配置。');
    }
  }

  constructor(
    private readonly context: ChannelContext,
    private readonly config: TeamWebhookConfig,
  ) {}

  validateMessage(
    input: unknown,
  ): ValidatedChannelMessage<TeamMessage, TeamRecipient> {
    const text =
      input && typeof input === 'object' ? Reflect.get(input, 'text') : null;
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error('消息正文 text 不能为空。');
    }
    return { message: { text: text.trim() }, recipients: [{ webhook: true }] };
  }

  async prepare({
    message,
  }: ChannelPreparationInput<TeamMessage, TeamRecipient>): Promise<TeamMessage> {
    return message;
  }

  async send({
    message,
    deliveryId,
    signal,
  }: ChannelSendInput<TeamMessage>): Promise<ChannelSendResult> {
    try {
      const res = await fetch(this.config.endpoint, {
        method: 'POST',
        redirect: 'error',
        signal,
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${this.config.apiKey}`,
          'x-notification-delivery-id': deliveryId,
        },
        body: JSON.stringify(message),
      });
      await res.body?.cancel();
      if (res.ok) return { status: 'accepted' };
      if (res.status >= 400 && res.status < 500) {
        return {
          status: 'failed',
          disposition: res.status === 429 ? 'same_provider' : 'never',
          error: {
            code: res.status === 429 ? 'TEAM_RATE_LIMITED' : 'TEAM_REJECTED',
            category: res.status === 429 ? 'rate_limit' : 'provider',
            message: '团队 Webhook 拒绝了该消息。',
          },
        };
      }
      return {
        status: 'submission_unknown',
        error: { category: 'provider', message: '未收到明确的受理确认。' },
      };
    } catch {
      return {
        status: 'submission_unknown',
        error: { category: 'network', message: '网络异常，无法确认是否送达。' },
      };
    }
  }
}

// 在 ServiceProvider.boot() 中注册（旧版 registerChannel / registerProvider 已废弃）
export class TeamChannelProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'app/team-channel';

  public override boot(): Promise<void> {
    this.app.container
      .resolve(notificationExtensionRegistryToken)
      .registerChannelType(TeamWebhookChannel);
    return Promise.resolve();
  }
}

// 声明模块合并，为类型化调用提供消息结构推导
declare module '@nocobase/app-plugin-notification' {
  interface NotificationChannelSchemas {
    'team-webhook': {
      readonly message: TeamMessage;
      readonly recipient: TeamRecipient;
    };
  }
}
```

`send()` 必须按外部回执严格返回以下三类状态之一：

| 返回 `status` | 含义 | 重试行为 |
| --- | --- | --- |
| `accepted` | 外部服务明确确认已受理（可附带 `providerMessageId`） | 结束投递 |
| `failed` | 明确被拒或尚未发出；须指定 `disposition` | `'same_provider'` 按间隔重试（可选 `retryAfterMs`）；`'never'` 直接终态失败 |
| `submission_unknown` | 请求可能已发出但未收到确认（如 5xx、超时、断连） | **不自动重试**，防止重复发信 |

- **上下文与生命周期**：`ChannelContext` 提供 `channelName`、`container`（用于解析宿主服务）、`publicOrigin` 与 `publicBasePath`。异步建连可实现 `initialize()`，清理自有连接可实现 `close()`（切勿关闭宿主容器服务）。仅当外部服务确实基于 `deliveryId` 去重时，才声明 `capabilities: { idempotency: { supported: true, retentionMs? } }`。
- **错误安全**：`error.code` 限 64 字符内稳定标识符，日志仅持久化 `code` 与 `category`（绝不把凭据、收件人地址或第三方原始响应原文写进报错）。

### 2. 接入通知模板与用户路由（`resolveUsers` 与 `compose`）

仅实现上面三个方法的渠道只能通过 `send()` 按渠道名直发。若要让业务通知模板通过 `notify()` 自动路由到该渠道，在渠道类上补充三个实例方法即可：

```ts
// 在面向应用内用户的自定义渠道类中补充：
async resolveUsers(
  userIds: readonly string[],
): Promise<ReadonlyMap<string, readonly ChatRecipient[]>> {
  // 批量查询每个用户的外部 IM ID；查不到的用户省略即可，框架记为 no_recipient 跳过
  return lookupChatIds(this.context.container, userIds);
}

compose(
  content: NotificationContent,
  recipients: readonly ChatRecipient[],
): ChatMessage {
  // 将模板渲染出的 title / body / target 组装为本渠道的 send() 消息结构
  return {
    to: recipients,
    title: content.title,
    text: content.body,
  };
}

recipientKey(recipient: ChatRecipient): string {
  // 发送记录中用于筛选和脱敏展示的收件人标识
  return recipient.chatUserId;
}
```

- 像群机器人这类固定受众渠道，无需实现 `resolveUsers()`，只需实现 `compose(content)` 即可在后台设置页支持「测试发送」。

### 3. 接入后台设置页与排障指引

希望管理员在 **系统设置 › 通知 › 渠道** 中直接新增、编辑、自检该渠道并查看中文失败指引，只需补充配置变体与渠道静态元数据。

先通过 `@nocobase/app-server/config` 的 `defineConfigVariant()` 声明字段可写性与密钥脱敏规则，再挂到插件的 `configVariants` 中：

```ts
import { defineConfigVariant } from '@nocobase/app-server/config';

export const teamWebhookVariant = defineConfigVariant({
  section: 'notification',
  group: 'channels.*',
  variant: 'team-webhook',
  fields: {
    enabled: { type: 'boolean', default: true, writable: true },
    endpoint: { type: 'string', required: true, writable: true },
    apiKey: { type: 'string', required: true, secret: true, writable: true },
  },
});
// 在 defineServerPlugin({ ..., configVariants: [teamWebhookVariant] }) 中注册
```

随后在渠道类上声明后台表单 `fields`（支持 `'text' | 'secret' | 'number' | 'switch' | 'select'`，下拉项可用 `optionsFrom` / `optionsWhere` 引用如 `auth.authenticators` 等其他配置段）、脱敏摘要 `summarize()`、配置自检 `diagnose()` 与失败指引 `describeError()`：

```ts
static readonly fields: readonly NotificationSettingField[] = [
  { key: 'endpoint', label: 'Webhook 地址', input: 'text', required: true },
  { key: 'apiKey', label: 'API 密钥', input: 'secret', required: true },
];

static summarize(config: TeamWebhookConfig): readonly ChannelConfigSummaryItem[] {
  return [
    { label: '地址', value: new URL(config.endpoint).origin },
    { label: '密钥', value: '***', status: config.apiKey ? 'set' : 'unset' },
  ];
}

diagnose(): readonly ChannelIssue[] {
  // 廉价无副作用检查；blocksTest: true 会禁用测试按钮并提示原因
  return this.config.apiKey
    ? []
    : [{ message: '尚未填写 API 密钥。', blocksTest: true }];
}

static describeError({ code }: ChannelErrorInput): ChannelErrorGuidance | undefined {
  if (code !== 'TEAM_RATE_LIMITED') return undefined;
  return {
    summary: '触发外部接口频率限制',
    action: '稍后重试，或联系服务商提升该 Webhook 的调用配额。',
  };
}
```

### 4. 轻量扩展：仅新增短信服务商

如果只是接入阿里云 / 腾讯云之外的短信平台，**无需编写完整的通知渠道类**。在 `ServiceProvider.boot()` 解析 `@nocobase/app-plugin-notification-providers/sms` 的 `smsProviderRegistryToken` 注册服务商，即可直接复用内置 `type: sms` 渠道的模板映射、手机号解析与日志脱敏：

```ts
import {
  maskedSecret,
  smsProviderRegistryToken,
  SmsProviderError,
} from '@nocobase/app-plugin-notification-providers/sms';

this.app.container.resolve(smsProviderRegistryToken).register({
  service: 'acme',
  validate(options) {
    if (!options.apiKey) throw new Error('acme.apiKey is required.');
  },
  summarize: (options) => [
    {
      label: 'API Key',
      value: maskedSecret(options.apiKey),
      status: options.apiKey ? 'set' : 'unset',
    },
  ],
  create: (options) => ({
    async send({ phone, templateId, params, signName, signal }) {
      const ok = await callAcmeSms({
        apiKey: String(options.apiKey),
        phone,
        templateId,
        params,
        signName,
        signal,
      });
      if (!ok) throw new SmsProviderError('SMS_REJECTED');
      return { messageId: 'msg_123' };
    },
  }),
});
```

注册后在 `config.yml` 中配置 `type: sms`、`service: acme` 以及对应的 `acme:` 参数段即可使用。自定义短信服务商切勿在日志或报错中输出 `params`（可能含验证码）。

## 进阶扩展点与运行约束

### 其他可选扩展点

- **共享事务性发信器（`mailSenderFactoryToken`，`@nocobase/app-server/mailers`）**：不走通知队列与发送记录、仅需底层直发事务邮件时，调用 `factory.create(name?)` 获取随 `mailers` 配置热更新的独占 `MailSender`（调用方负责 `close()`）。
- **自定义用户目录**：替换默认用户或验证插件时，可自行绑定 `notificationUserLocalesToken`（为 `notify()` 提供收件人语言）或 `userPhoneDirectoryToken`（为短信渠道解析用户 E.164 已验证手机号）。
- **Web Push 服务端钩子（`webPushServiceToken`）**：通过 `beforeSend(name, hook)` 在单次投递前执行业务鉴权或前台接管拦截（消息显式指定名称但钩子未注册时 fail-closed 拒绝），通过 `afterSubscribe(name, hook)` 在浏览器订阅保存后执行初始化。
- **配套前端扩展点**：为自定义渠道补充图标、测试提示或个人偏好页专属区块，可在客户端使用 `@nocobase/app-plugin-notification/client` 的 `notificationChannelTypesToken` 与 `notificationPreferenceSectionsToken`；为通知模板定制站内信详情卡片或待办来源，可使用 `@nocobase/app-plugin-notification-in-app/client` 的 `inboxRenderersToken`、`inboxSourcesToken` 与 `@nocobase/app-plugin-notification-in-app/realtime` 主题 `notifications:in-app`。

### 集成与运行约束

- **插件注册顺序**：在 `server/plugins.ts` 中，`@nocobase/app-plugin-notification/server` **必须位于所有渠道插件之前**，并确保宿主 [后台任务](jobs.md) 执行器可用。
- **热更新与重启边界**：`notification.channels.**`（其中 `inbox` 受保护不可删除）、`notification.retry.*` 与 `notification.rateLimits.*` 支持在线热生效；**`notification.jobs`（指定通知投递使用的后台任务后端名）不可在线写入，修改后必须重启生效**。
- **权限与弹出定制**：核心插件注册设置资源 `notification`，含 `read`、`manage`（敏感）与 `configure`（敏感）三个动作；需要深度接管内置路由或页面时，执行 `pnpm nocobase plugin eject notification` 按需弹出。

## 相关文档

- [后台任务](jobs.md)：通知异步投递与有界重试所依赖的执行器与 Redis 多实例配置
- [实时通信](realtime.md)：站内信未读角标实时刷新的 WebSocket 失效通知
- [配置](configuration.md)：`defineConfigVariant`、密钥脱敏与在线热更新机制
- [授权](authorization.md)：设置资源 `notification` 的权限控制
- [多语言](i18n.md)：服务端通知文案渲染与客户端多语言资源
- [服务 Token 索引](../../reference/service-tokens.md)：通知与发信器相关服务 Token 导入路径速查
- [通知](../../../manual/foundation/notifications.md)：内置渠道配置、通知模板预览、发送记录与个人偏好指南
- [邮箱](../../../manual/foundation/mail.md)：面向个人与团队收发往来邮件的独立邮箱同步插件
