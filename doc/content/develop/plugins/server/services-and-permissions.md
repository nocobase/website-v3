---
title: "Services, ServiceProvider, and permissions"
metaDescription: Build reusable NocoBase 3 plugin Server services with ServiceTokens and ServiceProviders, manage lifecycle ownership, register permission catalogs, and enforce data access policies.
---

A plugin keeps reusable domain behavior in `server/services/`, defines its public contract and original `ServiceToken` in `server/tokens.ts`, and wires dependency injection, lifecycle management, and authorization resource catalogs through `server/providers/`.

For shared container fundamentals and application-level services, see [Service container](../../framework/service-container.md), [Overview and runtime](../../framework/overview-and-runtime.md), and [Services and providers](../../app/server/services-and-providers.md). For authorization concepts and data rules in applications, see [Auth, permissions, and data scopes](../../app/server/auth-permissions-and-data-scopes.md) and [Authorization and data rules](../../app/capabilities/authorization-and-data-rules.md).

## Use an agent

```text
Extract announcement text preview into a plugin Server service returning trimmed
text and its Unicode code-point count. Register a lazy singleton through the original
Token and ServiceProvider and expose the contract to APIs and commands.
Register the plugin's permission catalog in provider boot and enforce action and row
policies on protected routes.
```

## Build a plugin service and ServiceProvider

### 1. Define the contract and original Token

In `@nocobase/app-plugin-announcements` (paths relative to the plugin root, keeping `@nocobase/service-provider` and `@nocobase/app-server` in `peerDependencies`), add `server/tokens.ts`:

```ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface AnnouncementPreview {
  readonly text: string;
  readonly length: number;
}

export interface AnnouncementPreviewService {
  preview(text: string): AnnouncementPreview;
}

export const announcementPreviewToken: ServiceToken<AnnouncementPreviewService> =
  createServiceToken<AnnouncementPreviewService>(
    '@nocobase/app-plugin-announcements/preview',
  );
```

Export the Token and contract from `server/index.ts`. Consumers must always import this exact Token object; creating a second `createServiceToken()` with the same name produces a different identity and cannot resolve the owner's binding.

### 2. Implement domain logic without HTTP coupling

Add `server/services/preview.ts`:

```ts
import type {
  AnnouncementPreview,
  AnnouncementPreviewService,
} from '../tokens.js';

export class DefaultAnnouncementPreviewService implements AnnouncementPreviewService {
  public preview(text: string): AnnouncementPreview {
    const normalized = text.trim();
    return { text: normalized, length: Array.from(normalized).length };
  }
}
```

Keep Services independent of Hono context, HTTP status codes, route paths, and retry policies so HTTP routes, CLI commands, and background jobs can share them. Inject container dependencies (such as `databaseManagerToken`) through constructor arguments in the Provider, and pass per-call user identity, authorization policies, and transactions through method parameters rather than storing them on singleton fields.

### 3. Register with a Provider and follow Server lifecycle

Add `server/providers/preview.ts`:

```ts
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';

import { DefaultAnnouncementPreviewService } from '../services/preview.js';
import { announcementPreviewToken } from '../tokens.js';

export interface AnnouncementPreviewApplication {
  readonly container: ServiceContainer;
}

export class AnnouncementPreviewProvider extends ServiceProvider<AnnouncementPreviewApplication> {
  public readonly name: string = '@nocobase/app-plugin-announcements/preview';

  public override register(): void {
    this.app.container.singleton(
      announcementPreviewToken,
      () => new DefaultAnnouncementPreviewService(),
    );
  }
}
```

Aggregate Provider constructors in `server/providers/index.ts` (never instantiate classes inside the array) and reference `serviceProviders` from `server/plugin.ts`. Expose the public contract from `server/index.ts` while keeping the default plugin export:

```ts
export { default } from './plugin.js';
export { announcementPreviewToken } from './tokens.js';
export type {
  AnnouncementPreview,
  AnnouncementPreviewService,
} from './tokens.js';
```

`ServiceContainer` provides `container.instance(token, value)` for existing values and `container.singleton(token, factory)` for synchronous lazy factories (`(resolver) => ...`). Every Provider participates in the Server startup sequence:

```text
register all Providers
→ register locale resources
→ boot all Providers
→ create and mount all Route contributions
→ start all Providers
→ ready all Providers
```

| Phase | Appropriate work | Avoid |
| --- | --- | --- |
| `register()` | Synchronously bind instances and lazy factories | Async I/O, network calls, timers, schema changes |
| `boot()` | Prepare async internals, register permission catalogs, validate dependencies | Assuming another Provider has completed `start()` |
| `start()` | Start workers, listeners, connections, or timers | Registering new container bindings |
| `ready()` | Transition internal services after all Providers started | Assuming the external HTTP server is already listening |
| `shutdown()` | Stop and await only resources this Provider created | Instantiating unused lazy services or closing host services |

Always use `this.app.container.resolveIfCreated(token)` in `shutdown()` so cleanup never constructs an unused singleton, and never close shared host resources such as `DatabaseManager`, logger, or queue services.

### 4. Consume and verify the service contract

- **HTTP routes**: after validating input, call `app.container.resolve(announcementPreviewToken).preview(text)` and return `{ data }`; see [Routes and HTTP APIs](routes-and-apis.md).
- **CLI commands**: resolve the same Token inside `this.withApp(async ({ app }) => ...)` (requires the App to register the plugin's Server entry); see [CLI extensions](../delivery/cli-extensions.md).
- **Sibling plugins**: declare the providing plugin in `peerDependencies` and import the Token from its `./server` export; see [Manifest and public exports](../start/manifest-and-exports.md).

Verify lazy registration and shared identity in `tests/server/service-provider.test.ts`:

```ts
import { ServiceContainer } from '@nocobase/service-provider';
import { expect, it } from 'vitest';

import { announcementPreviewToken } from '../../server/index.js';
import { AnnouncementPreviewProvider } from '../../server/providers/preview.js';

it('registers one lazy service behind the public Token', () => {
  const container = new ServiceContainer();
  expect(() => container.resolve(announcementPreviewToken)).toThrow();
  new AnnouncementPreviewProvider({ container }).register();
  expect(container.resolveIfCreated(announcementPreviewToken)).toBeUndefined();
  const service = container.resolve(announcementPreviewToken);
  expect(service.preview('  欢迎 👋  ')).toEqual({ text: '欢迎 👋', length: 4 });
  expect(container.resolve(announcementPreviewToken)).toBe(service);
});
```

## Plugin permission catalog registration

Plugins integrate with the host App's authorization service rather than inventing separate permission tables. Follow this workflow so Client pages, role editors, Server routes, API keys, and Agents stay aligned.

### 1. Share access constants across layers

Export stable `pageAccess(...)` and `actionAccess(...)` constants from `shared/access.ts` using `@nocobase/authorization/core`:

```ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_EDIT = actionAccess('orders', 'edit');
export const DELIVERY_SETTINGS_PAGE = pageAccess('settings.delivery');
export const DELIVERY_CONFIG_READ = actionAccess('delivery.configuration', 'read');
export const DELIVERY_CONFIG_MANAGE = actionAccess('delivery.configuration', 'manage');
```

Page checks belong exclusively to browsers (for navigation and `useCan`), never to Server API routes or API keys.

### 2. Register operations in Provider `boot()`

Resolve `authorizationToken` in your Server Provider's `boot()` phase and register each resource once via `authz.resources.define(...)`:

```ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

export class DeliveryPermissionsProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-delivery/permissions';

  public override boot(): void {
    const authz = this.app.container.resolve(authorizationToken);
    const label = (key: string) => ({
      ns: '@nocobase/app-plugin-delivery',
      key,
    });

    authz.resources.define({
      id: 'delivery.configuration',
      surface: 'settings',
      title: label('permissions.configurationTitle'),
      usedOn: ['settings.delivery'],
      actions: {
        read: {
          title: label('permissions.read'),
          defaultFor: ['settings.delivery'],
        },
        manage: {
          title: label('permissions.manage'),
          requires: ['read'],
          humanOnly: label('permissions.manageHumanOnlyReason'),
        },
      },
    });
  }
}
```

Choose the resource shape that matches the capability:

- **Switch resource** (no data rows): omit `collection` and define actions such as `read` and `manage` (standard for singleton settings under `surface: 'settings'`).
- **Single-collection resource**: set `collection: 'orders'` and use standard table actions `view`, `create`, `edit`, and `delete` (domain verbs such as `approve` can specify `on: 'update'`).
- **Multi-table resource**: declare `collections: { order: 'orders', buyer: 'buyers' }` with slot-based `scopes`, `fields`, and `relations`, plus `objectSlot: 'order'` when scoped API keys pick records so record picking is never ambiguous.
- **Metadata fields**: localize `title`, `description`, and `humanOnly` reasons; use `usedOn`, `defaultFor`, and `requires` to express page links, role-editor suggestions, and action dependencies (they guide configuration and do not replace runtime grants).

## Default access policies and authorization enforcement

### Enforce action gates and data policies on routes

After authentication, place `authz.guard(check)` before `apiValidator()`. Because `authz.guard()` checks only whether the caller may attempt the action, every handler must also enforce the matching runtime policy:

- **Switches (no rows)**: call `await ctx.require(check)`.
- **Single collection**: resolve `const policy = await ctx.policy(check)` and pass it to `db.repository('orders').withPolicy(policy)` (or the transaction repository equivalent).
- **Multiple collections**: resolve `const policies = await ctx.policies(check)` and bind each slot's policy inside the database transaction.
- **Repository CRUD routes**: protect generated single-collection endpoints via `authz.database.authorizeRepository`.
- **Delegated background work**: build a scoped context with `authz.for(identity)`.

### Row selection, default access, and rule composition

After passing the action gate, NocoBase computes accessible rows in a deterministic order:

1. **Union** **default access** policies, role-level record selections, and **sharing rules** (when the corresponding rule plugins are installed).
2. **Intersect** **restriction rules** and any **scoped API key** object limits (`keyScope.objects(id)`).
3. Mark person-dependent `defineRecordAccess` strategies with `.personal()`. Create operations have no pre-existing row scope; validate referenced related records independently.
4. Seed editable initial role grants through `definePermissionSet`, calling `.grant(pageAccess(...))` and `.grant(actionAccess(...), { scope })` separately.

### API keys, Agents, host extensions, and audit events

- **Scoped keys and Agents**: opt eligible endpoints into `authentication.required({ scopedKeys: true })`, never on `humanOnly` actions; use `requireSignInSession()` for sensitive session-only operations. Agents intersect their allowlist with the calling user and optional key, inheriting row limits; keep administration settings unselected by default and configure `agentDefault` deliberately.
- **Extending the host authorization engine**: register custom verified subjects via `authz.subjects.add`, custom surfaces via `authz.surfaces.register` and `beforeAuthorize`, protected permission sets via `authz.permissionSets.protect`, and custom role-editor tabs or subject checks via `authorizationSettingsToken`.
- **Audit events**: attach `describeAudit()` from `@nocobase/audit` on important mutation routes (`action`, `target`, `resolveTargets`, optional `captureBody`, and `redact` rules for sensitive fields/paths). Audit delivery runs asynchronously after the response and never blocks business transactions.

### Verify permission declarations and runtime policies

Run the authorization static validator from the App root (or pass `--dir <plugin-directory>` inside a plugin workspace) alongside plugin checks and production route tests:

```bash
pnpm nocobase authorization check
pnpm --filter @nocobase/app-plugin-announcements check
pnpm build
```

Verify English and Chinese permission labels, seed references, and surface boundaries, and exercise denied roles, row-limited callers, guessed IDs, scoped API keys, `humanOnly` rejections, and Agent calls through real `createRouter()` tests. See [Plugin configuration and system settings](../delivery/configuration-and-settings.md) for settings permission patterns.
