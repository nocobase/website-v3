---
title: Build your first feature
metaDescription: "Walk through a complete NocoBase 3 vertical slice with a Customers module: database migration and sample data, permission resources and server APIs, frontend pages and localization, Application CLI and MCP exposure, and full test and contract verification."
---

This tutorial uses a **Customers (`customers`)** module to walk through the complete NocoBase 3 development loop: schema migration → permission catalog and server APIs → frontend pages and localization → Application CLI and MCP exposure → automated tests and full quality gates.

## Prerequisites

- A local NocoBase 3 application created and initialized (`pnpm nocobase config init`) following [Create and start an app](../../../manual/start/create-and-start.md).
- Familiarity with directory boundaries and registration entry points (see [Project structure](project-structure.md)).
- Quick reference of every new file and registration entry point in this walkthrough:

| Layer | New files | Registration entry point |
| --- | --- | --- |
| Database | `database/main/migrations/202612180001_create_customers.ts`<br>`database/main/seeds/202612180001_customers_sample.ts` | Auto-loaded |
| Shared constants | `shared/access.ts` | Imported by both client and server |
| Server | `server/providers/customers.ts`<br>`server/routes/customers.ts` | `server/providers/index.ts`<br>`server/routes/index.ts` |
| Client | `client/pages/customers/index.tsx`<br>`client/pages/customers/create-dialog.tsx` | `client/routes.ts` |
| Locales | Update `client/locales/{en-US,zh-CN}.ts`<br>Update `server/locales/{en-US,zh-CN}.ts` | Already registered in `locales/index.ts` |
| Tests | `tests/database/customers-migration.test.ts`<br>`tests/server/customers.test.ts`<br>`tests/client/customers-page.test.tsx` | Auto-discovered by Vitest |

## 1. Create a schema migration and sample data

Always manage table schemas through migrations, and declare business uniqueness constraints in the migration itself rather than relying on application-level check-then-insert logic that breaks under concurrency.

### Write the schema migration

Create `database/main/migrations/202612180001_create_customers.ts`, making sure `name` matches the filename and `down()` cleanly rolls back the change:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612180001_create_customers',
  async up({ builder }) {
    await builder.createCollection('customers', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('code', { length: 32 }).notNull();
      collection.string('name', { length: 100 }).notNull();
      collection.string('status', { length: 16 }).notNull().defaultTo('active');
      collection.string('email', { length: 120 }).nullable();
      collection.string('ownerId', { length: 64 }).nullable();
      collection.unique('code');
      collection.index('status');
    });
  },
  async down({ builder }) {
    await builder.dropCollection('customers');
  },
});
```

Apply the migration to create the table:

```bash
pnpm nocobase db apply
```

### Add optional sample data

Create `database/main/seeds/202612180001_customers_sample.ts`. Mark it with `sample: true` so it is imported only on demand for development or demos, and keep it idempotent using fixed IDs and `exists()` (so user-edited records are never overwritten):

```ts
import { defineSeed } from '@nocobase/db';

const SAMPLE_CUSTOMERS = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    code: 'C-1001',
    name: 'Acme Corp',
    status: 'active',
    email: 'ops@acme.example',
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    code: 'C-1002',
    name: 'Northwind Traders',
    status: 'lead',
    email: 'sales@northwind.example',
  },
] as const;

export default defineSeed({
  name: '202612180001_customers_sample',
  sample: true,
  async run(task) {
    const customers = task.repository('customers');
    for (const item of SAMPLE_CUSTOMERS) {
      if (await customers.exists({ filter: { id: item.id } })) continue;
      await customers.createOne({ values: { ...item, ownerId: null } });
    }
  },
});
```

Import the sample records locally:

```bash
pnpm nocobase db sample
```

> [!NOTE]
> Production environments do not run `sample: true` seeds. Required initial system data belongs in regular seeds (without `sample: true`). For more migration rules, see [Migrations and seeds](../database/migrations-and-seeds.md).

## 2. Register permissions and server APIs

First, declare the page and action access constants in `shared/access.ts` so frontend routes, button visibility, the server permission catalog, and route guards share a single source of truth:

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const CUSTOMERS_PAGE = pageAccess('customers');
export const CUSTOMERS_VIEW = actionAccess('customers', 'view');
export const CUSTOMERS_CREATE = actionAccess('customers', 'create');
```

### Declare permission resources in a ServiceProvider

Create `server/providers/customers.ts` and register `customers` in the permission catalog during `boot()`. Once registered, administrators can grant page access and business actions per role and configure row-level data scopes under **System settings › Roles & permissions**:

```ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };

export default class CustomersProvider extends ServiceProvider<Application> {
  public readonly name = 'app/customers';

  public override async boot(): Promise<void> {
    const ns = manifest.name;
    this.app.container.resolve(authorizationToken).resources.define({
      id: 'customers',
      title: { ns, key: 'customers.title' },
      collection: 'customers',
      usedOn: ['customers'],
      actions: {
        view: {
          title: { ns, key: 'customers.actions.view' },
          defaultFor: ['customers'],
        },
        create: {
          title: { ns, key: 'customers.actions.create' },
          requires: ['view'],
        },
      },
    });
  }
}
```

Append `CustomersProvider` to the exported array in `server/providers/index.ts` (keeping template entries such as `SubmissionProvider`):

```ts
import CustomersProvider from './customers.js';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  CustomersProvider,
];
```

If a sensitive operation should only be executed by a human in the UI (blocking API keys and Online Agents), add `humanOnly: { ns, key: '...' }` to that action definition.

### Write server routes and row-level data policies

Create `server/routes/customers.ts`. Pay attention to three contracts:

- Every route explicitly declares `auth.required(...)` and `authz.guard(...)` before `describeRoute(...)` and `apiValidator(...)`.
- Both list queries and total counts must use `repository('customers').withPolicy(policy)` so row-level data scopes and field restrictions are actually enforced.
- Route paths omit `/api` and the deployment mount prefix `/main`; `defineApiRoutes` mounts them at `/api/customers` automatically.

```ts
import { randomUUID } from 'node:crypto';
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import type { Application } from '@nocobase/app-server/application';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  executeIdempotentMutation,
  listResponse,
  type AppRouteContribution,
} from '@nocobase/app-server/router';
import {
  databaseManagerToken,
  isUniqueConstraintViolation,
  type FilterBuilder,
} from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import { CUSTOMERS_CREATE, CUSTOMERS_VIEW } from '../../shared/access.js';

const CustomerStatus = z.enum(['lead', 'active', 'inactive']);
const CustomerSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  status: CustomerStatus,
  email: z.string().nullable(),
  ownerId: z.string().nullable(),
});
const ListQuery = z.object({
  q: z.string().trim().max(100).optional(),
  status: CustomerStatus.optional(),
});
const CreateInput = z.strictObject({
  code: z.string().trim().min(1).max(32),
  name: z.string().trim().min(1).max(100),
  status: CustomerStatus.optional(),
  email: z.string().trim().email().max(120).nullable().optional(),
});
const IdempotencyHeader = z.object({
  'idempotency-key': z.string().min(1),
});

const agentReadSecurity = [
  { cookieAuth: [] },
  { apiKeyAuth: [] },
  { runToken: [] },
];

export const customerRoutes: AppRouteContribution<Application> =
  defineApiRoutes((app) => {
    const router = new Hono<AuthEnv & AuthorizationEnv>();
    router.onError(apiErrorHandler);

    const database = app.container.resolve(databaseManagerToken);
    const connection = database.connection();
    const auth = app.container.resolve(authenticationToken);
    const authz = app.container.resolve(authorizationToken);

    router.get(
      '/',
      auth.required({ scopedKeys: true }),
      authz.guard(CUSTOMERS_VIEW),
      describeRoute({
        tags: ['Customers'],
        operationId: 'customersList',
        summary: 'List customers',
        description: 'Requires customers/view.',
        security: agentReadSecurity,
        ...cliRoute({
          command: 'customers list',
          action: 'customers/view',
        }),
        responses: { 200: listResponse(CustomerSchema), ...apiErrorResponses },
      }),
      apiValidator('query', ListQuery),
      async (c) => {
        const { q, status } = c.req.valid('query');
        const policy = await c.var.authz.policy(CUSTOMERS_VIEW);
        const repo = connection.repository('customers').withPolicy(policy);
        const filter =
          q || status
            ? {
                filter: (f: FilterBuilder) =>
                  f.and([
                    ...(q ? [f.string('name').includes(q)] : []),
                    ...(status ? [f.string('status').eq(status)] : []),
                  ]),
              }
            : {};
        const [rows, total] = await Promise.all([
          repo.findMany({ ...filter, limit: 100 }),
          repo.count(filter),
        ]);
        return c.json({ data: rows, meta: { total } });
      },
    );

    router.post(
      '/',
      auth.required({ scopedKeys: true }),
      authz.guard(CUSTOMERS_CREATE),
      describeRoute({
        tags: ['Customers'],
        operationId: 'customersCreate',
        summary: 'Create a customer',
        description: 'Requires customers/create and an Idempotency-Key header.',
        security: agentReadSecurity,
        ...cliRoute({
          command: 'customers create',
          action: 'customers/create',
        }),
        responses: { 200: dataResponse(CustomerSchema), ...apiErrorResponses },
      }),
      apiValidator('header', IdempotencyHeader),
      apiValidator('json', CreateInput),
      async (c) => {
        const input = c.req.valid('json');
        const userId = c.get('auth')!.user.id;
        try {
          const result = await executeIdempotentMutation({
            connection,
            key: c.req.header('idempotency-key')!,
            principal: `${app.appName}:${userId}`,
            operation: 'customers/create',
            input,
            authorize: async () => {
              await c.var.authz.require(CUSTOMERS_CREATE);
            },
            authorizeReplay: async () => {
              await c.var.authz.require(CUSTOMERS_CREATE);
            },
            execute: async (tx) => {
              const policy = await c.var.authz.policy(CUSTOMERS_CREATE);
              const created = await tx
                .repository('customers')
                .withPolicy(policy)
                .createOne({
                  values: {
                    id: randomUUID(),
                    code: input.code,
                    name: input.name,
                    status: input.status ?? 'active',
                    email: input.email ?? null,
                    ownerId: userId,
                  },
                });
              return created.record;
            },
          });
          c.header('Idempotency-Replayed', String(result.replayed));
          return c.json({ data: result.data });
        } catch (error) {
          if (isUniqueConstraintViolation(error)) {
            throw new ApiError({
              status: 'ALREADY_EXISTS',
              reason: 'CUSTOMER_CODE_TAKEN',
              domain: 'customers',
              message: 'A customer with this code already exists.',
              cause: error,
            });
          }
          throw error;
        }
      },
    );

    return new Hono().route('/customers', router);
  });
```

### Wire idempotent writes and standard errors

`POST /customers` above demonstrates two standard NocoBase 3 conventions for write endpoints:

- **Idempotent writes**: `executeIdempotentMutation` binds the caller's `Idempotency-Key`, `principal`, and input digest. Retries after network timeouts replay the initial result with `Idempotency-Replayed: true` instead of inserting duplicate customers.
- **Standard errors**: Catch `isUniqueConstraintViolation(error)` outside the transaction and throw a standard `ApiError` (`status: 'ALREADY_EXISTS'`, `reason: 'CUSTOMER_CODE_TAKEN'`). `apiErrorHandler` maps it to HTTP 409 automatically, and the frontend can display a localized message based on `error.reason`.

Finally, append `customerRoutes` to the exported array in `server/routes/index.ts` (keeping the template's built-in `manifest` entry):

```ts
import { customerRoutes } from './customers.js';

const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  customerRoutes,
];
```

## 3. Build frontend pages, navigation, and localization

Frontend pages and navigation menus are driven by route declarations—you do not need to modify the application shell or sidebar source.

### Register page routes and access control

Append the Customers route and its New Customer dialog child route to `defineAppRoutes([...])` in `client/routes.ts` (leaving the existing home and authentication routes intact):

```ts
import { Building2 } from 'lucide-react';
import { CUSTOMERS_PAGE } from '../shared/access.js';

// Append inside defineAppRoutes([...]):
{
  name: 'customers',
  path: '/customers',
  auth: 'required',
  authz: CUSTOMERS_PAGE,
  navigation: { title: 'navigation.customers', icon: Building2 },
  componentLoader: () => import('./pages/customers/index.js'),
  children: [
    {
      name: 'customers-new',
      path: 'new',
      presentation: { kind: 'dialog', title: 'customers.create.title' },
      componentLoader: () => import('./pages/customers/create-dialog.js'),
    },
  ],
},
```

> [!NOTE]
> Relative paths in `componentLoader` must end with `.js` (ESM resolution), and route paths must never include the `/main` mount base path.

### Reuse components for the list and form

Create the list page `client/pages/customers/index.tsx`, reusing `#components/page-container`, `#components/page-header`, `#components/data-table`, and `useCan`:

```tsx
import { listStateShowsData, resolveListState } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ColumnDef } from '@tanstack/react-table';
import { PlusIcon } from 'lucide-react';
import { useMemo, type ReactElement } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { DataTable } from '#components/data-table';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Button } from '#components/ui/button';
import { useListData } from '#hooks/use-list-data';
import { CUSTOMERS_CREATE } from '../../../shared/access.js';

export interface Customer {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly status: 'lead' | 'active' | 'inactive';
  readonly email: string | null;
}

export const CUSTOMERS_SCOPE = 'customers:list';

export default function CustomersPage(): ReactElement {
  const { t } = useTranslation();
  const location = useLocation();
  const { can: canCreate } = useCan(CUSTOMERS_CREATE);
  const request = useListData<{ data: Customer[]; meta: { total: number } }>(
    'customers',
    { keepPreviousData: true, scopes: [CUSTOMERS_SCOPE] },
  );

  const listState = resolveListState(
    {
      data: request.data,
      error: request.error,
      isPending: request.loading && !request.data,
    },
    request.data?.data.length ?? 0,
    false,
  );
  const rows = listStateShowsData(listState) ? request.data?.data : undefined;

  const columns = useMemo<ColumnDef<Customer>[]>(
    () => [
      { accessorKey: 'code', header: t('customers.fields.code') },
      { accessorKey: 'name', header: t('customers.fields.name') },
      { accessorKey: 'status', header: t('customers.fields.status') },
      {
        accessorKey: 'email',
        header: t('customers.fields.email'),
        cell: ({ row }) => row.original.email ?? '—',
      },
    ],
    [t],
  );

  return (
    <PageContainer>
      <PageHeader
        title={t('customers.title')}
        description={t('customers.description')}
        actions={
          canCreate ? (
            <Button
              nativeButton={false}
              render={<Link to={{ pathname: 'new', search: location.search }} />}
            >
              <PlusIcon data-icon='inline-start' />
              {t('customers.create.action')}
            </Button>
          ) : undefined
        }
      />
      <DataTable
        columns={columns}
        data={rows ?? []}
        listState={listState}
        onRetry={request.reload}
      />
      <Outlet />
    </PageContainer>
  );
}
```

Create the child-route dialog `client/pages/customers/create-dialog.tsx`, using `RouteDialog`, `FeedbackForm`, `PendingButton`, and `useSubmission` (which automatically generates an `Idempotency-Key` and reuses the same key across retries):

```tsx
import {
  useApiClient,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useId, useState, type ReactElement } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router';
import { FeedbackForm } from '#components/feedback-form';
import { PendingButton } from '#components/pending-button';
import { RouteDialog } from '#components/route-dialog';
import { useRouteOverlay } from '#components/use-route-overlay';
import { Button } from '#components/ui/button';
import { Field, FieldGroup, FieldLabel } from '#components/ui/field';
import { Input } from '#components/ui/input';
import { announceDataChange } from '#hooks/use-data-changes';
import { CUSTOMERS_SCOPE, type Customer } from './index.js';

interface CustomerFormValues {
  code: string;
  name: string;
  email: string;
}

const INITIAL_VALUES: CustomerFormValues = { code: '', name: '', email: '' };

export default function CreateCustomerDialog(): ReactElement {
  const { t } = useTranslation();
  const api = useApiClient();
  const toaster = useToaster();
  const navigate = useNavigate();
  const location = useLocation();
  const { close } = useRouteOverlay();
  const { session } = useAuthentication();
  const formId = useId();
  const submission = useSubmission({
    scope: `${session?.user.id}:customers:new`,
  });
  const form = useForm<CustomerFormValues>({ defaultValues: INITIAL_VALUES });
  const [error, setError] = useState<unknown>();

  const handleSubmit = async () => {
    setError(undefined);
    try {
      const result = await submission.run(
        form.getValues(),
        async (key, signal, values) =>
          api.request<{ data: Customer }>({
            path: 'customers',
            method: 'POST',
            headers: { 'Idempotency-Key': key },
            signal,
            json: {
              code: values.code.trim(),
              name: values.name.trim(),
              email: values.email.trim() || null,
            },
          }),
      );
      if (!result) return;
      announceDataChange({ scopes: [CUSTOMERS_SCOPE] });
      toaster.show({
        type: 'success',
        title: t('customers.create.success', { name: result.data.name }),
      });
      await navigate({ pathname: '..', search: location.search });
    } catch (failure) {
      setError(failure);
    }
  };

  return (
    <RouteDialog
      title={t('customers.create.title')}
      className='sm:max-w-lg'
      footer={
        <>
          <Button
            variant='outline'
            disabled={submission.submitting}
            onClick={() => void close()}
          >
            {t('actions.cancel')}
          </Button>
          <PendingButton
            type='submit'
            form={formId}
            busy={submission.submitting}
            pendingLabel={t('customers.create.saving')}
            disabled={!session}
          >
            {t('customers.create.submit')}
          </PendingButton>
        </>
      }
    >
      <FeedbackForm
        id={formId}
        values={form.getValues}
        savedValues={INITIAL_VALUES}
        error={error}
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
      >
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={`${formId}-code`}>
              {t('customers.fields.code')}
            </FieldLabel>
            <Input id={`${formId}-code`} required {...form.register('code')} />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${formId}-name`}>
              {t('customers.fields.name')}
            </FieldLabel>
            <Input id={`${formId}-name`} required {...form.register('name')} />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${formId}-email`}>
              {t('customers.fields.email')}
            </FieldLabel>
            <Input id={`${formId}-email`} type='email' {...form.register('email')} />
          </Field>
        </FieldGroup>
      </FeedbackForm>
    </RouteDialog>
  );
}
```

### Add localization messages

Update the following four locale files (never edit `client/locales/system/`):

- **`client/locales/en-US.ts`** (and add matching translations in `zh-CN.ts`): When extending `navigation`, **spread `...systemEnUS.navigation` first** (overwriting it drops default system menu labels), then add the `customers` group:

  ```ts
  const enUS = {
    ...systemEnUS,
    ...fileUi,
    navigation: {
      ...systemEnUS.navigation,
      customers: 'Customers',
    },
    customers: {
      title: 'Customers',
      description: 'Manage customer accounts and contact details.',
      fields: {
        code: 'Code',
        name: 'Name',
        status: 'Status',
        email: 'Email',
      },
      create: {
        action: 'New customer',
        title: 'Create customer',
        submit: 'Create',
        saving: 'Creating...',
        success: 'Created {{name}}',
      },
    },
  };
  ```

- **`server/locales/en-US.ts`** (and add matching translations in `zh-CN.ts`): Add the keys referenced by the permission catalog. Other server locale files are type-checked against `AppServerResource`, so missing keys fail immediately during `pnpm typecheck`:

  ```ts
  const enUS = {
    customers: {
      title: 'Customers',
      actions: {
        view: 'View customers',
        create: 'Create customers',
      },
    },
  };
  ```

## 4. Expose the feature to Application CLI and MCP

In NocoBase 3, **the Application CLI and MCP server share the exact same route metadata**, so you do not need to write separate adapter layers for either one.

### Declare CLI command metadata

Looking back at `server/routes/customers.ts` in Step 2, we added three declarations to both routes:

1. `auth.required({ scopedKeys: true })`: allows calls using scoped API keys (defaults to `false`, allowing browser sessions only);
2. `security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }]`: allows browser sessions, API keys, and Online Agent run tokens;
3. `...cliRoute({ command: 'customers list', action: 'customers/view' })`: publishes the route into the `/api/cli/manifest` command list and the `/api/mcp` tool catalog.

To prevent a route from being exposed to the Application CLI or MCP, spread `...cliRoute(false)` in `describeRoute`, or mark its permission action as `humanOnly` so it is excluded automatically.

### Verify calls via CLI and MCP

With the dev server running, you can verify both channels directly:

- **Verify Application CLI**:
  1. Confirm that `GET /main/api/cli/manifest` includes `customers:list` and `customers:create` under `commands`.
  2. If `nocobase.cli` is configured in `package.json`, run `pnpm nocobase cli link`, sign in or configure a scoped API key, and run `<bin> customers list --json` to verify the results match the user's role and row-level data scope.
- **Verify MCP**:
  1. Enable `agents.mcp` in System settings or configuration.
  2. Create a scoped API key for an account with `customers/view` and `agents.mcpClient/use` permissions.
  3. Connect an external MCP client to `/main/api/mcp`; it automatically discovers and calls `customers list` and `customers create` under the exact same permissions and row-level policies.

For full configuration details, see [Application CLI client](../ai-and-cli/app-cli.md) and [MCP integration](../ai-and-cli/mcp.md).

## 5. Write tests and run full verification

Never equate "the page opens" with a working feature. Every new module should ship with migration, API permission, and client page tests.

### Migration, API, and page tests

1. **Migration up/down test** (`tests/database/customers-migration.test.ts`): Use `describeMigration` from `@nocobase/app-testing/server` to verify both table creation in `up()` and cleanup in `down()`:

   ```ts
   import path from 'node:path';
   import { describeMigration } from '@nocobase/app-testing/server';

   describeMigration('202612180001_create_customers', {
     sources: [
       {
         packageName: 'customers-test',
         directory: path.resolve(
           import.meta.dirname,
           '../../database/main/migrations',
         ),
       },
     ],
     up: async ({ expectCollection }) => {
       await expectCollection('customers').toHaveField('code', {
         type: 'string',
         nullable: false,
       });
       await expectCollection('customers').toHaveField('status', {
         type: 'string',
         nullable: false,
       });
     },
     down: async ({ expectCollection }) => {
       await expectCollection('customers').not.toExist();
     },
   });
   ```

2. **API and permission matrix test** (`tests/server/customers.test.ts`): Use `createAppTest` with an isolated database instance to cover at least anonymous `401`, page-only access without action permission `403`, read-only `view` access without write permission, duplicate `code` returning `409 ALREADY_EXISTS`, `Idempotency-Key` replay, and command discovery in `/cli/manifest`:

   ```ts
   import { randomUUID } from 'node:crypto';
   import {
     DEFAULT_ADMIN_CREDENTIALS,
     signIn,
   } from '@nocobase/app-plugin-authentication/testing';
   import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
   import { pageAccess } from '@nocobase/authorization/core';
   import { definePermissionSet } from '@nocobase/authorization/permission-sets';
   import { createAppTest } from '@nocobase/app-testing/server';
   import { expect } from 'vitest';
   import { createStandaloneServer } from '../../server/standalone.js';

   const test = createAppTest({
     createServer: createStandaloneServer,
     connections: ['main'],
     config: {
       app: { publicOrigin: 'http://localhost' },
       auth: {
         secret: 'test-auth-secret-at-least-32-characters',
         trustedOrigins: ['http://localhost'],
         emailAndPassword: { disableSignUp: false },
       },
     },
   });

   test('enforces customers permissions, uniqueness and idempotency', async ({
     app,
     testApp,
     request,
   }) => {
     expect((await request('/customers')).status).toBe(401);

     // Having page access without action permission must return 403 on the API
     const member = {
       email: 'sales-member@example.test',
       password: 'test-member-password',
       name: 'Sales Member',
     };
     await request('/auth/sign-up/email', {
       method: 'POST',
       headers: {
         'content-type': 'application/json',
         origin: 'http://localhost',
       },
       body: JSON.stringify(member),
     });
     const memberSession = await signIn(testApp, member);
     const sets = app.container.resolve(authorizationToken).permissionSets;
     const pageOnly = definePermissionSet('customers-page-only')
       .grant(pageAccess('customers'))
       .build();
     await sets.create(pageOnly);
     await sets.assign({
       permissionSet: pageOnly.key,
       subject: { type: 'user', id: memberSession.user.id },
     });
     expect((await memberSession.fetch('/customers')).status).toBe(403);

     const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
     const key = `${Date.now()}.${randomUUID()}`;
     const payload = { code: 'C-2001', name: 'Contoso Ltd' };

     const first = await admin.fetch('/customers', {
       method: 'POST',
       headers: {
         'content-type': 'application/json',
         origin: 'http://localhost',
         'Idempotency-Key': key,
       },
       body: JSON.stringify(payload),
     });
     expect(first.status).toBe(200);

     // Retrying with the same Idempotency-Key replays the first result without triggering a uniqueness conflict
     const replay = await admin.fetch('/customers', {
       method: 'POST',
       headers: {
         'content-type': 'application/json',
         origin: 'http://localhost',
         'Idempotency-Key': key,
       },
       body: JSON.stringify(payload),
     });
     expect(replay.status).toBe(200);
     expect(replay.headers.get('Idempotency-Replayed')).toBe('true');

     // A new key with a duplicate code returns 409
     const duplicate = await admin.fetch('/customers', {
       method: 'POST',
       headers: {
         'content-type': 'application/json',
         origin: 'http://localhost',
         'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
       },
       body: JSON.stringify(payload),
     });
     expect(duplicate.status).toBe(409);

     // Verify cli/manifest automatically includes the declared command
     const manifest = await admin.fetch('/cli/manifest');
     expect(await manifest.json()).toMatchObject({
       data: {
         commands: expect.arrayContaining([
           expect.objectContaining({
             id: 'customers:list',
             action: 'customers/view',
           }),
         ]),
       },
     });
   });
   ```

3. **Client page test** (`tests/client/customers-page.test.tsx`): Follow the template's `tests/client/page-harness.test.tsx` using `renderWithApp` and `answerApi` from `@nocobase/app-testing/client` to verify button visibility with and without `customers/create`, list rendering, and error retry behavior.

Also add the new page route's permission declaration to the template's `tests/client/client-routes.test.ts`.

### Run static and contract checks

Run the targeted checks and the full quality gate from the project root:

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm nocobase locales check
pnpm check
```

`pnpm check` runs dependency placement (`check:packages`), OpenAPI validation, Oxlint and UI convention checks (`lint`), formatting, type checking, all Vitest suites (including the template's `authorization-assignment-safety.test.ts` safety guard), and the production build in sequence.

## Verify the result

Start the dev server with `pnpm dev` and open the app (for example, `http://127.0.0.1:13000/main/`):

1. Sign in as an administrator. **Customers** appears in the left navigation bar and displays the sample customers `Acme Corp` and `Northwind Traders`.
2. Click **New customer** to open the `/customers/new` dialog, create a customer, and confirm the list refreshes automatically. Submitting a duplicate `code` displays a clean validation error rather than a 500 error.
3. Open **System settings › Roles & permissions** to see **Customers** (`view` / `create`) and its row-level data scope settings under business operations. Assign different roles to a regular user and confirm navigation visibility, button visibility, and API responses behave as expected.

**Done criteria**: All UI and permission checks above pass, and `pnpm nocobase authorization check`, `pnpm nocobase locales check`, and `pnpm check` exit with code `0`.

## Next steps

- Master common pitfalls and engineering guardrails: [Best practices](best-practices.md)
- Learn how to keep a Coding Agent consistently aligned with these contracts: [Collaborating with Agents](agent-engineering.md)
- Dive deeper into individual topics: [Migrations and seeds](../database/migrations-and-seeds.md), [HTTP routes and APIs](../server/routes-and-apis.md), and [Auth, permissions, and data scopes](../server/auth-permissions-and-data-scopes.md)
