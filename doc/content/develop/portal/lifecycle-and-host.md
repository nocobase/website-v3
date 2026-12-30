---
title: Lifecycle and host
metaDescription: "Master NocoBase 3 portal lifecycle states and locks, long-lived resource cleanup via start(onStop), host PortalPolicy and programmatic controls, and customizing Portal Center pages and APIs with plugin eject."
---

Portals build and deploy together with their host application; install, upgrade, enable/disable, and uninstall operations act on portal packages already registered in the running build. For administrator UI steps, see the [Multi-portal user manual](../../manual/platform/multi-portal.md). This guide covers the runtime state machine, resource cleanup, host policy (`PortalPolicy`), programmatic controls, and Portal Center source customization.

## Installation state machine, access state, and lifecycle lock

### Six lifecycle states and the independent `enabled` flag

Each registered portal tracks six installation lifecycle states alongside an `enabled` access flag that is independent of `installed`:

| State / field | Meaning and behavior |
| --- | --- |
| `uninstalled` | Not installed or already uninstalled; both UI entry and business APIs are unavailable |
| `installing` | Installation admitted; checking dependencies, running pending migrations and seeds, or starting resources |
| `installed` | Installation completed; accessible to granted callers when host entitlement holds and `enabled !== false` |
| `upgrading` | An already-installed portal is applying new migrations or seeds during application restart |
| `uninstalling` | Stopping registered runtime resources and closing portal access |
| `failed` | The latest lifecycle operation failed; the portal stays unavailable and records `errorStep` |
| `enabled` (access flag) | Independent of `installed`: disabling immediately blocks all entry points and business actions while keeping installation state, running resources, grants, business data, and migration history |

Only a portal that has completed installation, remains enabled, and passes host entitlement is available. Incomplete or failed installations never become active.

### Install, upgrade, uninstall, and failure recovery

All portal lifecycle transitions run serially under `withLifecycleLock(...)` on `portalCenterServiceToken`:

- **Install**: verifies that every prerequisite in `dependencies` is already installed, runs pending portal-owned migrations and seeds across every declared named connection (see [Database extensions](extensions/database.md)), and then calls `start(onStop)` to activate runtime resources.
- **Upgrade on restart**: when the application restarts, pending migrations and seeds run only for portals that are already `installed`, and previously admitted incomplete operations recover. Adding a new portal package in an upgrade does not auto-install it.
- **Uninstall**: invokes registered `onStop` callbacks in reverse order to release runtime resources, marks `installed` as `false`, and closes access while **preserving all business data, configuration records, and database task history**. It neither deletes package code nor rolls back schema. Installed dependent portals block uninstallation of their prerequisite.
- **Failure recording and safe retry**: any failure sets `status` to `failed` and records the failing phase in `errorStep` (`dependencies`, `stop`, `database`, or `start`). After fixing the missing dependency, database connection, task error, or startup failure, trigger the supported retry path to resume from each connection's recorded task history. **Never manually edit internal `portal*` tables, clear execution history, or rewrite checksums.**

## Manage long-lived runtime resources with `start(onStop)`

Acquire portal-owned timers, subscriptions, listeners, or persistent connections inside the optional `start(onStop)` callback of `portalCenterService.register(...)`. Never start background loops directly inside `register()`:

```ts
// server/providers/portal-provider.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../../package.json' with { type: 'json' };

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      async start(onStop) {
        let timer: ReturnType<typeof setInterval> | undefined;
        let client: { close(): Promise<void> } | undefined;

        // Register cleanup BEFORE acquiring resources so partial failures release cleanly
        onStop(async () => {
          if (timer) clearInterval(timer);
          if (client) await client.close();
        });

        client = await connectInventoryStream();
        timer = setInterval(() => {
          void syncStockSnapshots();
        }, 60_000);
      },
    });
  }
}
```

- **Register `onStop` before acquisition**: if `start()` throws partway through, when the portal is uninstalled, or during graceful server shutdown, registered cleanup handlers run in LIFO order to release allocated resources.
- **Keep `register()` free of runtime side effects**: `register()` runs on boot for every registered portal, including uninstalled ones. Keeping resource acquisition inside `start(onStop)` ensures resources start only after installation completes and stop cleanly on uninstall.

### Lifecycle locks and per-process resources in multi-process deployments

- **Shared cross-process state**: the lifecycle lock (backed by a lock table on the default database), installation state, and migration history are shared across all processes connected to the same default database, preventing concurrent installs or duplicate task execution.
- **Per-process resource scope**: `start(onStop)` manages resources only inside the process where it executes. Applications running multiple replicas or separate worker processes that need per-process listeners activated for newly installed portals must coordinate activation through their worker deployment or restart workflow.

## Host policy (`PortalPolicy`) and programmatic lifecycle control

When a host application controls portal visibility, installation eligibility, or management writes based on subscriptions, licensing, or billing states, register a `PortalPolicy` and use the programmatic lifecycle APIs.

### Register a read-only `PortalPolicy`

Register a single `PortalPolicy` on `portalCenterServiceToken` inside a host `ServiceProvider.register()` call—after Multi-portal registers its service and before database tasks run (registering a second policy throws; see [Services and container](../app/server/services-and-container.md)):

```ts
// Host App server/providers/portal-policy.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  portalCenterServiceToken,
  type PortalPolicy,
} from '@nocobase/app-plugin-multi-portal/server';

const hostPortalPolicy: PortalPolicy = async ({ portal, connection }) => {
  const state = await hostEntitlements.forPortal(connection, portal.id);
  return {
    entitled: state === 'active' || state === 'grace',
    canInstall: state === 'active',
    canManage: state === 'active',
    canUninstall: state === 'active' && !isLockedByHost(portal.id),
  };
};

export class HostPortalPolicyProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'host-portal-policy';

  public override register(): void {
    this.app.container
      .resolve(portalCenterServiceToken)
      .registerPolicy(hostPortalPolicy);
  }
}
```

Keep the callback **strictly read-only** and available during database startup. Always use the supplied `connection` for local reads so the callback participates in the caller's active transaction when one is open.

| Decision flag | Default | Effect |
| --- | --- | --- |
| `entitled` | Required | Controls whether the portal appears in the management catalogue and role / API-key editors; member access also requires installation, `enabled !== false`, and caller grants |
| `canInstall` | Defaults to `entitled` | Controls whether **new installations** are allowed via the management API, database tasks, or host sync (effective only when `entitled` is `true`) |
| `canManage` | Defaults to `entitled` | Controls interactive writes to installation, access state, and portal settings; interactive installation requires both `canInstall` and `canManage` |
| `canUninstall` | Follows `canManage` when omitted | When explicitly `false`, blocks interactive uninstallation even if other management writes are allowed |

Without a registered `PortalPolicy`, the application uses its default catalogue and installation behavior. Server entry points—including the `/api/portals/<key>/*` dispatcher and the portal authorization surface—re-evaluate policy decisions on every operation (see [Permissions and boundaries](permissions-and-isolation.md) and [Server extensions](extensions/server.md)).

### Apply a read-only grace period and revocation

To enforce a read-only grace period before entitlement expires:

- **During grace**: return `entitled: true`, `canInstall: false`, and `canManage: false`. Granted members can still view the portal and administrators with role-management permissions can still edit role grants for entitled portals. New installations and interactive management writes are blocked, while a previously completed installation can still recover on restart or via `ensureInstalled`. Enforce the host's read-only rule inside each protected business write command (and equivalent background job entry points).
- **On revocation or expiry**: return `entitled: false`. The portal is immediately removed from the catalogue and member entry points, and direct business API calls are rejected by both the portal surface and dispatcher. Stored role grants and the saved `enabled` state remain intact so renewal restores access cleanly.

### Programmatic installation sync, access state endpoint, and fresh-database pre-install

Host integrations have four supported entry points for automated orchestration and deployment setup:

- **Sync installation after a grant (`ensureInstalled`)**: in managed hosts, keep portals registered with `defaultInstalled: false`. After the host commits a grant, call `await portals.ensureInstalled(portalId)` **outside any open transaction or lifecycle lock**. The method acquires the shared lifecycle lock, returns immediately if already installed, or verifies eligibility and runs migrations, seeds, and activation. Inspect the returned `status` and `errorStep`, and retry after resolving any failure or lock contention.
- **Toggle access state programmatically (`setEnabled`)**: acquire `withLifecycleLock` and update inside a database transaction via `portals.setEnabled(id, { enabled, revision }, tx, subject)`:

```ts
await portals.withLifecycleLock(() =>
  connection.transaction((tx) =>
    portals.setEnabled(
      portalId,
      { enabled: false, revision },
      tx,
      operatorUserId,
    ),
  ),
);
```

- **Access state management endpoint**: call `PUT /api/portalCenter/portals/{id}/accessState` (with `{id}` URL-encoded via `encodeURIComponent`), sending `{ enabled, revision }` in the JSON body and an `Idempotency-Key` header. The endpoint requires the `multiPortal.management` `install` action and host `canManage` approval. Idempotency receipts rely on the host template's `mutationReceipts` table—keep that migration intact. Disabling blocks all member, API-key, and agent access while retaining installation state, running resources, grants, business data, and migration history; synchronization preserves the stored `enabled` value.
- **Fresh-database pre-install in standalone hosts**: if a standalone deployment pre-installs a baseline set of portals on a brand-new database, call `seedPortalInstallation(context, portalId, true)` in a host-owned initialization seed while keeping each portal package at `defaultInstalled: false`. On an already-initialized database that seed does not rerun, so portals introduced in later upgrades remain uninstalled until explicitly installed (see [Seeds and sample data](../app/database/seeds.md)).

## Customize Portal Center pages and APIs (`plugin eject`)

When a host application needs to customize Portal Center's built-in pages or management endpoints, use `nocobase plugin eject` to take over only specific units while leaving the rest of `@nocobase/app-plugin-multi-portal` managed by the package (see [Source customization](../plugins/delivery/source-customization.md)).

List every ejectable unit declared by Multi-portal:

```bash
pnpm nocobase plugin eject multi-portal --list
```

The plugin declares 3 ejectable client pages and 5 ejectable server operations:

| Side | Ejectable unit key | Purpose |
| --- | --- | --- |
| Client page | `myPortals` | Member-facing My portals page |
| Client page | `workbenchRedirect` | Compatibility redirect to My portals |
| Client page | `portalCatalog` | Administrator Settings › Portals catalogue page |
| Server operation | `portalsCatalogue` | List portals in the management catalogue |
| Server operation | `portalRoleModuleOptions` | List portal options for role and API-key editors |
| Server operation | `portalsListMyPortals` | List running portals accessible to the signed-in member |
| Server operation | `portalsInstallation` | Install or uninstall a portal |
| Server operation | `portalsUpdateAccessState` | Enable or disable a portal |

For example, eject both the member portal list page and its backing endpoint:

```bash
pnpm nocobase plugin eject multi-portal myPortals portalsListMyPortals
```

Follow two rules when editing ejected files so future upgrades stay maintainable:

- **Reuse public plugin exports rather than duplicating internals**:
  - Client pages reuse `MyPortalsView`, `useMyPortals`, `PortalCatalog`, and `MY_PORTALS_PATH` from `@nocobase/app-plugin-multi-portal/client/pages`.
  - Server endpoints reuse `portalCenterServiceToken`, `info`, `mutation`, `requirePermission`, `requestPortalLocale`, and schemas (`ModuleOptionsQuery`, `PortalParams`, `enabledInput`, `installationInput`, `installationView`) from `@nocobase/app-plugin-multi-portal/server/route-kit`.
- **Preserve the public contract and verify**: keep the route HTTP method, path, `operationId`, and authentication/authorization guards unchanged, then run the override check and application tests before delivery (see [Testing](delivery/testing.md)):

```bash
pnpm nocobase plugin eject --check
```

## Related documentation

- Portal access switches, record policies, and disabled-portal enforcement: [Permissions and boundaries](permissions-and-isolation.md)
- Lifecycle database migrations, failure recovery, and uninstall retention: [Database extensions](extensions/database.md)
- General `nocobase plugin eject` contract and upgrade compatibility checks: [Source customization](../plugins/delivery/source-customization.md)
- End-to-end portal lifecycle verification checklist: [Testing](delivery/testing.md)
