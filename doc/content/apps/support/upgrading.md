---
title: "Upgrading"
description: "After customizing NocoSupport, how to merge in its new versions and upgrade the NocoBase platform, and which files and data to keep when you upgrade."
---

Once you have customized NocoSupport, your code and the official NocoSupport repository (upstream below) move forward separately. This page explains how to merge in upstream's new versions while keeping your own changes. To deploy a new build only, see [Deployment](../../core/deployment/choose-a-deployment-method.md).

**Upgrade a Docker installation**

If you installed NocoSupport with Docker and have not changed its code, see [Upgrade](docker.md#upgrade) on Deploy with Docker.

**Versions and tags**

Every NocoSupport version is tagged in the repository in the form `v1.0.0-beta.N`; you can see them on the [GitHub tags page](https://github.com/nocobase/NocoSupport/tags). We recommend merging the version of a tag rather than an arbitrary commit on the `main` branch.

**Upgrade the NocoBase platform**

Each NocoSupport version is based on a NocoBase application template version, recorded in `nocobase.defaultTemplateVersion` in `package.json`, which is separate from NocoSupport's own version number. When you merge a new upstream version, the platform is upgraded with it; this is the recommended way.

If you urgently need a fix in a newer NocoBase version and upstream has not upgraded yet, you can upgrade first yourself; see [Upgrade NocoBase Core](../../core/developing-apps/upgrade-nocobase-core.md). When handing it to a coding agent, just say "upgrade NocoBase". When you later merge upstream:

- `package.json`, `pnpm-lock.yaml` and the framework code (`client/routing/`, `client/layouts/` and so on) may conflict. For dependency versions and `defaultTemplateVersion`, take the higher of the two sides, and regenerate the lock file with `pnpm install`.
- After the upgrade, besides the usual checks, confirm that mail sending and receiving, chat channels, the Agent, SLA calculation and notifications work, and run `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts`.

**Merge a new upstream version**

1. **Back up**: back up the database and the `storage/` folder.
2. **Add the upstream repository** (once only):

   ```bash
   git remote add upstream https://github.com/nocobase/NocoSupport.git
   ```

3. **Merge on a new branch**:

   ```bash
   git fetch upstream --tags
   git switch -c upgrade-nocosupport
   git merge v1.0.0-beta.N
   ```

4. **Resolve conflicts**: for each conflicting file, work out what upstream changed and what you changed, and keep the intent of both sides; do not simply overwrite one side with the other. You can hand this step to a coding agent and tell it where your customizations made changes.
5. **Install dependencies and run migrations**:

   ```bash
   pnpm install
   pnpm nocobase db apply
   ```

6. **Check**: run `pnpm typecheck` and `pnpm test`, then start the application and confirm that sign-in, the pages and fields you customized, and the new version's features work. Ideally start it once on a copy of your production database, not only on a new database.
7. Once everything checks out, merge the branch back into your main branch and deploy as usual.

To make future merges easier:

- Keep customizations in new files where you can, and change upstream's large files as little as possible.
- Explain the reason where you change something, so you can later judge how to resolve conflicts.
- Do not change code for adjustments you can make in the interface; see [Customization](customization.md).

**What to watch for in migrations**

- **Do not change upstream's migrations**: merged migrations are history, and changing them causes checksum mismatches.
- **Give your migrations their own file names**: the timestamp in the file name should differ from upstream's, and the name should show that you added it, to avoid name clashes.
- **Checksum warnings**: upstream occasionally revises a migration that was already released. If after an upgrade the start reports a checksum mismatch, run `pnpm nocobase db repair` in a terminal.
- **Deleted or renamed fields**: when saved role grants refer to a field that no longer exists, the application cannot start, so changes like this must come with a migration that updates the grants.

- **Approvals from v1.0.0-beta.96 or earlier**: approvals now run on the NocoBase approvals plugin. The upgrade deletes the old approval records and does not convert them, so back up the database and export any you need to keep first.

**Customizations saved in the database**

The following adjustments are saved in the database. They need no merging when you upgrade and are kept as they are:

- The service catalog, tags, assignment rules and ticket push rules;
- Ticket rules, such as the reopening period;
- The name, logo and other settings in Appearance;
- Each channel's connection and settings, including acknowledgements you changed;
- Roles and permissions, and users;
- The settings on the Agent page: switches, model, working language, background and the level of each capability, plus model services;
- Skills changed in the interface.

A built-in skill you changed is no longer updated by upgrades. To use upstream's new content, compare it in **System settings › AI › Skills** with `ai/skills/<name>/SKILL.md` in the repository and merge by hand. Acknowledgement texts you have not changed are updated to the new version's text.

**Files to keep when upgrading**

When you upgrade the code, the following are not in the repository and must be kept as they are:

- **`config.yml`**: its `secrets.keys` encrypts the saved model keys, mailbox passwords and platform credentials. If the keys change, these credentials cannot be decrypted and must be entered again.
- **Environment variables**: such as `SECRETS_KEYS`, the database connection `DB_*`, and `APP_BASE_PATH` and `APP_PUBLIC_ORIGIN`.
- **The `storage/` folder**: the default SQLite database `storage/database.sqlite`, and uploaded attachments.

A built deployment package does not include the configuration, the database or uploaded files, so keep them when you deploy a new version too.
