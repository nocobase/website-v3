---
title: "Web push"
description: "Configure browser subscriptions, device preferences and Web Push delivery."
deprecated: true
---

## Capabilities

`@nocobase/app-plugin-notification-web-push` adds browser-device delivery, VAPID configuration, subscriptions, a Service Worker and a device management block. [Notifications](notification.md) owns delivery and retries.

The Client plugin mounts the **Push devices** block in **Personal settings › Account › Notifications**. The default template already includes the installation manifest, `push` configuration, the `webPush` channel and `unsubscribeDevice()` cleanup on sign-out. To put device management on a custom page, mount the exported `PushPreferences` separately.

## Scenarios and examples

### Example: an order reminder

For pushes to application users, register a notification template with a `'web-push'` policy in the business plugin and call `notify()`. The runtime resolves the member's enabled devices, adds the application's public mount prefix and truncates overlong text to fit the payload limit.

To send to specific devices directly, look them up with `webPushServiceToken.subscriptions.forUser(userId)` and call `notification.send()`:

```ts
messages: {
  webPush: {
    to: [{ id: deviceId, userId }],
    title: 'Order needs attention',
    body: 'Open the order for details.',
    url: '/main/orders/123',
    dedupeKey: 'order:123:pending',
  },
}
```

When sending directly, `url` must include the application's public mount prefix and stay inside the application; oversized payloads are rejected rather than truncated.

**Development prompt** (for a Coding Agent working in the application directory):

```prompt
Add browser push reminders for pending order events: keep the app's built-in push device settings, open the matching order detail page when the system notification is clicked, and verify device subscription, pausing, test pushes and what happens when permission is denied.
```

**Done when**: A subscribed test device displays the reminder and opens the correct order; paused devices stop receiving it.

## Key principles and implementation

These are the integration areas and expected interface changes for this example. They describe development work; use the actual file layout of your application.

| Integration area | Code or configuration change | UI and behavior change |
| --- | --- | --- |
| Push keys and contact address | Generate or configure them in **System settings › Communications › Notifications › Runtime settings › Browser push**, or set them through environment variables | Browsers can read the public key and create push subscriptions |
| Notification template and trigger | Declare a `'web-push'` policy in the template and call `notify()` | Members turn push on and manage devices in personal settings; system notifications open the order in the application |
| Non-default template integration (optional) | Compose `pushConfig` and a manifest, and call `unsubscribeDevice()` on sign-out | Supply the push runtime and cleanup a custom host needs |

### Integration

The default template already registers the plugin, configures `server/config/push.ts` and `channels.webPush`, links the manifest in its HTML and calls `unsubscribeDevice()` on sign-out. For a manual integration in a non-default template:

1. Register the Server plugin after Authentication, Authorization and Notifications, register Client and apply migrations.
2. Compose `pushConfig` from `/server` under the application's `push` configuration and declare `notification.channels.webPush: { type: 'web-push' }`.
3. Provide an installation manifest and call `unsubscribeDevice(api, base, userId)` during sign-out. If you don't use the built-in **Personal settings › Account › Notifications**, mount `PushPreferences` from `/client` on a custom page.

`push.privateKey` and `push.contact` can be generated or changed online in **System settings › Communications › Notifications › Runtime settings › Browser push** (or fixed in the deployment with `WEB_PUSH_PRIVATE_KEY` and `WEB_PUSH_CONTACT`); keep `SECRETS_KEYS` for encrypting device subscriptions. After a new private key is saved, existing subscriptions stop receiving pushes, and browsers resubscribe automatically the next time they open the application. Also configurable:

- `push.maxDevices` / `WEB_PUSH_MAX_DEVICES`: maximum subscribed devices per person (default `20`).
- `push.proxyUrl` / `WEB_PUSH_PROXY_URL`: HTTP, HTTPS or SOCKS5 proxy for outbound pushes.

Use HTTPS in production (`localhost` works for local development). The worker is served at `/push-worker.js` below the application mount.

### Device preferences

Members subscribe the current device under **Push devices** in **Personal settings › Account › Notifications**, and can **Pause**, **Resume**, **Send test** or **Remove** it; on iOS/iPadOS, add the application to the home screen before turning push on.

`/api/webPush` exposes `/key`, `/subscriptions` and `/subscriptions/:id/test`, returning the current user's device summaries.

## AI development constraints and verification

### Plugin-specific development constraints

- Keep the VAPID private key persistent, and do not return subscription endpoints or encryption keys from device APIs.
- When sending directly, use internal, mount-prefixed URLs. `dedupeKey` replaces visible notifications, not event idempotency.
- Test denied permission, paused and expired devices, and actual display on a real device. Push gateway acceptance is not proof of browser display.

### Verification and boundaries

Test missing permissions, absent or paused subscriptions, expired devices and actual browser receipt. `POST /api/webPush/subscriptions/:id/test` sends once: `202` means the push gateway accepted it (not that the browser displayed it), and each user can test at most once every 30 seconds. HTTP `404`/`410` removes invalid subscriptions; other outcomes follow notification retry rules.

`dedupeKey` replaces visible notifications with the same tag; it does not replace business idempotency. Oversized final payloads of direct sends are rejected. The plugin supplies no offline cache or application-specific foreground reminder coordination.

Related: [Notifications](notification.md), [In-app notifications](in-app.md), [Manage plugins](../../developing-apps/manage-plugins.md).

These are acceptance requirements for your integration, not claims of completed live verification. Ask the Agent to report actual changes, executed checks and unverified items. See [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing) and [Testing](../../developing-apps/testing-and-acceptance.md) for project guidance, Skills and shared checks.

Source: [public plugin entries and implementation](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-notification-web-push).
