---
title: "Notification providers"
description: "Configure email, Feishu group bot, DingTalk group bot and SMS notification channels."
deprecated: true
---

## Capabilities

`@nocobase/app-plugin-notification-providers` adds email, Feishu group bot, DingTalk group bot and SMS channels to [Notifications](notification.md), and declares settings form fields for each channel so it can be configured online in **System settings › Communications › Notifications**.

### Channel types

| `type` | Purpose | Message and configuration |
| --- | --- | --- |
| `email` | Email through the application mailers (`mailers`, SMTP or Resend) | Recommended; reference a named mailer through `mailer`, following `mailers.default` when omitted; messages need email recipients, `subject` and `text` or `html` |
| `feishu-webhook` | Feishu group bot webhook | `text` and an optional complete HTTP(S) `target`; optional `secret` (UI label **Signing secret**) |
| `dingtalk-webhook` | DingTalk group bot webhook | `text` and an optional complete HTTP(S) `target`; optional `secret` (UI label **Signing secret**) |
| `sms` | Template SMS through Alibaba Cloud SMS (`aliyun`) or Tencent Cloud SMS (`tencent`) | Requires an SMS signature, an approved template and cloud credentials; sending to or testing with application users needs the verification plugin to supply verified phone numbers |
| `smtp` / `resend` | Legacy inline email channels (kept for compatibility only, no longer offered for new channels) | Same as `email`, with credentials written directly under the channel |

Several channels may share a type with independent credentials. Prefer `type`; the legacy `provider` alias must match it when both are present.

## Scenarios and examples

### Example: separate business notices and operational alerts

Add an email channel (such as `system-email`) and a Feishu group bot channel (such as `ops-feishu`) in **System settings › Communications › Notifications**; credentials fixed by the deployment can come from `config.yml` or environment variable mappings. Business reminders to application users use `notify()`, and operational alerts go to `ops-feishu` through `notification.send()`.

Email accepts an address or address array. Group bot webhooks reject `to`, since configuration determines the destination. Feishu and DingTalk require official HTTPS webhook hosts and follow no redirects.

**Development prompt** (for a Coding Agent working in the application directory):

```prompt
Set up business email notifications and operational Feishu group alerts separately: business approvals email the relevant members through a notification template, operational errors go to the alert group through a Feishu group bot, and both channels can be checked with the test button in System settings.
```

**Done when**: Test email and Feishu group alerts reach their separate destinations, and credential failures can be located in the **Delivery log**.

## Key principles and implementation

These are the integration areas and expected interface changes for this example. They describe development work; use the actual file layout of your application.

| Integration area | Code or configuration change | UI and behavior change |
| --- | --- | --- |
| Server plugins and notification config | Register the Server provider plugin; add channels on the page or declare them in `config.yml` | Channels can be managed and tested online in **System settings › Communications › Notifications › Channels** |
| server/config/mailers.ts and environment variables | Map variables with `mailerEnvironment` when the deployment fixes credentials | Fields set by environment variables are read-only on the page |
| Business notification triggers | Business reminders call `notify()`; group alerts call `send()` | Each kind of message reaches its own destination |

### Configure a channel

Register it after the notification Server plugin. Besides adding channels online in **System settings › Communications › Notifications**, you can declare `mailers` and `notification.channels` in `config.yml`:

```yaml
mailers:
  default: system
  system:
    provider: smtp
    host: smtp.example.com
    port: 587
    from: notifications@example.com
notification:
  channels:
    system-email:
      type: email
      # mailer: system
```

YAML values are literal; `${...}` is not expanded. The default template maps `MAILERS_DEFAULT` and `MAILERS_SYSTEM_*` (such as `MAILERS_SYSTEM_PASSWORD` and `MAILERS_SYSTEM_API_KEY`) through `mailerEnvironment('system', 'MAILERS_SYSTEM')` in `server/config/mailers.ts`; `SMTP_PASSWORD` and `RESEND_API_KEY` apply only to legacy inline email channels.

## AI development constraints and verification

### Plugin-specific development constraints

- Distinguish channel names from `type`. YAML does not expand environment placeholders into credentials.
- Retain official webhook-host and redirect validation rather than disabling it to pass a test.
- Check authentication failures, recipient formats and delivery records using controlled test destinations.

### Verify and extend

Verify channels with the **Test** button, a business flow or a trusted server call, and inspect the [Delivery log](notification.md). Successful configuration does not establish successful delivery.

To add a custom channel type, implement `ChannelInstance` and register it with `registry.registerChannelType()`. For the type to appear in settings and take part in `notify()`, declare `fields`, `label`, `summarize()`, `diagnose()`, `settingsEntry`, `resolveUsers()` and `compose()` on the class. [In-app notifications](in-app.md) and [Web push](web-push.md) come from separate plugins. To connect members' personal mailboxes, see [Mailboxes](mail.md).

These are acceptance requirements for your integration, not claims of completed live verification. Ask the Agent to report actual changes, executed checks and unverified items. See [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing) and [Testing](../../developing-apps/testing-and-acceptance.md) for project guidance, Skills and shared checks.

Source: [public plugin entries and implementation](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-notification-providers).
