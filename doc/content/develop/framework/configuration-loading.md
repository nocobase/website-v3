---
title: Configuration loading
metaDescription: Deep dive into NocoBase 3's 5-layer configuration model, startup and store-attachment timeline, compose/diff/reconcile engine, 4-layer redaction and AES-256-GCM sealing, multi-instance sync extension points, and browser HTML injection.
---

NocoBase 3 unifies application and plugin configuration across four packages: `@nocobase/config` (layer merging, source loaders, and store abstraction), `@nocobase/app-server/config` (section rules, reconciliation engine, redaction, and sync extension points), `@nocobase/app-plugin-config` (default database store and multi-instance synchronization), and `@nocobase/app-client` (isolated dual-channel browser config).

This page explains how the engine works internally and how to extend it with custom stores, notifiers, or restart orchestrators. To define custom configuration in an application or plugin, see [Custom configuration](../app/configuration.md) and [Configuration extensions](../plugins/extensions/configuration.md). For built-in sections, environment variables, and error codes, see [Configuration reference](../reference/configuration.md).

## Configuration layers and merge model

The configuration system separates schema declarations, deployment baselines, runtime overrides, environment takeovers, and single-process overrides into five ordered layers. Code declarations define each path's writability and apply policy up front; operators can tighten access with environment variables or `config.locked`, but never relax what code declares read-only.

::figure config-layers | NocoBase 3 configuration layers and ownership

### Five-layer precedence and merge semantics

Values merge from lowest to highest precedence, with higher layers overriding lower ones:

```text
1. defaults    Code defaults declared in server/config/*.ts and plugin factories
2. deployment  config.{yml,yaml,toml,json}, APP_CONFIG_FILE, and custom loadDeployment sources
3. store       Runtime configuration store (e.g., database driver from @nocobase/app-plugin-config)
4. env         Environment variables explicitly mapped in each section's env option
5. runtime     Single-process memory overrides via app.config.overrideRuntimeValues() before startup
```

Merging follows deterministic rules:

- **Plain objects merge recursively; scalars and arrays replace wholly**: overriding one nested key preserves sibling defaults, while overriding an array replaces the entire list.
- **Explicit environment mapping only**: environment variables affect only paths declared in a section's `env` map; variable names are never inferred into paths automatically. Literal `${VAR}` placeholders inside YAML, TOML, or JSON files are never interpolated (`config check` warns when it detects them).
- **Single-process `runtime` override bounds**: `overrideRuntimeValues()` lives only in the current process memory, never writes to disk or the store, and must be called before `attachStore()`. It is intended for embedded hosts and test harnesses.

### File probing, environment loading, and deployment modes

Environment and deployment files are discovered according to the hosting mode:

| Mode | Environment sources | Deployment file loading |
| --- | --- | --- |
| **Standalone** | `codeRoot/.env` → `deployRoot/.env` → `deployRoot/.env.local` → `process.env` (later wins; `.env` files support internal `${VAR}` expansion) | Reads `APP_CONFIG_FILE` if set (relative paths resolve from the deploy root); otherwise probes `config.yml`, `config.yaml`, `config.toml`, `config.json` in order |
| **Isolated dev / test** | Setting `NOCOBASE_DEV_ISOLATED=true` skips local `.env` and `.env.local` files and reads only the explicit environment | Same as above, or custom deployment sources passed in tests |
| **Embedded host** | Uses only the explicit `env` map passed by the host, never reading working-directory `.env` files | Supplied by the host via `loadDeployment` or explicit deployment sources |

Applications may also add deployment sources through `loadDeployment` in `server/runtime.ts`, merged in declaration order within the `deployment` layer. Under `pnpm dev`, editing `config.*` restarts only the server process, while editing `.env` or `.env.local` triggers a full restart including Vite. Setting `NOCOBASE_STRICT_STARTUP=true` disables dev watching and makes startup failures exit non-zero immediately.

## Startup and lifecycle sequence

Configuration initializes in two phases: bootstrap values are loaded and validated before connecting to the database, and the runtime store attaches only after database migrations finish. This sequence aligns with [Startup lifecycle](startup-lifecycle.md).

### resolveAppRuntime and config preloading

Before instantiating `Application`, `resolveAppRuntime()` prepares configuration in order:

```text
1. createAppConfig()               Create AppConfig with primary deployment file and custom sources
2. config.loadAll()                Load the deployment layer snapshot
3. Register built-in rules & config Register drive/caching/backup/database rules and auto-register bootstrap section `config`
4. Merge defaultConfigs & rules    Apply defaults, env mappings, fields, writable rules, and validators from server/config/index.ts
5. registerPluginConfigVariants()  Merge dynamic entry variants declared via plugin `configVariants`
6. loadSectionEnvironment()        Resolve declared section env variables into the env layer
7. Derive store.type fallback      Fall back default `database` to `none` if @nocobase/app-plugin-config or default DB is absent
8. prepareRuntimeDatabaseDrivers() (Optional) Verify and prepare runtime drivers for configured database dialects
```

The `config` section is auto-registered via `defineConfigStoreSettings` with `bootstrap: true`; do not re-declare it manually in `server/config/index.ts`.

### Phased validation, store attachment, and early-read warnings

Inside `Application.startServiceProviders()`, configuration interacts with providers in strict order:

```text
1. validateConfig({ storeIndependent: true })
   └─ Validate store-independent rules; only errors in `bootstrap: true` sections block startup
2. registerProviders()
   └─ Run every provider's register() before the store attaches
   └─ Reading any section with writable rules here is recorded in `earlyReads`
3. Boot @nocobase/app-server/database first
   └─ Connect the default database and apply migrations (ensuring configEntries/configMeta/configNodes exist)
4. afterFirst callback: attachConfigStore() + registerLocales()
   └─ Create the active ConfigStore, read its snapshot, run full validation, and compute effective values
   └─ Emit CONFIG_READ_BEFORE_STORE warnings for any recorded `earlyReads`
5. Boot remaining providers → register routes → startAll() → readyAll()
6. subscriptionIssues() check
   └─ Warn if a section declares `apply: 'live'` with `liveMode: 'subscribe'` but has no subscribe() listener
```

Always read writable configuration during `boot()` or request handling rather than caching it inside `register()`.

## Live reload and reconciliation engine

Every runtime write, remote revision reload, and file preview runs through the internal reconciliation engine of `AppConfig` to keep state consistent under concurrency.

### The compose, diff, and reconcile pipeline

Each reconciliation pass executes three steps:

1. **Compose**: merges `defaults`, `deployment`, the latest `store` snapshot, `env`, and `runtime` into a `desired` candidate map. Stored entries without an eligible declaration, under a bootstrap section, or targeting a non-leaf node are skipped with a `CONFIG_STORE_ORPHAN` warning. Unsealable entries emit `CONFIG_STORE_UNSEALABLE` and fall back to the lower layer.
2. **Diff**: compares active `current` values against `desired`, classifying each changed path using its `apply` policy and startup environment snapshot into:
   - `applied`: paths updated in place immediately;
   - `pendingRestart`: paths waiting for the current instance to restart;
   - `pendingRestartAll`: paths waiting for every cluster instance to restart.
3. **Reconcile**: serializes all writes and reloads through an internal async `enqueue()` queue. Concurrent `reload()` calls coalesce with at most one trailing pass. After atomically swapping `current`, only changed namespaces fire `subscribe(namespace, listener)` callbacks. An `AsyncLocalStorage` guard prevents listeners from calling `reload()`, `update()`, or `attachStore()` re-entrantly.

### Apply modes, transition validation, and isolated dynamic entries

Four safeguards protect live updates from inconsistent runtime states:

- **Forced pending-restart rules**: changes are always marked `pendingRestart` / `pendingRestartAll` when the rule is `restart` or `restart-all`, the section is `bootstrap: true`, a mapped environment variable drifted after startup, or a path switches structurally between a plain mapping and a scalar.
- **Double transition validation (`validateTransition`)**: before committing a write, the engine validates both the full `desired` configuration and the transitional `nextCurrent` (live changes combined with still-active old restart-only values), preventing a live edit from depending on an unapplied restart setting.
- **Whole-entry replacement (`expandEntryChanges`)**: changing a dynamic entry's discriminator (such as `type` on `mailers.<name>` or `auth.authenticators.<name>`) requires writing the full entry via `{ op: 'set', path: '<group>.<name>', value: fullEntry }`. The engine expands it into leaf writes, prunes stale leaves from the previous variant, re-evaluates sealing, and enforces `config.locked`.
- **Isolated broken entries (`dynamicEntries.isolated: true`)**: when an entry group opts into isolation, validation errors on pre-existing broken entries are downgraded to warnings so startup and unrelated edits are never blocked, while new invalid writes remain rejected.

## Redaction and runtime store security

Because secrets can leak through logs, error messages, or copied fields, NocoBase 3 protects credentials across both presentation and persistence layers.

### Four-layer redaction and path folding

When producing `items()`, `layers()` (`redacted: true` by default), CLI output, or validation diagnostics, the engine applies four layers of redaction:

1. **Explicit declarations**: `secret` patterns on a section, `env` entries with `secret: true`, and `defineConfigVariant` fields marked `secret: true`.
2. **Name heuristics (`isSecretPath()`)**: path segments matching credential names (`password`, `secret`, `token`, `apiKey`, `privateKey`, etc.) are treated as sensitive automatically. Exemptions cover `publicKey`, `primaryKey`, `foreignKey`, `sortKey`, `partitionKey`, AI count fields ending in `Tokens` (such as `maxTokens`), valid dynamic entry roots, and exact paths explicitly declaring `secret: false` in `fields`.
3. **Connection-string redaction (`redactConnection()`)**: masks inline credentials in URLs (`user:pass@host`), `jdbc:` URIs, query parameters, SQL Server semicolon strings, ADO/ODBC, and `libpq` strings.
4. **Secret-copy tracking (`secretCopies`)**: any secret string of length `>= 4` copied into another path is masked as `[redacted]` on display. `validateCandidate()` also scrubs secret values from custom validator messages so developer errors cannot echo credentials.

For secret object mappings, `publicPath()` folds child paths up to the nearest public parent so secret map keys are never exposed in responses or error metadata. Note that `requiresSealing()` uses layers 1–3 only and intentionally excludes `secretCopies`, avoiding unintended sealing of unrelated fields.

### Database sealing, optimistic locking, and write limits

`@nocobase/app-plugin-config`'s default database store uses three internal tables:

| Table | Role |
| --- | --- |
| `configEntries` | Stores one leaf override per dotted path (plaintext in `value`, ciphertext in `sealedValue`) with `updatedAt` and `updatedBy` |
| `configMeta` | Single row (`id = 'store'`) holding monotonic `revision`, row-locked inside transactions to serialize writers |
| `configNodes` | Tracks instance heartbeats, `storeRevision`, `deploymentRevision` / `envRevision` hashes, pending restarts, and last errors |

Storage enforces strict security and capacity guarantees:

- **Path-bound AES-256-GCM sealing**: paths where `requiresSealing()` is true are sealed via `secretsServiceToken` with `purpose: '@nocobase/app-plugin-config/entry'` and `aad: [path]`, preventing ciphertext relocation across paths. Writing or reading sealed data without ready `secrets.keys` fails with `CONFIG_SECRET_REQUIRES_SEALED_STORE`. Per-row decryption errors (`keyMismatch`, `corrupted`, or unexpected `plaintext`) emit `CONFIG_STORE_UNSEALABLE` and fall back to the lower layer rather than blocking boot.
- **CAS optimistic locking**: every `app.config.update()` requires `expectedRevision`. Concurrent edits or migrations that advance `configMeta.revision` reject stale writes with `CONFIG_REVISION_CONFLICT` carrying the latest revision.
- **Hard path and size limits**: at most `2000` stored entries (`maxConfigStoreEntries` → `CONFIG_STORE_FULL`); at most `64 KiB` (65,536 bytes) per JSON-serialized value (`CONFIG_VALUE_TOO_LARGE`); paths must match `/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){0,15}$/u` within `300` characters; only JSON leaf values may be written directly unless expanded via `dynamicEntries`.

## Multi-instance synchronization and extension points

In multi-instance deployments, changes committed to a shared store must propagate to peer nodes and surface drift or restart requirements. Custom plugins or hosts can swap the underlying store, change notifier, or restart orchestrator through container tokens.

### ConfigSyncService, node status, and restart orchestration

`@nocobase/app-plugin-config` wires two runtime collaborators:

- **`ConfigSyncService`**:
  - After every successful `update()`, publishes a value-free `{ revision, nodeId }` event through `configNotifierToken`. Subscribers ignore their own `nodeId` and call `app.config.reload()` on remote revisions.
  - The built-in `inProcess` notifier has `sharing: 'local'`; when more than one online node is detected without a shared notifier, `config status` reports `CONFIG_NOTIFIER_LOCAL`.
  - Fallback polling runs every `config.sync.pollIntervalMs` ms (`30000` by default; `0` disables polling).
  - Nodes send heartbeats to `configNodes` every 60 seconds, count as offline after 3 minutes (`configNodeOfflineAfterMs`), and prune stale rows after 24 hours. Each node hashes its deployment and environment layers (`deploymentRevision` and `envRevision`, excluding `config.node`) so operators can spot node drift.
- **`ConfigCapabilityProvider`**:
  - Attaches `toApiError()` (translating config and store errors into standard `ApiError` responses) and `requestRestart()` onto `app.config`.
  - `requestRestart({ scope: 'auto' })` ignores offline nodes, upgrades to `'all'` if any online node reports `pendingRestartAll` (otherwise `'rolling'`), and writes a value-free `config.restart` audit entry. Without a registered orchestrator, it throws `CONFIG_RESTART_UNAVAILABLE`.

### Registering custom stores, notifiers, and restart orchestrators

`@nocobase/app-server/config` exposes four container tokens for `ServiceProvider.register()`:

| Token | Role | Selected by |
| --- | --- | --- |
| `configStoreRegistryToken` | Registers custom `ConfigStore` factories with `requiresDatabase`, `createNodeStatusReader`, and store `supportsSecrets` / `shutdown()` | `config.store.type` |
| `configNotifierRegistryToken` | Registers cross-instance notifiers (e.g., Redis Pub/Sub or Nacos), declaring `{ sharing: 'shared' }` | `config.notifier.adapter` |
| `restartOrchestratorToken` | Connects a process manager, Kubernetes controller, or App Host restart hook | Called by `app.config.requestRestart()` |
| `configNodeStatusReaderToken` | Bound automatically by the active store for offline `pnpm nocobase config status` inspection | Follows active `config.store.type` |

Example plugin `ServiceProvider` registering an external configuration center (such as Nacos) as both store and shared notifier:

```ts
import type { ConfigChange, ConfigStore, ConfigStoreSnapshot } from '@nocobase/config';
import {
  configNotifierRegistryToken,
  configStoreRegistryToken,
  type ConfigChangeListener,
} from '@nocobase/app-server/config';
import { ServiceProvider } from '@nocobase/service-provider';

export class NacosConfigProvider extends ServiceProvider {
  override register(): void {
    const stores = this.app.container.resolve(configStoreRegistryToken);
    stores.register(
      'nacos',
      ({ settings }) => {
        const client = createNacosClient(settings.store);
        return {
          name: 'nacos',
          shared: true,
          // Set supportsSecrets: false if the backend does not handle sealed entries;
          // set true when sealing values with secretsServiceToken before persisting.
          supportsSecrets: true,
          async read(): Promise<ConfigStoreSnapshot> {
            return client.readSnapshot();
          },
          async write(changes: readonly ConfigChange[], options) {
            return client.compareAndSwap(changes, options);
          },
          async shutdown() {
            await client.close();
          },
        } satisfies ConfigStore;
      },
      { requiresDatabase: false },
    );

    const notifiers = this.app.container.resolve(configNotifierRegistryToken);
    notifiers.register(
      'nacos',
      ({ namespace, config }) => {
        const subscriber = createNacosListener(namespace, config);
        return {
          publish: (event) => subscriber.publish(event),
          subscribe: (listener: ConfigChangeListener) => subscriber.subscribe(listener),
          shutdown: () => subscriber.close(),
        };
      },
      { sharing: 'shared' },
    );
  }
}
```

Selecting `config.store.type: nacos` and `config.notifier.adapter: nacos` in `config.yml` activates the adapter without changing section declarations, redaction, reconciliation, or module settings routes.

## Browser injection and client isolation

Server and browser code run under separate trust boundaries. NocoBase 3 prevents server secrets from leaking to the client and avoids baking deployment URLs into static frontend bundles.

### HTML runtime config injection and head pre-rendering

When serving the SPA entry HTML, the server injects an XSS-escaped `<script id="nocobase-runtime-config" type="application/json">` tag (never attaching config onto `window`):

```json
{
  "version": 1,
  "config": {
    "app": { "basePath": "/main", "title": "Acme Workspace" },
    "api": { "baseURL": "/main/api" },
    "systemSettings": { "entry": "sidebar" },
    "layout": { "sidebarVariant": "sidebar" }
  },
  "public": {
    "i18n": { "defaultLocale": "en-US" },
    "app": { "displayName": "Acme Workspace", "version": "1.0.0" },
    "auth": { "emailAndPassword": { "disableSignUp": false } }
  }
}
```

- **`config` payload**: carries `server/config/client.ts` (published in full) plus runtime-resolved `app.basePath` and `api.baseURL`, letting one `dist/` build run under any `APP_BASE_PATH` without rebuilding. The server also pre-renders `client.app.title`, `favicon`, and `og:image` directly into `<head>`.
- **`public` payload**: contains only leaf paths explicitly allowlisted in each server section's `defineAppConfig({ public: [...] })`, plus runtime-injected `i18n.defaultLocale`, `app.displayName`, and `app.version`. Declaring a path as both `public` and `secret` fails validation immediately.

### Dual client channels and development guards

`@nocobase/app-client` parses the injected JSON into two isolated accessors:

- **`app.config.get(path)`**: merges application defaults under `client/config/` with the server-injected `config` payload (`client.*`). In development, querying a server `public` key through `app.config.get()` throws immediately to catch channel mix-ups.
- **`app.config.public.get(path)`**: reads server-published keys in `public`, typed via module augmentation on `PublicAppConfig`. In development, querying an undeclared key logs a warning so missing `public` declarations are caught early.

## Related documentation

- Handling custom configuration in applications: [Custom configuration](../app/configuration.md)
- Declaring plugin config factories, variants, and store migrations: [Configuration extensions](../plugins/extensions/configuration.md)
- Operator guide to `config.yml` and secret rotation: [Configuration](../../manual/operations/configuration.md)
- Built-in sections, environment variables, and error codes: [Configuration reference](../reference/configuration.md)
- Overall server and client boot order: [Startup lifecycle](startup-lifecycle.md)
