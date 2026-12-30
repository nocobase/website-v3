---
title: Upgrading and merging upstream
description: After customizing NocoReach, merge its new versions, resolve conflicts, and know which files and data to keep when you upgrade.
---

Once you customize NocoReach, your code and the official NocoReach repository (upstream, below) move forward separately. Follow these steps to merge a new upstream version while keeping your own changes.

For a system installed with Docker whose code you haven't changed, see [Upgrade](docker.md#upgrade) in Deploy with Docker.

## Versions and tags

Every NocoReach version is tagged in the repository as `v1.0.0-beta.N`; see the [tags page on GitHub](https://github.com/nocobase/NocoReach/tags). `CHANGELOG.md` lists what changed in each. Merge the version of a tag rather than an arbitrary commit on the `main` branch.

Each version is built on a NocoBase application template version, recorded in `nocobase.defaultTemplateVersion` in `package.json`. Merging a new upstream version upgrades NocoBase along with it. To upgrade NocoBase on its own, see [Upgrading versions](../../manual/operations/upgrade.md).

## Merge a new version

1. **Back up** the database, `config.yml` and the `storage/` directory.
2. **Add the upstream repository** (once only):

   ```bash
   git remote add upstream https://github.com/nocobase/NocoReach.git
   ```

3. **Merge on a new branch**:

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocoreach
   git merge v1.0.0-beta.N
   ```

4. **Resolve conflicts**; see below.
5. **Install dependencies and run migrations**:

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Check**: run `pnpm typecheck` and `pnpm test`, then start the application and confirm that sign-in, data sync, the daily analysis, task execution and the features you customized all work.
7. Once everything is right, merge back into your main branch and [deploy](../../manual/operations/deployment/overview.md) as usual.

Keep these when you upgrade, as they are not in the repository:

- **`config.yml`** and environment variables: `secrets.keys` encrypts model keys, the Google authorization and each data source's credentials, and once it changes they can't be read;
- **The `storage/` directory**: the default SQLite database and uploaded files.

Rules, playbooks, skills, roles and project knowledge changed in the interface are stored in the database and are kept when you upgrade.

## Resolve conflicts

For each conflicting file, first work out what upstream changed and what you changed, then keep the intent of both sides; do not simply overwrite one side with the other. You can hand this step to a coding agent, telling it what you customized.

- **Dependencies**: take the higher of the two versions in `package.json`, and regenerate the lockfile with `pnpm install`.
- **Migrations**: don't edit upstream's. Give your own different timestamps and names that show they are yours. If a checksum mismatch is reported after an upgrade, first run `pnpm nocobase db repair --dry-run` to see what it would change.
- **Translations**: when both sides added text, keep the entries of both.

Write customizations in new files where you can, change upstream's large files as little as possible, and note the reason where you make a change. Later merges will be easier.
