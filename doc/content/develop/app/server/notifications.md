---
title: Notifications
metaDescription: "Build server-side notification capabilities in NocoBase 3: call notify(), send(), and sendTransient() and track delivery status, extend notification templates (with online editable copy and per-channel variants), and extend notification channels via ChannelInstance, defineConfigVariant, and smsProviderRegistryToken."
---

The NocoBase 3 default template ships with the notification core and built-in channels including in-app inbox, email, SMS, group bots, and browser push. Server-side development centers on three areas: **sending notifications and tracking status**, **extending notification templates**, and **extending notification channels**.

> [!TIP]
> To configure built-in channels, view delivery logs, or manage personal preferences in the admin UI, see [Notifications](../../../manual/foundation/notifications.md). For members connecting personal or team mailboxes to send and receive email threads, see [Mail](../../../manual/foundation/mail.md). For SMS verification codes and phone binding, prefer the verification plugin when `@nocobase/app-plugin-verification` is installed.

## Sending notifications and tracking status

Resolve `notificationServiceToken` (`@nocobase/app-plugin-notification/server`) from the container and choose the method matching the recipient type and sensitivity:

| Method | Recipients | Delivery mechanism and use case |
| --- | --- | --- |
| `notify(kind, input)` | In-app user IDs | **Recommended**. Routes by notification template policy and user preferences, retries asynchronously via [Background jobs](jobs.md), and records delivery logs |
| `send(input)` | Native addresses or group webhooks | Targets named channels directly; suited for external emails, phone numbers, or fixed group bots |
| `sendTransient(input)` | Native addresses | **Not persisted, not enqueued, not retried automatically**. Use exclusively for one-time sensitive credentials or temporary sign-in links |

```ts
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';

const notifications = app.container.resolve(notificationServiceToken);

// 1. For system users: use a notification template (recommended)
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

// 2. For external addresses or fixed group bots: send directly by channel name
await notifications.send({
  idempotencyKey: `deploy:${releaseId}`,
  messages: {
    'ops-feishu': {
      title: 'Deployment complete',
      text: `Release ${releaseTag} is now live.`,
      target: { type: 'url', url: 'https://apps.example.com/deployments/42' },
    },
  },
});

// 3. One-time sensitive credentials: in-memory direct send only (never use notify / send)
const [result] = await notifications.sendTransient({
  channel: 'system-sms',
  message: {
    to: '+8613800138000',
    template: 'code',
    params: { code: oneTimeCode },
  },
});
```

- **Idempotency and conflict protection**: Duplicate events must reuse the same `idempotencyKey`. Reusing the same key with changed recipients, data, or message payload throws `NotificationIdempotencyConflictError` (`IDEMPOTENCY_KEY_CONFLICT`).
- **Deep links and source attribution**: Pass relative in-app paths in `target` without the deployment mount prefix; once `app.publicOrigin` is configured, the platform automatically builds the full `targetUrl` for email templates. `source.label` is used for searching and displaying delivery logs; do not place it inside the message body.
- **Status observation and retries**: Successful enqueueing does not mean the message has been delivered. Track delivery state with `getByIdempotencyKey()`, `getNotification()`, and `onStatusChanged()`. Only terminal `failed` deliveries can be retried via `retryDelivery({ deliveryId, reason })`; for `unknown` outcomes caused by network timeouts, verify the external result first before deciding whether to resend.

## Extending notification templates

**Notification templates (referred to as `kind` in code and APIs)** are registered in code by the module that owns the business event. Once registered, they appear automatically under **System settings › Notifications › Notification templates** and **Personal settings › Notifications**.

### 1. Register a basic notification template

In `ServiceProvider.boot()`, resolve `notificationTemplateRegistryToken` (aliased as `notificationKindRegistryToken`), call `register()`, and invoke the returned unregister callback in `shutdown()`:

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
      category: 'Orders',
      categoryKey: 'orders',
      name: 'Order approved',
      trigger: 'Sent when an order is approved',
      recipients: 'Order owner',
      businessRule: 'Triggered every time an approval completes',
      locales: ['en-US', 'zh-CN'],
      languagePolicy: "Sent in the recipient's language, falling back to English by default",
      variables: [{ name: 'orderNo', description: 'Order number' }],
      channels: { 'in-app': 'required', email: 'on', 'web-push': 'off' },
      content: ({ locale, data, channelType, targetUrl }) => {
        const orderNo = String(data.orderNo);
        const link =
          channelType === 'email' && targetUrl ? `\n${targetUrl}` : '';
        if (locale === 'zh-CN') {
          return {
            title: `订单 ${orderNo} 已审批通过`,
            body: `订单 ${orderNo} 已通过审批，可继续后续处理。${link}`,
          };
        }
        return {
          title: `Order ${orderNo} approved`,
          body: `Order ${orderNo} has been approved and is ready for the next step.${link}`,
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

- **`content()` and `sample` requirements**: `content()` must be a pure function (returning only `{ title, body, html? }`, with no database queries or external API calls). You must also supply synthetic preview data via `sample` (or provide `render` / `applicationTemplate`); otherwise `register()` throws a validation error.
- **`categoryKey`**: Used to filter in-app messages by category. When omitted, it is derived from the default text of `category`; set it explicitly if the display label may change.

### 2. Control channel routing modes and locales

Notification templates support three channel declaration modes depending on the business scenario:

| Mode | `channelSelection` and `channels` syntax | Use case |
| --- | --- | --- |
| **User preferences (default)** | Omitted or `'recipient'`, `channels: { 'in-app': 'required', email: 'on', 'web-push': 'off' }` | Standard user alerts; `'required'` is always sent, `'on'` / `'off'` are user-configurable, and **`in-app` is always required** |
| **Sender-specified** | `channelSelection: 'sender'`, `channels: ['in-app', 'email']` | Channels are decided per send by business rules or workflow nodes; `notify()` requires `channelTypes` and the template does not appear in personal preferences |
| **Catalog-only** | `channels: () => [...]` plus `render(locale, 'definition' \| 'sample', channelType?)` | Targets external emails without user accounts (such as user invitations); business code calls `send()` directly while the admin UI displays and previews the template |

Admin UI display fields (`category`, `name`, `trigger`, `variables[].description`, `variables[].group`) accept either plain strings or `{ ns, key, defaultValue }` objects translated by the frontend's matching namespace resource for the active UI language. If a single notification body includes all declared locales together, set `localeMode: 'combined'`.

### 3. Enable online copy editing in the admin UI (`applicationTemplate`)

By default, registered template copy is read-only in code. To let administrators fine-tune titles and bodies, insert variables, and preview drafts live under **System settings › Notifications › Notification templates**, provide `applicationTemplate` when registering:

```ts
applicationTemplate: {
  byChannel: true, // Optional: store separate versions per channel type + locale
  async read(locale, channelType) {
    // Return current persisted overrides, built-in defaults, and revision number
    const stored = await loadOverride('orders.approved', locale, channelType);
    return {
      revision: stored.revision,
      defaults: defaultText(locale, channelType),
      overrides: stored.overrides, // { title?, body? }
    };
  },
  async save(locale, overrides, revision, actor, channelType) {
    // Validate placeholders and save with optimistic locking by revision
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
    // Substitute synthetic sample data into source using the same rendering logic (for draft preview)
    return renderWithData(source, { orderNo: 'ORD-2026-0001' }, channelType);
  },
}
```

- Clearing `title` or `body` in the admin UI restores the built-in copy. Admin saves include `revision` to prevent concurrent overwrites; returning `'conflict'` causes the API to respond with HTTP `409`.
- Persisting overrides and applying them at delivery time is the template contributor's responsibility: `content()` should read any saved override before rendering.

## Extending notification channels

Custom notification channels register a class implementing the `ChannelInstance` interface with the core—no abstract base class inheritance is required. The core runtime automatically manages per-channel instance caching, queue scheduling, leases, and retries.

### 1. Implement and register a minimal custom channel

A minimal custom channel defines a static `type`, an optional synchronous `validateConfig()`, and three instance methods: `validateMessage()`, `prepare()`, and `send()`:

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
  static readonly label = 'Team Webhook';

  static validateConfig(config: TeamWebhookConfig): void {
    const url = new URL(config.endpoint);
    if (url.protocol !== 'https:' || url.hostname !== 'hooks.example.com') {
      throw new Error('Webhook endpoint must use a trusted HTTPS domain.');
    }
    if (!config.apiKey?.trim()) {
      throw new Error('apiKey configuration is required.');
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
      throw new Error('Message text must not be empty.');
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
            message: 'The team webhook rejected the message.',
          },
        };
      }
      return {
        status: 'submission_unknown',
        error: { category: 'provider', message: 'No explicit acceptance confirmation was received.' },
      };
    } catch {
      return {
        status: 'submission_unknown',
        error: { category: 'network', message: 'Network error; delivery outcome is unknown.' },
      };
    }
  }
}

// Register in ServiceProvider.boot() (legacy registerChannel / registerProvider are deprecated)
export class TeamChannelProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'app/team-channel';

  public override boot(): Promise<void> {
    this.app.container
      .resolve(notificationExtensionRegistryToken)
      .registerChannelType(TeamWebhookChannel);
    return Promise.resolve();
  }
}

// Module augmentation for typed message inference
declare module '@nocobase/app-plugin-notification' {
  interface NotificationChannelSchemas {
    'team-webhook': {
      readonly message: TeamMessage;
      readonly recipient: TeamRecipient;
    };
  }
}
```

`send()` must return one of three statuses strictly according to the external response:

| Returned `status` | Meaning | Retry behavior |
| --- | --- | --- |
| `accepted` | External service explicitly confirmed acceptance (may include `providerMessageId`) | Completes delivery |
| `failed` | Explicitly rejected or never sent; must specify `disposition` | `'same_provider'` retries at the configured interval (optional `retryAfterMs`); `'never'` fails immediately as terminal |
| `submission_unknown` | Request may have been sent without confirmation (such as 5xx, timeout, disconnect) | **Never retried automatically**, preventing duplicate sends |

- **Context and lifecycle**: `ChannelContext` provides `channelName`, `container` (for resolving host services), `publicOrigin`, and `publicBasePath`. Implement `initialize()` for asynchronous connection setup and `close()` to clean up resources owned by the channel (never close host container services). Declare `capabilities: { idempotency: { supported: true, retentionMs? } }` only when the external service genuinely deduplicates by `deliveryId`.
- **Error safety**: Keep `error.code` a stable identifier up to 64 characters; logs persist only `code` and `category` (never write credentials, recipient addresses, or raw third-party responses into errors).

### 2. Integrate with notification templates and user routing (`resolveUsers` and `compose`)

A channel implementing only the three methods above can be invoked only via `send()` by channel name. To let notification templates route automatically to the channel via `notify()`, add three instance methods on the channel class:

```ts
// Add to a custom channel targeting in-app users:
async resolveUsers(
  userIds: readonly string[],
): Promise<ReadonlyMap<string, readonly ChatRecipient[]>> {
  // Batch-lookup each user's external IM ID; omit missing users so the framework skips them as no_recipient
  return lookupChatIds(this.context.container, userIds);
}

compose(
  content: NotificationContent,
  recipients: readonly ChatRecipient[],
): ChatMessage {
  // Map rendered template title / body / target into this channel's send() message shape
  return {
    to: recipients,
    title: content.title,
    text: content.body,
  };
}

recipientKey(recipient: ChatRecipient): string {
  // Recipient identifier used for filtering and redacted display in delivery logs
  return recipient.chatUserId;
}
```

- Fixed-audience channels such as group bots do not need `resolveUsers()`; implementing `compose(content)` alone enables **Test send** on the admin settings page.

### 3. Integrate with the admin settings UI and error guidance

To let administrators add, edit, self-check, and view failure guidance for the channel under **System settings › Notifications › Channels**, add a configuration variant and static channel metadata.

First, declare field writability and secret redaction with `defineConfigVariant()` from `@nocobase/app-server/config`, then attach it to your plugin's `configVariants`:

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
// Register in defineServerPlugin({ ..., configVariants: [teamWebhookVariant] })
```

Next, declare admin form `fields` (supporting `'text' | 'secret' | 'number' | 'switch' | 'select'`, with `optionsFrom` / `optionsWhere` to reference other config sections such as `auth.authenticators`), redacted summaries via `summarize()`, self-checks via `diagnose()`, and error guidance via `describeError()` on the channel class:

```ts
static readonly fields: readonly NotificationSettingField[] = [
  { key: 'endpoint', label: 'Webhook URL', input: 'text', required: true },
  { key: 'apiKey', label: 'API Key', input: 'secret', required: true },
];

static summarize(config: TeamWebhookConfig): readonly ChannelConfigSummaryItem[] {
  return [
    { label: 'Endpoint', value: new URL(config.endpoint).origin },
    { label: 'API Key', value: '***', status: config.apiKey ? 'set' : 'unset' },
  ];
}

diagnose(): readonly ChannelIssue[] {
  // Cheap, side-effect-free check; blocksTest: true disables the test button and displays the reason
  return this.config.apiKey
    ? []
    : [{ message: 'API key has not been configured yet.', blocksTest: true }];
}

static describeError({ code }: ChannelErrorInput): ChannelErrorGuidance | undefined {
  if (code !== 'TEAM_RATE_LIMITED') return undefined;
  return {
    summary: 'External API rate limit exceeded',
    action: 'Retry later, or contact the provider to raise the rate quota for this webhook.',
  };
}
```

### 4. Lightweight extension: Adding an SMS provider only

If you only need to integrate an SMS platform beyond Alibaba Cloud and Tencent Cloud, **you do not need to write a full notification channel class**. Resolve `smsProviderRegistryToken` from `@nocobase/app-plugin-notification-providers/sms` in `ServiceProvider.boot()` to register your provider and reuse the built-in `type: sms` channel's template mapping, phone resolution, and log redaction:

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

After registering, configure `type: sms`, `service: acme`, and the corresponding `acme:` options block in `config.yml`. Custom SMS providers must never log or include `params` in error messages, as they may contain verification codes.

## Advanced extension points and runtime constraints

### Additional optional extension points

- **Shared transactional mailer (`mailSenderFactoryToken`, `@nocobase/app-server/mailers`)**: When you need low-level direct transactional email without notification queues or delivery logs, call `factory.create(name?)` to obtain a dedicated `MailSender` that hot-reloads with `mailers` configuration (the caller is responsible for calling `close()`).
- **Custom user directories**: When replacing the default users or verification plugins, bind `notificationUserLocalesToken` (providing recipient locales for `notify()`) or `userPhoneDirectoryToken` (resolving verified E.164 phone numbers for SMS channels).
- **Web Push server hooks (`webPushServiceToken`)**: Register `beforeSend(name, hook)` to run business authorization or foreground suppression before each delivery (if a message names an unregistered hook, it fails closed), and `afterSubscribe(name, hook)` to run initialization after a browser subscription is saved.
- **Companion frontend extension points**: To add custom channel icons, test hints, or dedicated preference sections in the UI, use `notificationChannelTypesToken` and `notificationPreferenceSectionsToken` from `@nocobase/app-plugin-notification/client`. To customize in-app inbox detail cards or pending-task sources for templates, use `inboxRenderersToken` and `inboxSourcesToken` from `@nocobase/app-plugin-notification-in-app/client` alongside the realtime topic `notifications:in-app` from `@nocobase/app-plugin-notification-in-app/realtime`.

### Integration and runtime constraints

- **Plugin registration order**: In `server/plugins.ts`, `@nocobase/app-plugin-notification/server` **must appear before all channel plugins**, and the host [Background jobs](jobs.md) executor must be available.
- **Live updates vs. restart boundaries**: `notification.channels.**` (where `inbox` is protected and cannot be deleted), `notification.retry.*`, and `notification.rateLimits.*` take effect live without a restart. **`notification.jobs` (selecting the background jobs backend used for notification delivery) is not writable online and requires a restart after changes.**
- **Permissions and ejecting**: The core plugin registers the settings resource `notification` with three actions: `read`, `manage` (sensitive), and `configure` (sensitive). When you need deep customization of built-in routes or pages, run `pnpm nocobase plugin eject notification` to eject on demand.

## Related documentation

- [Background jobs](jobs.md): The executor and Enterprise Redis multi-instance setup behind asynchronous notification delivery and bounded retries
- [Realtime](realtime.md): WebSocket invalidation signals powering live in-app inbox unread badges
- [Configuration](configuration.md): `defineConfigVariant`, secret redaction, and live online configuration updates
- [Authorization](authorization.md): Access control for the `notification` settings resource
- [Internationalization](i18n.md): Server-side notification rendering and client locale resources
- [Service tokens](../../reference/service-tokens.md): Quick reference for notification and mailer service token import paths
- [Notifications](../../../manual/foundation/notifications.md): Admin guide to built-in channel setup, template previews, delivery logs, and personal preferences
- [Mail](../../../manual/foundation/mail.md): Standalone mailbox synchronization plugin for personal and team email threads
