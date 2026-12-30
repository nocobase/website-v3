---
title: Configuration loading
metaDescription: "Understand NocoBase 3's configuration architecture: layered merging and operating modes, two-phase startup and early-read constraints, safe live updates and encrypted storage, multi-instance sync, dual-channel browser isolation, and custom store and notifier extension points."
---

NocoBase 3's configuration system consists of four collaborating layers: `@nocobase/config` (core layer merging, source loading, and store abstraction), `@nocobase/app-server/config` (declaration rules, reconciliation engine, redaction, and extension points), `@nocobase/app-plugin-config` (default database store and multi-instance synchronization), and `@nocobase/app-client` (dual-channel browser isolation).

> [!TIP]
> This page is for developers who want to understand the internal mechanics or build custom configuration stores and notifier adapters. To declare configuration in an application or plugin, see [Server configuration](../app/server/configuration.md) and [Configuration extensions](../plugins/extensions/configuration.md). For deployment-time operations, see [Configuration](../../manual/operations/configuration.md). For built-in sections, capacity limits, and error codes, see [Configuration reference](../reference/configuration.md).

## Layered model and operating modes

The configuration system separates code rules, deployment baselines, runtime overrides, and environment takeovers into distinct layers, with code declarations defining the permission boundary for every path up front (operators can tighten restrictions with environment variables or `config.locked`, but can never relax them):

::figure config-layers | NocoBase 3 configuration layers and ownership

### Three path permission levels and two operating modes

- **Three path permission levels** (left cards in the diagram):
  - **Bootstrap (`bootstrap: true`)**: foundational settings required before connecting to the database (`config`, `database`, `secrets`, `server`, `snowflake`); **always read-only**, supplied solely through deployment files or environment variables;
  - **Standard (read-only by default)**: ordinary deployment settings that never enter the runtime store;
  - **Writable (`writable`)**: settings that administrators can modify online in the admin UI or via CLI and persist to the runtime store.
- **Two operating modes** (bottom of the diagram):
  - **Dynamic/static split (default `config.store.type: database`)**: operators manage baselines and bootstrap settings through `config.yml` and environment variables, while writable settings edited online by administrators are stored in the database and synced across instances; resetting to defaults or running `unset` falls back automatically to lower layers;
  - **Static-only mode (`config.store.type: none`)**: disables the runtime store and turns all admin settings pages read-only, keeping every configuration value in deployment files and environment variables (ideal for strict GitOps).

### Five-layer merge order and rules

In addition to the four standard deployment layers shown in the diagram, the framework provides a fifth in-process `runtime` layer (`overrideRuntimeValues()`) reserved for embedded hosts and tests. All five layers merge from lowest to highest precedence, with higher layers overriding lower ones:

| Layer | Source | Scope |
| --- | --- | --- |
| **1. `defaults`** | Plugin `defineServerPlugin({ config })` and host `server/config/*.ts` | Factory defaults and rules in code |
| **2. `deployment`** | `config.{yml,yaml,toml,json}`, `APP_CONFIG_FILE`, and custom `loadDeployment` sources | Static deployment baseline |
| **3. `store`** | Runtime configuration store (default `database`, replaceable with an external config center) | Online-saved writable overrides |
| **4. `env`** | Environment variables explicitly mapped in each section's `env` option | Highest persistent precedence; UI turns read-only when taken over |
| **5. `runtime`** | In-memory values injected via `app.config.overrideRuntimeValues()` before startup | Active in the current process only; never written to disk |

Merging obeys three core rules:

- **Plain objects merge recursively; scalars and arrays replace wholly**: overriding nested keys inside an object preserves sibling defaults, whereas overriding an array replaces the entire array.
- **Environment variables apply only when explicitly mapped**: only variables declared in a section's `env` map are read; `${VAR}` inside YAML, TOML, or JSON files is always treated as a literal string with no automatic interpolation (`config check` emits a warning).
- **Automatic file and `.env` probing**: in standalone mode, environment variables load automatically in `.env < .env.local < process.env` order (with internal `${VAR}` expansion inside `.env`), and config files are probed via `APP_CONFIG_FILE` or `config.yml`, `config.yaml`, `config.toml`, `config.json` in order; embedded hosts consume only the `env` and deployment sources explicitly supplied by the host.

## Two-phase startup and early-read boundaries

Because the default configuration store resides in the application database, configuration loading coordinates with the phase barriers in [Startup lifecycle](startup-lifecycle.md) in two phases:

1. **Phase 1 (pre-database, bootstrap config ready)**: loads the `deployment` layer and auto-registers the `bootstrap` section `config` → resolves plugin `config` (including `replaces`), host `server/config` overrides, and `configVariants` → resolves the `env` layer from explicit mappings → runs bootstrap validation (only `bootstrap` section errors block startup) → runs all `ServiceProvider.register()` hooks.
2. **Phase 2 (post-migration, store attachment and full reconciliation)**: the database provider runs `boot()` first and completes migrations (ensuring `configEntries` / `configMeta` / `configNodes` exist) → the `afterFirst` slot attaches the runtime config store, loads the full snapshot, and runs full validation → emits early-read warnings if `register()` read a writable section → boots all remaining providers, assembles routes, and completes the subscription check.

Developers consuming configuration must remember two redlines:

1. **Never read writable sections inside `ServiceProvider.register()`**: the database store is not attached yet, so reading early yields stale values without online overrides and triggers a `CONFIG_READ_BEFORE_STORE` warning on attachment; always read writable config in `boot()` or during request handling.
2. **`liveMode` defaults to `'read-on-use'`**: when business code reads `app.config.get()` on demand, live updates take effect automatically with no subscription boilerplate. Only declare `liveMode: 'subscribe'` — subscribing in `boot()` and unsubscribing in `shutdown()` — when a service caches long-lived connections, client instances, or timers in memory; the startup check warns only for sections explicitly declaring `'subscribe'` without a registered listener.

## Live updates, store security, and multi-instance sync

### Three-step reconciliation and crash protection

All runtime writes and remote reloads run through a serial queue via an atomic **Compose → Diff → Reconcile** pipeline:

1. **Compose (build candidate view)**: merges all five layers into a candidate view. If the store holds a deprecated path or an entry that cannot be decrypted due to a key change, the engine never blocks startup; it logs `CONFIG_STORE_ORPHAN` / `CONFIG_STORE_UNSEALABLE` and falls back safely to the lower layer.
2. **Diff (bucket by apply policy)**: classifies changes according to each path's `apply` rule into immediately effective `applied`, node-restart `pendingRestart`, and cluster-wide `pendingRestartAll` (`bootstrap` paths, post-startup env drift, or structural switches between objects and scalars are always forced into pending restart).
3. **Reconcile (atomic swap and notify)**: atomically swaps the active snapshot and fires `subscribe()` listeners only for changed namespaces (listeners are forbidden from calling `update()` or `reload()` re-entrantly to prevent deadlocks).

Two safeguards protect running instances from broken online edits:

- **Transitional double-check**: before committing a write, the engine validates not only the final target view, but also the transitional state combining immediately applied `live` edits with not-yet-restarted old `restart` values, preventing invalid half-applied states.
- **Isolated broken dynamic entries**: when a named entry group enables `dynamicEntries.isolated: true` (such as multiple authenticators or mailers), validation errors on an already-broken record downgrade to warnings so neither startup nor fixing unrelated healthy entries is blocked, while any new invalid write is still strictly rejected.

### Automatic redaction and encrypted storage

- **Defense-in-depth redaction**: across API responses, CLI output, and validation errors, the system automatically redacts three categories of sensitive data — fields explicitly marked `secret: true`, paths matching sensitive names (such as `password`, `secret`, `token`, `apiKey`, with automatic exemptions for `publicKey`, `*Tokens`, and paths explicitly marked `secret: false`), and database / URL connection string credentials — while scrubbing sensitive values from validator error messages.
- **Database encryption and optimistic locking**: `@nocobase/app-plugin-config` persists runtime config across three internal tables:

| Table | Role |
| --- | --- |
| `configEntries` | Stores leaf overrides by dotted path (plaintext in `value`, ciphertext in `sealedValue`) along with the updater |
| `configMeta` | Single row maintaining the globally monotonic `revision`, row-locked inside transactions to serialize writes |
| `configNodes` | Tracks multi-instance heartbeats, applied `storeRevision`, static config hashes, and pending-restart items |

Before entering the database, sensitive paths are encrypted with the application master key (`secrets.keys`) using **AES-256-GCM bound to the full config path**, preventing ciphertext transplantation across paths. Every write requires an `expectedRevision` optimistic lock, returning `CONFIG_REVISION_CONFLICT` on concurrent conflict. See [Configuration reference](../reference/configuration.md) for hard capacity limits and the full error code list.

### Multi-instance sync and restart coordination

- **Lightweight broadcast with fallback polling**: after committing a write, a node publishes only a lightweight `{ revision, nodeId }` event through the notifier (**carrying no config values**), prompting peer nodes to call `reload()` and fetch the latest snapshot. By default, the built-in local `inProcess` notifier pairs with 30-second fallback polling (`config.sync.pollIntervalMs`); cluster deployments can plug in a shared notifier adapter for second-level propagation.
- **Drift detection and restart orchestration**: nodes periodically report heartbeats alongside `deployment` / `env` hashes (excluding node identifiers) so operators can spot static file or environment drift at a glance via `pnpm nocobase config status`. When a restart orchestrator is wired in, `app.config.requestRestart({ scope: 'auto' })` automatically chooses between rolling and full restarts based on online node state.

## Browser isolation and custom extension points

### Browser runtime injection and dual-channel isolation

When serving the SPA entry HTML, the server writes XSS-escaped runtime configuration into `<script id="nocobase-runtime-config" type="application/json">` (never attaching a global object to `window`), strictly isolated into two channels:

- **`config` channel (shell configuration)**: carries layout and appearance overrides from `server/config/client.ts` plus runtime-derived `app.basePath` and `api.baseURL` — allowing **the exact same `dist/` build to deploy under any `APP_BASE_PATH` without rebuilding**. In the browser, `app.config.get()` merges `plugin client config < host client/config/ < server client.*` (with `ClientAppConfig` type safety).
- **`public` channel (server public allowlist)**: contains only safe paths explicitly allowlisted with `public: true` on server fields (or the top-level `public` list), plus `i18n.defaultLocale`, `app.displayName`, and `app.version`; mutually exclusive with `secret: true` at both compile time and runtime. The browser can read these only via `app.config.public.get(path, defaultValue?)`; mistakenly querying a public path through `app.config.get()` throws directly in development mode.

See [Client configuration](../app/client/configuration.md) for the full injected JSON format and frontend usage.

### Custom stores, notifiers, and restart orchestrators

When integrating an external configuration center (such as Nacos or Consul) or a hosting platform's restart orchestrator, upper-layer rules, redaction, and the reconciliation engine require no changes — register your implementation in a server plugin's `ServiceProvider.register()` using these container tokens:

| Container token | Extension role | Corresponding config key |
| --- | --- | --- |
| `configStoreRegistryToken` | Register a custom `ConfigStore` backend factory (`read` / `write` / `supportsSecrets` / `shutdown`) | `config.store.type` |
| `configNotifierRegistryToken` | Register a cross-instance change notifier adapter (declaring `{ sharing: 'shared' }`) | `config.notifier.adapter` |
| `restartOrchestratorToken` | Integrate process manager or Kubernetes restart orchestration | Invoked by `app.config.requestRestart()` |
| `configNodeStatusReaderToken` | Bound automatically alongside the active store for offline `config status` queries | Follows `config.store.type` |

A minimal skeleton registering a custom store and shared notifier:

```ts
import {
  configNotifierRegistryToken,
  configStoreRegistryToken,
} from '@nocobase/app-server/config';
import { ServiceProvider } from '@nocobase/service-provider';

export class ExternalConfigProvider extends ServiceProvider {
  override register(): void {
    this.app.container.resolve(configStoreRegistryToken).register(
      'nacos',
      ({ settings }) => createNacosStore(settings.store), // Implements ConfigStore
      { requiresDatabase: false },
    );

    this.app.container.resolve(configNotifierRegistryToken).register(
      'nacos',
      ({ namespace, config }) => createNacosNotifier(namespace, config),
      { sharing: 'shared' },
    );
  }
}
```

Then set `config.store.type` and `config.notifier.adapter` to `'nacos'` in `config.yml` to switch over.

## Related documentation

- Declaring and reading configuration in apps: [Server › Configuration](../app/server/configuration.md), [Client › Configuration](../app/client/configuration.md)
- Zero-template plugin config, dynamic variants, and migrations: [Developing plugins › Configuration extensions](../plugins/extensions/configuration.md)
- Production `config.yml` setup and master key rotation: [Manual › Configuration](../../manual/operations/configuration.md)
- All 29 default template sections, capacity limits, and error codes: [Configuration reference](../reference/configuration.md)
- Server two-stage startup and phase barriers: [Startup lifecycle](startup-lifecycle.md)
- Three-runtime plugin configuration and contribution assembly: [Plugin assembly](plugin-assembly.md)
- Online config preflight publish in managed hosting: [App Host architecture](app-host.md)
