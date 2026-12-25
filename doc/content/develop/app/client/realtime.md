---
title: Realtime subscriptions
metaDescription: "Subscribe to server WebSocket invalidation signals in the NocoBase 3 client with useRealtimeRefresh, refreshRealtimeQueries, useRealtimeReadiness, useRealtimeTopic, and realtimeClientToken, covering burst coalescing, initial-load races, background tab suspension, and resync recovery."
---

Realtime updates in the NocoBase 3 client follow a **server-push invalidation, HTTP refetch** model. The client exposes no `publish()` method: mutations go through [API requests](api-requests.md), and the server publishes topic signals after `tx.afterCommit(...)` (see [Server realtime](../server/realtime.md)).

## Client architecture and connection lifecycle

### Auto-wiring, lazy connections, and session reconnects

`CoreClientServiceProvider` registers `realtimeClientToken` (`@nocobase/app-client`) as a lazy container singleton:

- **URL derivation**: reads `config.get('api.realtimeURL')`, or derives `/ws` from `api.baseURL` / `resolveAppUrl('/api')` (`http:` -> `ws:`, `https:` -> `wss:`).
- **Zero-eager-connection policy**: no WebSocket opens until the first watcher subscribes (`topics.size > 0`). Closing the last subscription automatically closes the socket, and `app.shutdown()` calls `resolveIfCreated(realtimeClientToken)?.close()`.
- **Session synchronization**: `AuthenticationProvider` watches `[session?.user.id, session?.session.id]` and calls `realtime.reconnect()` on sign-in, sign-out, account switch, or password-change session replacement—only when `realtimeClientToken` has already been created and `realtime.active` is true. Pages mount immediately over HTTP without waiting for WebSocket handshakes.

### Realtime permission invalidation and network status bar

Two global integrations ship out of the box:

- **Live permission invalidation**: `AuthorizationServiceProvider` subscribes via `watchReadiness()` to `authorization:permissions-changed` and `authorization:permissions-changed:global`, calling `authz.invalidate()` on events and reconnect recovery.
- **Global network status banner**: `<NetworkStatusBar />` (activated by `SessionPreparation`'s `<NetworkStatusRegion>`) watches `navigator.onLine` and `useRealtimeConnectionState()`, waits `3,000` ms (`NETWORK_STATUS_DELAY_MS`) during an outage or `'connecting' | 'reconnecting'` episode, and renders a non-blocking banner with a manual Retry button (`realtime.reconnect()`).

## Refreshing views with useRealtimeRefresh

### Pairing with TanStack Query via refreshRealtimeQueries

`useRealtimeRefresh(topic, refresh, options?)` is the primary hook for refreshing views. With TanStack Query, always use **`refreshRealtimeQueries(queryClient, filters, signal)`** from `@nocobase/app-client` instead of a bare `queryClient.invalidateQueries()`:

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
    queryFn: ({ signal }) =>
      api.repository<Order>('orders').findMany({ sort: ['-createdAt'], signal }),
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
      {/* render ordersQuery.data */}
    </div>
  );
}
```

`refreshRealtimeQueries()` solves two subtle problems:

1. **In-flight query race protection**: if an invalidation arrives while a previous fetch is still in flight, it awaits the in-flight `query.promise` (respecting `signal` without cancelling other observers) before issuing an exact refetch so stale responses never overwrite newer state.
2. **Immediate `401` / `403` cache wipe**: on `ApiClientError` `401` or `403`, it immediately clears cached query data (`query.setState({ data: undefined, dataUpdatedAt: 0 })`) and re-throws.

### Pairing with useListData and returning Promises

`useRealtimeRefresh` keeps the latest `refresh` closure in `callbacksRef`, so inline callbacks never churn subscriptions. Two details matter:

- **Return a `Promise` for serialization and retries**: passing a fire-and-forget void callback such as `useListData().reload` triggers a refetch, but `useRealtimeRefresh` cannot track in-flight state, serialize overlapping refreshes, or retry failures unless `refresh(signal)` returns the request `Promise` (for example `refreshRealtimeQueries(...)` or `api.request({ ..., signal })`).
- **Initial `onReady` fires a calibration refresh**: when a newly mounted subscription receives its initial `subscribed` ACK, `useRealtimeRefresh` invokes `scheduled.retry()` once to close any gap between the initial HTTP read and subscription ACK. Pair with `useRealtimeReadiness` below if you want to avoid duplicate initial fetches.

### Burst coalescing, hidden tabs, and transient retries

Key `useRealtimeRefresh` options:

| Option | Default | Behavior |
| --- | --- | --- |
| `enabled` | `true` | Passing `false` or a falsy `topic` (`null` / `undefined`) pauses and unsubscribes |
| `delayMs` | `100` | Coalescing delay (ms) for bursts of events |
| `retries` / `retryDelayMs` / `retryMaxDelayMs` | `3` / `1000` / `30000` | Exponential backoff with `0.5..1.0x` jitter |
| `shouldRetry` | `isTransientRefreshError` | Retries network errors, non-`ApiClientError`, `<400`, `>=500`, `408`, and `429`; stops immediately on `401`, `403`, `404`, and other 4xx errors |
| `refreshIntervalMs` | disabled | Optional periodic calibration polling interval |
| `onError` / `onStateChange` / `onSubscriptionError` / `onSubscriptionStateChange` | — | Refresh and subscription lifecycle callbacks |

The returned object exposes `{ status, stale, failures, error, lastSuccessfulRefresh, retry }` where `status` is `'idle' | 'pending' | 'refreshing' | 'retrying' | 'failed' | 'closed'` and `retry()` retries both the subscription and refresh scheduler. While the tab is hidden, incoming events mark state dirty without fetching, then flush once when returning (`visibilitychange`) or coming back `online`.

## Eliminating initial-load races with useRealtimeReadiness

For views that must not miss updates between initial HTTP load and subscription acknowledgement, gate the initial query with `useRealtimeReadiness(topics, onRecovery?)`:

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
    void refreshRealtimeQueries(queryClient, { queryKey: ['orders', 'list'] });
  }, [queryClient]);

  // Waits for ACKs, falls back to HTTP after 1s (FALLBACK_MS) or on disconnect, and runs refresh on recovery
  const ready = useRealtimeReadiness(TOPICS, refresh);

  useRealtimeTopic('orders:list', refresh);

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    enabled: ready,
    queryFn: ({ signal }) => api.repository<Order>('orders').findMany({ signal }),
  });

  return <OrdersTable data={ordersQuery.data} loading={ordersQuery.isPending} />;
}
```

`useRealtimeReadiness` never blocks rendering indefinitely: if ACKs do not arrive within `1,000` ms (`FALLBACK_MS`), if `realtime.state` is `'reconnecting' | 'closed'`, or if any topic errors, it opens immediately for HTTP loading and invokes `onRecovery()` once topics acknowledge later. An empty `topics` array returns `true` immediately.

## Low-level subscriptions, connection state, and non-React usage

### useRealtimeTopic and useRealtimeConnectionState

- **`useRealtimeTopic<Payload>(topic, listener, options?)`**: receives raw events `{ type: 'event', eventId?, topic, payload, publishedAt }` for targeted local updates; supports `{ enabled?, onReady?, onError?, onStateChange? }` without resubscribing on inline callback changes.
- **`useRealtimeConnectionState()`**: returns `'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed'` via `useSyncExternalStore`.

### createRealtimeRefresh, watchReadiness, and realtimeClientToken

Outside React (for example in a `ServiceProvider`, inbox controller, or multi-topic coordinator):

- Resolve `realtimeClientToken` to access `RealtimeClient` (`connected`, `active`, `state`, `ready`, `watch`, `subscribe`, `onOpen`, `onReady`, `onStateChange`, `onError`, `reconnect`, `close`).
- Use `createRealtimeRefresh(refresh, options?)` for coalescing, visibility handling, and backoff retries.
- Use `watchReadiness(realtime, topics, options?)` to coordinate multi-topic barriers and recovery callbacks.

Multiple watchers on the same topic share one server subscription; late watchers joining an already-`subscribed` or `error` topic receive `onReady` or `onStateChange('error')` / `onError` via `queueMicrotask`.

## Configuration, runtime traps, and testing

1. **Client config keys**: override `api.realtimeURL` (custom WebSocket URL) or `api.realtimeHiddenDisconnectMs` (idle background-tab disconnect delay; default `600,000` ms / 10 min; `0` disables). Visible tabs ping every `30s` (`10s` pong timeout); hidden tabs skip pings, disconnect after the idle window (`'idle'`), and reconnect on visibility or `online`.
2. **Synchronous topic validation**: `watch()` and `subscribe()` call `validateRealtimeTopic` (`/^[a-z][a-z0-9:-]{0,127}$/`) synchronously—uppercase letters or underscores throw `RealtimeProtocolError('INVALID_TOPIC')` immediately.
3. **Transient vs permanent subscription errors**: auto-retries (default 5 attempts, 1s–30s jittered backoff) run only for `SUBSCRIPTION_TIMEOUT` (10s), `AUTHORIZATION_TIMEOUT`, `AUTHORIZATION_BUSY`, `REALTIME_ERROR`, and `SERVICE_CLOSED`. Permanent errors (`FORBIDDEN`, `UNKNOWN_TOPIC`, `TOPIC_CLOSED`, `UNAUTHENTICATED`) stay in `'error'` until `subscription.retry()` or reconnect.
4. **Server `resync` recovery**: receiving `{ type: 'resync' }` (for example after an Enterprise Redis broker reconnects) disposes the socket, reconnects, re-subscribes every active topic, and re-fires `onReady` to catch up on missed invalidations.
5. **Testing**: in Vitest, resolve `realtimeClientToken` on your test app to stub `watch`, or construct `createRealtimeClient` from `@nocobase/realtime/client` with a fake WebSocket to test burst coalescing, `401/403` cache wiping, and the 1-second `useRealtimeReadiness` fallback.
