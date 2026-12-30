---
title: Build and publish
metaDescription: "Build, package, and upgrade local NocoBase 3 portals alongside their host Enterprise App, publish shared portals to private npm registries with strict identity, peerDependencies, and tarball contracts, and manage portal Skills and optional source customization."
---

**Most portals live as App-local workspace packages that build, deploy, and upgrade together with their host Enterprise App—without ever publishing to npm.** Local portals under `packages/app-portal-<name>/` connect via `workspace:*` dependencies and explicit Client/Server registration; running `pnpm build` from the App root compiles workspace packages in dependency order and collects runtime artifacts into `dist/vendor/`.

When multiple Enterprise Apps need to reuse the same business portal and manage version upgrades independently, package and publish it to a team-private npm registry as a scoped portal package (such as `@my-company/app-portal-<name>`). After publishing, its source can stay in the authoring App's workspace while other Enterprise Apps install published versions. For pre-delivery testing, see [Testing](testing.md).

## Local build, packaging, and upgrades with the host App

### Check, build, and produce deployment artifacts

For a portal owned by a single host App, run package checks and the full App build from the host App root (see [Build](../../app/build.md) and [Deployment](../../app/deployment.md)):

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm build         # emit the self-contained dist/ artifact
pnpm build --tar   # package a deployable tarball archive
```

Verify that the portal's `dist/` contains its public client and server exports, `.d.ts` declarations, and compiled `dist/database/` migrations, seeds, and `.manifest.json` checksum files, then deploy the host App normally.

### Upgrade semantics and database manifest rules

Follow three verified rules whenever upgrading or deploying a host App containing portals:

- **Incremental migrations run only for already-installed portals**: on App restart after an upgrade, pending migrations and seeds execute only for portals already in the `installed` state. Newly added portals remain uninstalled until an administrator installs them or host policy sync triggers installation (see [Lifecycle and host](../lifecycle-and-host.md)).
- **Preserve all portal sources and migration files**: never delete package sources, migrations, or seeds for disabled or uninstalled portals, because startup history and source SHA-256 checksum validation still inspect them (see [Database extensions](../extensions/database.md)).
- **Never remove `nocobase-db-manifests` from `scripts.build`**: the scaffolded `"build": "tsc -p tsconfig.json && nocobase-db-manifests"` command writes task identities and source checksums to `.manifest.json` inside `dist/database/`. Removing it breaks migration and seed checksum verification in compiled production builds.

## Package and publish a shared portal to a private npm registry

When multiple Enterprise Apps share a portal, publish it as a scoped package to a private npm registry (for private registry and local Verdaccio setup, follow [Plugin build and publish](../../plugins/delivery/build-and-publish.md)). Shared portals enforce four portal-specific packaging contracts.

### Stable identity contract (`name` and `nocobase.portal.key`)

Once a portal is published to consuming Apps, treat both identity fields as immutable (see [Portal structure](../start/portal-structure.md) for metadata validation rules):

- **`nocobase.portal.key`**: determines the page entry `/portals/<key>`, the API prefix `/api/portals/<key>`, and the camelCase `operationId` prefix. Changing `key` after release breaks bookmarked URLs and existing API clients.
- **`package.json#name`**: serves as the portal ID (`PORTAL_ID`), the authorization surface (`portalSurface(PORTAL_ID)`), the client i18n namespace, and the key for stored `portalInstallations`, role grants, and API-key grants. Renaming it changes the portal identity and orphans stored grants.

> [!TIP]
> If a portal started locally as `@nocobase/app-portal-<name>`, rename it to your organization scope (for example `@my-company/app-portal-inventory`) **before its first release**, set `nocobase.portal.key` explicitly, and update `packageName`, host `client/plugins.ts` and `server/plugins.ts`, translation namespaces, and tests together.

### `peerDependencies` and dependency boundaries

Shared portals execute inside the consuming Enterprise App's runtime and must share host singletons:

- **Host-shared packages and all Client value imports MUST stay in `peerDependencies`, never `dependencies`**: include `@nocobase/app-plugin-multi-portal`, `@nocobase/app-plugin-authorization`, `@nocobase/authorization`, `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/db`, `@nocobase/i18n`, `@nocobase/service-provider`, `react`, `react-router`, `@tanstack/react-query`, `lucide-react`, `@nocobase/app-cli` and `@oclif/core` when adding `./cli`, plus any sibling `@nocobase/app-plugin-*` or prerequisite portal package imported at runtime. Installing a second copy splits `ServiceToken` identity or React context at runtime.
- **Keep non-singleton server libraries in `dependencies`**: keep `hono`, `zod`, and portal-owned server libraries in `dependencies`. Never declare host-only `hono-openapi` in any dependency field; import route helpers from `@nocobase/app-server/router`.
- **Never ship unresolved `workspace:` or `catalog:` protocols**: `pnpm pack` and `pnpm publish` resolve `workspace:^` to real version ranges. Inspect the packed `package.json` to ensure zero `workspace:` or `catalog:` entries remain and that resolved ranges match the target Enterprise release line.
- **Stay standalone from the authoring App**: resolve `#components/*`, `#hooks/*`, and `#lib/*` exclusively through the portal's own `imports` and `publishConfig.imports` rather than importing private host files.

### Tarball contents, `files`, and `publishConfig.exports`

| Portal type | `files` in `package.json` | `publishConfig.exports` |
| --- | --- | --- |
| Standard compiled portal | `dist` (plus `skills` if shipping Skills, and `templates` if shipping `nocobase.appConfig`); **always exclude `database/` and `CHANGELOG.md`** | `./client`, `./server` (and optional `./cli`) point both `types` and `import` into `dist/` |
| Ejectable portal (`nocobase.ejectable`) | Include `dist`, `client`, `server` (and `shared`, `skills`, `templates` as needed), exclude `dist/client/**/*.js` and `.map`, and **always exclude `database/` and `CHANGELOG.md`** | Each `./client*` entry keeps `types` in `dist/` and points `import` at `.ts` source; `./server*` points into `dist/` |

- **Always exclude `database/` source from tarballs**, even for ejectable portals, so consuming Apps always load compiled migrations, seeds, and `.manifest.json` from `dist/database/`.
- Before packing, remove `private: true`, set `version`, and add `"registry": "https://npm.example.com/"` inside the **existing** `publishConfig` object—never overwrite `publishConfig` and drop `publishConfig.exports` or `publishConfig.imports`.

### Pack inspection, publishing, and installing in another Enterprise App

After configuring `.npmrc` and signing in from the authoring App root, verify, pack, inspect the tarball, and publish:

```bash
pnpm --filter @my-company/app-portal-inventory check
pnpm --filter @my-company/app-portal-inventory pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-portal-inventory-0.1.0.tgz
tar -xOf artifacts/my-company-app-portal-inventory-0.1.0.tgz package/package.json
pnpm --filter @my-company/app-portal-inventory publish --dry-run
pnpm --filter @my-company/app-portal-inventory publish
```

Confirm that the archive omits `database/` source, `CHANGELOG.md`, credentials, and unresolved `workspace:` or `catalog:` protocols, and keep generated `.tgz` files out of Git.

In the root of **another Enterprise App with `@nocobase/app-plugin-multi-portal` already registered**, configure the scoped `.npmrc` (and add `'@my-company/*'` to `minimumReleaseAgeExclude` in `pnpm-workspace.yaml` if needed), then register using the full scoped package name and verify:

```bash
pnpm nocobase plugin register @my-company/app-portal-inventory --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-portal-inventory --version 0.1.0
pnpm dev
# In another terminal, verify the production build:
pnpm build
```

> [!IMPORTANT]
> Always pass the **full scoped package name** (for example `@my-company/app-portal-inventory`) to `plugin register`, `plugin update`, `plugin unregister`, and `plugin eject`. Short names expand to `@nocobase/app-plugin-<name>` and never match `app-portal-*` packages. Confirm the portal is registered after `@nocobase/app-plugin-multi-portal` in both `client/plugins.ts` and `server/plugins.ts`, then install it in **System settings › Portals** (or via host sync).

For full private registry (including Verdaccio) setup steps, see [Plugin build and publish](../../plugins/delivery/build-and-publish.md); for upgrading installed packages with `pnpm nocobase plugin update`, see [CLI reference](../../reference/cli.md).

## Portal Skills and optional source customization

### Sync the official Multi-portal development Skill

`@nocobase/app-plugin-multi-portal` ships the official Multi-portal development Skill (`nocobase-app-plugin-multi-portal-development`). Run the following command from any Enterprise App root to synchronize it into `.agents/skills/` and `.claude/skills/`:

```bash
pnpm nocobase skills sync --package @nocobase/app-plugin-multi-portal
```

- Read this Skill alongside `nocobase-app-plugin-development` as a portal-specific supplement rather than a standalone replacement.
- Files under `.agents/skills/` and `.claude/skills/` are synchronized outputs—**never hand-edit synced copies**; rerun the sync command after upgrading `@nocobase/app-plugin-multi-portal`.

### Portal-owned Skills and source ejection for shared portals (optional)

Shared portals consumed across multiple Enterprise Apps can optionally expose two additional plugin delivery capabilities:

- **Portal-owned Skills**: `skills sync` natively supports `app-portal-*` packages. Name skill directories with the `<scope>-app-portal-<name>` prefix, such as `skills/my-company-app-portal-inventory/SKILL.md` (or `skills/my-company-app-portal-inventory-<suffix>/SKILL.md`), include `"skills"` in `package.json#files`, and let consuming Apps sync them via `pnpm nocobase skills sync` (see [Plugin Skills](../../plugins/delivery/plugin-skills.md)).
- **Optional `nocobase.ejectable` source customization**: when a shared portal allows consuming Apps to take over individual portal pages or API endpoints, declare `nocobase.ejectable` in `package.json` and package `client/` and `server/` source as shown above (still excluding `database/`). Consumers eject by passing the full scoped package name and verify overrides afterward:

```bash
pnpm nocobase plugin eject @my-company/app-portal-inventory --list
pnpm nocobase plugin eject @my-company/app-portal-inventory <unit>
pnpm nocobase plugin eject --check
```

Distinguish ejecting a **business portal's own** units (`@my-company/app-portal-<name>`) from ejecting the **host** `@nocobase/app-plugin-multi-portal` Portal Center pages and management endpoints (`pnpm nocobase plugin eject multi-portal --list`, documented in [Lifecycle and host](../lifecycle-and-host.md)). For general ejection contracts, see [Source customization](../../plugins/delivery/source-customization.md).

## Related documentation

- Run portal automated tests and lifecycle verification checklists before release: [Testing](testing.md)
- Portal directory layout, `nocobase` manifest metadata, and dependency rules: [Portal structure](../start/portal-structure.md)
- Author reusable package Skills and optional `nocobase.ejectable` source units: [Plugin Skills](../../plugins/delivery/plugin-skills.md), [Source customization](../../plugins/delivery/source-customization.md)
- Package portal bundles into multi-tenant releases for customer delivery: [Manual › Develop tenant apps](../../../manual/platform/multi-tenant/tenant-app.md)
