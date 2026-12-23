---
title: Upgrading
description: After customising NocoITAM, how to merge in a new version and upgrade the NocoBase foundation, and which files and data to keep when you upgrade.
---

Once you customise NocoITAM, your code and the official NocoITAM repository (upstream, below) move forward separately. This page explains how to merge a new upstream version while keeping your own changes. To deploy a new build only, see [Deployment](../../core/deployment/choose-a-deployment-method.md).

**Versions and tags**

Every NocoITAM version is tagged in the repository as `v1.0.0-beta.N`; see the [tags page on GitHub](https://github.com/nocobase/NocoITAM/tags). Merge the version of a tag rather than an arbitrary commit on the `main` branch.

**Upgrade a Docker installation**

If you installed NocoITAM with Docker and have not changed its code, see [Upgrade](docker.md#upgrade) on Deploy with Docker.

**Upgrade the NocoBase foundation**

Each NocoITAM version is built on a NocoBase application template version, recorded in `nocobase.defaultTemplateVersion` in `package.json`. It is separate from NocoITAM's own version number. Merging a new upstream version upgrades the foundation along with it, and that is the recommended way.

If you urgently need a fix from a newer NocoBase and upstream has not upgraded yet, you can upgrade first yourself; see [Upgrade NocoBase Core](../../core/developing-apps/upgrade-nocobase-core.md). When handing it to a coding agent, just say "upgrade NocoBase". When you later merge upstream:

- `package.json`, `pnpm-lock.yaml` and the framework code (`client/routing/`, `client/layouts/` and so on) may conflict. Take the higher of the two sides for dependency versions and `defaultTemplateVersion`, and regenerate the lockfile with `pnpm install`.
- After upgrading, besides the usual checks, confirm that Asset Steward, MDM sync, approvals and notifications work, and run `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts`.

**Merge a new upstream version**

1. **Back up**: back up the database and the `storage/` directory.
2. **Add the upstream repository** (once only):

   ```bash
   git remote add upstream https://github.com/nocobase/NocoITAM.git
   ```

3. **Merge on a new branch**:

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocoitam
   git merge v1.0.0-beta.N
   ```

4. **Resolve conflicts**: for each conflicting file, work out what upstream changed and what you changed, and keep the intent of both; do not simply overwrite one side with the other. You can hand this step to a coding agent, telling it where your customisations made changes.
5. **Install dependencies and run migrations**:

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Check**: run `pnpm typecheck` and `pnpm test`, then start the application and confirm that sign-in, the pages and fields you customised, and the new version's features all work. Ideally, start it once on a copy of your production database, not only on a new one.
7. Once everything is right, merge the branch back into your main branch and deploy as usual.

To make later merges smoother:

- Keep customisations in new files where you can, and change upstream's large files as little as possible.
- Note the reason wherever you make a change, so you can later tell how to resolve a conflict.
- Do not change code for adjustments the interface can make; see [Customization](customization.md).

**What to watch for with migrations**

- **Do not change upstream's migrations**: a merged migration is history, and changing it causes a checksum mismatch.
- **Give your migrations their own file names**: the timestamp in the file name must differ from upstream's, and the name should show that you added it, to avoid name clashes.
- **Checksum warnings**: upstream occasionally revises a migration that has already been released. If a checksum mismatch is reported on start after upgrading, run `pnpm nocobase db repair` in a terminal.
- **Flows are frozen by version**: if you added a flow version for devices, purchase orders, repairs, audits or disposals and upstream added one too, compare the two definitions by hand when merging.
- **New versions of approval flows are turned on by hand**: when upstream has updated a flow in `approvals/`, an administrator turns on the new version in **System settings › Approvals** after the upgrade.
- **Deleted or renamed fields**: the application cannot start when a saved role grant refers to a field that does not exist, so such changes must come with a migration that updates the grants.

**Customisations saved in the database**

These adjustments are saved in the database. They need no merging when you upgrade and are kept as they are:

- Business settings: the general settings, the range of approvers, the reminder thresholds, the numbering rules, and the MDM connections and review rules;
- Each person's table settings, and the default table settings for everyone;
- Roles and permissions, and users;
- Business guidance, the agents' switches, models, skills and instructions set on the Agents page, and model services;
- Reference data such as the categories' extended fields and the onboarding kits;
- Skills changed in the interface.

A built-in skill you have changed is no longer updated by upgrades. To use upstream's new content, compare it in **System settings › AI › Skills** with `ai/skills/<name>/SKILL.md` in the repository and merge by hand.

**Files to keep when you upgrade**

These are not in the repository; keep them as they are when you upgrade the code:

- **`config.yml`**: its `secrets.keys` encrypts the saved model keys and MDM client secrets. If the keys change, these credentials cannot be decrypted and must be entered again.
- **Environment variables**: such as `SECRETS_KEYS`, the database connection `DB_*`, and `APP_BASE_PATH` and `APP_PUBLIC_ORIGIN`.
- **The `storage/` directory**: the default SQLite database `storage/itam.sqlite`, and uploaded attachments and model pictures.

A built deployment package does not include the configuration, database or uploaded files, so keep them when you deploy a new version as well.
