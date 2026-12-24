---
title: "Data requests, forms, and state"
metaDescription: Use useApiClient, template URL-backed list hooks, useSubmission with Idempotency-Key receipts, FeedbackForm, and HTTP/LAN-safe createUuid and copyText helpers in NocoBase 3.
---

The Customer Directory example follows data through search, pagination, details, and editing: query conditions belong in the URL, records come from the server, and unsaved fields stay in the form. It uses a real database, application permissions, and mutation receipts; demonstration controls introduce slow requests, rejected writes, and lost responses. [Source and setup](#example-source-and-setup) are at the end.

This guide covers `useApiClient`, `useSubmission`, `resolveListState`, `createUuid`, and `copyText` exported from `@nocobase/app-client`, alongside the template-owned `useListData`, `useListLocation`, and `useTableUrlState` hooks in `client/hooks/`. The interface follows shadcn conventions and uses the template's `DataTable`, `FeedbackForm`, route dialogs, and drawers. See [UI components and interactions](ui-components-and-interactions.md) for component integration.

## Use the application's API Client

### Get the client and call business endpoints

Call `useApiClient()` inside a component or hook, and pass the client into ordinary functions. It already uses the application's API address and session configuration, so pages do not need separate clients or deployment prefixes.

This is the minimal customer detail request. The example detail page uses `useListData`, introduced below, to manage its lifecycle.

```ts
import { useApiClient } from '@nocobase/app-client';
import type { Customer } from './api.js';

const api = useApiClient(); // Inside a component or hook
const response = await api.request<{ data: Customer }>({
  path: `customerRecord/${encodeURIComponent(id)}`,
  signal,
});
const customer = response.data;
```

`path` is relative to the application's API root; omit `/api` and `/main`. `request<T>()` returns the entire response body. Here, `data` is a field defined by the business endpoint. The generic describes the expected type; it does not validate the response at runtime. `id` comes from the route parameters and `signal` from the current request's `AbortController`.

In **Customer directory**, click **Alpine Goods**. The drawer reads the stored record through `GET customerRecord/:id`. The example implements this endpoint on the server; calling it from the client does not generate it.

![Customer details returned by the API](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/detail.png)

Source: [detail page](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/detail.tsx), [business endpoints](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/server/routes/customers.ts). For general request options, see [HTTP routes and repository routes](../../framework/http-and-repository-routes.md).

### Call Repository data endpoints

After the server registers Repository data endpoints, use `api.repository<Customer>('customers')` to call their protocol. The example's update operation is in `client/pages/customers/api.ts`:

```ts
const result = await api.repository<Customer>('customers').updateOne({
  filter: { id },
  values,
  idempotencyKey: key,
  signal,
});
return result.record;
```

The Repository client returns a processed result with the record in `result.record`, rather than the `response.data` used by `request()`. `values` contains the fields to save; `key` and `signal` come from `useSubmission`, covered below. Standard write endpoints (`createOne`, `updateOne`, `deleteOne`) require an `Idempotency-Key` header and the `SubmissionProvider` already registered by the template.

Click **Edit customer** in the detail drawer, change the contact, and save. The actual request is `POST customers/updateOne`. Creation and deletion use `createOne` and `deleteOne`, each with the key for that logical submission. Authentication, business permissions, allowed fields, and input validation remain server responsibilities.

![Customer edit dialog](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/edit.png)

Source: [request and write helpers](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/api.ts). See [HTTP routes and repository routes](../../framework/http-and-repository-routes.md) for server registration.

## Read lists and persist query state in the URL

### Read and refresh with useListData

`useListData` accepts a request path and exposes its result, error, and refresh action. This is the core call in `useCustomerList`; `query` contains the current search, status, pagination, and sorting parameters:

```ts
import { useListData } from '#hooks/use-list-data';
import type { CustomerList } from './api.js';

const request = useListData<CustomerList>(`customerList?${query}`, { active });
// request.data: { data: Customer[], meta: { total: number } } | undefined
// request.loading / request.error / request.reload()
```

Opening the list reads `GET customerList`. **Refresh** reads the current query again. Records come from the database, and saved changes survive a page reload. `reload()` affects this hook instance only; it does not refresh other pages or provide a shared query cache.

![Customer directory with pagination](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/list.png)

Source: [list hook](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/use-customer-list.ts), [useListData](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/hooks/use-list-data.ts).

### Persist filters, pagination, and sorting in URL query parameters

Keep shareable list state (search term, filters, `page`, `pageSize`, `sort`, `order`) in the URL rather than component-only state so reloads, bookmarks, and returning from child routes restore the exact view. `useListLocation()` supplies the list's committed `params`, `setParams`, and `active`; `readTableUrlState()` parses pagination and sorting; `useTableUrlState()` writes table interactions back to the URL and exposes `TABLE_URL_KEYS` for allowlisted ancestor-query restoration (`useAncestorSearch`).

Keep text search input in local component state (never bind an `<Input>` value directly to URL search parameters, which breaks IME composition) and commit to the URL on submit or Enter. When search or filter values change, copy the existing parameters and delete `page` to return to page 1 while keeping sorting and page size:

```ts
setParams((old) => {
  const next = new URLSearchParams(old);
  if (value) next.set('q', value);
  else next.delete('q');
  next.delete('page');
  return next;
}, { replace: true });
```

Search for `Al`, select **Active**, then change the page size and sorting. An address such as this restores the query after a reload; append the path to your application's actual mount path.

```text
/customers?q=Al&status=active&pageSize=5&sort=name&order=desc
```

![Customers filtered by search and status, with URL sorting](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/query.png)

Source: [URL and list parameters](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/use-customer-list.ts), [table URL state](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/hooks/use-table-url-state.ts).

### Pause covered routes and restore the list on return

When a detail or edit child route covers the list, `useListLocation()` preserves the list's parameters and returns `active: false`. Pass this to `useListData` to pause background list requests until the child route closes. In this state, `loading: true` does not necessarily mean a request is running; refresh feedback must also check `active` (pass `loading={active && request.loading}` to `DataTable`).

The example uses relative links with the query string to enter a detail route and then its editor:

```tsx
<RecordLink to={`${customer.id}${search}`}>{customer.name}</RecordLink>
// Inside the detail page
<Link to={`edit${search}`}>...</Link>
```

Open **Alpine Goods** from a filtered list, edit and save it, then close the detail drawer. Search, status, page size, and sorting should remain unchanged. See the drawer in [Get the client and call business endpoints](#get-the-client-and-call-business-endpoints), and its editing layer in [Call Repository data endpoints](#call-repository-data-endpoints).

These hooks depend on the template's routing context. Pages outside that route tree need to derive parameters and activation from their own router. Source: [list page and Outlet](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/index.tsx), [useListLocation](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/hooks/use-list-location.ts).

## Handle request states and errors

### Loading, empty results, and refreshing

Resolve the request snapshot with `resolveListState(snapshot, rowCount, filtered)` from `@nocobase/app-client` and pass the result to `DataTable`'s `listState` (or `ListFeedback` for card lists). `listStateShowsData(state)` is true only for `ready` and `refresh-failed`, keeping "not loaded yet" distinct from an empty result:

| Condition | Example behavior |
| --- | --- |
| First read with no result | Show loading feedback (never empty) |
| Successful read with no matching records | Show No results and an action to clear filters |
| Refreshing the same query with existing data | Keep the rows and indicate refreshing |
| Query conditions changed | By default, wait for the new query without showing the previous query's rows |

Expand **Request demonstrations** and select **Slow response (1.6 seconds)** to see loading. Once records appear, click **Refresh** to see existing rows retained during a refresh.

![Loading a slow list request](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/loading.png)

![Keeping rows visible while refreshing the same query](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/refreshing.png)

Search for `NoSuchCustomer` to get a successful response with zero matching records:

![Successful search with no matching results](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/empty.png)

Source: [list state mapping](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/index.tsx). Demonstration controls require `CUSTOMER_DEMO_FAULTS=1` at startup, as described at the end.

### Cancel old requests and ignore out-of-order results

`useListData` aborts an old read when the path changes or the component unmounts, and checks that its response still belongs to the current request generation. `reload()` invalidates the previous request synchronously before starting another read. Both cancellation and result ownership matter; accepting whichever response arrives last creates a race.

Select **Out-of-order responses**, search for `A`, then immediately search for `Al`. The example delays the first read by 1.8 seconds and the second by 0.15 seconds. The list must remain on the `Al` result. Its visible result matches [Persist filters, pagination, and sorting in URL query parameters](#persist-filters-pagination-and-sorting-in-url-query-parameters). A screenshot cannot establish response order; the page test controls when both responses resolve and asserts that stale rows never appear.

Source: [request lifecycle](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/hooks/use-list-data.ts), [race test](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/tests/client/customers.test.tsx). Aborting a browser request does not roll back a write the server has already performed.

### Request failures, retries, and permission changes

Select **Read failure** to make the server return a demonstration 503. **Retry** switches reads back to normal. For a failed refresh of the same query, the hook retains the existing result with an error. A 401, 403, or 404 clears the old result instead; the page explains an ended session, denied access, or unavailable record.

![Read failure with a retry action](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/read-error.png)

Map `ApiClientError.status`, `reason`, and `domain` to translated application messages, and handle network exceptions separately. Do not display the server's developer-oriented `error.message` directly. Record `requestId` when needed for troubleshooting.

The permission demonstration uses native **Users** and **Permission management**. Assign **Customer viewer** to an ordinary user and open the list as that user. As an administrator, keep page access but revoke the customer's view action; then click **Refresh** in the user's session. Old records should disappear and direct API reads should return 403. Editors use **Customer editor**. Neither role is assigned automatically to all users.

![Clearing old customer data after the business view grant is revoked](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/permission.png)

Source: [error mapping](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/api.ts), [server authorization](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/server/routes/customers.ts), [permission browser test](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/tests/playwright/customers.test.ts). Page access and data operations have separate grants; hiding a button does not secure an endpoint.

## Submit forms safely and update pages

### Prevent duplicate submissions with useSubmission and Idempotency-Key

Create one `useSubmission({ scope })` controller per form and route every entry point (button clicks, Enter key, external dialog footers, confirmations) through the same `run(snapshot, execute)`. Disabling a button or checking React Hook Form's `isSubmitting` alone cannot coordinate multiple entry points or recover from lost responses.

`run()` acquires a synchronous lock, clones the input snapshot, generates a `<13-digit Unix ms>.<UUID>` operation key sent as `Idempotency-Key`, and enforces a default 30-second foreground timeout (`timeoutMs`). Run `form.handleSubmit` inside `execute` so validation failures exit cleanly without sending a request:

```tsx
import { useSubmission } from '@nocobase/app-client';

const submission = useSubmission({
  scope: `${session?.user.id}:customers:${id ?? 'new'}`,
});

const submit = async () => {
  const snapshot = { id, ...form.getValues() };
  const saved = await submission.run(snapshot, async (key, signal, input) => {
    let valid = false;
    await form.handleSubmit(() => {
      valid = true;
    })();
    if (!valid) return;
    const { id: recordId, ...fields } = input;
    return saveCustomer(api, fields, recordId, key, signal);
  });
  if (!saved) return; // Lock already held or validation failed.
  onSaved(saved);
};
```

Key rules of the submission contract:

- **Scope isolation**: `scope` separates authenticated user identity, action, target, and form instance; never share one scope across independent forms.
- **`submitting` vs `pending`**: drive busy buttons (`PendingButton`), `<fieldset disabled={submission.submitting}>`, and close guards strictly from `submission.submitting`. Never lock closing on `submission.pending` (an unresolved outcome is not an active lock).
- **Forms with `FeedbackForm`**: wrap form fields in `FeedbackForm` (`#components/feedback-form`) with `values`, `savedValues`, `submitting={submission.submitting}`, and `validationErrors={form.formState.errors}` (setting `shouldFocusError: false` in `useForm`) so field focus, error banners, and unsaved-change confirmation work consistently.
- **Multi-step writes**: derive deterministic per-step keys with `deriveSubmissionKey(groupKey, stepLabel)` from `@nocobase/app-client` instead of minting fresh keys on retry.
- **Server receipt guarantee**: standard Repository writes (`createOne`, `updateOne`, `deleteOne`) commit the write and its `mutationReceipts` entry in the same database transaction with a 24-hour retry window, replaying the original response with `Idempotency-Replayed: true` after re-checking current authorization. Custom server endpoints with side effects must explicitly use `executeIdempotentMutation` from `@nocobase/app-server/router` inside the same transaction.

In a create or edit dialog, expand **Submission demonstrations** and select **Slow submission (1.6 seconds)**. Trigger submission repeatedly while saving. The page should remain busy and the database should receive only one corresponding write.

![Fields and save action locked during a slow submission](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/submitting.png)

Source: [editor and submission controller](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/edit.tsx), [template submission provider](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/server/providers/submission.ts).

### Preserve failed drafts and retry unknown outcomes

Fill in a new customer, choose **Reject before saving**, and save. The endpoint explicitly rejects the write before persistence, releasing the operation key so you can edit and resubmit. Fields keep their values; switch back to **Normal submission** to edit and submit again.

![Preserving a draft after a rejected write](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/draft.png)

With **Lose response after saving**, the example commits the real write and receipt, then returns 503 to simulate a client receiving no reliable result. `submitting` ends, but `pending` remains true. Keep the original fields and click **Retry original submission** to recover the result with the original key and input. While `pending` is true, attempting to submit a modified snapshot throws `PendingSubmissionError` rather than silently creating a duplicate record.

![An unknown outcome with an action to recover the original submission](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/uncertain.png)

`pending` does not mean "a request is running." Network failures, timeouts (`SubmissionTimeoutError`), and ambiguous 5xx server errors leave an unresolved operation; a failed response alone does not prove that nothing was saved. Only the operation key and SHA-256 request digest are stored in session storage (never passwords or full form values). After reloading the page, the controller restores the key and digest from session storage, **but does not restore the form draft**. Call `submission.acknowledgeOutcome('committed' | 'not-committed')` only after an authoritative business read or explicit reconciliation confirms what happened, never inside a generic error handler.

Source: [form and recovery feedback](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/edit.tsx), [committed write with a lost response test](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/tests/server/customers.test.ts). Unsaved-change confirmation follows [UI components and interactions](ui-components-and-interactions.md); closing a dialog is not a write rollback.

### Update details and refresh the list after saving

Once the editor receives a successful save result, it calls the parent's refresh action through Outlet context and closes the editing layer. The detail page supplies an action that refreshes both itself and the background list:

```tsx
<Outlet context={{
  reload: () => {
    request.reload(); // Current details
    parent.reload();  // Customer list
  },
}} />
```

Edit the contact from the detail drawer and save. The editor closes and the drawer reads the latest fields. Closing the drawer resumes the list with its preserved query. Creating, deleting, or changing a sort field can change positions and totals; rereading the query covers more than replacing one row.

![Customer details refreshed after saving](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/saved-detail.png)

Treat saving and refreshing separately. If the write succeeds but the subsequent read fails, offer read feedback and a refresh action without asking the reader to resubmit the write. Source: [parent refresh action](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/detail.tsx), [save completion](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/edit.tsx).

### Correct pagination after deletion and retain query conditions

After deletion, refresh the current query and pass the total from that successful read to `useTableUrlState`. Correcting pagination with an old total during refresh can select the wrong page.

```ts
const table = useTableUrlState({
  ...tableOptions,
  active,
  revision: request.revision,
  rowCount: !request.loading && !request.error
    ? request.data?.meta.total
    : undefined,
});
```

Create six customers with a shared name prefix, search for that prefix, use five rows per page, and delete the only record on page two. The list should return to page one while preserving search, status, and sorting. The automated test creates and cleans up its own six records.

![Confirming deletion of the current page's record](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/delete.png)

![Returning to a valid page while preserving the query](https://static-docs.nocobase.com/v3/core/developing-apps/data-requests-and-state/corrected-page.png)

Source: [deletion](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/delete.tsx), [total and page correction](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/client/pages/customers/use-customer-list.ts).

## Browser helpers for HTTP and LAN environments

Browser APIs such as `crypto.randomUUID()` and `navigator.clipboard.writeText()` require a secure context (`HTTPS` or `localhost`). When users access an application through a LAN IP address over plain `HTTP`, `window.isSecureContext` is `false` and those APIs are unavailable or throw. Use the cross-origin-safe utilities exported by `@nocobase/app-client` instead of calling secure-context-only APIs directly.

### Generate UUIDs with createUuid

`createUuid()` generates a cryptographically random UUID v4 using `crypto.getRandomValues`, so it works reliably on both `HTTPS` and plain `HTTP` LAN origins without requiring `crypto.randomUUID`:

```ts
import { createUuid } from '@nocobase/app-client';

const draftId = createUuid();
```

Server-side code can continue using `node:crypto` directly.

### Copy text safely with copyText

Call `copyText(text, options?)` directly inside a click handler and check its boolean return value:

```tsx
import { copyText, useToaster } from '@nocobase/app-client';

const toaster = useToaster();

const handleCopy = async (value: string, dialogElement?: HTMLElement) => {
  const copied = await copyText(value, { container: dialogElement });
  if (copied) {
    toaster.success(t('actions.copied'));
  } else {
    // Show the text in a selectable input with localized manual-copy instructions.
    setManualCopyValue(value);
  }
};
```

`copyText()` attempts `navigator.clipboard.writeText()` first and falls back to selection-based copying on plain HTTP or after a clipboard permission rejection, removing its temporary textarea and restoring the previous focus and selection. When copying inside a focus-trapped dialog or drawer where the trigger does not keep focus, pass `{ container: dialogElement }`. Never show a success toast when `copyText()` returns `false`, and never use optional chaining on `navigator.clipboard` that silently skips copying.

## Verify interactions and data results

### Verify reads, submissions, and return flows

First search, paginate, open details, edit, save, and return. Then use the demonstration controls to check failure paths:

- Submit searches for `A` and `Al` quickly; only the `Al` result should remain.
- Failed reads can retry. A normal refresh failure retains the current query's data; a 403 clears old records.
- Rejected writes preserve the draft. Retrying a lost response creates no second customer record.
- Returning after save preserves query conditions. Deleting the last row on the last page leaves a valid page.
- Viewers have no write controls and direct writes are denied. Revoking their view action makes reads return 403.
- If a page generates client IDs or copies text, verify `createUuid()` and `copyText()` on a plain HTTP LAN origin where `window.isSecureContext` is `false`.

Screenshots let you compare visible states. Verify duplicate writes, permissions, and persistence through API responses and database results. The example's browser tests also exercise leaving a dirty editor and using a narrow viewport.

### Run tests and build

From the example application directory, run:

```bash
pnpm exec vitest run tests/client/customers.test.tsx tests/client/list-recovery.test.tsx tests/client/table-url-state.test.tsx tests/server/customers.test.ts tests/server/authorization-assignment-safety.test.ts tests/database/customers.test.ts
pnpm typecheck
pnpm build
```

Page tests keep application hooks real and substitute only the network boundary. Server tests use an isolated database to exercise actual routes, authorization, writes, and receipts; migration tests verify creation and rollback. Browser tests connect to a running example. Set `APP_URL`, `E2E_USERNAME`, and `E2E_PASSWORD` as described in the [README](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/README.md), then run:

```bash
pnpm exec playwright test tests/playwright/customers.test.ts
```

## Example source and setup

### Complete example application

The [Customer Directory source](https://github.com/nocobase/docs-examples-v3/tree/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory) includes list, detail, and edit routes, real APIs, database migrations, sample data, and tests. Its [README](https://github.com/nocobase/docs-examples-v3/blob/0db1a6aade41a18757f5a709aacd2df695fcf7f8/apps/customer-directory/README.md) maps each documented usage to an entry point, implementation file, and expected result.

The example maintains only name, contact, email, and status. Delays, explicit rejection, and lost responses are controlled demonstration conditions; reads, writes, permission decisions, and mutation receipts use the actual application mechanisms.

### Requirements and startup

Use Node.js 24 or later and pnpm 11.11.0. The lockfile fixes dependency versions. These commands use SQLite for a quick start; that is an example choice, not a prerequisite for API Client or the hooks.

```bash
git clone https://github.com/nocobase/docs-examples-v3.git
cd docs-examples-v3
git checkout 0db1a6aade41a18757f5a709aacd2df695fcf7f8
cd apps/customer-directory
npm pkg set packageManager=pnpm@11.11.0
pnpm install --frozen-lockfile
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
APP_SAMPLE_DATA=true CUSTOMER_DEMO_FAULTS=1 pnpm dev
```

Initial configuration creates `config.yml`. Sign in using its `users.initialAdmin` configuration. Open the application address printed at startup, append `/customers` to its mount path, or select **Customer directory** in the menu. `APP_SAMPLE_DATA=true` installs fictional English customer records. Writes persist; starting the application again does not reset them. Assign **Customer viewer** or **Customer editor** to ordinary users through **Users**.

For LAN access, configure `APP_SERVER_HOST` and `APP_PUBLIC_ORIGIN` as described in the README. Disabling the fault switch removes the extra demonstration behavior; normal reads and writes remain available.
