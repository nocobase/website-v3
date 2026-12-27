---
title: Realtime
metaDescription: "Step-by-step guide to @nocobase/realtime and realtimeServiceToken on the NocoBase 3 server: declare topics and publish after transaction commit in two steps, enforce dynamic resource re-authorization and session disconnection, keep Nginx proxies alive, and configure config.yml limits and Enterprise Redis cross-instance broadcasting."
---

When backend data changes and open browser pages need to refresh promptly, use `@nocobase/realtime` to push a lightweight invalidation signal (or replaceable snapshot) to subscribed connections so the frontend refetches the latest data through authorized HTTP endpoints.

When `options.websocket` is not customized, the default template automatically wires `RealtimeProvider` (with a built-in single-process `inMemory` broker) and the `/ws` upgrade endpoint. **During development, no configuration is required: resolve `realtimeServiceToken` and start using it right away.**

> [!TIP]
> Realtime messaging is intentionally **server-to-client, best-effort, and non-persistent**. Never put sensitive fields or full domain aggregates into push payloads. For durable domain events bound atomically to database transactions, see [Message broker](message-broker.md); for asynchronous execution or recurring schedules, see [Background jobs](jobs.md) and [Queues](queues.md); for browser subscriptions and debounced refetching, see [Realtime subscriptions](../client/realtime.md).

## Quick start: Complete a push loop in two steps

In NocoBase 3, clients cannot subscribe to undeclared topics and are forbidden from sending `publish` frames (the protocol rejects them with `PUBLISH_FORBIDDEN`). On the server, two steps are all you need to complete the loop.

### Step 1: Declare topics in `ServiceProvider.boot()`

Resolve `realtimeServiceToken` from `@nocobase/app-server/realtime`, declare your topics during application `boot()`, and close their handles in `shutdown()`:

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  realtimeServiceToken,
  type RealtimePublicTopic,
  type RealtimeUserTopic,
} from '@nocobase/app-server/realtime';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrdersRealtimeProvider extends ServiceProvider<Application> {
  public readonly name = 'app/orders-realtime';
  public orderListTopic!: RealtimePublicTopic<{ changed: true }>;
  public inboxBadgeTopic!: RealtimeUserTopic<{ unreadCount: number }>;

  public override async boot(): Promise<void> {
    const realtime = this.app.container.resolve(realtimeServiceToken);

    // Broadcast topic: returns publish(payload), delivering to all authorized subscribers on this topic
    this.orderListTopic = realtime.defineTopic<{ changed: true }, 'public'>(
      'orders:list',
      {
        audience: 'public',
        authenticated: true,
        delivery: 'latest',
      },
    );

    // Per-user topic: requires an authenticated principal and returns publishFor(userId, payload)
    this.inboxBadgeTopic = realtime.defineTopic<{ unreadCount: number }, 'user'>(
      'notifications:inbox',
      {
        audience: 'user',
        delivery: 'latest',
      },
    );
  }

  public override async shutdown(): Promise<void> {
    this.orderListTopic?.close();
    this.inboxBadgeTopic?.close();
  }
}
```

- **Naming and conflict rules**: A topic name must start with a lowercase letter, be at most 128 characters long, and contain only lowercase letters, digits, colons `:`, and hyphens `-` (`/^[a-z][a-z0-9:-]{0,127}$/`; uppercase letters or underscores throw `INVALID_TOPIC`). Any pattern overlap with an existing topic or topic family throws `TOPIC_ALREADY_REGISTERED`.
- **Closing handles**: Calling `close()` unregisters the definition and sends an `unsubscribed` frame to active subscribers. Subsequent publishes through that handle throw `TOPIC_CLOSED`.

### Step 2: Publish signals after the database transaction commits

Realtime refresh signals must be sent **after** the database transaction commits. Otherwise, browsers refetching immediately may read stale uncommitted data, or trigger unnecessary refreshes after a rollback.

Publish inside the transaction connection's `tx.afterCommit(...)` callback and catch broker errors inside the callback so an auxiliary push failure never breaks the committed business operation:

```ts
import { databaseManagerToken } from '@nocobase/db';

const database = app.container.resolve(databaseManagerToken);

await database.transaction(async (tx) => {
  const { record: order } = await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'paid', version: currentVersion + 1 },
  });

  tx.afterCommit(async () => {
    try {
      await orderListTopic.publish({ changed: true });
      await inboxBadgeTopic.publishFor(String(order.buyerId), { unreadCount });
    } catch (err) {
      logger.error({ err, orderId }, 'Failed to publish realtime invalidation');
    }
  });
});
```

Keep three boundaries in mind when publishing:

1. **Use `afterCommit` only on a transaction connection**: Registering it on the root connection runs immediately and is not awaited. Whenever work must wait for an outer transaction to commit, register it on the transaction handle `tx.afterCommit(...)` (see [Transactions](../database/transactions.md)).
2. **Synchronous strict JSON validation and 64 KiB cap**: `publish()` and `publishFor()` validate payloads synchronously before the first async boundary (rejecting immediately even with zero subscribers). Values such as `undefined`, `NaN`, `Infinity`, `Date` instances, circular references, and sparse arrays throw `INVALID_PAYLOAD`, and a single encoded frame cannot exceed `65,536` bytes (`REALTIME_MAX_MESSAGE_BYTES`). Pass `parsePayload` when you need domain parsing or validation.
3. **Never skip publishing based on local subscriber counts**: `realtime.subscriptionCount(topic)` counts connections in the **current process only** and must never be used to skip publishing in multi-instance deployments.

## Going further: Dynamic resource authorization, coalescing, and session disconnection

### Dynamic topics by resource ID and re-authorization (`defineTopicFamily`)

When each business record needs its own channel (for example, `orders:detail:ord-1001`), use `defineTopicFamily(pattern, options)`:

```ts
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

// Format a concrete topic name: 'orders:detail:ord-1001'
const topicName = orderDetailFamily.topic({ orderId: 'ord-1001' });

// Publish an invalidation signal to that order channel after commit
await orderDetailFamily.publish({ orderId: 'ord-1001' }, { version: 4 });
```

- **Pattern and audience constraints**: `defineTopicFamily` supports `audience: 'public'` only. Each `{paramName}` placeholder must occupy an entire colon-separated segment and cannot be segment `0` (`{domain}:list` and `orders:detail-{orderId}` are both invalid). Runtime parameter values must match `/^[a-z0-9-]+$/`.
- **Two-phase authorization on subscribe and delivery**: `authorize` runs not only when the client subscribes, but also **before every event delivery** to that subscription (reuse the same permission policy as the corresponding HTTP detail endpoint). If it returns `false`, throws, or times out, the server denies delivery and automatically removes the subscription.
- **Always propagate `signal`**: When `authorize` times out (5 seconds by default), the current attempt is rejected immediately, but the unsettled underlying Promise continues holding a global concurrency slot (`maxConcurrentAuthorizations`) until it finishes. Downstream lookups must honor the incoming `signal`.

### Choosing between `delivery: 'all'` and `'latest'`

- **`delivery: 'all'` (default)**: Delivers every event in order. Keep the default `'all'` when clients rely on per-record IDs in the payload for targeted refreshes, or when messages represent logs or incremental deltas.
- **`delivery: 'latest'`**: While a previous event for a subscription has not yet been sent, a newer payload overwrites the queued older payload, easing backpressure on slow connections. Use this only for whole-list invalidation signals (such as `{ changed: true }`) or complete replaceable snapshots of a single resource.

### Proactively disconnecting users or sessions

When business logic needs to revoke online connections immediately, call the session control methods on `RealtimeService`:

```ts
const realtime = app.container.resolve(realtimeServiceToken);

// Disconnect all sockets for this user in the current process, and broadcast to peers in Enterprise Redis mode
const localUserSockets = await realtime.disconnectUser(userId);

// Disconnect only online sockets associated with a specific sessionId
const localSessionSockets = await realtime.disconnectSession(sessionId);
```

- The authentication and user plugins already call `disconnectUser` automatically when disabling an account, deleting a user, or resetting a password. To kick a single login session immediately, call `disconnectSession(sessionId)` explicitly (or rely on periodic session revalidation as a fallback).
- Matched sockets close with WebSocket status code `1001`. The return value is always the number of sockets closed in the **current process**. In multi-instance mode, if broadcasting the control message fails, the call rejects after completing local disconnection, and unreached nodes still sever the connection through persistent session revalidation.

## Production deployment, configuration limits, and Enterprise Redis scaling

### Reverse proxies, same-origin checks, and keepalive

The default upgrade endpoint is `/ws` (`REALTIME_WEBSOCKET_PATH`). When proxying `/ws` through Nginx, Caddy, or a cloud load balancer, you must enable HTTP/1.1 and forward the upgrade and original origin headers; otherwise requests fail with `403` or connections drop prematurely:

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

- **Handshake and same-origin protection**: Plain HTTP `GET /ws` requests return `426 Upgrade Required`. The browser's `Origin` header must match the origin resolved from `Host` and `X-Forwarded-Proto`; mismatches return `403`.
- **Native heartbeats and staggered session revalidation**: The transport layer sends native WebSocket `ping` frames every 30 seconds to detect dead peers, so no application-level heartbeat is needed. Authenticated connections revalidate their persistent server session at staggered intervals within `sessionCheckIntervalMs` (default 30 seconds) and close with status code `1008` if the session has expired, been revoked, or fails validation.
- **Credential boundary**: The default principal resolver does not refresh sessions, bypasses the cookie cache, and explicitly excludes issued credentials such as API keys and Agent `runToken` tokens, which do not represent browser realtime sessions.

### Configuration and core limits (`config.yml`)

The default template registers `defineRealtimeConfig()` in `server/config/realtime.ts` (it has no built-in dedicated environment variables and is configured via `config.yml` in the application root; legacy keys `realtime.adapter`, `realtime.redis`, and `realtime.broker.namespace` fail validation directly). Commonly tuned options include:

| Config path | Default | Description |
| --- | --- | --- |
| `realtime.namespace` | App name (defaults to `default`) | Logical namespace isolating broadcast channels across multiple apps on a shared cluster |
| `realtime.broker.adapter` | `'inMemory'` when `broker` is omitted | Broker adapter name; required whenever `broker` is explicitly declared |
| `realtime.broker.setupTimeoutMs` | `5000` | Initial broker connection timeout (ms) |
| `realtime.authorizationTimeoutMs` | `5000` | Timeout per `authorize` callback (ms) |
| `realtime.sessionCheckIntervalMs` | `30000` | Staggered session revalidation window for authenticated connections (ms) |
| `realtime.limits.maxConnections` | `10000` | Maximum concurrent WebSocket connections per instance |
| `realtime.limits.maxSubscriptionsPerConnection` | `64` | Maximum concurrent subscriptions per connection (including pending authorizations) |

Other connection safety limits ship with safe defaults out of the box (maximum single frame `65,536` bytes, which cannot exceed the protocol limit; `64` pending messages per connection; `1 MiB` send buffer per connection; `256` global concurrent authorizations; `2,048` pending authorization queue; `10,000` recent event deduplication window) and can be tightened under `realtime.limits` as needed.

### Multi-instance deployment: Switching to Enterprise Redis cross-instance broadcast

> [!NOTE]
> Cross-instance Redis Pub/Sub broadcasting is provided by the Enterprise plugin `@nocobase/app-plugin-realtime-redis`. Community and Professional templates do not include this plugin; Enterprise templates preinstall it without enabling it, so you must explicitly register it in `server/plugins.ts` on every instance before use.

Step 1: Register the plugin in `server/plugins.ts`:

```ts
// server/plugins.ts
import realtimeRedis from '@nocobase/app-plugin-realtime-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  realtimeRedis,
  // ...other plugins
]);

export default serverPlugins;
```

Step 2: Enable `adapter: redis` in `config.yml` at the application root (YAML strings are literal and do not automatically expand `${...}`; inject secrets through restricted file permissions, the config store, or custom application environment-variable mappings, and never commit real passwords to version control):

```yaml
# config.yml
realtime:
  namespace: orders-prod
  broker:
    adapter: redis
    setupTimeoutMs: 5000
    connection:
      host: 127.0.0.1
      port: 6379
      db: 0
      password: replace-with-your-redis-password
      connectTimeout: 5000
      commandTimeout: 5000
```

Four key constraints apply when running the Redis broker in production:

- **Standalone Redis only**: Passing `connection.sentinels` or `connection.cluster` throws a `TypeError`.
- **Safety parameters cannot be overridden, with no silent fallback**: The plugin enforces `lazyConnect: true`, `enableOfflineQueue: false`, `maxRetriesPerRequest: 0`, `autoResubscribe: false`, and `autoResendUnfulfilledCommands: false`. Conflicting values or connection failures raise an error directly and never fall back silently to `inMemory`.
- **Channel isolation and payload limit**: All instances of the same application share a single Pub/Sub channel `nocobase:realtime:${namespace}`, with a `128 KiB` envelope limit. Because Redis `db` numbers do not isolate Pub/Sub, distinct environments sharing one Redis server must configure distinct `realtime.namespace` values (paired with Redis ACLs and network isolation).
- **Reconnect and `resync` recovery**: After Redis disconnects, reconnects, and re-subscribes successfully, the server sends a `{ type: 'resync' }` frame to all connected clients. Clients actively disconnect, reconnect with jitter, re-authorize subscriptions, and refetch authoritative data over HTTP inside `onReady` to cover any signals missed during the outage window.

### Troubleshooting, unit testing, and custom WebSocket paths

- **Runtime diagnostics and queue draining**: Call `realtime.diagnostics()` to inspect connection counts, subscription counts, concurrent authorization usage, coalescing and delivery counts, and `brokerState` (without exposing user or payload data). Call `realtime.flush()` to wait for the current process's local delivery queue to drain (it does not wait for browser acknowledgement).
- **Pure unit testing**: Without starting a real socket server, import `createRealtimeService({ namespace: 'test' })` directly from `@nocobase/realtime/server`, call `setup()`, and pair it with an in-memory `ws` stub to run `connect()`, `subscribe()`, `publish()`, and `flush()` to verify authorization denial, coalescing, and `disconnectUser()` close codes.
- **Custom WebSocket paths**: When you need an independent protocol outside `/ws`, resolve `webSocketRegistryToken` from `@nocobase/app-server/application` to register exact paths (non-browser clients without an `Origin` header receive `401` if they omit the `Authorization` header). Only passing `options.websocket` explicitly to `Application` to take over low-level upgrades disables the default `RealtimeProvider`, `/ws` route, and `webSocketRegistryToken` together.

## Related documentation

- [Realtime subscriptions](../client/realtime.md): Browser-side `useRealtimeRefresh`, `refreshRealtimeQueries`, and disconnect recovery
- [Transactions](../database/transactions.md): `tx.afterCommit` post-commit callbacks and transaction boundaries
- [Message broker](message-broker.md): Durable domain events atomically bound to database transactions with idempotent consumption
- [Background jobs](jobs.md): One-off asynchronous jobs and recurring task execution
- [Queues](queues.md): High-throughput load smoothing and cluster-wide rate-limited consumption
- [Configuration](configuration.md): The `config.yml` configuration model and secret management
- [Service tokens](../../reference/service-tokens.md): Quick reference for core and plugin service token import paths
- [Cluster deployment overview](../../../manual/operations/cluster/overview.md): Enterprise multi-instance readiness checks and shared infrastructure
