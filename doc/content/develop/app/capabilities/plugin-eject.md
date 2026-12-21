---
title: Overriding plugin source
metaDescription: Override specific NocoBase 3 plugin pages and API routes safely with pnpm nocobase plugin eject into client/overrides/ and server/overrides/, respect generated overrides/index.ts boundaries, track upstream drift with --status, --merged, --check, --sync, and --remove, and upgrade plugins cleanly.
---

When a plugin's options and locale overrides cannot express a required UI or server change, `pnpm nocobase plugin eject` copies only the specific client page or server API route into fixed override directories in your application. Every other file in the plugin continues receiving upgrades automatically.

To declare ejectable units when authoring a plugin, see [Declaring ejectable units](../../plugins/delivery/ejectable-units.md).

## Choose the right customization approach

| Need | Recommended approach |
| --- | --- |
| Change labels, headings, or messages | Override keys in `client/locales/` or `server/locales/` ([Client localization](../client/localization.md)) |
| Adjust built-in behavior, navigation placement, or slots | Pass factory options (`users()`, `agents()`, `department()`) or use plugin extension hooks and slots |
| Customize a specific plugin page layout or API handler | Run `pnpm nocobase plugin eject <plugin> <unit...>` |
| Override a framework route, catch-all path (such as `/api/auth/*`), or non-ejectable plugin route | Add a hand-written override module under `server/overrides/_app/` (or `routeComponentOverrides` for pages) |
| Build reusable cross-application capabilities or new domain modules | Author application pages/routes or a dedicated plugin ([Managing plugins](plugin-management.md)) |

Never re-declare a plugin's route in `client/routes.ts` or `server/routes/` (application startup fails as a duplicate), wrap it in ad-hoc middleware, or edit files inside `node_modules/`.

## Override directories and generated boundaries

| Path | Ownership and purpose |
| --- | --- |
| `client/overrides/<package>/...` | Ejected plugin client pages |
| `server/overrides/<package>/...` | Ejected plugin server API routes |
| `server/overrides/_app/...` | Hand-written API route overrides for routes that cannot be ejected |
| `client/overrides/index.ts`, `server/overrides/index.ts` | **Generated registration modules—never edit by hand** |

The Default template wires both generated index modules into your composition roots:

- `client/runtime.ts` passes `client/overrides/index.js` to `defineAppRuntime({ routeComponentOverrides })`.
- `server/runtime.ts` passes `server/overrides/index.js` to `defineAppRuntime({ apiRouteOverrides })`.

`plugin eject` treats the copies on disk as the single source of truth and always regenerates `client/overrides/index.ts` and `server/overrides/index.ts` in full.

## Discover and eject plugin units

Pass either a short plugin name (such as `users` or `agents`) or the full scoped package name (such as `@nocobase/app-plugin-department`):

```bash
# List every ejectable client page (route name) and server route (operationId)
pnpm nocobase plugin eject users --list

# Preview changes without writing files
pnpm nocobase plugin eject users settingsUsers usersListUsers --dry-run

# Copy the units and regenerate overrides/index.ts
pnpm nocobase plugin eject users settingsUsers usersListUsers
```

Only plugins declaring `nocobase.ejectable` in their `package.json` support ejection; packages without it report `EJECT_MANIFEST_MISSING`. The command reads `package.json` and source files only without executing plugin code.

When ejecting a unit, the CLI:

1. Copies the plugin's source file into `client/overrides/<package>/...` or `server/overrides/<package>/...`.
2. Prepends a tracking header on line 1 recording package name, version, source path, 12-character SHA-256 hash of the original file, and unit names:
   ```ts
   // Ejected from @nocobase/app-plugin-users@3.0.0: client/pages/users/users.tsx (sha256:a1b2c3d4e5f6) units: settingsUsers
   ```
3. Rewrites relative imports targeting the plugin's public entrypoints into package specifiers so imported helpers and kits still follow future plugin upgrades.
4. Warns if a client copy references any `#` subpath import not yet present in your application.
5. Regenerates `client/overrides/index.ts` and/or `server/overrides/index.ts`.

## Edit ejected copies and hand-written overrides

### Rules for ejected copies

- **Keep line 1 intact**: `--status`, `--check`, `--merged`, and `--sync` parse the `// Ejected from ...` header. Never delete or manually reformat it.
- **Keep plugin imports on public entries**: Change only what your task requires and keep importing shared page kits, hooks, and route kits from the plugin's exported subpaths so upgrades flow through.
- **Client page translations**: Keep `useTranslation('<package>')` for existing plugin strings. Translate new application strings using `APP_NS` from `@nocobase/i18n/client`, for example `t('orders.phone', { ns: APP_NS })`. In component tests using `renderWithApp()`, pass `namespace` set to the plugin package name alongside `application: { namespace: packageMetadata.name, resources: locales }`.
- **Server route contracts**: Preserve the HTTP method, path, and middleware order (authentication and authorization before `describeRoute()` and `apiValidator()`), and register no additional routes in the copy. Extend request or response Zod schemas with `.extend()`, perform extra database writes inside the same transaction, and import shared application helpers via relative paths (the server does not use `#` aliases).
- **Pair page and API changes**: If an ejected page displays or submits additional fields, eject the corresponding server routes as well.

### Hand-written overrides for non-ejectable routes

For a framework route, a single path under a catch-all router (such as `/api/auth/*`), or a plugin route that does not declare an ejectable unit:

1. Create one `.ts` file per endpoint under `server/overrides/_app/` that default-exports a `defineApiRoutes()` contribution declaring the exact same method, path, and inline middleware.
2. Run `pnpm nocobase plugin eject --sync` to register it in `server/overrides/index.ts`.

For a non-ejectable page or full page replacement, pass a manual `routeComponentOverrides` entry in `client/runtime.ts` alongside the generated overrides list (see [Pages, routes, and navigation](../client/pages-routes-and-navigation.md)).

## Check drift, sync, and upgrade safely

### Complete `plugin eject` command reference

| Command | Purpose |
| --- | --- |
| `pnpm nocobase plugin eject <plugin> --list` | Lists the plugin's ejectable client pages and server routes and whether each is ejected |
| `pnpm nocobase plugin eject <plugin> <unit...> [--dry-run]` | Copies the specified units and updates `overrides/index.ts` |
| `pnpm nocobase plugin eject --status` | Compares every copy's recorded version and SHA-256 hash against the installed plugin (`upstream-changed`, `source-missing`, `not-installed`, `malformed`, or `upstream unchanged`) |
| `pnpm nocobase plugin eject <plugin> <unit...> --merged [--dry-run]` | Updates the copy's header to the installed plugin's version and hash after you merge upstream changes |
| `pnpm nocobase plugin eject --check` | Fails with `EJECT_CHECK_FAILED` if copies, `overrides/index.ts`, and installed plugins disagree |
| `pnpm nocobase plugin eject --sync [--dry-run]` | Regenerates `client/overrides/index.ts` and `server/overrides/index.ts` from copies on disk and `server/overrides/_app/` |
| `pnpm nocobase plugin eject <plugin> <unit...> --remove [--dry-run]` | Removes unit registrations and deletes the copy when no other ejected unit shares that file |

### Upgrade workflow for plugins with ejected copies

Ejected files do not auto-update when you upgrade a plugin. After every plugin or template upgrade (see [Production build and template upgrades](../engineering/build-and-upgrade.md)):

1. Run `pnpm nocobase plugin eject --status` before starting the server.
2. For each file reported as `upstream-changed`, diff your copy against `node_modules/<package>/<source>` (named on line 1) and merge the upstream changes while keeping your customizations.
3. Mark each merged unit with `pnpm nocobase plugin eject <plugin> <unit...> --merged`.
4. Run `pnpm nocobase plugin eject --check`, `pnpm typecheck`, and your test suite.

### Runtime and test safeguards

- **Startup integrity errors**: Application startup fails if an override reports `overrides nothing` (the upstream plugin renamed or removed the target route—eject the new unit or clean up the old copy with `--remove`) or `is overridden twice`.
- **Automated override tests**: The Default template includes `tests/project/plugin-overrides.test.ts` (runs `--check`) and `tests/server/plugin-route-overrides.test.ts` (sends an anonymous request to every overridden API route and asserts `401`; list intentionally public endpoints in its `publicRoutes`).
- **Reduced-runtime tests**: When a test boots the server with a reduced plugin list, build the runtime with `runtimeWithoutPlugins()` in `tests/helpers/reduced-runtime.ts` so overrides targeting omitted plugins are excluded too.
