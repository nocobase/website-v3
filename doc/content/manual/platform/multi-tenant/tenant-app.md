---
title: Develop tenant apps
metaDescription: "Build and package a NocoBase Enterprise tenant application for the Multi-tenant Platform: enable the tenant capability, split sellable modules with Multi-portal, follow path and migration rules, and run pre-release checks."
minimumEdition: enterprise
---

A tenant application is a standard NocoBase 3 Enterprise application. Maintain one codebase, build an immutable version archive (`dist.tar.gz`), and upload it to the Multi-tenant Platform to provision isolated customer instances.

## Enable the tenant app capability

In an empty folder or an existing Enterprise app workspace, ask your Coding Agent to scaffold from the enterprise `tenant` template or enable `tenant` in place—this wires Platform SSO, tenant license sync, and the `NOCOBASE_TENANT_ID` declaration in one step (manual CLI commands are collapsed at the bottom of this page).

> [!NOTE] Avoid duplicate NOCOBASE_TENANT_ID declarations
> The `tenant` capability declares `NOCOBASE_TENANT_ID` automatically—remove any previous manual declaration or startup will fail. The platform validates this declaration on upload and rejects archives that omit it.

The standard Enterprise `tenant` template covers **platform-hosted** tenants: online license sync, Platform SSO, live portal licensing, and version upgrades. The following platform features also depend on the app version supporting the corresponding protocol. The template does not currently include them, so implement and verify them before offering them to customers:

- **Private deployment**: importing and validating offline licenses
- **Initial admin password reset**: applying a local admin password reset issued by the platform
- **Read-only troubleshooting**: accepting audited read-only access by platform staff
- **7-day active users**: reporting the count during license sync
- **Outbound isolation for test tenants**: declaring `NOCOBASE_TEST_COPY` and blocking outgoing messages and external calls when it is set

## Split sellable modules with Multi-portal

To sell business modules per contract and enable add-ons live, ask your Coding Agent to enable [Multi-portal](../multi-portal.md) **after** enabling `tenant` and add each module as a portal (see [Multi-portal](../multi-portal.md) for creating and developing portals). Follow three release rules for the Multi-tenant Platform:

- **Uninstalled by default**: Keep `defaultInstalled: false` on server registration so the platform installs licensed portals automatically; uninstalled portals return `404` on `/api/portals/<key>`.
- **Portal metadata, runtime dependencies & stable keys**: Declare `nocobase.portal` in each portal's `package.json` and list it in root runtime `dependencies` so imports populate the **Portal catalog** automatically; keep `nocobase.portal.key` unchanged after publishing.
- **Explicit inter-portal dependencies**: Declare `dependencies` when one portal relies on another's tables or services.

## Four development and migration rules

Because one archive runs across many isolated customer instances and databases:

- **Path and origin neutrality**: Never hard-code `/main` or a customer domain in routes, links, API calls, or callbacks. Use `useApiClient()` (`usePortalApi()` in portals) on the client and build server URLs from `app.config.get('app.publicOrigin')` and `app.config.get('app.publicBasePath')`. Never package `config.yml`, `.env`, or `storage/`.
- **Separate identity from permissions & keep local recovery**: Platform SSO proves identity only—enforce auth and authorization checks on every business endpoint. Keep `<base-path>/login?auth=local` working for emergency recovery and redirect local sign-out to `/login?signedOut=1`.
- **Immutable published migrations**: Never edit or rename shipped migration files; put fixes in new migrations and use expand-and-contract for breaking column changes. Place supported database drivers (PostgreSQL / MySQL) in root `dependencies`, and avoid cross-schema references under PostgreSQL schema isolation.
- **Idempotent seeds & isolated demo data**: Regular seeds only insert essential baseline records without overwriting customer edits; mark demo seeds with `sample: true` (hosted/production tenants leave `APP_SAMPLE_DATA` off).

## Build and pre-release checks

Bump `version` in `package.json` before every build (uploaded versions are immutable), then build `storage/exports/dist.tar.gz` targeting the destination node's OS, CPU architecture, and Node.js major version. Confirm three checks locally before uploading:

1. Type checking, linting, tests, and config checks all pass;
2. The archive contains no `.env`, `config.yml`, or `storage/`, and `dist/variables.json` declares `NOCOBASE_TENANT_ID` (run the portal archive check if configured; for PostgreSQL targets, confirm schema backup and restore capabilities are reported as `true`);
3. Start the build under a non-`/main` `APP_BASE_PATH` to verify routes and APIs, and verify database migrations succeed against both an empty database and a copy of the previous version.

Upload manually or push via CI under [Releases & upgrades](releases.md), then validate real SSO and portal licensing on a test tenant.

## Adapt and package with a Coding Agent

Ask your Coding Agent directly in the tenant app workspace:

```prompt
Adapt this enterprise app for the Multi-tenant Platform:
- Enable the tenant capability and verify there is no duplicate NOCOBASE_TENANT_ID declaration;
- Enable Multi-portal and scaffold Equipment Ops and Spare Parts portals with defaultInstalled: false;
- Check routes and callbacks for hard-coded /main paths and mark demo seeds with sample: true;
- Bump the version, build dist.tar.gz for linux-x64 and Node.js 24, and run pre-release checks.
```

<details>
<summary>Manual CLI reference (click to expand)</summary>

When working without a Coding Agent or wiring CI pipelines:

1. **Create or enable the `tenant` capability**:
   ```bash
   # New project
   pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
   cd my-tenant-app && pnpm nocobase config init --dialect sqlite && pnpm nocobase config check

   # Existing Enterprise app
   pnpm app:enable tenant && pnpm app:enable tenant --apply
   pnpm install && pnpm nocobase config init --dialect sqlite && pnpm nocobase config check
   ```

   `--dialect` selects the target database and moves its driver into root `dependencies`, so the driver is included in the archive. The example uses `sqlite`; replace it with `postgres`, `mysql`, or another database as needed. Without this option, scripts and CI stop with `DIALECT_REQUIRED`. For databases other than SQLite, fill in `database.connections.main` in `config.yml` before running `config check`. If an existing app already has `config.yml`, pass the database it currently uses.

2. **Enable Multi-portal and scaffold a portal**:
   ```bash
   pnpm app:enable multi-portal && pnpm app:enable multi-portal --apply
   pnpm install
   pnpm create @nocobase/portal@beta inventory \
     --title 'en-US=Spare Parts' --title 'zh-CN=备件库存' --icon Warehouse
   ```
3. **Build archive and run pre-release checks**:
   ```bash
   pnpm typecheck && pnpm lint && pnpm test && pnpm nocobase config check --no-connect
   pnpm build --target linux-x64 --node-version 24 --tar
   pnpm check:portal-archive storage/exports/dist.tar.gz   # if configured in your repo
   node dist/cli/index.js backup capabilities --json      # verify schemaBackup/schemaRestore for PostgreSQL
   ```

</details>
