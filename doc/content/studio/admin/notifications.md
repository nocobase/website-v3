---
title: Notifications
metaDescription: Configure SMTP and Resend email services, HTTPS Web Push notifications, and Feishu/DingTalk webhook channels in Studio's config.yml.
---

Studio notifies relevant members whenever a task enters review, an Agent asks a question, or an approval is needed so collaboration never stalls. Beyond built-in in-app reminders, email delivery, Web Push, and group bot channels are all configured on the server in `config.yml`:

| Channel | Server setup required | Best for |
| --- | --- | --- |
| In-app reminders | None | **My tasks** badge count, sound alerts, and browser desktop notifications |
| Email | `app.publicOrigin` and `mailers` in `config.yml` | Team invitation emails and password reset flows |
| Web Push | HTTPS, `app.publicOrigin`, and `push` in `config.yml` | Delivering task and session reminders when the browser is closed or a phone is locked |

For instructions on enabling sound alerts, desktop notifications, and subscribing phones or desktop browsers under **Account settings › Notifications**, see [Members and roles](members-and-roles.md#personal-settings).

![Enable alerts and subscribe devices under notification preferences](https://static-docs.nocobase.com/studio-en-notifications-20261111-normal-2x.webp)

<span id="invitation-email"></span>

## Email service configuration

Sending member invitations and password reset emails requires configuring both the external origin `app.publicOrigin` (scheme, hostname, and optional port—without `/main`) and a mail service under `mailers` in `config.yml`. If you configure `mailers` without `app.publicOrigin`, Studio will not send emails, though administrators can still copy invitation links manually from the invite dialog.

### SMTP configuration example

```yaml
app:
  publicOrigin: https://studio.example.com

mailers:
  default: system
  system:
    provider: smtp
    host: smtp.example.com
    port: 587
    secure: false
    auth:
      user: notifications@example.com
      pass: replace-with-smtp-password
    from: "Studio <notifications@example.com>"

auth:
  emailAndPassword:
    enabled: true
    autoSignIn: false
    disableSignUp: true
  passwordReset:
    enabled: true
```

- Make sure `port`, TLS mode (`secure`), and the sender address (`from`) match your email provider's requirements.
- In production, inject the SMTP password via the `MAILERS_SYSTEM_PASSWORD` environment variable. See the [Configuration reference](../reference/config.md) for the full list of environment variable overrides.

### Resend configuration example

To use Resend instead of SMTP, replace the `mailers` section with the configuration below (do not mix SMTP fields into a Resend mailer):

```yaml
mailers:
  default: system
  system:
    provider: resend
    apiKey: replace-with-resend-api-key
    from: "Studio <notifications@example.com>"
```

Invitation and password reset emails both default to `mailers.default`. To route them through separate mailers, set `users.invitations.mailer` and `auth.passwordReset.mailer` in `config.yml`.

### Apply and verify email delivery

Save `config.yml`, make sure the container user can read it, and recreate the Studio container:

```bash
docker compose up -d --force-recreate studio
```

Verify both email flows:

1. Open **Settings › Members & permissions › Members** and send an invitation to a test mailbox. Confirm the email arrives and its link points to the right Studio URL.
2. Sign out, click **Forgot password** on the sign-in page, and confirm you receive the reset email and can set a new password.

> [!NOTE]
> A **Submitted** confirmation in the UI only means Studio accepted the request—not that the message reached the inbox. If no email arrives, check sender authorization, spam folders, and server logs, and never share log excerpts containing passwords or reset links publicly.

## Web Push configuration

Web Push uses the standard VAPID protocol so members still receive action-needed reminders even when their browser tab is closed or their phone is locked. Two prerequisites are required:

1. **Serve Studio over HTTPS**: `app.publicOrigin` must be an externally reachable `https://` origin. Plain `http://` LAN addresses cannot register push subscriptions (`localhost` works only for local development).
2. **Configure a persistent VAPID private key and contact address**: Generate a 32-byte P-256 private key (encoded as base64url or 64 hexadecimal characters), set `push.privateKey` in `config.yml` (or pass `WEB_PUSH_PRIVATE_KEY`), and set `push.contact` to an operations email (`mailto:`) or HTTPS URL.

```yaml
push:
  privateKey: replace-with-32-byte-p256-private-key
  contact: mailto:admin@example.com
  # Optional proxy if your server needs one to reach browser push gateways:
  # proxyUrl: socks5://proxy.example.com:1080
```

Without `push.privateKey`, members cannot subscribe devices in their notification settings. Once enabled, mobile and desktop browsers that support home-screen installation (PWA) also display a pending-item badge count on the app icon. Members can send a test push from **Account settings › Notifications** to verify gateway connectivity.

> [!WARNING] Preserve your push private key
> Changing `push.privateKey` invalidates every existing device subscription and forces all members to resubscribe. Store and back up this key alongside `secrets.keys`, and never commit it to a repository.

## Group bots and other channels

In addition to the built-in in-app channel (`type: in-app`) and email channel (`type: email`), `notification.channels` in `config.yml` supports Feishu (`feishu-webhook`) and DingTalk (`dingtalk-webhook`) group bot webhooks:

```yaml
notification:
  channels:
    inbox:
      type: in-app
    # Configuring mailers does not automatically create an email notification channel; declare one explicitly if needed:
    # system-email:
    #   type: email
    #   mailer: system
    # ops-feishu:
    #   type: feishu-webhook
    #   webhookUrl: https://open.feishu.cn/open-apis/bot/v2/hook/replace-with-token
    # ops-dingtalk:
    #   type: dingtalk-webhook
    #   webhookUrl: https://oapi.dingtalk.com/robot/send?access_token=replace-with-token
```

Studio's built-in collaboration alerts use in-app reminders, email, and Web Push by default. See the [Configuration reference](../reference/config.md) for the full schema when wiring custom or extended channels.
