---
title: Realtime subscriptions
metaDescription: "Use useRealtimeRefresh, refreshRealtimeQueries, useRealtimeReadiness, useRealtimeTopic, and realtimeClientToken in the NocoBase 3 client step by step: live page refreshes, eliminating initial-load races, non-React service reuse, client configuration, background suspension, and resync recovery."
---

Realtime subscriptions in the NocoBase 3 client follow a **server-pushed lightweight invalidation, authenticated HTTP refetch** model. The client exposes no `publish()` method. The application container registers the lazy global singleton `realtimeClientToken` by default, with session-change reconnects, live permission invalidation, and an offline status banner built in so pages never manage WebSockets manually.

> [!TIP]
> All business writes and authoritative snapshot reads continue to go through [API requests](api-requests.md). To declare topics on the server, enforce resource-level re-authorization, and publish signals after transaction commits, see [Realtime](../server/realtime.md).

## Quick start: refreshing views with `useRealtimeRefresh`

For most business pages, wiring live refresh requires only combining `useRealtimeRefresh` and `refreshRealtimeQueries` from `@nocobase/app-client`:

```tsx
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  refreshRealtimeQueries,
  useApiClient,
  useRealtimeRefresh,
} from '@nocobase/app-client';

export function OrdersListPage() {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    queryFn: () =>
      api
        .repository<Order>('orders')
        .findMany({ sort: (s) => s.field('createdAt').desc() }),
  });

  const realtime = useRealtimeRefresh(
    'orders:list',
    (signal) =>
      refreshRealtimeQueries(queryClient, { queryKey: ['orders', 'list'] }, signal),
    { delayMs: 150 },
  );

  return (
    <div>
      {realtime.status === 'failed' && (
        <button type="button" onClick={realtime.retry}>
          Retry live updates
        </button>
      )}
      {/* Render ordersQuery.data */}
    </div>
  );
}
```

### Three core rules to follow

1. **Always pair TanStack Query with `refreshRealtimeQueries` rather than bare `invalidateQueries`**: if an invalidation arrives while an older HTTP request is still in flight, `refreshRealtimeQueries()` waits for the in-flight `query.promise` to settle (respecting its own `signal` without abruptly cancelling other observers) before issuing an exact refetch so stale responses cannot overwrite newer state. If the refresh returns `ApiClientError` `401` or `403`, it immediately clears sensitive cached data and re-throws.
2. **`refresh(signal)` must return the real request `Promise` and must not swallow errors**: inline callbacks are kept stable internally via `callbacksRef` and will not churn subscriptions, but passing a synchronous trigger that returns no `Promise` (such as the default template's `useListData().reload`) or catching errors into `undefined` prevents the scheduler from serializing overlapping runs, tracking failure state, or retrying automatically.
3. **Automatic initial `onReady` calibration**: after mounting `useRealtimeRefresh`, receiving the server's initial `subscribed` acknowledgment triggers one calibration refresh to close the gap between the initial HTTP read and the subscription becoming active. To eliminate duplicate initial fetches altogether, see `useRealtimeReadiness` below.

### Debounce coalescing, background suspension, and retry options

`useRealtimeRefresh(topic, refresh, options?)` supports the following common options:

| Option | Default | Description |
| --- | --- | --- |
| `enabled` | `true` | Passing `false` or an empty `topic` (`null` / `undefined`) pauses and unsubscribes |
| `delayMs` | `100` | Debounce window (ms) for coalescing short bursts of events |
| `retries` / `retryDelayMs` / `retryMaxDelayMs` | `3` / `1000` / `30000` | Exponential backoff retries after transient refresh failures (with `0.5..1.0x` jitter) |
| `shouldRetry` | `isTransientRefreshError` | Retries network errors, non-`ApiClientError`, `<400`, `>=500`, `408`, and `429` by default; stops immediately on `401`, `403`, `404`, and other 4xx errors |
| `refreshIntervalMs` | Disabled | Optional low-frequency periodic calibration polling interval (enable per recovery requirements) |
| `onError` / `onStateChange` | — | Callbacks for refresh errors and scheduler state changes |
| `onSubscriptionError` / `onSubscriptionStateChange` | — | Callbacks for subscription authorization failures and subscription state changes (independent of refresh failures) |

In the returned object `{ status, stale, failures, error, lastSuccessfulRefresh, retry }`, `status` is `'idle' | 'pending' | 'refreshing' | 'retrying' | 'failed' | 'closed'`, and calling `retry()` retries both the underlying subscription and the refresh scheduler. While the page is in a background tab, incoming events only mark state dirty without sending HTTP requests; returning to the foreground (`visibilitychange`) flushes a coalesced refresh only if pending events or a retryable failure occurred while hidden, while coming back online (`online`) proactively validates once. Once in `'failed'`, ordinary incoming events do not clear the failed state automatically: recover by calling `retry()`, waiting for the topic to become `onReady` again, or letting a transient error retry on returning to the foreground or coming back online.

## Advanced usage: initial-load races, raw events, and non-React code

### Eliminating initial-load races with `useRealtimeReadiness`

For highly time-sensitive pages (such as permission management or ticket claim pools), gate the initial HTTP snapshot with `useRealtimeReadiness(topics, onRecovery?)` so the first query starts only after all topics confirm readiness:

```tsx
import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  refreshRealtimeQueries,
  useApiClient,
  useRealtimeReadiness,
  useRealtimeTopic,
} from '@nocobase/app-client';

const TOPICS = ['orders:list'] as const;

export function LiveOrdersBoard() {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const refresh = useCallback(() => {
    void refreshRealtimeQueries(queryClient, {
      queryKey: ['orders', 'list'],
    }).catch((error) => {
      console.error('Failed to refresh orders.', error);
    });
  }, [queryClient]);

  // Wait for subscription ACKs; fall back to HTTP after 1s (FALLBACK_MS) or on connection issues, then run refresh on recovery
  const ready = useRealtimeReadiness(TOPICS, refresh);

  useRealtimeTopic('orders:list', refresh);

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    enabled: ready,
    queryFn: () =>
      api
        .repository<Order>('orders')
        .findMany({ sort: (s) => s.field('createdAt').desc() }),
  });

  return <OrdersTable data={ordersQuery.data} loading={ordersQuery.isPending} />;
}
```

- **Never blocks the initial load indefinitely**: if acknowledgments do not arrive within `1,000` ms (`FALLBACK_MS`), if the connection is `'reconnecting' | 'closed'`, or if any topic reports a subscription error, `useRealtimeReadiness` immediately returns `true` to let HTTP rendering proceed, then invokes `onRecovery()` once subscriptions later establish or recover to catch up on missed updates. Passing an empty array returns `true` immediately.
- **Error and burst handling**: when triggering `refreshRealtimeQueries()` directly from `useRealtimeTopic`, always catch rejections (as shown with `.catch(...)` above); if a page experiences frequent bursts and needs debounce coalescing and transient retries, pair it with `createRealtimeRefresh` below.

### Receiving raw events and connection state directly

- **`useRealtimeTopic<Payload>(topic, listener, options?)`**: receives raw server events `{ type: 'event', eventId?, topic, payload, publishedAt }`, suited for targeted local state updates or interactive feedback; supports `{ enabled?, onReady?, onError?, onStateChange? }` with stable inline callbacks.
- **`useRealtimeConnectionState()`**: subscribes to the global connection state `'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed'` via `useSyncExternalStore`.

### Non-React modules and multi-observer sharing

Outside the React component tree (such as in a client `ServiceProvider`, an in-app inbox service, or a module coordinating multiple topics), use the framework-agnostic primitives exported by `@nocobase/app-client`:

- Resolve `realtimeClientToken` from the container to obtain `RealtimeClient` (exposing `watch(topic, options)`, `subscribe(topic, listener)`, `reconnect()`, `close()`, and state listener methods).
- Use `createRealtimeRefresh(refresh, options?)` to reuse event coalescing, visibility awareness, and exponential backoff retries, and use `watchReadiness(realtime, topics, options?)` to coordinate multi-topic readiness barriers; always dispose both cleanup handles when the host shuts down.
- **Single-subscription sharing**: when multiple components or services subscribe to the same topic, the client automatically shares **one server subscription**; late watchers joining a topic that is already ready or in error receive `onReady` or `onStateChange('error')` / `onError` asynchronously via `queueMicrotask`.

## Built-in connection management, configuration, and troubleshooting

### Auto-wiring and built-in global capabilities

- **Lazy connection and automatic release**: `realtimeClientToken` registered by `CoreClientServiceProvider` derives the same-origin `/ws` URL by default from `api.realtimeURL` or `api.baseURL` (`http:` to `ws:`, `https:` to `wss:`). No WebSocket opens until a subscription exists; closing the last subscription automatically releases the socket, and `app.shutdown()` cleans it up.
- **Automatic reconnect on identity changes**: `AuthenticationProvider` watches `[session?.user.id, session?.session.id]` and automatically calls `realtime.reconnect()` on sign-in, sign-out, account switch, or password-reset session replacement whenever the realtime client has already been created and holds active subscriptions. Page rendering never blocks waiting for a WebSocket handshake.
- **Built-in permission invalidation and network status banner**: `AuthorizationServiceProvider` subscribes to permission-change topics on startup via `watchReadiness()` and immediately refreshes cached permissions on updates or reconnect recovery. In authenticated layouts, `<NetworkStatusBar />` displays a non-blocking top banner when offline or stuck in `'connecting' | 'reconnecting'` for more than `3,000` ms (`NETWORK_STATUS_DELAY_MS`), with a manual retry button (calling `realtime.reconnect()`) during unstable connection states.

### Client configuration, background suspension, and error code boundaries

1. **Client configuration options**: configure `realtimeURL` (custom WebSocket endpoint) and `realtimeHiddenDisconnectMs` (idle disconnect duration after a tab stays hidden continuously; default `600,000` ms or 10 minutes, `0` disables) at runtime under `client.api` in `config.yml`, injected live when the server serves pages with no frontend rebuild required. You can also adjust frontend code defaults in `client/config/api.ts` (editing source requires rebuilding frontend assets).
2. **Foreground keepalive and background suspension**: while a page is visible, the client sends an application-level `ping` every 30 seconds (a 10-second `pong` timeout triggers reconnect); when hidden, browser-initiated `ping` pauses (kept alive by the server's native heartbeat) until the tab has remained hidden continuously for `realtimeHiddenDisconnectMs`, at which point the client disconnects into `'idle'`, then automatically reconnects and triggers `onReady` when returning to the foreground or coming back online.
3. **Synchronous topic validation**: `watch()` and `subscribe()` validate topic names synchronously against `/^[a-z][a-z0-9:-]{0,127}$/`; uppercase letters or underscores **synchronously throw `RealtimeProtocolError('INVALID_TOPIC')`**.
4. **Transient vs. permanent subscription errors**: only `SUBSCRIPTION_TIMEOUT` (default 10 seconds), `AUTHORIZATION_TIMEOUT`, `AUTHORIZATION_BUSY`, `REALTIME_ERROR`, and `SERVICE_CLOSED` retry automatically with exponential backoff (default 5 attempts, 1s to 30s jittered); `FORBIDDEN`, `TOPIC_NOT_FOUND`, `TOPIC_CLOSED`, and `AUTHENTICATION_REQUIRED` are permanent errors that remain in `'error'` until `retry()` is called explicitly or a session change triggers a reconnect.
5. **Server `resync` recovery and unit testing**: when the server sends a `{ type: 'resync' }` frame (for example after an Enterprise Redis broker reconnects), the client automatically destroys the old socket, reconnects with jitter, re-acknowledges all topics, and fires `onReady` calibration refreshes. In Vitest tests, resolve `realtimeClientToken` from the test application container to stub `watch`, or construct `createRealtimeClient` from `@nocobase/realtime/client` with a fake WebSocket to test debounce coalescing, 401/403 cache clearing, and the 1-second readiness fallback.

## Related documentation

- [Realtime](../server/realtime.md): server topic declarations, resource-level re-authorization, post-commit publishing, and Enterprise Redis scaling
- [API requests](api-requests.md): `useApiClient`, Repository requests, TanStack Query, and form submissions
- [Services and container](services-and-container.md): client `ServiceProvider`, container token resolution, and start/stop lifecycle
- [Configuration](configuration.md): `client/config/` defaults and the `client` section boundary in `config.yml`
- [Authentication and authorization](auth.md): frontend session state monitoring and realtime permission refresh
- [Service tokens](../../reference/service-tokens.md): quick lookup of import paths for core client and server tokens
