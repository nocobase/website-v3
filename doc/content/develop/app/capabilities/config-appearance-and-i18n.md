---
title: "Dynamic config, appearance, and i18n"
metaDescription: Integrate @nocobase/app-plugin-config (database config store, app.config.update, Appearance settings), @nocobase/app-plugin-i18n, and @nocobase/app-plugin-foundation in NocoBase 3.
---

Three preinstalled application-support plugins provide runtime configuration, branding, localization, and plugin diagnostics across a NocoBase 3 application:

- **`@nocobase/app-plugin-config`** supplies the database configuration store, multi-instance synchronization, secret sealing, migration helpers, and the **Appearance** settings page (`/settings/appearance`).
- **`@nocobase/app-plugin-i18n`** supplies runtime language switching, browser-to-server locale synchronization, and namespace-scoped translation conventions across Client and Server.
- **`@nocobase/app-plugin-foundation`** supplies the read-only **System settings › System › Plugins** diagnostics view (`GET /api/foundation/plugins`), classifying plugin registration states identically to `pnpm nocobase plugin inspect`.

For administrator UI documentation, see [Appearance](../../../manual/foundation/appearance.md) and [Plugins](../../../manual/foundation/plugins.md). For general static configuration and secrets setup, see [Configuration and secrets](../engineering/configuration-and-secrets.md).

## Dynamic configuration and Appearance (`@nocobase/app-plugin-config`)

### Database configuration store and CLI inspection

When `@nocobase/app-plugin-config/server` is registered in `server/plugins.ts` and a default database connection exists, the store defaults to `database` (set `config.store.type: none` or `APP_CONFIG_STORE=none` to disable it). Configure identical `secrets.keys` on every instance before storing `secret` fields so values are sealed cleanly and participate in key rotation (`pnpm nocobase secrets rotate`).

Inspect effective values, sources, and online instances from the CLI:

```bash
pnpm nocobase config check
pnpm nocobase config status --json
pnpm nocobase config get apiKeys.personalMaxDays --explain --json
pnpm nocobase config set apiKeys.idleDisableDays=60 --target store --dry-run
```

Never read or write `configEntries`, `configMeta`, or `configNodes` directly.

### Expose runtime settings from a plugin or feature route

`@nocobase/app-plugin-config` is a runtime store capability, not a generic settings form generator. Each plugin or feature declares writable paths via `defineAppConfig`, owns its settings page and authorization resource, and calls `app.config` methods from its routes:

| `app.config` method | Purpose |
| --- | --- |
| `items()`, `namedEntries()`, `status()`, `revisions()` | Read effective values (secrets redacted), sources, pending restarts, and current store revision |
| `update(changes, { expectedRevision, dryRun, actor })` | Validate, persist, apply live values, notify other instances, and write a value-free audit event |
| `toApiError(error)` | Convert store errors (such as `409 CONFIG_REVISION_CONFLICT`) into standard `/api` errors |
| `requestRestart({ scope, force, actor })` | Trigger a coordinated restart when a `restartOrchestratorToken` is registered |

```ts
router.patch(
  '/readingList/settings',
  authentication.required(),
  requireSignInSession(),
  authorization.middleware(),
  allow('manage'),
  describeAudit(false), // config.update() records its own value-free audit event
  apiValidator('json', z.strictObject({ revision: z.string(), pageSize: z.number().int() })),
  async (context) => {
    const { revision, pageSize } = context.req.valid('json');
    const { takesEffect, hint } = await config.update!(
      [{ op: 'set', path: 'readingList.pageSize', value: pageSize }],
      {
        expectedRevision: revision,
        actor: context.get('authz').identity.principal.id,
      },
    );
    return context.json({ data: { revision: config.status!().revision, takesEffect, hint } });
  },
);
```

Key rules for dynamic settings routes:

- Map request payloads to fixed configuration paths; never accept arbitrary paths from clients.
- Pass `expectedRevision` to detect concurrent edits (`409 CONFIG_REVISION_CONFLICT`), offer editing only when `storeWritable: true`, and report a change as active immediately only when `takesEffect === 'now'`.
- For named entry maps (such as `delivery.providers.<name>`), use `namedEntryConfig`, `planLeafPatch`, and `commitNamedEntryChanges` from `@nocobase/app-server/config`.
- For multi-instance sync without polling delay (`config.sync.pollIntervalMs`, default `30000`), register a shared notifier adapter on `configNotifierRegistryToken` (`@nocobase/app-server/config`) and select it via `config.notifier.adapter`.
- When renaming or deleting a `writable` field in a release, include a migration importing `renameConfigStoreEntry`, `removeConfigStoreEntry`, or `seedConfigStoreEntries` from `@nocobase/app-plugin-config/server/migration` to prevent `CONFIG_STORE_ORPHAN` warnings.

### Appearance settings (`/settings/appearance`)

`@nocobase/app-plugin-config` directly serves `/settings/appearance` and `/api/config/appearance` for the `client` (branding, title, logos, favicon) and `i18n` (default locale) sections. Access requires page grant `settings.appearance` plus `read` or `manage` on `config.appearance`. Brand assets upload via `POST /api/config/appearance/assets` (PNG, JPEG, WebP, SVG, or ICO up to 2 MB on the default disk) and serve publicly at `GET /api/config/appearance/assets/<name>`.

## Localization and runtime switching (`@nocobase/app-plugin-i18n`)

### Namespace and language-list rules

A single rule governs NocoBase 3 localization: **a namespace is a package name, and the active namespace follows the render tree**.

- Application pages automatically resolve keys in the application namespace; plugin pages resolve keys in that plugin's namespace.
- Any component exported by a plugin for rendering inside application routes must pass its package namespace explicitly: `useTranslation('@nocobase/app-plugin-scheduler')`. Use `APP_NS` from `@nocobase/i18n` only when a plugin explicitly targets application wording.
- Available UI languages come strictly from the dynamic loaders declared in the application's `client/locales/index.ts` and `server/locales/index.ts` (a plugin's translations never add a language to the picker on their own). `i18n.defaultLocale` (or `APP_DEFAULT_LOCALE`) sets only the default.
- Reword a plugin's text from the application without editing the plugin by adding an `overrides` map keyed by the plugin package name in your application locale files.

### Switch language on the client and translate on the server

```tsx
import { useAppLocale } from '@nocobase/app-plugin-i18n/client';

const { locale, locales, setLocale, switching } = useAppLocale();
```

`setLocale(next)` loads namespace resources, updates HTML language and direction, persists the selection (stored in `userPreferences` at `i18n.locale` when Users is enabled), and calls `PUT /api/i18n/locale` (`GET /api/i18n/locales` returns offered languages; both routes are ejectable as `i18nListLocales` and `i18nSetSessionLocale`). Use `useSyncServerLocale()` on startup to reconcile browser and server session state.

On the server:

- **Inside an HTTP request**: call `getRequestTranslator(context, NS)` from `@nocobase/i18n/server`, or throw `AppI18nError` and serialize it via `serializeI18nError` into an `ApiError` carrying `reason`, `localizedMessage`, and `metadata`.
- **Outside a request (background jobs, mail, notifications)**: resolve `i18nToken` (`@nocobase/app-server/i18n`), resolve the recipient's durable locale (via `resolveUserLocale` from `@nocobase/app-plugin-users/server` when Users is active), call `await i18n.ensureLocaleLoaded(locale)` first, and then call `i18n.getFixedT(NS, locale)` (namespace first).

See [Client localization](../client/localization.md) and [Server localization](../server/localization.md) for full resource layouts and tests.

## Plugins diagnostics page (`@nocobase/app-plugin-foundation`)

Register `@nocobase/app-plugin-foundation/client` (`foundation()`) and `@nocobase/app-plugin-foundation/server` after Authentication and Authorization. The plugin exposes **System settings › System › Plugins** (`GET /api/foundation/plugins`, gated by `foundation.plugins` `read`; legacy `/settings/foundation` and `/settings/capabilities` redirect here).

It shares `classifyPluginRegistration` with `pnpm nocobase plugin inspect` to report `registered`, `skillsOnly`, `unregistered`, `preinstalled`, `PARTIALLY_REGISTERED`, `REGISTERED_DEV_DEPENDENCY`, `DEPENDENCY_MISSING`, missing required peers, commercial editions (`nocobase.edition`), and `deprecated` notices, plus copyable CLI commands. Read the same data in custom views via `usePlugins()` from `@nocobase/app-plugin-foundation/client`, or customize the page with `pnpm nocobase plugin eject foundation plugins` (see [Plugin eject and overrides](plugin-eject.md)).

## Scenarios and Coding Agent prompt

### Example: add writable module settings with multi-language labels

```text
Add a writable readingList.pageSize setting and its localized Settings UI using
@nocobase/app-plugin-config and @nocobase/app-plugin-i18n.
Declare the writable field in defineAppConfig, expose GET and PATCH routes using
app.config.items(), app.config.update() with expectedRevision, requireSignInSession(),
describeAudit(false), and a readingList.settings resource (read/manage).
Add en-US, zh-CN, and ja-JP keys to both client/locales/ and server/locales/ (with
no hard-coded sentences as keys), verify with pnpm typecheck,
pnpm nocobase locales check, and pnpm nocobase config check, and test
CONFIG_REVISION_CONFLICT and ordinary-user 403 responses.
```

## Constraints and verification

- **Protect dynamic config writes and secrets**: require `requireSignInSession()`, verify `SECRETS_KEYS` before storing secrets, and inspect `pnpm nocobase config check` for `CONFIG_STORE_UNSEALABLE` or `CONFIG_STORE_ORPHAN` warnings.
- **Verify real i18n coverage**: run `pnpm typecheck`, `pnpm nocobase locales check`, and `TestI18nProvider` with `createTestI18nRuntime` (never branch application logic on translated strings; branch on `error.reason`).
- **Keep foundation diagnostics read-only**: the Plugins page reflects declaration and registration state and does not install plugins or replace runtime acceptance tests.

Related guides: [Managing plugins](plugin-management.md), [Configuration and secrets](../engineering/configuration-and-secrets.md), [Client localization](../client/localization.md), [Server localization](../server/localization.md), [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing), and [Testing and checks](../engineering/testing-and-checks.md).
