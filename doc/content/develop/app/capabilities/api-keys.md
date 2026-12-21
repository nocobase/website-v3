---
title: API keys
metaDescription: "Integrate personal and system API keys in NocoBase 3 with auth.required({ scopedKeys: true }), humanOnly enforcement, credential templates, and dynamic key rules."
---

`@nocobase/app-plugin-api-keys` authenticates scripts, background integrations, and external systems via the `x-api-key` header (built on Better Auth's API Key plugin plus NocoBase scoped-credential enforcement, system keys, and key rules). For administrator and personal UI guides in **Personal settings › Personal API keys** and **System settings › API keys**, see [API keys](../../../manual/foundation/api-keys.md).

## Integration and setup

Both runtime registration and Better Auth plugin wiring are required:

1. Register `@nocobase/app-plugin-api-keys/server` in `server/plugins.ts` and `@nocobase/app-plugin-api-keys/client` in `client/plugins.ts`.
2. Add `apiKey()` from `@nocobase/app-plugin-api-keys/server` to `plugins` in `server/config/auth.ts`, and `apiKeyClient()` from `@nocobase/app-plugin-api-keys/client` to `plugins` in `client/config/auth.ts`.
3. Declare `apiKeys: defineApiKeysConfig()` from `@nocobase/app-plugin-api-keys/config` in `server/config/` and run `pnpm nocobase db apply`.

Server registration alone creates the `apikey` table without mounting endpoints; adding `apiKey()` without migrations fails on database writes. `apiKey()` supplies four overridable defaults (`enableSessionForAPIKeys: true`, `rateLimit: { enabled: false }`, `requireName: true`, `maximumNameLength: 100`). Keeping `enableSessionForAPIKeys: true` is required for session resolution.

The client plugin registers ejectable pages for **Personal API keys** (`/me/api-keys`) and **System API keys** (`/settings/api-keys`, including `members` and `rules`). Pass `apiKeys({ routes: false })` to omit built-in pages, or customize individual pages and routes with `pnpm nocobase plugin eject api-keys --list` (see [Plugin eject and overrides](plugin-eject.md)).

## Opting routes into scoped keys and enforcing `humanOnly`

### Opt eligible routes into scoped keys

Scoped API keys evaluate as the intersection of the holder's current permissions and the key's granted permissions (and optional record limits). Routes reject scoped keys by default until they explicitly opt in with `auth.required({ scopedKeys: true })`:

```ts
router.get(
  '/api/reports',
  auth.required({ scopedKeys: true }),
  authz.guard(REPORT_ACTIONS.view),
  async (c) => {
    const policy = await c.var.authz.policy(REPORT_ACTIONS.view);
    const data = await db.repository('reports').withPolicy(policy).findMany();
    return c.json({ data });
  },
);
```

Only enable `{ scopedKeys: true }` on endpoints that enforce authorization checks and apply data policies. Leaving `{ scopedKeys: true }` off keeps sensitive or unadapted routes unreachable by scoped keys.

### Block all keys with `humanOnly` and `requireSignInSession()`

- **Action-level `humanOnly`**: When declaring a sensitive action in `authz.resources.define(...)`, set `humanOnly` to a localized reason. Every API key (including unscoped "Same as me" keys) and in-app Agent is refused with `KEY_HUMAN_ONLY`, while signed-in human sessions retain access.
- **Session-only management endpoints**: No API key may create, rotate, or revoke keys. Built-in key endpoints enforce `requireSignInSession()` (exported from `@nocobase/app-plugin-api-keys/server`), rejecting any key-authenticated call with `403 API_KEY_SESSION_FORBIDDEN`. Reuse `requireSignInSession()` on custom credential or account-security endpoints.

## Key permissions, templates, and dynamic rules

### Credential templates and object sources

Key permissions follow permission-set grant format (`permissions` on `POST /api/apiKeys`), intersected with the issuer's active grants on every request. Register reusable key templates and record-limit pickers in a server ServiceProvider's `boot()`:

- `authz.credentials.templates.add(...)`: exposes one-click permission presets (such as "Read-only reporting") in key creation forms.
- `authz.credentials.objectSources.add(...)`: lets key issuers limit a key to specific records (set `objectSlot` for multi-table actions; pickers and counts are scoped to the issuer's own visibility).

### Writable key rules

`defineApiKeysConfig()` registers four dynamic rules (see [Dynamic config, appearance, and i18n](config-appearance-and-i18n.md)) managed via `/settings/api-keys/rules`, `/api/apiKeys/rules`, environment variables, or CLI:

| Setting | Environment variable | Purpose |
| --- | --- | --- |
| `apiKeys.allowSameAsMe` | `API_KEYS_ALLOW_SAME_AS_ME` | Allow or disallow personal unscoped "Same as me" keys |
| `apiKeys.personalMaxDays` | `API_KEYS_PERSONAL_MAX_DAYS` | Maximum lifetime in days for personal keys (`0` disables limit; replaces legacy `maxScopedKeyDays`) |
| `apiKeys.personalDefaultDays` | `API_KEYS_PERSONAL_DEFAULT_DAYS` | Default expiration preselected for new personal keys |
| `apiKeys.idleDisableDays` | `API_KEYS_IDLE_DISABLE_DAYS` | Automatically disable keys unused for N days (`0` disables) |

You can also disable `/api/systemApiKeys` with `apiKeys.systemApiKeyRoutes: false` or omit member-key and rule routes with `apiKeys.keyAdministrationRoutes: false`.

## HTTP endpoints and server services

| Endpoint | Purpose |
| --- | --- |
| `GET /api/apiKeys/scopeOptions` | Available permission options, templates, and expiry constraints |
| `POST /api/apiKeys` / `GET /api/apiKeys` | Create a personal key (secret returned once) or list owned keys |
| `POST /api/apiKeys/:keyId/rotate` / `DELETE /api/apiKeys/:keyId` | Rotate secret (invalidating the previous secret immediately) or revoke |
| `/api/systemApiKeys/*` | Manage system-owned integration keys |
| `/api/apiKeys/members/*` and `/api/apiKeys/rules` | Review member keys and manage dynamic key rules |

Call an opted-in endpoint or read the OpenAPI document with `x-api-key`:

```bash
curl -H 'x-api-key: <your-key>' https://app.example.com/api/reports
curl -H 'x-api-key: <your-key>' https://app.example.com/api/swagger
```

For trusted server-side workflows, `@nocobase/app-plugin-api-keys/server` exports `scopedApiKeysToken`, `systemApiKeysToken`, `memberApiKeysToken`, `idleApiKeysToken`, and `new ApiKeyService(authentication, configId)` for dedicated non-session key configurations (`withConnection(tx)` joins a caller transaction).

## Scenarios and Coding Agent prompt

### Example: read-only reporting key with scoped route opt-in

```text
Integrate @nocobase/app-plugin-api-keys for a read-only reporting script.
Verify server/config/auth.ts and client/config/auth.ts keep apiKey() and apiKeyClient(),
opt only the read-only reporting GET routes into auth.required({ scopedKeys: true }),
and enforce authz.guard() + withPolicy().
Mark sensitive write or administration actions with humanOnly so no API key can invoke
them. Register a reporting template via authz.credentials.templates.add and a record
source via authz.credentials.objectSources.add.
Verify allowed reads, out-of-scope record denial, write denial, KEY_HUMAN_ONLY on
human-only routes, immediate invalidation after rotation, and rejection after revocation
or owner disablement.
```

**Done when**: The reporting script reads only records inside both the owner's permissions and the key's scope, while writes, human-only actions, rotated secrets, and revoked keys are denied.

## Constraints and verification

- **Prefer scoped keys over unscoped keys**: unscoped keys inherit full owner permissions and are never read-only by default. In applications that also enable Better Auth's `bearer()` plugin, an unscoped key can read `/api/auth/list-sessions` unless disabled or restricted to scoped keys; disable `apiKeys.allowSameAsMe` or block `/list-sessions` when `x-api-key` is present.
- **Never write the `apikey` table directly or log secrets**: only a hash is stored, and secrets are returned once upon creation or rotation.
- **Verify lifecycle and error reasons**: rejected keys return standard errors (`401 KEY_EXPIRED`, `401 KEY_NOT_FOUND`, `403 KEY_HUMAN_ONLY`, `403 API_KEY_SESSION_FORBIDDEN`, `429 USAGE_EXCEEDED`). Disabling the owning user invalidates all of their keys immediately.

Related guides: [Authentication and users](authentication-and-users.md), [Authorization and data access rules](authorization-and-data-rules.md), [Managing plugins](plugin-management.md), [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing), and [Testing and checks](../engineering/testing-and-checks.md).
