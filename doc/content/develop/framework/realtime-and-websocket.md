---
title: Realtime messaging and WebSocket
metaDescription: Use @nocobase/realtime for topic declarations, authorized subscriptions, and client refresh hooks, and @nocobase/app-websocket for WebSocket upgrades and protocol adaptation.
---

`@nocobase/realtime` delivers business invalidations to subscribed pages through shared server and client services. `@nocobase/app-websocket` defines the socket interface shared by hosts and applications and adapts Node HTTP Server upgrades. Prefer realtime topics for page updates; use the WebSocket layer when implementing a host or another protocol.

## Realtime topics and subscriptions

Applications normally share `realtimeServiceToken` from `@nocobase/app-server/realtime`; components reuse the client runtime's connection.

### Application and plugin integration

In server Provider `boot()`, pass `app.container` to declare the topic owned by this module:

```ts
import { realtimeServiceToken } from '@nocobase/app-server/realtime';
import type { ServiceResolver } from '@nocobase/service-provider';

export function registerOrderInbox(container: ServiceResolver) {
  const realtime = container.resolve(realtimeServiceToken);
  return realtime.defineTopic<{ changed: true }, 'user'>(
    'orders:inbox',
    { audience: 'user' },
  );
}
```

Retain the topic handle and call `inbox.publishFor(userId, { changed: true })` after the business change commits. Select `userId` from server-authorized recipients rather than trusting an arbitrary request field. During Provider shutdown, call `inbox.close()` to release the owned topic. The host starts and closes the shared service and transport.

Applications and plugins use the same approach and must avoid topic-name collisions. Client pages and components subscribe without declaring the server topic again.

### Declaring topics and authorization

This standalone example demonstrates declaration, publication, and cleanup. In an application, declare topics in Provider `boot()` and let the host manage connections:

```ts
import { createRealtimeService } from '@nocobase/realtime/server';

const realtime = createRealtimeService({ namespace: 'orders-demo' });
const inbox = realtime.defineTopic<{ changed: true }, 'user'>(
  'orders:inbox',
  { audience: 'user' },
);
await realtime.setup();
try {
  await inbox.publishFor('user-1', { changed: true });
} finally {
  inbox.close();
  await realtime.close();
}
```

A `user` audience targets the named user. Subscription identity comes from authentication on the connection; clients cannot choose a user audience. `public` topics allow shared subscriptions and can require sign-in with `authenticated: true`. Sign-in alone does not grant access to every business record.

Use `defineTopicFamily()` and `authorize()` for resource-scoped subscriptions, sharing the HTTP access policy. Authorization runs at subscription and delivery, so revoked access cannot persist through an old subscription. Declare topics before use; unknown topics are rejected.

### Refreshing pages on the client

```tsx
import { useRealtimeRefresh } from '@nocobase/app-client';

export function OrderUpdates({
  refresh,
}: {
  refresh: (signal: AbortSignal) => Promise<void>;
}) {
  useRealtimeRefresh('orders:inbox', refresh, { delayMs: 100 });
  return null;
}
```

`refresh` reads current state through an authorized API and returns its Promise. The hook schedules reads after subscription readiness and changes, coalesces bursts, and cleans up on unmount. Disable inactive pages with `enabled: false` or a null topic. Do not create a connection per component.

Use `useRealtimeTopic()` for raw events and subscription state. A low-level `watch()` becomes `subscribed` only after acknowledgement; `onReady` runs again after reconnect acknowledgement. An open WebSocket does not prove a particular topic is subscribed.

### Delivery boundaries

Events are transient invalidations with no reconnect replay. Include only enough information to refresh. Keep authoritative state in the database and API. A publication receipt does not acknowledge browser delivery; publication failure cannot undo a business transaction that already committed.

The default `inMemory` broker is local to one service instance. Multiple processes need Redis Pub/Sub with a shared namespace. Matching namespaces do not connect memory brokers. Never skip publication based on local subscriber counts: another instance may have subscribers.

Payloads must be finite, acyclic JSON data; connections, functions, and `Date` objects cannot be sent directly. Reconnect and clear previous-account caches after sign-in, sign-out, or identity changes.

## WebSocket protocols and adapters

### Responsibilities

| Layer | Responsibilities |
| --- | --- |
| WebSocket adapter | HTTP upgrade, connection lifecycle, message limits, and native ping/pong |
| Realtime protocol | Topic subscriptions, acknowledgements, identity and resource authorization, delivery, and subscription recovery |

The Node adapter uses `ws` in `noServer` mode so an existing HTTP server decides whether to accept an upgrade. An `AppWebSocketHandler` takes a `Request` and returns event handlers, a rejection `Response`, or an empty result when it does not handle the request.

### Connection interface

`AppWebSocket` exposes `url`, `protocol`, `readyState`, optional `bufferedAmount`, and `send()` and `close()`. Handlers implement `onOpen`, `onMessage`, `onClose`, and `onError`; messages are strings or `ArrayBuffer` values.

Hosts identify upgrades with `isWebSocketUpgrade()`, convert requests through `createWebSocketUpgradeRequest()`, then call `acceptWebSocketUpgrade()` or `rejectWebSocketUpgrade()`. Ordinary apps and plugins do not need another WebSocket server.

### Paths, proxies, identity, and cleanup

Realtime uses `/ws` inside the application; external paths may include a mount prefix. Use host URL resolution instead of hard-coding deployment prefixes. A normal HTTP request to this path returns an upgrade-required response.

Reverse proxies must forward upgrades, preserve the correct external host and protocol, and allow sufficient idle time. The application adapter rejects cross-origin browser connections. Incorrect origin or protocol rewriting can therefore reject a handshake.

The application adapter resolves identity at handshake and rechecks session validity during later activity and idle checks. A user ID in a URL is not authentication. Custom adapters own origin checks, authentication, message limits, and heartbeats.

Release subscriptions and listeners on close or error and terminate connections during shutdown. Bound output buffering to avoid unlimited accumulation for slow clients. A connected socket only establishes transport; topic authorization and message validation remain protocol responsibilities.

## Interfaces and implementation

- [Realtime contracts and hooks](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/realtime/README.md)
- [Host WebSocket integration and realtime transport](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/realtime/websocket.ts)
- [Host realtime service contract](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-server/src/realtime/types.ts)
- [WebSocket interfaces and Node adapter](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-websocket/src/index.ts)
