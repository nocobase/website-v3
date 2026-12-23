---
title: Upgrade
metaDescription: "Distinguish business releases, single-plugin updates, and NocoBase upgrades; merge newer templates safely with a local Agent or manual three-way diff, reconcile ejected plugin overrides and edition switches, and validate database migrations before deploying."
---

A NocoBase 3 application combines **package dependencies** with **template source files copied into your repository** (routing, layout, configuration factories, theming, and test helpers). Upgrading the NocoBase version always happens in your **application source repository**—merge the newer template on a separate branch, verify everything locally, and then deploy to production using your usual rollout flow.

## Three kinds of upgrades

People often say "upgrade the app" for three different tasks—pick the right workflow first:

| What you want to do | Where it happens | How to do it |
| --- | --- | --- |
| **Ship your own new business release** | Source repo → production server | Rebuild and update production using your existing method (see [Production deployment](deployment/overview.md)) |
| **Update a single plugin** | Source repo | Run `pnpm nocobase plugin update <name>` (see [Plugins](../foundation/plugins.md)), test, then deploy |
| **Upgrade NocoBase itself, or switch editions** | Source repo (new branch) → test → deploy | **This guide**: merge upstream template changes via three-way diff while keeping your business code |

> [!IMPORTANT]
> **Do not blindly update all `@nocobase/*` packages to latest.** Individual packages evolve on separate schedules and often require matching template changes. Updating every package blindly—or overwriting your repo with a freshly generated template—risks breaking compatibility or losing business customizations.

Check the `nocobase` block in your root `package.json`:

```json
{
  "nocobase": {
    "templateKind": "app",
    "templatePackage": "@nocobase/app-template-default",
    "defaultTemplateVersion": "3.0.0-beta.10"
  }
}
```

- `templatePackage` identifies your edition line: `@nocobase/app-template-default` (Community), `@nocobase/app-template-pro` (Professional), or `@nocobase/app-template-enterprise` (Enterprise).
- `defaultTemplateVersion` records the last template release merged into your repository (separate from your app's own `version`). **Only update this field after the merge and verification succeed.**

## Before you upgrade

1. **Start from a clean Git tree**: Commit all pending changes, note `git rev-parse HEAD`, and do all upgrade work on a dedicated branch.
2. **Review release notes and compatibility**: Confirm Node.js (24+), pnpm, database drivers, and custom plugins match the target release.
3. **Back up production state**: Keep restorable backups of your database, `config.yml` (with `secrets.keys`), uploaded files, and the previous production image or archive.
4. **Use an isolated verification environment**: Restore a copy of existing data to test migrations; never point a local dev workspace at a live production database or real outbound notifications.

## Upgrade with an Agent (recommended)

Your project includes the built-in upgrade workflow at `.agents/skills/nocobase-app-upgrade/SKILL.md` (synchronized on install; if missing, run `pnpm nocobase skills sync`). Ask your local Coding Agent to produce a plan first, review it, and let the Agent apply and verify the merge.

### Upgrading to a newer NocoBase version

Run this prompt from your application root (replace "latest available release" with a specific version if pinning):

```prompt
Upgrade this application's NocoBase version to the latest available release on its current channel.

Inspect first and give me a concrete plan without modifying any files yet:
- Current template package, baseline version, and resolved target version (if already current, say so and do not downgrade).
- Which template files, dependencies, configuration keys, plugins, and ejected plugin overrides are affected, and which decisions need my confirmation.
- How existing business features, custom themes, permissions, and historical data will be preserved, and how to recover if something fails.
- Whether any irreversible database changes or migration checksum repairs are involved.

Once I approve the plan, follow the project's built-in upgrade Skill on a new Git branch, verify against an isolated test environment, and report before/after versions, edits made, and check results. Leave production deployment for a separate step.
```

Review the plan carefully for retained business features, removed or deprecated plugins still in use, and database impact before giving the go-ahead.

### Switching to a commercial edition (Community → Pro / Enterprise)

You can transition an existing application directly from **Community → Professional / Enterprise** or **Professional → Enterprise** while preserving business code and data. Sign in to the commercial registry in your terminal beforehand (never paste tokens into chat or prompts):

```bash
npm login --registry=https://pkg-v3.nocobase.com/ --scope=@nocobase
```

Then ask your local Agent:

```prompt
Transition this Community application to the latest available Enterprise template (@nocobase/app-template-enterprise).

First verify commercial registry access, underlying template compatibility, and planned changes without editing files yet.
After I confirm, apply the transition on a dedicated branch while preserving all business features and data, bring in the Enterprise capability tooling, and do not enable Multi-app or Multi-portal automatically.
```

## Manual upgrade workflow

### Check baseline and target versions, then diff templates

Run in a single Bash session at the application root. Prefer the `latest` dist-tag by default (before the first stable release `latest` and `beta` point to the same version; following `latest` keeps upgrading smoothly into stable releases—override only when you explicitly want a prerelease or exact version):

```bash
git status --short
git rev-parse HEAD

BASE_PACKAGE=$(node -p "require('./package.json').nocobase.templatePackage")
BASE=$(node -p "require('./package.json').nocobase.defaultTemplateVersion")
# For commercial templates (app-template-pro / app-template-enterprise), also pass:
# --@nocobase:registry=https://pkg-v3.nocobase.com/
TARGET=$(npm view "$BASE_PACKAGE@latest" version --prefer-online)

printf 'Template: %s\nBase: %s\nTarget: %s\n' "$BASE_PACKAGE" "$BASE" "$TARGET"
```

Confirm `TARGET` is newer than `BASE`, cut a branch, and unpack both releases into a temporary folder for a three-way comparison (diffing your repo directly against `TARGET` mixes your business code with upstream changes):

```bash
git switch -c "chore/upgrade-nocobase-$TARGET"

WORK=$(mktemp -d)
for VERSION in "$BASE" "$TARGET"; do
  ARCHIVE=$(npm pack "$BASE_PACKAGE@$VERSION" --prefer-online --ignore-scripts --silent --pack-destination "$WORK")
  mkdir -p "$WORK/$VERSION"
  tar -xzf "$WORK/$ARCHIVE" -C "$WORK/$VERSION" --strip-components=1
done

# Inspect what changed upstream between BASE and TARGET
diff -rq "$WORK/$BASE" "$WORK/$TARGET"
```

### Merge source files, dependencies, and ejected plugins

For each changed file, compare `BASE → TARGET` (upstream changes) alongside `BASE → PROJECT` (your customizations):

| Area | How to merge |
| --- | --- |
| **Framework files** | Copy target files you never customized; manually merge files edited on both sides to preserve routes, menus, and permissions |
| **`package.json`** | Align dependency ranges and scripts with the target template while keeping your app name, business `version`, and custom dependencies—never overwrite the whole file |
| **Plugin registrations** | Check `client/plugins.ts`, `server/plugins.ts`, and `cli/plugins.ts` together; remove retired NocoBase packages with `pnpm nocobase package remove <name>` once unused |
| **Config & themes** | Merge `config.example.yml` and theme plumbing updates while preserving real `config.yml`, secrets, and custom themes |
| **Migrations & seeds** | **Never edit already-executed migration files or paths**; handle data adjustments through new migrations |
| **Ejected plugin overrides** | After installing dependencies, run `pnpm nocobase plugin eject --status`, merge upstream changes into any modified copies, then mark with `pnpm nocobase plugin eject <plugin> <unit> --merged` and verify with `--check` |

### Sync Skills and preview database migrations

After merging source and dependencies, install packages and refresh Skills:

```bash
pnpm install
pnpm dedupe
pnpm nocobase skills sync
```

*(Use `pnpm why <package>` to resolve dependency conflicts rather than deleting `pnpm-lock.yaml`.)*

Before starting the upgraded app against an **isolated verification database**, run two read-only checks (pass `--connection <name>` for additional connections):

```bash
pnpm nocobase db apply --dry-run --json
pnpm nocobase db repair --dry-run --json
```

- `db apply --dry-run` lists pending migrations and seeds.
- `db repair --dry-run` checks whether executed migration checksums changed—verify every item against release notes rather than blindly running repair without `--dry-run`.

Once verified and backed up, apply migrations in your test environment:

```bash
pnpm nocobase db apply --json
```

## Verification, deployment, and rollback notes

1. **Run full project checks**: Only after all checks pass should you update `nocobase.defaultTemplateVersion` in `package.json` (plus `upstreamTemplateVersion` / `upstreamTemplateCommit` for commercial editions):

```bash
pnpm check
# Runs package checks, OpenAPI check, lint, format:check, typecheck, test, and build
```

2. **Verify real workflows**: Start `pnpm dev` and test admin and regular user sign-in, existing records, file uploads/downloads, key plugin workflows, and persistence across restarts.
3. **Roll out to production**: Commit your upgrade branch and lockfile, merge to your release branch, rebuild, and deploy using your existing method:
   - [Deploy with Docker (Manual release update)](deployment/docker.md#manual-release-update)
   - [Deploy with PM2 (Manual release update)](deployment/pm2.md#manual-release-update)
4. **Rollback boundaries**:
   - Rolling back code does not undo executed database migrations; if the previous version cannot read the updated schema, stop the service and restore the pre-upgrade database, files, config, and old build together.
   - When deploying with `app-installer` and a release requires checksum repair, **never run `db repair` manually ahead of time**—pass the `--repair-checksums <token>` returned by `app-installer upgrade` so its pre-upgrade backup captures the untouched database first.

## Related documentation

- Packaging and deploying new releases to production: [Production deployment](deployment/overview.md)
- Enabling, repairing, or updating individual plugins: [Plugins](../foundation/plugins.md)
- Checking `config.yml` before and after upgrades: [Application configuration](configuration.md)
- Developer reference for template and package upgrades: [Develop › Upgrade NocoBase](../../core/developing-apps/upgrade-nocobase-core.md)
