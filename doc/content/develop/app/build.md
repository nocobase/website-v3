---
title: Build
metaDescription: "Understand NocoBase 3's pnpm build pipeline, self-contained dist layout, dist check dependency verification, cross-platform dist retarget, --tar archives, Dockerfile source vs. prebuilt modes, build hooks, and template upgrades."
---

This guide covers the developer side of NocoBase 3 production builds: the `pnpm build` pipeline, the self-contained `dist/` artifact contract, cross-platform native module retargeting, container image builds, and template upgrades. For server provisioning and operations runbooks, see [Deployment overview](../../manual/operations/deployment/overview.md) and [Upgrade guide](../../manual/operations/upgrade.md).

## Build pipeline and artifact layout

Running `pnpm build` at the application root (`scripts/build.mjs` invoking `@nocobase/app-cli` `build`) compiles client assets, server code, CLI commands, database metadata, and production dependencies into a self-contained `dist/` directory decoupled from the source tree.

### Full pnpm build stages and pre-build checks

A complete build runs through eight ordered stages:

1. **Database driver check (`assertDatabaseDrivers`)**: Verifies that drivers required by configured dialects are installed in production dependencies before compiling.
2. **Workspace package builds**: Builds internal packages under `./packages/**`. Set `NOCOBASE_SKIP_WORKSPACE_DEPENDENCY_BUILD=1` when CI already built them.
3. **Client and tooling type compilation**: Runs `tsc` for client and helper tooling targets.
4. **Vite client bundle**: Loads `.env` and `.env.local` with `process.env` taking precedence (**ignores** `.env.production`), sets `base: env.CDN_BASE_URL?.trim() || './'`, and emits relocatable client assets alongside `dist/client/runtime-modules/manifest.json` and `shared/*`.
5. **Server and CLI compilation**: Compiles with `tsconfig.server.json` and rewrites aliases via `tsc-alias`; emits the production CLI entry `dist/cli/index.js` and `dist/cli/plugins.json`.
6. **Database metadata and manifests**: Copies `database/<conn>/metadata/*.json` and database manifests into `dist/database/`, and generates `dist/variables.json` and `dist/config-manifest.json`.
7. **Production manifest and dependency install**: Generates `dist/package.json` solely from root `dependencies`, emits `dist/pnpm-workspace.yaml` (`nodeLinker: hoisted`, `autoInstallPeers: false`, mirroring `allowBuilds`, `overrides`, and `patches/`) and a sanitized `dist/.npmrc` (`registry=` only, stripping auth tokens), installs production packages, materializes symlinks, and strips `.bin`.
8. **Native module retargeting, pruning, and verification**: Retargets native `.node` addons (recording `nocobase.buildTarget`), prunes `.d.ts`, third-party `.map`, and `.md` files, and runs `verify-server-deps`.

### dist directory layout and relocatable client assets

```text
dist/
├── client/
│   ├── index.html                  # Relative asset URLs, relocatable to any APP_BASE_PATH
│   ├── assets/                     # Vite output bundles
│   └── runtime-modules/            # manifest.json and shared modules for runtime extensions
├── server/
│   ├── standalone.js               # Standalone process entry point
│   └── embedded.js                 # App Host embedded entry point
├── cli/
│   ├── index.js                    # Production runtime CLI (dev topics excluded)
│   └── plugins.json                # Bundled plugin runtime CLI manifest
├── database/                       # Compiled migrations, seeds, and metadata/*.json
├── runners/                        # Optional: universal CLI bundle built by afterServerBuild
├── vendor/                         # Compiled internal workspace packages referenced via file:
├── node_modules/                   # Hoisted production dependencies with materialized symlinks
├── package.json                    # Declares exports (. / ./embedded / ./standalone) and nocobase metadata
├── pnpm-workspace.yaml             # Isolated install settings, allowBuilds, overrides, and patches
├── .npmrc                          # Sanitized registry-only config
├── variables.json                  # Environment variables read by the application
└── config-manifest.json            # Declared application config schema metadata
```

`dist/package.json` declares `main: './server/embedded.js'`, `exports` (`.`, `./embedded`, `./standalone`), and build metadata (`nocobase.relocatable: true`, `nocobase.buildTarget`, `builtAt`, `developmentPlugins`, `pluginSources`). Because client assets build with `./` relative paths by default, the same `dist/` artifact can be mounted at `/`, `/main`, or any subpath without rebuilding; runtime HTML injection rewrites URLs on the fly (see [Deployment](deployment.md)).

## Dependency verification, native modules, and packaging

### Server dependency checks and pnpm nocobase dist check

Client code is bundled into `dist/client/` by Vite, whereas `dist/server/`, `dist/database/`, and `dist/cli/` keep bare ESM imports resolved against `dist/package.json` (generated from root `dependencies`):

- Runtime value imports used by `server/`, `database/`, or `cli/` must be declared in root `dependencies`.
- Client-only libraries, test tooling, and build tools belong in `devDependencies`.
- Internal packages under `./packages/**` must define a non-empty `check` script verified by `pnpm check:packages`.

`pnpm build` runs `verify-server-deps` automatically; to re-verify an existing `dist/` without rebuilding, run:

```bash
pnpm nocobase dist check
```

### Cross-platform native module retargeting and dist retarget

When build host and deployment host differ in OS, CPU architecture, or Node major version (such as building on macOS ARM64 and deploying to Linux x64), native `.node` addons must match the target ABI.

You can retarget an already built `dist/` without recompiling client or TypeScript code:

```bash
pnpm nocobase dist retarget --target linux-x64 --node-version 24
```

Supported `--node-version` majors are `20`, `22`, `24` (default), and `26`. **Passing `--node-version current` throws an error** — use `--target current` to match the local host architecture and Node ABI. Retargeting updates `nocobase.buildTarget` in `dist/package.json`.

### Bundle pruning, --tar archives, and cli build

- **Artifact pruning**: Build automatically removes `.bin`, `.d.ts` declarations, third-party `.map` files, and `.md` docs inside `dist/node_modules/`.
- **Deployment tarball (`--tar`)**: `pnpm nocobase build --tar` archives `dist/`, `config.example.yml`, and optional `Dockerfile` plus `Dockerfile.dockerignore` (not `.dockerignore`) into `storage/exports/dist.tar.gz`, stripping `.bin`, `dist/.env*`, `dist/config.yml`, `dist/config.yaml`, and `dist/storage`.
- **Standalone CLI & runner bundles (`cli build`)**: `@nocobase/app-plugin-agents/cli` builds the universal CLI into `dist/runners/` during `afterServerBuild` (skip with `NOCOBASE_SKIP_CLI_BUILD=1`); for multi-platform standalone archives, run `pnpm nocobase cli build --targets ...` (see [Application CLI](cli/app-cli.md)).

## Container images and plugin build hooks

### Dockerfile source vs. prebuilt modes

The template `Dockerfile` supports two modes via `ARG DIST`:

| Mode | Build arg | Behavior and use case |
| --- | --- | --- |
| **Source build (default)** | `--build-arg DIST=source` | Compiles natively on `$BUILDPLATFORM` and retargets native modules for `$TARGETARCH`, avoiding slow QEMU emulation |
| **Prebuilt copy** | `--build-arg DIST=prebuilt` | Copies a host-built `dist/` directly, enforcing that `nocobase.buildTarget` matches `linux/<arch> glibc Node <major>` and `nocobase.relocatable === true` |

Running `pnpm build` and `pnpm nocobase dist retarget` in CI before building with `DIST=prebuilt` avoids reinstalling dev dependencies inside Docker.

### CDN_BASE_URL, runtime-modules, and build hooks

- **`CDN_BASE_URL`**: Set `CDN_BASE_URL=https://cdn.example.com/my-app/` at build time to serve static bundles from a CDN; leave unset to keep `./` relocatable paths.
- **`runtime-modules`**: Client builds emit `dist/client/runtime-modules/manifest.json` and shared modules so runtime extensions share a single React and framework runtime instance.
- **Plugin build hooks**: Plugins registered in `cli/plugins.ts` can hook into `beforeBuild`, `afterClientBuild`, `afterServerBuild`, and `afterBuild`. See [CLI extensions](../plugins/extensions/cli.md) and [Build, register, and publish](../plugins/delivery/build-and-publish.md).

## Template upgrades and compatibility checks

Upgrading the application template while preserving business code, migrations, themes, and permissions relies on template version metadata for a clean three-way merge, followed by eject and migration dry-run checks. For operator upgrade procedures, see [Upgrade guide](../../manual/operations/upgrade.md).

### Version metadata and three-way merge flow

Root `package.json` records `nocobase.edition`, `templatePackage`, `upstreamTemplateVersion`, and `upstreamTemplateCommit` (plus `presets` on Enterprise). When fetching commercial (Pro or Enterprise) template packages manually, always pass the commercial registry flag to both `npm view` and `npm pack --json`:

```bash
# List available versions (omit --@nocobase:registry for Community)
npm view @nocobase/app-template-pro versions --json \
  --@nocobase:registry=https://pkg-v3.nocobase.com/

# Download base and target tarballs for three-way merge (use --json for exact tarball filename)
npm pack @nocobase/app-template-pro@<target-version> --json \
  --@nocobase:registry=https://pkg-v3.nocobase.com/
```

After merging structural template changes (`Dockerfile`, `vitest.config.ts`, `pnpm-workspace.yaml`, `scripts/`, `client/config/`, etc.), update `nocobase.edition`, `templatePackage` (when switching editions), `upstreamTemplateVersion`, and `upstreamTemplateCommit` — plus copy updated `nocobase.presets` on Enterprise — then run `pnpm install`.

### Ejected unit checks and database dry runs

After installing upgraded dependencies, verify compatibility and run the full quality gate before shipping:

```bash
pnpm nocobase plugin eject --status          # Inspect ejected pages and API routes
pnpm nocobase plugin eject --check           # Detect drift against upgraded plugins
pnpm nocobase db apply --dry-run             # Preview pending database migrations
pnpm nocobase db repair --dry-run            # Preview schema repair actions
pnpm check                                   # Run full static, test, and build gate
```

See [Source customization](../plugins/delivery/source-customization.md) for maintaining ejected units.

## Related documentation

- Runtime deployment contract, environment variables, and multi-instance scaling: [Deployment](deployment.md)
- Run unit, integration, contract, and E2E gates before building releases: [Testing](testing.md)
- Inspect and reconcile ejected plugin units across template upgrades: [Source customization](../plugins/delivery/source-customization.md)
- Operator guide for upgrading NocoBase versions and switching editions: [Manual › Upgrading versions](../../manual/operations/upgrade.md)
