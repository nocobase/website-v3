---
title: Building and publishing
metaDescription: Build local NocoBase 3 plugins with an App or publish them to private and commercial npm registries with strict peerDependencies, tarball hygiene, and nocobase.ejectable packaging rules.
---

**A local plugin can live and ship inside an App without ever being published to npm.** Plugins under `packages/` connect via `workspace:*` dependencies and runtime registration. Running `pnpm build` from the App root builds local workspace packages in dependency order and collects the required compiled artifacts into `dist/vendor/`.

Publish a plugin when multiple Apps or teams share it and want to manage versions and upgrades independently. After publishing, the source can stay in the original App's workspace (`workspace:*`) while other Apps install published versions.

Note the boundary with editable UI source: plugins publish runtime services, APIs, and maintained components. Editable UI source assets belong in the UI Library (distributed via `shadcn add`), never in a plugin-owned `registry/` directory; plugins do not publish `registry.config.json`, `nocobase.registry.items`, or `public/r` artifacts. See [Components, styles, and theme tokens](../client/components-and-tokens.md).

## Local build and App-bundled delivery

When a plugin is used only by its owning App, run plugin checks and the full App build from the App root:

```bash
pnpm --filter @nocobase/app-plugin-announcements check
pnpm build
```

Verify the plugin's `dist/` exports, type declarations, compiled database migrations/seeds and `.manifest.json` checksums, and actual App runtime behavior, then deploy the App normally; see [Deployment](../../../manual/operations/deployment/overview.md).

## Packaging rules: `peerDependencies`, tarballs, and `nocobase.ejectable`

Before publishing to any registry (public, team-private, or commercial), verify three packaging contracts that `pnpm peers:check` and `pnpm pack:check` enforce.

### `peerDependencies` rules

- **Identity-sensitive packages and Client value imports belong in `peerDependencies`, never `dependencies`**: include `@nocobase/service-provider`, `@nocobase/db`, `@nocobase/app-server`, `@nocobase/audit`, `@nocobase/app-client`, `@nocobase/app-cli`, `@nocobase/i18n`, `@tanstack/react-query`, `@nocobase/queue`, `@nocobase/message-broker`, `@nocobase/jobs`, `@nocobase/lifecycle`, `@nocobase/concurrency`, `react`, Client runtime helpers, and any sibling `@nocobase/app-plugin-*` package. Installing a second copy splits `ServiceToken` identity or React context at runtime.
- **Host-only packages appear in no dependency field at all**: never declare `hono-openapi` in `dependencies`, `peerDependencies`, or `devDependencies`; import `describeRoute`, `apiValidator`, and response helpers from `@nocobase/app-server/router`.
- **Resolve `workspace:` and `catalog:` ranges cleanly**: `pnpm pack` and `pnpm publish` resolve `workspace:^` against the pinned workspace package version. Confirm that the resolved semver range matches the intended release line (for example, do not publish a stable plugin whose `peerDependencies` resolved to a `-beta.*` runtime version), and confirm zero `workspace:` or `catalog:` strings remain inside the packed `package.json`.

### Tarball contents and `nocobase.ejectable` source packaging

| Plugin type | `files` in `package.json` | `publishConfig.exports` |
| --- | --- | --- |
| Standard compiled plugin | `dist` (plus `skills` when provided); omit `server/`, `database/`, and `CHANGELOG.md` | `./client`, `./server`, and `./cli` all point `types` and `import` into `dist/` |
| Ejectable plugin (`nocobase.ejectable`) | Include `dist`, `client`, `server` (and `skills` when provided), exclude `dist/client/**/*.js`, and **always exclude `database/` and `CHANGELOG.md`** | Each `./client*` entry keeps `types` in `dist/` and points `import` at `.ts` source; `./server` stays compiled in `dist/` |

Why this distinction matters:

- For a plugin declaring `nocobase.ejectable`, publishing `server/` source alongside `dist/` enables `nocobase plugin eject` to copy endpoints and lets Agents inspect them. The runtime no longer discovers files under `server/` by filesystem path, so `server/` source does not shadow compiled code in `dist/server/`.
- **`database/` source must ALWAYS stay out of tarballs**, even for ejectable plugins. Migrations and seeds resolve by path relative to `baseDir`, so published packages must ship only compiled migrations, seeds, and `.manifest.json` files inside `dist/database/`.
- Keep `CHANGELOG.md` in the repository rather than inside `files` so tarballs stay lean.

See [Ejectable pages and API routes](ejectable-units.md) and [Testing and verification](testing-and-verification.md) for `validateEjectableManifest()`, `pnpm plugins:check`, `pnpm peers:check`, and `pnpm pack:check`.

## Publish to a private npm registry

This walkthrough continues the announcements plugin from [Write your first plugin](../start/write-your-first-plugin.md), publishing it as `@my-company/app-plugin-announcements@0.1.0` to a private registry and installing it in a second App.

### Use an agent

```text
Prepare this App's announcements plugin as @my-company/app-plugin-announcements.
Check and build it, then publish version 0.1.0 to https://npm.example.com/.
Install, register, and verify that version in another App.
```

Supply registry credentials through package-manager login or CI secret configuration, never inside prompts or plugin source.

### 1. Prepare a private registry (optional local Verdaccio)

If your team already operates a private npm registry, use its HTTPS URL and credentials and skip to step 2. Otherwise, you can test locally with [Verdaccio](https://www.verdaccio.org/docs/docker/) on `http://localhost:4873/`.

Create `config.yaml` in a separate directory:

```yaml
storage: /verdaccio/storage

auth:
  htpasswd:
    file: /verdaccio/storage/htpasswd
    max_users: 1000

packages:
  '@my-company/*':
    access: $authenticated
    publish: publisher
    unpublish: publisher
```

Start the container with persistent storage and create the `publisher` account:

```bash
docker run -d --name team-npm --restart unless-stopped \
  -p 127.0.0.1:4873:4873 \
  -v "$PWD/config.yaml:/verdaccio/conf/config.yaml:ro" \
  -v team-npm-storage:/verdaccio/storage \
  verdaccio/verdaccio:6

npm adduser --registry http://localhost:4873/ --auth-type=legacy
```

After creating needed accounts, set `max_users: -1` and run `docker restart team-npm` to disable self-registration. For shared team use, expose Verdaccio behind HTTPS and replace every `http://localhost:4873/` below with that HTTPS URL.

### 2. Configure `.npmrc` and sign in

Append your organization's scoped registry to `.npmrc` at the **root of the App maintaining the plugin**, preserving existing `@nocobase` settings:

```ini
@my-company:registry=http://localhost:4873/
```

On any other developer machine, sign in with an account authorized to publish:

```bash
npm login --registry http://localhost:4873/ --auth-type=legacy
npm whoami --registry http://localhost:4873/
```

### 3. Prepare the plugin manifest

Keep `packages/app-plugin-announcements/` and update the package name to `@my-company/app-plugin-announcements` across:

| Location | Update |
| --- | --- |
| Plugin `package.json` | Set `name` to `@my-company/app-plugin-announcements`, `version` to `0.1.0`, and remove `private: true` |
| Client and Server declarations | Set `packageName` to the exact same package name |
| Plugin tests, Skills, and README | Update package names and i18n namespaces |
| App `package.json` | Rename the local dependency key, keeping `workspace:*` |
| App registration files | Update imports in `client/plugins.ts`, `server/plugins.ts`, and `cli/plugins.ts` |

Run `pnpm install` from the App root. For new plugins intended for sharing, pass the full scoped name at creation time; see [Creating a plugin and structure](../start/create-and-structure.md).

Review `publishConfig`, `exports`, `imports`, `files`, and dependencies in the plugin's `package.json`:

- Add `"registry": "http://localhost:4873/"` inside the **existing** `publishConfig` object (never overwrite `publishConfig` and drop `publishConfig.exports` or `publishConfig.imports`).
- For Verdaccio private scopes, remove `"access": "public"` if access is controlled by registry ACLs.
- Publish any shared workspace dependencies first; packing rewrites `workspace:*` to a version range and does not bundle sibling workspace packages.
- Ensure the plugin works standalone without importing private files from its original App.

### 4. Check, pack, and inspect the tarball

Run from the App root:

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm --filter @my-company/app-plugin-announcements pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-plugin-announcements-0.1.0.tgz
tar -xOf artifacts/my-company-app-plugin-announcements-0.1.0.tgz package/package.json
```

Confirm that:

- Public entries (`./client`, `./server`, `./cli`) resolve to files present in the archive (`dist/`, plus `client/` and `server/` source only when `nocobase.ejectable` is declared).
- `database/` source is absent (only compiled `dist/database/` and `.manifest.json` exist when database resources are used).
- No unresolved `workspace:` or `catalog:` protocols, App configs, credentials, or `CHANGELOG.md` appear in the tarball. Keep generated `.tgz` archives out of Git.

### 5. Publish and verify in another App

Commit reviewed changes on your release branch, preview publication, then publish from the App root:

```bash
pnpm --filter @my-company/app-plugin-announcements publish --dry-run
pnpm --filter @my-company/app-plugin-announcements publish
npm view @my-company/app-plugin-announcements@0.1.0 version --registry http://localhost:4873/
```

In the root of a **second App created with create-app**:

1. Add `@my-company:registry=http://localhost:4873/` to that App's `.npmrc` (preserving default and `@nocobase` registries) and sign in with read access (`npm login`).
2. If pnpm's release-age policy blocks a newly published team package, add your controlled scope to `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`:

```yaml
minimumReleaseAgeExclude:
  - '@my-company/*'
```

3. Preview, install, register, and verify the published version (omit `--no-install` so pnpm fetches from the registry):

```bash
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0
pnpm dev
# In another terminal:
pnpm build
```

For subsequent releases, bump `version`, update the changelog, and publish a new immutable version (never overwrite an existing version). Consumers upgrade with `pnpm nocobase plugin update` and rebuild/redeploy their Apps; see [Plugin management](../../app/capabilities/plugin-management.md).

## Publishing to the commercial registry

Commercial NocoBase plugins (with `nocobase.edition` set to `"pro"` or `"enterprise"`) publish to and install from NocoBase's private commercial registry (`https://pkg-v3.nocobase.com/`). Keep commercial publishing isolated from public open-source publishing:

- **Dedicated credentials**: authenticate commercial registry publishing using a dedicated commercial token (such as `PRO_NPM_TOKEN` in CI) rather than reusing public npm credentials. Never commit tokens to `.npmrc` or repository files.
- **No public artifact leaks**: CI workflows publishing commercial packages must never upload commercial source trees, package tarballs, or release-candidate trees as public workflow artifacts.
- **Consumer configuration**: consuming Apps configure scoped or command-local credentials for `https://pkg-v3.nocobase.com/` so `pnpm nocobase plugin register` and `pnpm install` resolve authorized commercial plugins and database drivers compatible with the App's host runtime and peer ranges.
- **Edition and manifest alignment**: before releasing a commercial package, verify `nocobase.edition`, `nocobase.pluginPolicy`, `pnpm plugins:check`, `pnpm peers:check`, and `pnpm pack:check`, and confirm all `workspace:^` peer ranges resolve against the matching framework release line. See [Manifest and public exports](../start/manifest-and-exports.md).
