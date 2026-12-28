---
title: Build and publish
metaDescription: Build and deliver local NocoBase 3 plugins together with your App, follow peerDependencies, tarball, and nocobase.ejectable packaging rules, and publish shared plugins to a team private npm registry.
---

**A local plugin can stay built and delivered inside its App without ever being published to npm.** Local plugins under `packages/` connect to the application via `workspace:*` dependencies and explicit runtime registration; when you run `pnpm build` from the App root, the build pipeline compiles workspace plugins in dependency order and collects runtime artifacts into `dist/vendor/`.

Publish a plugin to a team private or public npm registry when multiple Apps or teams need to share it and manage versions and upgrade schedules independently. After publishing, the source can remain in the original App workspace under `workspace:*` for ongoing maintenance while other Apps install the published version.

> Note the boundary with editable UI source: plugins distribute runtime services, APIs, and continuously maintained components; UI source code intended to be copied and edited directly inside an application belongs in the UI Library (distributed via `shadcn add`), not inside a plugin's own `registry/` directory. See [Client extensions](../extensions/client.md).

## Local build and App-bundled delivery

For a local plugin that serves only the current App, run the plugin check and full App build from the App root:

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm build
```

Confirm that the plugin's `dist/` directory contains the expected public exports, `.d.ts` type declarations, compiled migrations and seeds, and `.manifest.json`. Verify core workflows in the running App, then deploy as usual (see [Build](../../app/build.md) and [Deployment](../../app/deployment.md)).

## Pre-publish packaging rules

Before publishing a plugin to any npm registry (public or team-private), satisfy the following three packaging contracts.

### `peerDependencies` and dependency boundaries

- **Identity-sensitive packages and all client value imports must go in `peerDependencies`, never in `dependencies`**: this includes `@nocobase/service-provider`, `@nocobase/db`, `@nocobase/app-server`, `@nocobase/audit`, `@nocobase/app-client`, `@nocobase/app-cli`, `@nocobase/i18n`, `@tanstack/react-query`, `@nocobase/queue`, `@nocobase/message-broker`, `@nocobase/jobs`, `@nocobase/lifecycle`, `@nocobase/concurrency`, `react`, client helper libraries, and sibling `@nocobase/app-plugin-*` plugins. Installing two copies splits `ServiceToken` identity or React Context at runtime.
- **Do not declare host-only packages**: never declare `hono-openapi` in any dependency field; always import `describeRoute`, `apiValidator`, and response helpers from `@nocobase/app-server/router`.
- **Ensure `workspace:` resolves cleanly**: `pnpm pack` and `pnpm publish` resolve `workspace:^` to the workspace package's actual version range; inspect the packed `package.json` to confirm no `workspace:` or `catalog:` protocols remain and that a stable release does not inadvertently depend on a `-beta.*` runtime.

### Tarball contents and `nocobase.ejectable` packaging rules

| Plugin type | `files` in `package.json` | `publishConfig.exports` |
| --- | --- | --- |
| Standard compiled plugin | `dist` (plus `skills` when Skills are provided); exclude `server/`, `database/`, and `CHANGELOG.md` | `types` and `import` for `./client`, `./server`, and `./cli` all point to `dist/` |
| Ejectable plugin (`nocobase.ejectable`) | Include `dist`, `client`, `server` (plus `shared` and `skills` as needed), exclude `dist/client/**/*.js` and `.map`, and **always exclude `database/` and `CHANGELOG.md`** | Each `./client*` entry keeps `types` under `dist/` and points `import` to `.ts` source; `./server*` continues pointing to compiled artifacts in `dist/` |

- Include `server/` source in the package only when `nocobase.ejectable` is declared so `nocobase plugin eject` can copy it; the runtime does not scan the `server/` directory automatically, so it does not shadow `dist/server/`.
- **`database/` source must always be excluded from the tarball**, ensuring consuming applications load compiled migrations, seeds, and `.manifest.json` exclusively from `dist/database/`. See [Source customization](source-customization.md).

## Publish to a team private npm registry

Taking the announcements plugin from [Write your first plugin](../start/first-plugin.md) as an example, the steps below publish it as `@my-company/app-plugin-announcements@0.1.0` to a team private registry (such as Verdaccio, GitHub Packages, or Nexus) and verify installation in another App.

### 1. Configure the registry and sign in

Append your organization's scoped registry URL to `.npmrc` at the root of the App maintaining the plugin (preserve existing `@nocobase` settings; if your team does not yet have a private registry, you can start a temporary local registry with [Verdaccio](https://www.verdaccio.org/docs/docker/)):

```ini
@my-company:registry=https://npm.example.com/
```

Sign in with an account that has publish permissions (in CI, inject credentials via protected secrets; never commit tokens to repository source files or `.npmrc`):

```bash
npm login --registry https://npm.example.com/
npm whoami --registry https://npm.example.com/
```

### 2. Prepare the plugin manifest and package name

Keep the `packages/app-plugin-announcements/` directory and make sure the pre-publish manifest is consistent:

| Location | Adjustment |
| --- | --- |
| Plugin `package.json` | Confirm `name` is `@my-company/app-plugin-announcements`, set the release `version`, and remove `private: true` |
| `publishConfig` | Add `"registry": "https://npm.example.com/"` inside the **existing** `publishConfig` object; never overwrite `publishConfig.exports` or `publishConfig.imports` |
| Client / Server declarations | Update `packageName`, translation namespaces, tests, and package name references in `skills/` |
| Host App files | If you renamed the package, update the root `package.json` (keeping `workspace:*`) and the `plugins.ts` import paths for each surface, then run `pnpm install` |

> When creating a new plugin intended for sharing, pass the full package name directly to `pnpm create @nocobase/plugin@beta @my-company/app-plugin-announcements ...` to avoid renaming later. If the plugin depends on other workspace packages, publish those dependencies first.

### 3. Check and inspect the tarball

Run the full check from the App root and pack the archive to inspect the actual output:

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm --filter @my-company/app-plugin-announcements pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-plugin-announcements-0.1.0.tgz
tar -xOf artifacts/my-company-app-plugin-announcements-0.1.0.tgz package/package.json
```

Verification checklist:

- Public entries such as `./client`, `./server`, and `./cli` point to files that actually exist in the archive.
- The archive contains no `database/` source (only compiled `dist/database/` and `.manifest.json`), and no application configs, secrets, or `CHANGELOG.md`.
- The packed `package.json` contains no unresolved `workspace:` or `catalog:` protocols; never commit `.tgz` archives to Git.

### 4. Publish and verify installation in another App

Preview with a dry run before publishing:

```bash
pnpm --filter @my-company/app-plugin-announcements publish --dry-run
pnpm --filter @my-company/app-plugin-announcements publish
npm view @my-company/app-plugin-announcements@0.1.0 version --registry https://npm.example.com/
```

Verify installation and runtime behavior from **the root of another target App created with `create-app`**:

1. Configure `@my-company:registry=https://npm.example.com/` in the target App's `.npmrc` and sign in with a read-only account.
2. If pnpm's release-age cooldown blocks the newly published package, add your own scope to the target App's `pnpm-workspace.yaml`:

```yaml
minimumReleaseAgeExclude:
  - '@my-company/*'
```

3. Preview, install and register, and verify both dev mode and production build:

```bash
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0
pnpm dev
# Verify the production build in another terminal
pnpm build
```

For subsequent releases, increment `version` and publish a new version instead of overwriting an already published one. Consuming Apps upgrade with `pnpm nocobase plugin update`, then rebuild and redeploy (see [CLI reference](../../reference/cli.md)).

## Related documentation

- Run plugin tests and pre-delivery verification checklists: [Testing](testing.md)
- Package metadata, `publishConfig.exports`, and `files` whitelist rules: [Plugin structure](../start/plugin-structure.md)
- Ship AI Skills inside published plugin packages: [Plugin Skills](plugin-skills.md)
- Consumer commands (`plugin register`, `plugin update`, `plugin inspect`): [CLI reference](../../reference/cli.md)
