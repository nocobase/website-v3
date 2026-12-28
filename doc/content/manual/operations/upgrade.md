---
title: Upgrading versions
metaDescription: Upgrade NocoBase or switch to Professional/Enterprise by asking your Coding Agent in the app repository, plus the four checks for humans to review before deploying.
---

To upgrade NocoBase or switch from Community to Professional or Enterprise, ask the Coding Agent in your application repository. It compares template changes, preserves your business code, updates dependencies and migrations, and runs tests on a separate Git branch. Your job is to review the plan, verify the running app, and deploy using your usual workflow.

## Upgrade with Coding Agent

Commit any local changes first so your Git working tree is clean, and make sure you have a restorable production backup.

### Upgrade to a newer NocoBase version

Run this prompt in your app root directory (replace "the latest version" with a specific version number if needed):

```prompt
Upgrade NocoBase in this application to the latest version.

Inspect the project and give me an upgrade plan first without editing files:
- Current version and target version
- Affected template files, dependencies, plugins, and any ejected pages
- Any database migrations or configuration changes I should review

Once I approve the plan, apply the upgrade on a new Git branch, keep all existing business features and themes intact, run the full test suite, and report the results. Do not deploy to production yet.
```

### Switch to Professional or Enterprise

You can upgrade an existing Community app to Professional or Enterprise (or Professional to Enterprise) while keeping all business code and data. Sign in to the commercial registry in your terminal first (never paste credentials into chat):

```bash
npm login --registry=https://pkg-v3.nocobase.com/ --scope=@nocobase
```

Then ask your Coding Agent:

```prompt
Upgrade this application to the latest Enterprise edition. Check commercial registry access, version compatibility, and required changes, and give me a plan first without editing files.
Once confirmed, apply the switch on a new Git branch, keep existing business features and data intact, and do not enable Multi-app or Multi-portal automatically.
```

## Four things to verify yourself

Let the Coding Agent handle the merge, and keep human oversight on four points:

1. **Pick the right workflow**:
   - Shipping your own business changes: build and deploy normally—see [Production deployment](deployment/overview.md).
   - Updating a single plugin: ask your Coding Agent to update that plugin—see [Plugins](../foundation/plugins.md).
   - Upgrading NocoBase itself or switching editions: follow this page.
2. **Review the upgrade plan**: Check that business features, custom themes, ejected files, and pending database migrations look right before approving edits.
3. **Verify in a test environment**: Do not rely on automated tests alone. Sign in with both admin and regular roles to check existing data, writes, file uploads/downloads, and key permissions before merging and deploying.
4. **Back up before deploying**: Rolling back code does not undo executed database migrations. Always back up your database, uploaded files, and `config.yml` (including `secrets.keys`) before updating production.

## Manual upgrade reference

If you prefer to upgrade without a Coding Agent or want to see the underlying commands, expand the summary below or read the full guide in [Develop › Template upgrades and compatibility checks](../../develop/app/build.md#template-upgrades-and-compatibility-checks).

<details>
<summary>Manual upgrade steps (click to expand)</summary>

1. **Check baseline and target versions**: Read `nocobase.templatePackage` and `nocobase.defaultTemplateVersion` in `package.json`, then check the latest version with `npm view <template-package>@latest version` (add `--@nocobase:registry=https://pkg-v3.nocobase.com/` for commercial editions).
2. **Three-way merge on a new branch**: Create a dedicated Git branch, diff the baseline and target templates, and merge upstream changes while preserving your business code, routes, menus, and `config.yml`. Avoid blindly bumping all `@nocobase/*` packages at once, and never edit already-applied migrations.
3. **Install dependencies, check ejected units, and dry-run migrations**:
   ```bash
   pnpm install && pnpm dedupe
   pnpm nocobase skills sync
   pnpm nocobase plugin eject --status
   pnpm nocobase db apply --dry-run --json
   pnpm nocobase db repair --dry-run --json
   ```
4. **Verify and update baseline**: Apply migrations in staging, run `pnpm check` until green, update `nocobase.defaultTemplateVersion` in `package.json`, and deploy with your standard production workflow.

</details>

## Related documentation

- Build and deploy new releases: [Production deployment overview](deployment/overview.md)
- Enable or update individual plugins: [Plugins](../foundation/plugins.md)
- Check `config.yml` and runtime settings: [Configuration](configuration.md)
- Complete developer upgrade walkthrough: [Develop › Template upgrades and compatibility checks](../../develop/app/build.md#template-upgrades-and-compatibility-checks)
