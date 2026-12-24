---
title: Developing and adapting tenant apps
metaDescription: Create or upgrade an Enterprise tenant app, verify platform sign-in, portal access and user limits, and troubleshoot license sync at step 4.
---

Use the Enterprise `tenant` capability to package an app for [platform-hosted tenants](overview.md) without writing license sync code. It includes `sub-app` for platform sign-in. On its own, `sub-app` does not sync tenant licenses.

## Create a tenant app

### Choose whether to include portals

Configure npm access to the Enterprise registry. These examples use the beta channel. If a preset is missing, check that both the CLI and Enterprise template versions support `tenant`. Run just one command. For individually licensed modules, use the second command and [add portals](../multi-portal/quickstart-and-setup.md). By default, pnpm 11 may skip a recent release and install an older CLI without `tenant` support. `PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` removes the minimum release age for that command only.

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
```

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-tenant-app --template tenant+multi-portal --template-tag beta
```

Initialize the project and open the `Local:` URL printed at startup. This example uses SQLite. Select the driver for your deployment database when preparing the release. Leave tenant binding variables unset for standalone development. After signing in locally, skip to the integration checks.

```bash
cd my-tenant-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

## Adapt an existing Enterprise app

**Upgrade the base template before enabling capabilities.** `app:enable` changes capability files and dependencies and updates the recorded template version. It leaves base sources and unrelated plugins untouched. Check the baseline even if you already use `sub-app`. If the full target upgrade is complete, prepare the new reference, then proceed to checking duplicate settings and enabling `tenant`.

### Back up the app and fetch both templates

The download steps below assume `nocobase.templatePackage` is `@nocobase/app-template-enterprise`. For a retired scenario template such as `@nocobase/app-template-sub-app`, first follow the scenario migration in `nocobase-app-upgrade`. Use the unpacked directory of the exact original scenario package release as the `--from` baseline when migrating to Enterprise. An older Enterprise package cannot replace it.

Commit your code and back up the database, uploads and configuration. Check `nocobase.templatePackage`, `nocobase.defaultTemplateVersion` and `nocobase.capabilities` in `package.json`. Identify the original Enterprise package release from creation or release records. It can differ from the base template version. The app's own `version` is unrelated.

In an empty directory outside the app, set `OLD_VERSION` to the original package release and `NEW_VERSION` to a published release with `tenant`. Use the same shell throughout. If access fails, restore registry access before continuing. Never substitute a newer release for the original.

```bash
mkdir old new
npm pack "@nocobase/app-template-enterprise@${OLD_VERSION:?}" --ignore-scripts --pack-destination old
npm pack "@nocobase/app-template-enterprise@${NEW_VERSION:?}" --ignore-scripts --pack-destination new
tar -xzf old/*.tgz -C old --strip-components=1
tar -xzf new/*.tgz -C new --strip-components=1
OLD="$PWD/old"
NEW="$PWD/new"
cp -R old old-ref
cp -R new new-ref
```

If the base is already upgraded, prepare only `NEW` and `new-ref` and reproduce your existing capabilities in `new-ref`.

Point `--from` to the unpacked root containing `package.json`, `presets/base.json` and `scripts/app-capability.mjs`. Keep both originals intact. Generate comparison projects only in `old-ref` and `new-ref`.

### Upgrade the base and verify versions and files

1. Reproduce the existing capabilities in both copies. For existing portals run `node scripts/app-capability.mjs multi-portal --apply` in each. For existing `sub-app` support run `node scripts/app-capability.mjs sub-app --apply` in each. Add nothing new yet.
2. Follow the project's `nocobase-app-upgrade` guide to merge the new reference and your app using the old reference as their common base. For existing portals, preview conflicts from the app root with `node "$NEW/scripts/app-capability.mjs" multi-portal --app "$PWD" --from "$OLD"`. Merge base sources, scripts, presets, configuration, plugins and tooling dependencies. Preserve the app name and version, database drivers, workspace, custom portals and business migrations.
3. **Align dependencies in every portal before installing.** Check `dependencies`, `peerDependencies` and `devDependencies` in each `packages/app-portal-*/package.json`. Match each `@nocobase/*` dependency to the version of that same package in the upgraded app’s root `package.json`. Versions vary by package. Updating only the root can install two copies of `@nocobase/app-plugin-multi-portal` and prevent startup with `Service "@nocobase/app-plugin-multi-portal/service" is not registered`.
4. Run `pnpm install` in the app root. If you have portals, run `pnpm -r list @nocobase/app-plugin-multi-portal --depth 0` and confirm that the app and all portals list the same version. Then run `pnpm nocobase config check` and `pnpm dev`. Check portals and records against a database copy. Verify that `nocobase.defaultTemplateVersion` matches the new reference and the capability list is unchanged. Compare base files and dependencies too. Only your customizations should differ. Stop the dev server and back up this state.

### Remove duplicate tenant settings

Run this from the app root to list filenames only. Check `env` mappings such as those in `server/config/app.ts`, workspace packages, `.env`, `config.yml` and the process environment.

```bash
rg --hidden --no-ignore -l 'NOCOBASE_TENANT_ID|tenantId' -g '!node_modules' -g '!.git' -g '!storage' -g '!dist' .
```

Remove custom `NOCOBASE_TENANT_ID` mappings. Update consumers to read `tenantId` from the `tenant` configuration or use a separate business setting. Keep database fields and platform-injected variables. Clear local bindings for standalone use. Even a tenant ID alone prevents startup because the binding is incomplete.

### Enable tenant support and resolve conflicts

If you need to add portals, first run the following procedure with `multi-portal` in place of `tenant`, including the reference project step. Then run `node scripts/app-capability.mjs tenant --apply` in `new-ref` to produce the target combination. Preview from your app root. After the upgrade, `--from` uses the matching `NEW` release.

```bash
pnpm app:enable tenant --from "$NEW"
```

With no conflicts, run `pnpm app:enable tenant --from "$NEW" --apply`. Otherwise merge every file in `conflicts` against `new-ref` and check for imports of files marked for deletion. Keep custom portal imports, registrations and dependencies in the client and server integrations (`client/plugins.ts`, `server/plugins.ts`). Merge platform sign-in and register `tenant-license` after `multi-portal` on the server.

Use one `--keep` per manually merged file still reported as a conflict. If only those two files conflict, use this command to apply the changes.

```bash
pnpm app:enable tenant --from "$NEW" --keep client/plugins.ts --keep server/plugins.ts --apply
```

Install dependencies and preview again. Check that `conflicts`, `files` and `tool` are empty. Restart against the database copy and verify the portals and business records again.

```bash
pnpm install
pnpm nocobase config check
pnpm app:enable tenant --from "$NEW"
```

## Verify the integration

### Sub-app, mount path and platform sign-in

- In `package.json`, `nocobase.capabilities` includes `sub-app` and `tenant`, plus `multi-portal` for portals. Check `server/config/platform.ts`, client and server `platform-sso` registrations and `withTenantAuth(withPlatformAuth(...))` in `server/config/auth.ts`. Preserve the callbacks for both `isolated` and `email` account linking.
- Keep `/main` out of route and asset paths. Build server callbacks with the runtime `app.publicOrigin` and `app.publicBasePath`.
- With platform sign-in enabled, opening the tenant URL while signed out of the app starts platform authentication automatically. An existing platform session may take you straight back to the app. Choosing local sign-in, signing out or encountering a sign-in error prevents automatic redirection on that login page.
- Employees without a platform account can append `/login?auth=local` to the tenant app URL and sign in with a local account created by the tenant administrator. Keep the tenant path, for example `/acme/login?auth=local`.

### License sync and portal access

Check that `nocobase.portalEntitlements` is `2`, `server/config/index.ts` loads `server/config/tenant.ts`, the server registers `@nocobase/app-plugin-tenant-license` and `server/app.ts` adds `tenantLicenseMiddleware` before app routes. The platform supplies the binding at deployment.

The app syncs at startup and normally every 30 seconds. A saved license remains usable across restarts and brief outages while its lease is valid. Expiration makes the app read-only. Suspension or loss of the online lease blocks business APIs.

License sync installs managed portals. You cannot install or uninstall them manually in the app. While writes are allowed, you can enable or disable installed portals. After revocation syncs, both pages and APIs must deny access. Data stays intact. App roles control each employee's business permissions.

### Tenant administrators and local recovery

A designated administrator can manage users, roles and portals after first signing in with a platform account. Previously signed-in members promoted to administrator gain access on sync without signing in again. Grants depend on verified platform identity bindings and platform member roles, never usernames or email addresses. Keep a local administrator and test recovery at `/login?auth=local` under the tenant's base path.

When the platform removes a designation, sync revokes automatic grants and preserves manual ones. If you revoke an automatic grant locally, sign-in and sync respect that choice until the platform removes the designation, syncs and designates the person again. Changing the issuer or signing key preserves this history.

### Internal user limit

Usage reports and server limits count undeleted people (`kind = person` with a null `deletedAt`). Service accounts do not count. Initialization is unrestricted. On an empty database, the sole local administrator created and recorded during authentication setup is exempt. On populated databases an unmarked administrator counts. Names and email addresses never determine exemptions. The template treats all people as internal users, so the external limit does not apply.

At the limit, the server rejects new people, including concurrent additions and first platform sign-ins that require a new account (`USER_LIMIT_REACHED`). Existing users retain access. Retry after deleting a person or raising the limit and syncing. Keep `tenantFetch(runtime)` in `client/app.ts` when customizing sign-in messages.

## Preserve data during migrations

Keep executed migrations unchanged. Add migrations for schema changes. Repeated initialization must preserve customer settings and avoid inserting sample data. Test an empty database and a copy of the previous database. New tenants have separate data. Packages exclude business databases and uploads. Plan [backup and restore](backups-alerts-and-ops.md) separately to move data.

## Package, upload and provision a test tenant

Match the deployment node. This example targets Linux x64 and Node.js 24.

```bash
pnpm build --target linux-x64 --node-version 24 --tar
tar -tzf storage/exports/dist.tar.gz
tar -xOzf storage/exports/dist.tar.gz dist/variables.json
```

1. Check the binding declarations in `dist/variables.json` and exclude local settings and secrets from the archive. [Upload the release](publish-versions.md) from `storage/exports/dist.tar.gz`.
2. [Provision a test tenant](tenant-lifecycle.md) using platform hosting and the uploaded version. Authorize any portals, reserve a seat for the administrator, enable platform sign-in and select the administrator.
3. Verify that all five steps finish, the issued and applied revisions match in **License & portals** and selected portals are ready. Sign in with the designated account. The app reports member access on a subsequent sync when requested. Check sign-in and administrator status under **Tenant administrators**.

## Troubleshoot license sync timeouts at step 4

If the platform shows “This version lacks tenant license sync integration. Missing declarations:” followed by variable names when you create a hosted tenant, provisioning stops before step 4. Enable `tenant` as described above, rebuild, upload a new version and select it for provisioning.

During license issuance and portal installation, `LICENSE_SYNC_TIMEOUT` means the platform waited about three minutes for the first sync. Check provisioning progress and deployment logs, then the tenant instance logs.

- **No sync attempts.** Check that the instance is running and its release includes `tenant`. Confirm the platform supplied `NOCOBASE_TENANT_ID`, `NOCOBASE_INSTANCE_ID`, `NOCOBASE_LICENSE_PUBLIC_KEY`, `NOCOBASE_LICENSE_REFRESH_URL` and `NOCOBASE_LICENSE_REFRESH_SECRET`. Check presence only. Never log values. If support is missing, build and upload a new version and provision a test tenant with it.
- **Sync errors.** For `LICENSE_NETWORK_FAILED` or `LICENSE_REFRESH_TIMEOUT`, check the platform address, DNS, proxy and firewall from the instance node. For `LICENSE_SIGNATURE`, `LICENSE_ISSUER` or `LICENSE_IDENTITY`, check the signing public key, issuer (`NOCOBASE_LICENSE_ISSUER`) or tenant and instance binding respectively. Rejected licenses leave the current valid license intact. For `LICENSE_HTTP_<status>`, check whether the gateway allows sync requests and whether the credentials issued for this instance are valid. Never print the credentials.
- **Matching revisions but portals still pending.** Check portal packages, dependencies and registrations. If anything is missing, add it, rebuild, upload a new version and provision a test tenant with that version. Retries reuse the original archive. For a temporary installation failure with a complete archive, retry installation on the platform. After correcting connectivity or configuration on the existing instance, retry provisioning from the failed step.
- **Previous administrator still has access.** `TENANT_ADMIN_REVOCATION_DEFERRED` means there is no other active administrator. The license still applies. The previous administrator retains access until the successor signs in for the first time. Then verify that the automatic grant was revoked.
