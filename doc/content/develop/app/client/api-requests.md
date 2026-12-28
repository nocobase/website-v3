---
title: API requests
metaDescription: "Call custom, streaming, and Repository endpoints with useApiClient in NocoBase 3, combine TanStack Query, template useListData, and resolveListState with URL-synced tables, and build idempotent submissions with useSubmission, FeedbackForm, useToaster, createUuid, and copyText."
---

The NocoBase 3 client combines `@nocobase/api-client`, built-in TanStack Query, URL-synced list hooks, and idempotent submission controllers so data loading, cross-view refreshes, duplicate-submit protection, and error feedback follow one consistent contract.

## Making requests with the API Client

### Custom endpoints, streaming responses, and Repository actions

Resolve the global `apiClientToken` singleton in components via `useApiClient()` from `@nocobase/app-client`. It defaults to `baseURL = config.get('api.baseURL') ?? resolveAppUrl('/api')`, `credentials: 'include'`, and dynamically sends `Accept-Language: i18n.getLocale()` on every request.

`ApiClient` exposes three request surfaces:

```ts
import { useApiClient } from '@nocobase/app-client';

const api = useApiClient();

// 1. Custom HTTP route (defaults to GET and Accept: application/json; sets Content-Type for json)
const summary = await api.request<{ data: { totalCents: number } }>({
  path: '/orders/summary',
  query: { status: 'paid' },
  signal,
});

// 2. Streaming response (defaults to Accept: text/event-stream; throws ApiClientError on non-OK, 204, or missing body)
const stream = await api.stream({
  method: 'POST',
  path: '/orders/export-stream',
  json: { status: 'paid' },
  signal,
});

// 3. Repository API (POST /<collection>/<action>, automatically unwraps response.data)
const orders = api.repository<Order, CreateOrderInput, UpdateOrderInput>('orders');

// findMany returns a RemoteRepositoryQuery implementing both PromiseLike<Order[]> and NDJSON AsyncIterable<Order>
const list = await orders.findMany({
  filter: { status: 'pending' },
  sort: ['-createdAt'],
  limit: 20,
  signal,
});

// Streaming NDJSON read (Accept: application/x-ndjson); never mix await and for await or iterate twice (throws QUERY_ALREADY_CONSUMED)
for await (const row of orders.findMany({ filter: { status: 'paid' }, signal })) {
  processRow(row);
}

// Writes accept idempotencyKey (Idempotency-Key header) and ifVersion optimistic concurrency
const { record } = await orders.updateOne({
  filterByTk: orderId,
  values: { note: 'Priority shipment' },
  ifVersion: currentVersion,
  idempotencyKey,
  signal,
});
```

`RemoteRepository` supports all 9 actions (`findMany`, `findOne`, `aggregate`, `groupBy`, `count`, `exists`, `createOne`, `updateOne`, `deleteOne`) and pairs with builders from `@nocobase/repository-input` (`buildFilter`, `buildSelect`, `buildSort`, `buildAggregate`, `buildCreateValues`, `buildUpdateValues`).

### ApiClientError, toast feedback, and URL helpers

- **`ApiClientError` properties**: non-2xx responses throw `ApiClientError` with `status`, `payload`, `reason` (`payload.error.reason`), `domain`, `requestId` (`x-request-id` or `payload.error.requestId`), and `retryAfter` (`retry-after`).
- **Standard toast feedback**: call `useToaster()`, which exposes **only `show(options)` and `close(id)`** (there are no `toaster.success()` or `toaster.error()` shortcuts). Pair error toasts with `errorToastOptions(error)` to attach `requestId` automatically:

```ts
import { errorToastOptions, useToaster } from '@nocobase/app-client';

const toaster = useToaster();

// Success feedback
toaster.show({ type: 'success', title: t('orders.saved') });

// Error feedback
toaster.show({
  type: 'error',
  title: t('orders.saveFailed'),
  ...errorToastOptions(error),
});
```

- **URL resolution**: `@nocobase/app-client` exports `resolveAppBase()` (reads `app.basePath` from `<script id="nocobase-runtime-config">`), `resolveAppUrl(path)`, and `resolveAssetUrl(path)` (honors absolute CDN `BASE_URL`).

## Querying data, list state, and URL persistence

### TanStack Query and template useListData cross-view refresh

`<AppClientProviders>` mounts `<QueryClientProvider>` innermost around routes with `APP_QUERY_DEFAULTS` (`{ queries: { refetchOnWindowFocus: false, placeholderData: keepPreviousData } }`) and resets it cleanly whenever the active session changes. Combine `useQuery` and `useApiClient` with `refreshRealtimeQueries` in [Realtime subscriptions](realtime.md).

The default template also provides `#hooks/use-list-data` and `#hooks/use-data-changes` with built-in **cross-view synchronization** (replacing manual `<Outlet context={{ reload }} />` wiring):

```tsx
import { announceDataChange } from '#hooks/use-data-changes';
import { useListData } from '#hooks/use-list-data';

// List and detail pages share scopes
const request = useListData<OrdersPage>(`/orders?${params.toString()}`, {
  active,
  keepPreviousData: true,
  scopes: ['orders'],
});

// Announce mutations after save: single-scope views replace data directly from results; overlapping views merge or reload (deferred when inactive)
announceDataChange({
  scopes: ['orders', `orders:${updated.id}`],
  results: { [`orders:${updated.id}`]: { data: updated } },
});
```

`useListData` clears cached `data` on `401`, `403`, and `404` responses so stale or unauthorized records never linger on screen.

### Mapping full list state with resolveListState

`resolveListState(snapshot, rowCount, filtered)` from `@nocobase/app-client` reduces query state into 8 deterministic values (`'loading' | 'empty' | 'no-results' | 'unauthenticated' | 'forbidden' | 'failed' | 'refresh-failed' | 'ready'`), paired with `listStateShowsData(state)` and `<ListFeedback>` (`#components/list-feedback`).

**Snapshot shape difference**: `resolveListState` expects `ListSnapshot` (`{ data?, error?, isPending?, isFetching?, isPlaceholderData? }`). Pass TanStack Query results directly, and **explicitly map `isPending`** when using template `useListData` (which returns `{ data, loading, error }`):

```ts
import { resolveListState } from '@nocobase/app-client';

// With TanStack Query
const queryState = resolveListState(ordersQuery, rows.length, hasFilters);

// With template useListData
const listState = resolveListState(
  {
    data: request.data,
    error: request.error,
    isPending: request.loading && !request.data,
  },
  rows.length,
  hasFilters,
);
```

### Persisting filters, pagination, and sorting in the URL

The default template provides `#hooks/use-list-location` (`{ params, setParams, active }` backed by `useRouteSearches()`) and `#hooks/use-table-url-state`:

- `useTableUrlState` syncs `TABLE_URL_KEYS` (`['page', 'pageSize', 'sort', 'order', 'orderBy']`), supporting `sortFormat: 'sort-order' | 'orderBy'` and `defaultSorting`.
- Out-of-range pages (for example after deleting the last row on the final page) auto-correct while preserving filters, capped at 2 attempts per context before surfacing `ListRecoveryError`.
- Child detail pages use `useAncestorSearch(pathname, publicKeys)` to return to the parent list with its query parameters intact.

## Safe form submissions and interactive feedback

### Preventing duplicate submits with useSubmission and Idempotency-Key

Use `useSubmission({ scope, timeoutMs? })` (default `30_000` ms) from `@nocobase/app-client` for write forms. It generates HTTP-safe operation keys via `createOperationKey()` and SHA-256 input fingerprints via `@noble/hashes/sha2.js` (avoiding HTTPS-only `crypto.subtle`), storing only `{ key, digest }` in `sessionStorage`:

```tsx
import { useApiClient, useSubmission } from '@nocobase/app-client';

const api = useApiClient();
const submission = useSubmission({ scope: `orders:edit:${orderId}` });

const handleSubmit = async (values: UpdateOrderInput) => {
  // Always run client-side validation BEFORE calling submission.run()!
  if (!validateLocally(values)) return;

  await submission.run(
    values,
    async (idempotencyKey, signal, snapshot, recovering) => {
      const { record } = await api.repository<Order>('orders').updateOne({
        filterByTk: orderId,
        values: snapshot,
        idempotencyKey,
        signal,
      });
      return record;
    },
  );
};
```

The default template's `server/providers/submission.ts` wires `repositoryIdempotencyToken` (`required: true`) and prunes expired mutation receipts hourly. Multi-step mutations can derive deterministic per-step keys with `deriveSubmissionKey(key, label)`.

### Recovery semantics, draft preservation, and outcome confirmation

Keep three `useSubmission` rules in mind:

1. **Validate before calling `run()`**: returning normally from `execute` (including `return undefined`) immediately clears `pending` and deletes the `sessionStorage` entry. Never put client validation inside `execute` with an early `return`, or a recovery attempt could discard the stored idempotency key.
2. **`recovering` and 4xx clearing exceptions**: the 4th callback parameter `recovering: boolean` tells you whether a previous unknown outcome is being replayed. On `ApiClientError`, `pending` clears automatically **only when `!recovering` AND `400 <= status < 500` AND `reason` is not in `['OPERATION_EXPIRED', 'OPERATION_CONFLICT', 'REQUEST_TIMEOUT']`**. All other failures (`SubmissionTimeoutError`, 5xx, network errors, or 4xx during recovery) preserve `pending` and the form draft until retried or resolved via `submission.acknowledgeOutcome('committed' | 'not-committed')`.
3. **Conflict guard**: modifying inputs while a `pending` outcome is unresolved throws `PendingSubmissionError` until the previous submission is settled.

### Using FeedbackForm and usePendingFeedback

- **`<FeedbackForm>` (`#components/feedback-form`)**: wraps `FormFeedback` and `formFeedbackErrors`, mapping server `error.payload.error.fieldViolations` to accessible unchanged controls, focusing the first invalid control in DOM order (calling `field.reveal?.()`), connecting `values` and `savedValues` to automatic `RouteOverlay` discard confirmation, and emitting `nocobase:form-submit` to prevent closing overlays mid-request.
- **`usePendingFeedback(busy, identity?)` and `<PendingButton>`**: delays spinner visibility by `300ms` to avoid flicker, flags `longWaiting: true` after `10,000ms`, and resets synchronously whenever `busy` or `identity` changes.

## HTTP and LAN-safe browser utilities

Browser APIs `crypto.randomUUID()` and `navigator.clipboard.writeText()` require a secure context (HTTPS or `localhost`) and fail on LAN HTTP addresses. Use the safe helpers from `@nocobase/app-client` instead.

### Generating UUIDs with createUuid

```ts
import { createUuid } from '@nocobase/app-client';

const draftId = createUuid(); // backed by crypto.getRandomValues, works over plain HTTP
```

### Copying text safely with copyText

`copyText(text, { container? })` prefers `navigator.clipboard.writeText` and falls back synchronously over HTTP to a hidden `<textarea>` + `document.execCommand('copy')` inside the active dialog (or `container`) while restoring focus and selection:

```tsx
import { copyText, useToaster } from '@nocobase/app-client';

const toaster = useToaster();

const handleCopy = async (orderNo: string) => {
  const copied = await copyText(orderNo);
  toaster.show({
    type: copied ? 'success' : 'error',
    title: copied ? t('actions.copied') : t('actions.copyFailed'),
  });
};
```

## Verification and testing

Cover four checks in integration and unit tests:

1. **URL state round-trip**: filters, sorting, and page numbers persist in URL search params, survive detail navigation and return, and clamp cleanly when deleting the last item on the final page.
2. **List states**: verify `401`, `403`, `500`, empty list, and zero-match filters map to the expected `resolveListState` output and clear stale data on `401/403`.
3. **Idempotent submit & recovery**: simulate `503 REQUEST_TIMEOUT` or a dropped response to confirm drafts and `pending` persist, retries reuse the exact `Idempotency-Key`, and success clears `sessionStorage`.
4. **Plain-HTTP compatibility**: verify `createUuid()` and the `copyText()` fallback work outside secure contexts and report feedback via `toaster.show(...)`.

## Related documentation

- Define server routes, Zod validation, and `executeIdempotentMutation`: [Routes](../server/routes.md)
- Response envelopes, error codes, pagination, and `Idempotency-Key` headers: [HTTP API specification](../../reference/http-api.md)
- Refresh TanStack Query caches automatically from WebSocket topic events: [Realtime subscriptions](realtime.md)
- Client session state and permission checks around API calls: [Authentication and authorization](auth.md)
