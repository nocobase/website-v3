---
title: Develop tenant apps
metaDescription: "Build and package a NocoBase Enterprise tenant application for the Multi-tenant Platform: enable the tenant capability, split sellable modules with Multi-portal, follow path-neutral and migration rules, and run pre-release checks."
minimumEdition: enterprise
---

A tenant application is a standard NocoBase 3 Enterprise application. Your engineering team maintains one codebase, builds an immutable release archive (`dist.tar.gz`), and uploads it to the Multi-tenant Platform to provision isolated customer instances.

## Enable the tenant app capability

The Multi-tenant Platform expects every tenant release archive to include Platform SSO, tenant license synchronization, and the `NOCOBASE_TENANT_ID` variable declaration. Create a project from the enterprise `tenant` template or enable `tenant` in an existing enterprise app:

```bash
# Option 1: create a new app from the tenant template
pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
cd my-tenant-app
pnpm nocobase config init
pnpm nocobase config check

# Option 2: enable the tenant capability in an existing enterprise app
pnpm app:enable tenant
pnpm app:enable tenant --apply
pnpm install
pnpm nocobase config init
pnpm nocobase config check
```

- Enabling `tenant` wires Platform SSO and tenant license sync and declares `NOCOBASE_TENANT_ID` and license variables automatically. If your project previously declared `NOCOBASE_TENANT_ID` manually, remove the duplicate declaration so startup does not fail.
- When you upload an archive, the platform checks `dist/variables.json` for `NOCOBASE_TENANT_ID` and rejects archives that omit it.

## Split sellable modules with Multi-portal

To sell individual business modules per contract (such as Equipment Ops, Spare Parts, and After-Sales) and turn them on live when customers upgrade, enable [Multi-portal](../multi-portal.md) **after** enabling `tenant`:

```bash
pnpm app:enable multi-portal --apply
```

Follow four rules so the platform discovers and licenses each portal cleanly:

1. **Keep modules uninstalled by default**: Register each sellable portal with `defaultInstalled: false` on the server so the platform installs it automatically when licensed.
2. **Declare portal metadata and runtime dependencies**: Add `nocobase.portal` in each portal package's `package.json` and include the package in the app root's runtime `dependencies`. On import, the platform scans runtime dependencies and populates the **Portal catalog** automatically.
3. **Declare inter-portal dependencies explicitly**: If Portal A relies on tables or services from Portal B, list it in `dependencies` so licensing cannot leave missing prerequisites.
4. **Enforce uninstalled portal boundaries**: Register client pages via portal routes and APIs under `/api/portals/<key>`; requests to uninstalled portals automatically return `404`.

## Development and migration rules

Because one archive runs across many independent customer instances and databases, follow two strict disciplines:

### Public origin and SSO conventions

- **Never hard-code paths or domains**: Do not hard-code `/main` or a customer domain in routes, links, API calls, or callbacks. Declare client routes relative to the app root and use `useApiClient()` (`usePortalApi()` inside portals). Build external URLs and callbacks on the server from `app.config.get('app.publicOrigin')` and `app.config.get('app.publicBasePath')`.
- **Keep secrets out of release archives**: Never commit or package `config.yml`, `.env`, or `storage/`. Database credentials, `SECRETS_KEYS`, `APP_PUBLIC_ORIGIN`, `APP_BASE_PATH`, `PLATFORM_*`, and `NOCOBASE_TENANT_ID` are injected per instance by the platform.
- **Separate identity from business permissions**: Platform SSO proves who signed in—it never grants tenant business roles automatically. Every business endpoint must enforce its own authentication and authorization checks rather than hiding UI controls.
- **Keep local recovery sign-in working**: Keep `<tenant-base-path>/login?auth=local` available so tenant admins can recover access if the platform is unreachable, and redirect local sign-out to `/login?signedOut=1` to avoid automatic SSO re-login loops.

### Tenant-safe migrations and idempotent seeds

- **Never edit published migrations**: Once a release is uploaded, never modify, reformat, or rename shipped migration files—checksum drift will break upgrades on existing tenants. Put every fix or backfill in a new migration.
- **Use expand-and-contract for breaking changes**: When renaming or splitting columns, add the new column and backfill first, then remove the old column in a later release. Rolling back application code does not undo SQL migrations; platform rollbacks rely on pre-upgrade backups.
- **Keep seeds idempotent and isolate demo data**: Regular seeds should only insert essential baseline records after checking for existence and must never overwrite customer-edited data. Mark demo records with `sample: true` (hosted and production tenants leave `APP_SAMPLE_DATA` unset/false):

  ```ts
  import { defineSeed } from '@nocobase/db';

  export default defineSeed({
    name: '202612010001_demo_records',
    sample: true,
    async run(context) {
      // Runs only when APP_SAMPLE_DATA is true
    },
  });
  ```

- **Bundle database drivers and respect schema isolation**: Place supported external database drivers (such as PostgreSQL and MySQL) in root `dependencies` so the platform can offer them during provisioning. Under PostgreSQL schema isolation, keep tables, views, and constraints inside the configured schema without cross-schema references.

## Build the archive and verify locally

Before building a new release, bump `version` in `package.json` (semantic version; uploaded versions on the platform are immutable). Build for the target deployment node's OS, CPU architecture, and Node.js major version:

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

The archive is written to `storage/exports/dist.tar.gz`. If your project includes a portal archive verification script, run it before uploading:

```bash
pnpm check:portal-archive storage/exports/dist.tar.gz
```

Run five quick checks locally before pushing to the platform:

1. **Static & automated checks**: Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm nocobase config check --no-connect`.
2. **Clean archive contents**: Inspect `tar -tzf storage/exports/dist.tar.gz` to confirm no `.env`, `config.yml`, or `storage/` files are included, `dist/variables.json` declares `NOCOBASE_TENANT_ID`, and runtime `dependencies` include target database drivers.
3. **Backup capability check (PostgreSQL)**: Run `node dist/cli/index.js backup capabilities --json` and verify both `schemaBackup` and `schemaRestore` are `true`.
4. **Non-default base path test**: Start the build with a non-`/main` `APP_BASE_PATH` and confirm pages, assets, APIs, and WebSockets all work.
5. **Fresh & upgrade migration rehearsal**: Run `pnpm nocobase db apply` against both an empty database and a copy of the previous release database to verify clean upgrades without overwriting existing settings or inserting sample data.

Once verified, upload manually or push via CI under [Releases & upgrades](releases.md), and validate real SSO sign-in and portal licensing on a test tenant before releasing to production customers.

## Adapt a tenant app with a Coding Agent

Instead of auditing every checklist item manually, ask your Coding Agent in the tenant app workspace to prepare the setup, portals, and pre-release checks:

```prompt
Adapt this enterprise app for deployment on the Multi-tenant Platform:
- Enable the tenant capability and verify NOCOBASE_TENANT_ID is declared once without duplicates;
- Split Equipment Ops and Spare Parts into separate Multi-portal modules with defaultInstalled set to false;
- Check routes and server callbacks for hard-coded /main paths and mark any demo seed with sample: true;
- Build dist.tar.gz for linux-x64 and Node.js 24, then run local pre-release checks.
```

## Related docs

- Upload releases, configure CI push, and manage portal bundles: [Releases & upgrades](releases.md)
- Portal lifecycle and permission boundaries: [Multi-portal](../multi-portal.md)
