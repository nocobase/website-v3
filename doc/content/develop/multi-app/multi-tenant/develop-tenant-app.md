---
title: Developing and adapting tenant apps
metaDescription: Build and adapt a NocoBase 3 tenant application for the app-per-tenant multi-tenant platform, covering mount-path hygiene, Platform SSO, safe per-tenant migrations, optional multi-portal modules, and release packaging.
---

NocoBase's multi-tenant architecture uses an **app-per-tenant** model: a tenant application is an independent NocoBase 3 application packaged once and provisioned as a dedicated runtime instance for each customer. Before developing or adapting an application for the platform, review [Multi-tenant overview](overview.md) and [Developing and packaging sub-apps](../apps/develop-sub-apps.md).

## How a tenant app fits into the multi-tenant platform

The multi-tenant platform composes `@nocobase/app-plugin-deployment`, `@nocobase/app-plugin-multi-app`, and `@nocobase/app-plugin-identity-provider` to provision and operate customer instances, while each tenant application integrates `@nocobase/app-plugin-platform-sso` (and optionally `@nocobase/app-plugin-multi-portal`):

| Layer | Owned by the platform | Owned by each tenant instance |
| --- | --- | --- |
| Identity and access | Platform accounts, tenant administrator assignment, OIDC client credentials, and SSO switches | Local user table, sessions, business roles, page and action permissions, data scopes, and local recovery administrator |
| Runtime and data | Version packages, deployment nodes, instance lifecycle, backups, and portal entitlements | Independent database, `storage/` directory, runtime configuration store, and all customer business data |
| Delivery | Uploading immutable `dist.tar.gz` versions, validating on test tenants, and rolling upgrades out per tenant | Application code, database migrations, seeds, and optional modular portal packages |

Compared with a single-purpose child app deployed through `pnpm nocobase deploy` (see [Developing and packaging sub-apps](../apps/develop-sub-apps.md)), a multi-tenant application serves many isolated customer instances from one immutable release line. Every version package must stay mount-path agnostic, declare `NOCOBASE_TENANT_ID`, protect existing customer data across upgrades, and never bundle environment-specific secrets or sample records.

## Project setup, mount paths, and `app.publicOrigin` hygiene

### Initialize from the Enterprise `tenant` capability

Create a project from the `tenant` template you are authorized to use, or enable the `tenant` capability in an existing Enterprise application:

```bash
# Option 1: create a project directly from the tenant template
pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
cd my-tenant-app
pnpm nocobase config init
pnpm nocobase config check

# Option 2: enable tenant in an existing Enterprise project
pnpm app:enable tenant
pnpm app:enable tenant --apply
pnpm install
pnpm nocobase config init
pnpm nocobase config check
```

Before using option 2, upgrade the application to an Enterprise template version that includes `tenant`. If the preview reports conflicts, merge them before running `--apply`.

`tenant` includes the platform sign-in capability of `sub-app` and also syncs the tenant license issued by the platform. It already declares `NOCOBASE_TENANT_ID` and the license-related variables, so do not declare them yourself as described below. Also remove any existing `NOCOBASE_TENANT_ID` declaration from the application; otherwise the duplicate declaration prevents the application from starting.

To sell portals as separate modules inside the tenant app, enable `multi-portal` **after** `tenant` (`pnpm app:enable multi-portal --apply`).

### Keep paths, assets, and callbacks relocatable

`pnpm build` produces a relocatable bundle: Vite emits relative client asset URLs (`./`, or an explicit build-time `CDN_BASE_URL`), and the server mounts the application at whatever `APP_BASE_PATH` and `APP_PUBLIC_ORIGIN` the platform injects when starting a tenant instance.

Follow strict path hygiene throughout client and server code so the same archive works at any tenant mount prefix:

- **Never hardcode `/main`, a tenant slug, or a single host URL** in route definitions, links, API requests, redirects, or server callbacks.
- **Client routes and URLs**: declare application routes relative to the app root (for example `/orders`, `/settings/storage`), use `useApiClient()` (or `usePortalApi()` inside a portal) for HTTP calls, use `resolveAppUrl()` from `@nocobase/app-client` for app-relative runtime URLs, and use `resolveAssetUrl()` for static assets in `public/`.
- **Server links and callbacks**: derive external URLs from `app.config.get('app.publicOrigin')` (`APP_PUBLIC_ORIGIN`) and `app.config.get('app.publicBasePath')` (`APP_BASE_PATH`), never from raw request headers or a fixed `/main` prefix.
- **Relative asset hygiene**: keep browser code independent of platform cookies and never rely on cross-origin reads against the platform domain.

### Declare `NOCOBASE_TENANT_ID` and clean runtime variables

During `pnpm build`, NocoBase collects every section's `env` mappings into `dist/variables.json` and section rules into `dist/config-manifest.json`:

- **Declare `NOCOBASE_TENANT_ID`** in the application's server configuration (with `required: false` so local development without a tenant ID still works). When uploading a version package, the multi-tenant platform verifies that `NOCOBASE_TENANT_ID` is declared before allowing tenants to be provisioned from that version. At runtime, setting `NOCOBASE_TENANT_ID` also instructs the backup CLI to scope PostgreSQL backups and restores to the tenant's configured schema.
- **Keep secrets and runtime state out of source and archives**: never commit `config.yml`, `.env`, `storage/`, or a hosted instance's credentials. Leave `DB_*`, `SECRETS_KEYS`, `INITIAL_ADMIN_*`, `APP_PUBLIC_ORIGIN`, `APP_BASE_PATH`, `PLATFORM_*`, and `NOCOBASE_TENANT_ID` to per-instance injection by the platform.

## Platform SSO, tenant permissions, and local recovery

### Wire `@nocobase/app-plugin-platform-sso`

Confirm that the tenant application registers all three parts of `@nocobase/app-plugin-platform-sso` (already wired by the `sub-app` preset):

1. **Server and client plugins**: register `@nocobase/app-plugin-platform-sso/server` in `server/plugins.ts` and `platformSso()` from `@nocobase/app-plugin-platform-sso/client` in `client/plugins.ts`, and include the plugin's `client` directory in the application's Tailwind scan so the header `app-switcher` renders styled.
2. **Platform configuration factory**: register `definePlatformConfig()` from `@nocobase/app-plugin-platform-sso/config` under the `platform` section in `server/config/index.ts`. It maps `PLATFORM_URL` and `PLATFORM_SSO_*` (`ISSUER`, `IDENTITY_NAMESPACE`, `CLIENT_ID`, `CLIENT_SECRET`, `APP_ID`, `ACCOUNT_LINKING_MODE`) and publishes only safe fields (`platform.url`, `platform.sso.enabled`, `platform.sso.providerId`, `platform.sso.appId`, `platform.sso.accountLinkingMode`), never client secrets.
3. **Native authentication merge**: merge `platformAuthOptions(runtime, { admitSubject })` (or `withPlatformAuth(localAuth, (runtime) => ({ admitSubject, admitLinkTarget }))` from `@nocobase/app-plugin-platform-sso/server/host-auth`) into the native authentication configuration. Remove any Better Auth OAuth Proxy plugin because Platform SSO registers callbacks directly.

Keep the default `isolated` account linking mode (`PLATFORM_SSO_ACCOUNT_LINKING_MODE=isolated`), which binds platform identities by `(providerId, accountId)` with synthetic `sso.invalid` emails so upstream profile changes cannot hijack existing local users. If a deployment explicitly opts into `email` linking, implement `admitLinkTarget(userId, subject)` using `authTransactionConnection()` from `@nocobase/app-plugin-authentication/server` to refuse linking administrators and recovery accounts. Never use user profile fields to identify a platform user.

### Separate platform identity from tenant permissions

Platform SSO establishes **who** signed in; it never creates or grants business roles inside a tenant application:

- Tenant administrator elevation is managed through the platform's tenant-administrator binding; customer staff accounts, roles, page grants, action permissions, and record scopes are owned exclusively inside each tenant's database.
- Protect every business API route with independent server-side authentication and `authz.guard(...)` / `authz.policy(...)` checks. Hiding menus or buttons on the client is never authorization.
- Never grant administrative access based on matching emails, usernames, or platform roles.

### Preserve local administrator recovery and clean sign-out

Each tenant must remain recoverable even if the platform is unreachable or platform SSO is disabled:

- Keep native local sign-in enabled at `<tenant-base>/login?auth=local` so the tenant's local administrator can always recover access.
- After local sign-out, redirect with `platformSignOutPath` (`/login?signedOut=1`) from `@nocobase/app-plugin-platform-sso/client` so an active platform session does not automatically sign the user back in.
- Keep PKCE, ID Token validation, and HTTPS certificate verification intact; never add a child-side insecure-HTTP toggle (controlled HTTP development origins are configured on the platform side only).

For detailed SSO diagnostics and ejectable SSO routes, see [Platform SSO and unified access](../apps/platform-sso.md).

## Per-tenant database migrations and upgrade safety

Because one released version package upgrades many independent customer databases sequentially, every database change must work cleanly both on a brand-new tenant and on every supported earlier tenant version. See [Migrations and seeds](../../app/database/migrations-and-seeds.md) for base conventions.

### Automatic migrations and forward-only schema evolution

- **Keep startup migrations automatic on `main`**: the default `main` connection uses `schemaManagement: 'managed'` with `migrations.autoRun: true` and `seeds.autoRun: true` by default so the platform executes pending migrations automatically during tenant provisioning and version upgrades.
- **Treat released migrations as immutable**: never edit, reformat, or rename a migration after it ships in any uploaded version. Editing a released file changes its SHA-256 checksum and causes checksum drift across existing tenants. Always add a new timestamped migration for schema fixes or data backfills.
- **Use expand-and-contract for breaking changes**: when renaming or restructuring columns used by existing tenants, add the new nullable column and backfill data in a forward migration before tightening constraints or removing the old column in a later release. Remember that rolling back application code does not reverse executed database migrations; platform rollbacks rely on restoring the pre-upgrade backup.
- **Keep migrations self-contained**: write explicit Collection Builder operations inside each migration file instead of importing live runtime models or registries whose future edits would alter historical behavior.

### Idempotent seeds and keeping sample data out of production

- **Required operational seeds only**: put only stable system records required for the application to work (such as default dictionaries or permission definitions) in regular seeds. Check existing keys before inserting and never overwrite customizations made by a tenant administrator.
- **Isolate demo fixtures with `sample: true`**: if your team maintains demonstration data for local previews or sales demos, mark those seed definitions with `sample: true`:

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612010001_demo_records',
  sample: true,
  async run(context) {
    // Runs only when app.sampleData / APP_SAMPLE_DATA is true
  },
});
```

Keep `app.sampleData` (`APP_SAMPLE_DATA`) unset or `false` in production so customer tenants never receive demonstration rows.

### Database drivers, schema isolation, and backup compatibility

- **Promote required drivers to `dependencies`**: the platform lets operators choose any database dialect bundled in the version package (`GET /deployment/versions/{id}/setup`). Move every database driver your tenant app intends to support from `devDependencies` to `dependencies` before building; `pnpm build` checks effective drivers offline.
- **Respect tenant schema isolation**: when tenants use PostgreSQL or KingbaseES with `NOCOBASE_TENANT_ID`, keep all tables, views, partitions, and constraints inside the configured schema without cross-schema references.
- **Verify backup capabilities**: before activation, backup, or restore on PostgreSQL or KingbaseES, App Host runs `node dist/cli/index.js backup capabilities --json` and requires `schemaBackup: true` and `schemaRestore: true`. Keep `@nocobase/app-cli`, `@nocobase/app-server`, and `@nocobase/backup` upgraded together.

## Optional multi-portal composition inside a tenant app

To license business modules per customer (for example, Equipment Management and Reagent Management enabled independently per tenant), compose them as portals with `@nocobase/app-plugin-multi-portal`:

1. Enable `@nocobase/app-plugin-multi-portal` in the tenant application (`pnpm app:enable multi-portal --apply` after `sub-app`), and place each module under `packages/app-portal-<name>/` with a `nocobase.portal` descriptor in its `package.json`.
2. Register each portal with `defaultInstalled: false` on the server, declare its pages via `definePortalRoutes()`, declare its APIs under `/api/portals/<key>` via `definePortalApiRoutes()`, and keep its migrations and seeds under `database: { connections: { main: {} } }`.
3. Declare explicit `dependencies` when one portal relies on another portal's tables or services, and include every portal package directory in the application's Tailwind scan.
4. Keep every portal listed in the application's runtime `dependencies`: during artifact import, `@nocobase/app-plugin-deployment` scans root runtime dependencies for `nocobase.portal` manifests (`artifact.portalPackages`) and registers them automatically in the platform's **Portal catalog**.

Once uploaded, platform operators can edit portal display metadata, assemble common combinations, and grant or revoke portals per tenant without rebuilding the application. See [Developing a portal](../multi-portal/develop-a-portal.md) for full portal authoring rules.

## Package and publish release artifacts

Before packaging a new release, bump `version` in `package.json` (strict semver without build metadata). Published versions on the platform are immutable: uploading different archive content under an existing version number fails.

Build the version package from the tenant application root for the exact OS, CPU architecture, libc, and Node.js major version of the target deployment nodes (for example Linux x64 with Node.js 24):

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

When the project defines a portal archive integrity script (such as `check:portal-archive`), run it before uploading:

```bash
pnpm check:portal-archive storage/exports/dist.tar.gz
```

The command creates `storage/exports/dist.tar.gz` containing `dist/` (with production `dist/node_modules`, `dist/variables.json`, and `dist/config-manifest.json`), `config.example.yml`, and optional Docker files, with no runtime config, database, or storage data.

Deliver `storage/exports/dist.tar.gz` to the multi-tenant platform in either of two ways:

- **Manual upload**: open **Apps & versions → Upload version package** on the platform.
- **Automated CI push**: create an API key scoped to the application under **System settings → API keys**, then upload to `POST <platform-url>/api/deployment/artifacts/import` with `x-api-key` and a per-upload timestamp-and-UUID `Idempotency-Key`.

Every uploaded version enters **Testing** status first. Provision or upgrade a **Test** tenant to verify end-to-end behavior before clicking **Release to production tenants**. For upload commands, CI push examples, portal catalog management, and tenant rollouts, see [Publishing tenant app versions](publish-versions.md) and [Provisioning, managing, and upgrading tenants](tenant-lifecycle.md). For general production build options (including `CDN_BASE_URL` and `dist retarget`), see [Build, deploy, and upgrade](../../app/engineering/build-and-upgrade.md).

## Local pre-release verification checklist

Run these checks locally before uploading a new version package to the platform:

1. **Static and test checks**: run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm nocobase config check --no-connect`, and `pnpm nocobase authorization check` (plus `pnpm openapi:check` if defined) and confirm zero errors.
2. **Artifact and manifest checks**: build with `pnpm build --target <platform> --node-version 24 --tar`, inspect `tar -tzf storage/exports/dist.tar.gz` to confirm no `.env`, `config.yml`, or `storage/` files leaked, verify `NOCOBASE_TENANT_ID` appears in `dist/variables.json`, confirm required database drivers are in `dist/package.json` dependencies, and run `node dist/cli/index.js backup capabilities --json` for PostgreSQL or KingbaseES targets.
3. **Portal archive check (if using multi-portal)**: confirm every portal package declares `nocobase.portal` and sits in runtime `dependencies`, run `pnpm check:portal-archive storage/exports/dist.tar.gz` when provided, and verify uninstalled portals return `404` on `/api/portals/<key>/*`.
4. **Non-default base-path check**: start the built server locally with a non-default `APP_BASE_PATH` (such as `/tenant-preview`) and `APP_PUBLIC_ORIGIN`, then confirm `GET <APP_BASE_PATH>/api/healthz` returns `ok: true` and page loads, browser refresh, static assets, API calls, and WebSocket connections work without `/main` assumptions.
5. **Fresh and upgrade migration rehearsal**: run `pnpm nocobase db apply` on both an empty database and a copy of the previous release's database with realistic records, verifying zero checksum drift, intact customer customizations, and zero demo rows when `APP_SAMPLE_DATA` is unset.
6. **Authentication and recovery check**: confirm local recovery login works at `<APP_BASE_PATH>/login?auth=local`, local sign-out lands on `/login?signedOut=1` without relogin loops, anonymous calls receive `401`, and unauthorized roles receive `403`. After uploading to the platform, complete full Platform SSO sign-in, switcher navigation, and portal license checks on a **Test** tenant before releasing to production tenants.
