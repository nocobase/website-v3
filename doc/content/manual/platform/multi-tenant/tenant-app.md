---
title: Develop tenant apps
metaDescription: "Build and package a NocoBase Enterprise tenant application for the Multi-tenant Platform: enable the tenant capability, split sellable modules with Multi-portal, follow path and migration rules, and run pre-release checks."
minimumEdition: enterprise
---

A tenant application is a standard NocoBase 3 Enterprise application. Maintain one codebase, build an immutable version archive (`dist.tar.gz`), and upload it to the Multi-tenant Platform to provision isolated customer instances.

## Enable the tenant app capability

Create a project from the enterprise `tenant` template or enable `tenant` in an existing enterprise app to wire Platform SSO, tenant license sync, and the `NOCOBASE_TENANT_ID` declaration in one step:

```bash
# Option 1: create from the tenant template
pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
cd my-tenant-app && pnpm nocobase config init && pnpm nocobase config check

# Option 2: enable in an existing enterprise app
pnpm app:enable tenant && pnpm app:enable tenant --apply
pnpm install && pnpm nocobase config init && pnpm nocobase config check
```

> [!NOTE] Avoid duplicate NOCOBASE_TENANT_ID declarations
> The `tenant` capability declares `NOCOBASE_TENANT_ID` automatically—remove any previous manual declaration or startup will fail. The platform validates this declaration on upload and rejects archives that omit it.

## Split sellable modules with Multi-portal

To sell business modules per contract and enable add-ons live, enable [Multi-portal](../multi-portal.md) **after** enabling `tenant` and scaffold each sellable module as a portal package (see [Multi-portal › Creating and developing portals](../multi-portal.md#creating-and-developing-portals) for full options and local preview):

```bash
pnpm app:enable multi-portal && pnpm app:enable multi-portal --apply
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Spare Parts' --title 'zh-CN=备件库存' --icon Warehouse
```

Follow three release rules for the Multi-tenant Platform:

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

Bump `version` in `package.json` before every build (uploaded versions are immutable), then build for the target node's OS, CPU architecture, and Node.js version:

```bash
pnpm build --target linux-x64 --node-version 24 --tar
pnpm check:portal-archive storage/exports/dist.tar.gz   # if configured in your repo
```

Confirm three checks locally before uploading:

1. `pnpm typecheck && pnpm lint && pnpm test && pnpm nocobase config check --no-connect` pass;
2. `storage/exports/dist.tar.gz` contains no `.env`, `config.yml`, or `storage/`, and `dist/variables.json` declares `NOCOBASE_TENANT_ID` (for PostgreSQL targets, run `node dist/cli/index.js backup capabilities --json` and verify `schemaBackup` and `schemaRestore` are `true`);
3. Start the build with a non-`/main` `APP_BASE_PATH` and run `pnpm nocobase db apply` against both an empty database and a previous-version copy.

Upload manually or push via CI under [Releases & upgrades](releases.md), then validate real SSO and portal licensing on a test tenant.

## Adapt a tenant app with a Coding Agent

Ask your Coding Agent directly in the tenant app workspace:

```prompt
Adapt this enterprise app for the Multi-tenant Platform:
- Enable the tenant capability and verify there is no duplicate NOCOBASE_TENANT_ID declaration;
- Split Equipment Ops and Spare Parts with Multi-portal and defaultInstalled: false;
- Check routes and callbacks for hard-coded /main paths and mark demo seeds with sample: true;
- Build dist.tar.gz for linux-x64 and Node.js 24, then run pre-release checks.
```
