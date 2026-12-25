---
title: Realtime
metaDescription: "Push lightweight live invalidation signals over WebSocket with @nocobase/realtime and realtimeServiceToken in NocoBase 3, and scale broadcasts across instances with Enterprise Redis Pub/Sub and resync recovery."
---

`@nocobase/realtime` pushes lightweight, transient invalidation signals or replaceable snapshots over WebSocket so open browser pages refetch fresh data through authorized APIs.

When a workflow requires durable domain events bound atomically to a database transaction and idempotent consumption, use [Message broker](message-broker.md). For one-off background work or scheduled jobs, use [Background jobs](jobs.md) or [Queues](queues.md).

## Server architecture and messaging boundary

When `Application` is constructed without a custom `options.websocket`, the framework automatically wires three pieces:

1. Registers `RealtimeProvider` (providing `realtimeServiceToken` and `realtimeBrokerRegistryToken`, with the built-in `inMemory` broker as default).
2. Registers the default WebSocket upgrade route at `/ws` and delegates live connections to `RealtimeService`.
3. Registers `webSocketRegistryToken` (from `@nocobase/app-server/application`) so services and plugins can mount dedicated WebSocket handlers on custom paths.

Passing a custom `options.websocket` to `Application` disables all three defaults so the application can manage upgrades and realtime transport itself.

`@nocobase/realtime` is intentionally **server-to-client, best-effort, and non-persistent**:

- Clients can only send subscribe and unsubscribe control frames; sending a `publish` frame from a client is rejected with `PUBLISH_FORBIDDEN`.
- Publish small invalidation signals (such as record IDs or version numbers) rather than sensitive fields or full domain aggregates; clients refetch through authorized endpoints.
- `subscriptionCount(topic)` counts **local subscribers in the current process only** and must never be used to skip publishing across a multi-instance cluster.

## Declaring topics and authorization

Resolve `realtimeServiceToken` from `@nocobase/app-server/realtime` and declare static topics or parameterized topic families during service startup. Clients cannot subscribe to undeclared topics.

### defineTopic and topic naming rules

Every topic name must match `/^[a-z][a-z0-9:-]{0,127}$/`: it starts with a lowercase ASCII letter, has at most 128 characters, and contains only lowercase letters, digits, colons `:`, and hyphens `-`. Uppercase letters (such as camelCase `orderDetails`) or underscores throw `INVALID_TOPIC`.

`defineTopic(topic, options)` supports two audience modes:

- `audience: 'public'`: broadcast topic whose handle exposes `publish(payload)` for all authorized subscribers on that topic.
- `audience: 'user'`: per-user topic that requires an authenticated principal and exposes `publishFor(userId, payload)`, delivering only to connections owned by `userId`.

```ts
import type { ServiceProvider } from '@nocobase/service-provider';
import {
  realtimeServiceToken,
  type RealtimePublicTopic,
  type RealtimeUserTopic,
} from '@nocobase/app-server/realtime';

interface OrderListInvalidation {
  readonly orderId: string;
  readonly action: 'created' | 'updated' | 'paid';
}

interface InboxBadgePayload {
  readonly unreadCount: number;
}

export class OrdersRealtimeProvider implements ServiceProvider {
  public orderListTopic!: RealtimePublicTopic<OrderListInvalidation>;
  public inboxBadgeTopic!: RealtimeUserTopic<InboxBadgePayload>;

  public boot(container: { resolve: <T>(token: symbol) => T }): void {
    const realtime = container.resolve(realtimeServiceToken);

    this.orderListTopic = realtime.defineTopic<OrderListInvalidation, 'public'>(
      'orders:list',
      {
        audience: 'public',
        authenticated: true,
        delivery: 'latest',
      },
    );

    this.inboxBadgeTopic = realtime.defineTopic<InboxBadgePayload, 'user'>(
      'notifications:inbox',
      {
        audience: 'user',
        delivery: 'latest',
      },
    );
  }

  public shutdown(): void {
    this.orderListTopic?.close();
    this.inboxBadgeTopic?.close();
  }
}
```

### defineTopicFamily and resource-level authorization

Use `defineTopicFamily(pattern, options)` for dynamic topics scoped by record ID or another identifier.

- `defineTopicFamily` **only accepts `audience: 'public'`**; it cannot be used with `audience: 'user'`.
- Placeholders such as `{paramName}` must occupy an entire colon-separated segment and cannot be segment `0` (`'orders:detail:{orderId}'` is valid; `'{domain}:list'` and `'orders:detail-{orderId}'` are rejected).
- Runtime parameter values must match `/^[a-z0-9-]+$/`.
- Overlapping topic or family patterns throw `TOPIC_ALREADY_REGISTERED`.

Attach resource-level checks with `authorize({ principal, topic, params, signal })`. The callback runs **both on subscribe and before every protected delivery**: returning `false`, throwing an error, or timing out denies delivery and removes the subscription automatically.

```ts
import { realtimeServiceToken } from '@nocobase/app-server/realtime';

const orderDetailFamily = realtime.defineTopicFamily<
  { orderId: string },
  { version: number }
>('orders:detail:{orderId}', {
  audience: 'public',
  authenticated: true,
  delivery: 'latest',
  async authorize({ principal, params, signal }) {
    if (!principal) return false;
    return orderAccessService.canReadOrder(
      principal.userId,
      params.orderId,
      { signal },
    );
  },
});

// Formats concrete topic name: 'orders:detail:ord-1001'
const topicName = orderDetailFamily.topic({ orderId: 'ord-1001' });

// Publish an invalidation signal to subscribers of that order
await orderDetailFamily.publish({ orderId: 'ord-1001' }, { version: 4 });
```

### Delivery coalescing, payload rules, and closing handles

Keep three runtime guarantees in mind when designing topics:

- **`delivery: 'all' | 'latest'`**: defaults to `'all'`, delivering every event in order. Enable `delivery: 'latest'` for invalidations or replaceable snapshots so a queued undelivered event is overwritten by a newer one on slow sockets. Never enable `'latest'` for ordered logs or incremental deltas.
- **Synchronous strict JSON check**: `publish()` and `publishFor()` validate payloads synchronously before the first `await`, even when zero subscribers are attached. Non-JSON values (`undefined`, `NaN`, `Infinity`, `Date` or class instances, cycles, sparse arrays) reject immediately with `INVALID_PAYLOAD`. If `parsePayload` is provided, it runs first. The protocol frame cap is `REALTIME_MAX_MESSAGE_BYTES` (`65,536` bytes, 64 KiB).
- **Closing a handle**: calling `topic.close()` or `family.close()` unregisters the definition, notifies active subscribers with `unsubscribed`, and permanently prevents publishing through that handle (`TOPIC_CLOSED`).

## Post-commit publishing and session control

### Publishing invalidations after transaction commit

Always publish realtime invalidations **after** the database transaction commits. Publishing inside the transaction lets browsers refetch stale uncommitted data or receive phantom refreshes when a transaction rolls back.

Register the publish in `tx.afterCommit(...)` and catch broker or timeout errors inside the callback. `publish()` and `publishFor()` reject on broker failure or timeout and must not fail the business request. Note that `afterCommit()` only defers on a transaction connection, not on the root database connection.

```ts
import { databaseToken } from '@nocobase/app-server/database';

await database.transaction(async (tx) => {
  const updated = await tx.getRepository('orders').updateOne({
    filterByTk: orderId,
    values: { status: 'paid', version: currentVersion + 1 },
  });

  tx.afterCommit(async () => {
    try {
      await orderDetailFamily.publish(
        { orderId: String(updated.id) },
        { version: updated.version },
      );
      await orderListTopic.publish({
        orderId: String(updated.id),
        action: 'paid',
      });
    } catch (err) {
      logger.error({ err, orderId }, 'Failed to publish realtime invalidation');
    }
  });
});
```

### Disconnecting users and sessions proactively

When a user is disabled, deleted, resets their password, or revokes a session, close active WebSocket connections immediately through `RealtimeService`:

```ts
const realtime = container.resolve(realtimeServiceToken);

// Close all local sockets for the user and broadcast revocation via distributed brokers
const localUserSockets = await realtime.disconnectUser(userId);

// Close sockets belonging to one session only
const localSessionSockets = await realtime.disconnectSession(sessionId);
```

- Built-in authentication and user management flows already invoke these methods when disabling or removing accounts and resetting passwords.
- Matched local sockets close with WebSocket status code `1001`; the return value is always the count closed in the **current process**, while the Enterprise Redis broker fans out the control message to peer instances.
- Call `realtime.diagnostics()` to inspect connection, subscription, authorization queue, coalescing, delivery counts, and `brokerState`, or `realtime.flush()` to wait for local delivery queues (never a remote browser acknowledgement).

## WebSocket upgrade, proxies, and heartbeats

### Upgrade path, Origin check, and reverse proxy setup

The default realtime endpoint is `/ws` (`REALTIME_WEBSOCKET_PATH`):

- **Plain HTTP requests receive 426**: a regular `GET /ws` without WebSocket upgrade headers responds with `426 Upgrade Required` and `Upgrade: websocket`.
- **Same-origin enforcement**: whenever a handshake includes an `Origin` header, the server compares it against the request origin derived from `Host` and `X-Forwarded-Proto`; mismatches return `403`.
- **Required proxy headers**: reverse proxies (Nginx, Caddy, cloud load balancers) forwarding `/ws` must enable HTTP/1.1 upgrades and forward `Host`, `Upgrade`, `Connection`, and `X-Forwarded-Proto`.

```nginx
location /ws {
  proxy_pass http://127.0.0.1:13000;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_read_timeout 3600s;
}
```

### Native heartbeats, session revalidation, and custom WebSocket paths

- **Native WebSocket heartbeats**: `@nocobase/app-websocket` sends native WebSocket `ping()` frames every `30,000` ms (`heartbeatIntervalMs`) to detect dead peers; no custom application heartbeat frame is needed.
- **Principal resolution and credential boundary**: the default `realtimePrincipalResolverToken` calls `auth.getSession(..., { disableRefresh: true, disableCookieCache: true })` and explicitly excludes issued credentials (`!session.credential`), so Agent `runToken` or API key credentials do not act as browser realtime sessions.
- **Periodic session revalidation**: every `sessionCheckIntervalMs` (default `30,000` ms), the server re-runs `validatePrincipal` to confirm the original `userId` and `sessionId` are still valid; expired or revoked sessions close with WebSocket code `1008`.
- **Custom WebSocket paths**: resolve `webSocketRegistryToken` from `@nocobase/app-server/application` to attach custom protocols on paths other than `/ws`. For non-browser clients that omit the `Origin` header, custom paths require an `Authorization` header and reject missing credentials with `401`.

## Configuration, limits, and Enterprise Redis scaling

### server/config/realtime.ts and connection limits

The default template registers realtime configuration in `server/config/realtime.ts` via `defineRealtimeConfig()` (realtime does not read dedicated environment variables):

```ts
import { defineRealtimeConfig } from '@nocobase/app-server/realtime';

export default defineRealtimeConfig();
```

Key options and defaults:

| Config path | Default | Description |
| --- | --- | --- |
| `realtime.namespace` | App name (`default`) | Logical namespace isolating broadcast channels across apps |
| `realtime.broker.adapter` | `'inMemory'` when `broker` omitted | Broker adapter name; required whenever `broker` is present |
| `realtime.broker.setupTimeoutMs` | `5000` | Broker initial connection timeout (ms) |
| `realtime.authorizationTimeoutMs` | `5000` | Timeout per `authorize` callback (ms) |
| `realtime.sessionCheckIntervalMs` | `30000` | Interval for revalidating authenticated sessions (ms) |
| `realtime.limits.maxConnections` | `10000` | Maximum concurrent WebSocket connections per instance |
| `realtime.limits.maxMessageBytes` | `65536` | Maximum bytes per frame (cannot exceed protocol limit 64 KiB) |
| `realtime.limits.maxSubscriptionsPerConnection` | `64` | Maximum active subscriptions per connection |
| `realtime.limits.maxBufferedBytesPerConnection` | `1048576` | Maximum socket send buffer per connection (1 MiB) |
| `realtime.limits.maxPendingMessagesPerConnection` | `64` | Maximum queued messages per connection |
| `realtime.limits.maxConcurrentAuthorizations` | `256` | Maximum concurrent `authorize` callbacks in flight |
| `realtime.limits.maxPendingAuthorizations` | `2048` | Maximum requests waiting for an authorization slot |
| `realtime.limits.maxRecentEventIds` | `10000` | Deduplication window size for recent event IDs |

Two rules to keep in mind:

1. **Legacy keys are rejected**: top-level `realtime.adapter`, `realtime.redis`, and `realtime.broker.namespace` fail configuration validation; use `realtime.broker.*` and `realtime.namespace`.
2. **Timed-out callbacks still occupy slots**: if an `authorize` callback exceeds `authorizationTimeoutMs`, the subscribe or delivery attempt is immediately denied, but the underlying Promise continues holding its `maxConcurrentAuthorizations` slot until it settles. Always propagate `signal` to database or HTTP lookups inside `authorize`.

### Enterprise Redis broadcast and resync recovery

Single-instance deployments use the built-in `inMemory` broker. Horizontal scaling across multiple instances uses the Enterprise plugin `@nocobase/app-plugin-realtime-redis` (`edition: "enterprise"`, `pluginPolicy: "preinstall-only"`).

Register the plugin in `server/plugins.ts` and configure `realtime.broker` in `config/config.yaml`:

```ts
// server/plugins.ts
import realtimeRedisPlugin from '@nocobase/app-plugin-realtime-redis/server';

export default [
  // ...other plugins
  realtimeRedisPlugin,
];
```

```yaml
realtime:
  namespace: orders-prod
  broker:
    adapter: redis
    setupTimeoutMs: 5000
    connection:
      host: 127.0.0.1
      port: 6379
      db: 0
      password: ${REDIS_PASSWORD}
      connectTimeout: 5000
      commandTimeout: 5000
```

Redis broker constraints:

- **Standalone Redis only**: supplying `connection.sentinels` or `connection.cluster` throws a `TypeError`.
- **Safety flags cannot be overridden**: the broker enforces `lazyConnect: true`, `enableOfflineQueue: false`, `maxRetriesPerRequest: 0`, `autoResubscribe: false`, and `autoResendUnfulfilledCommands: false`. Conflicting values fail startup, and the service never falls back silently to `inMemory`.
- **Channel isolation and envelope cap**: instances publish and subscribe on a single Pub/Sub channel `nocobase:realtime:${namespace}`. Because Redis `db` numbers do not isolate Pub/Sub channels, distinct environments sharing one Redis server must set distinct `realtime.namespace` values. The wire envelope limit is `128 KiB`.
- **Reconnect and `resync` recovery**: after a Redis disconnect, re-establishing the subscription triggers `onRecovery()`, causing the server to emit `{ type: 'resync' }` to connected clients so they refresh state and re-fire `onReady` to cover any missed invalidations.

## Client subscription entry and testing

Client pages subscribe to server-declared topics via hooks such as `useRealtimeRefresh` from `@nocobase/app-client`, which automatically refetch on incoming signals and `resync` events. See [Realtime updates](../client/realtime.md) for client usage, debouncing, and recovery details.

Server unit tests can exercise topic naming, authorization denial, `delivery: 'latest'` coalescing, `INVALID_PAYLOAD` rejection, and `disconnectUser` close codes directly with `createRealtimeService()` from `@nocobase/realtime/server` and an in-memory transport stub:

```ts
import { describe, expect, it, vi } from 'vitest';
import { createRealtimeService } from '@nocobase/realtime/server';

describe('orders realtime topic', () => {
  it('enforces authorization and delivers latest payload', async () => {
    const realtime = createRealtimeService({ namespace: 'test' });
    await realtime.setup();

    const sent: string[] = [];
    const ws = {
      readyState: 1,
      send: (data: string) => sent.push(data),
      close: vi.fn(),
    };

    const topic = realtime.defineTopic<{ version: number }, 'public'>(
      'orders:list',
      {
        audience: 'public',
        authenticated: true,
        delivery: 'latest',
        authorize: ({ principal }) => principal?.userId === 'u-1',
      },
    );

    const conn = realtime.connect(ws, {
      principal: { userId: 'u-1', sessionId: 's-1' },
    });
    await realtime.subscribe(conn, 'orders:list');

    await topic.publish({ version: 1 });
    await realtime.flush();

    expect(sent.some((frame) => frame.includes('"version":1'))).toBe(true);
    expect(await realtime.disconnectUser('u-1')).toBe(1);
    expect(ws.close).toHaveBeenCalledWith(1001, expect.any(String));

    await realtime.close();
  });
});
```
