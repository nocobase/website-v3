---
title: Releases
metaDescription: Track PR previews, test deployments, Git tag version tracks, and build artifacts on the Releases page, get production deployment guides, record live versions, and handle rollbacks.
---

The project **Releases** page brings the entire post-merge delivery pipeline into one place. Review PR previews, what is currently running in test environments, Git tag version tracks, and build artifacts—then record your live production version after deploying on your own infrastructure so everyone knows which completed tasks are live and which are still waiting to ship.

![Track PR previews, test deployments, and version delivery for a project](https://static-docs.nocobase.com/studio-en-project-releases-20261111-normal-2x.webp)

## Delivery pipeline

Open **Releases** from the sidebar and pick a project to follow delivery across four stages:

| Stage | What it shows | Primary action |
| --- | --- | --- |
| Preview | Isolated preview apps and build status for each PR | Verify changes before merging; see [PR previews](../configure/pr-previews.md) |
| Test | The commit or version currently running in each test app | Verify integrated changes after merge; see [Environments](../admin/environments.md) |
| Release | Git tag versions grouped by version track along with deployable artifacts | Generate release commands, download artifacts, or deploy to test |
| Production | The live version recorded by your team | Get deployment guides and [record the production version](#record-a-production-version) after deploying |

Studio hosts preview and test apps, while **production runs on your own servers—Studio only records the live version**. Project leads receive reminders about pending changes, and deployment failures or protected-environment approvals go to the [Inbox](../use/my-tasks.md#inbox).

## Configure version tracks

Studio detects versions automatically from Git tags and calculates which tasks each version contains. Version tracks define which tags belong to the same release line.

![Inspect versions, included tasks, and deployable build artifacts](https://static-docs.nocobase.com/studio-en-versions-20261111-normal-2x.webp)

1. Open **Project Settings › Code repositories** and edit **Version tracks**.
2. Pick a prefix suggested from your repository's existing tags, or enter a wildcard pattern ending in `*` (such as `v*` or `release-beta/*`).
3. A repository can have multiple version tracks as long as their patterns do not overlap. Enable prefix hiding for cleaner version labels (for example, displaying `release-beta/1.2.0` as `1.2.0`).

If your repository has no tags yet, push your first version tag to start tracking. Updating version track rules later automatically recalculates which tasks belong to which versions while preserving existing artifacts and deployment history.

## Create versions and link artifacts

### Create and push a version tag

1. Select your project on the **Releases** page and click **How to release**.
2. Choose the version track, target branch, and commit to release (you can pick the commit currently running in a test app or paste a full commit SHA).
3. Review the list of tasks included in this version alongside completed tasks not yet included.
4. Confirm the version number, copy the generated Git commands, and create and push the tag in your repository.

Studio detects newly pushed tags via webhooks and scheduled sync. Before cutting a release, you can run a [release test](../quality/runs.md) against the pending tasks and review its report and open issues before shipping.

### Link build artifacts and track pending releases

Each version can be linked to an application tarball or a container image:

- **Application tarball**: Built with `pnpm build --tar` for NocoBase apps—ideal for deploying to Studio's shared app host or installing on a production server with the installer.
- **Container image**: Built and pushed to a registry by your CI pipeline or Coding Agent—ideal for Docker test environments or production container platforms.

Open any version to inspect linked artifacts, download tarballs, or trigger a test deployment. The **Pending release** view lists completed tasks that have not yet reached production and shows whether each one is already deployed to a test environment.

## Production deployment guide

Select a project in **Releases** and open **Deployment guide** from the Production card. Project leads pick a version with an available artifact to generate first-time installation or upgrade commands—or copy a ready-made prompt for a local Coding Agent:

![Get production deployment instructions and record the live version](https://static-docs.nocobase.com/studio-en-production-guide-20261111-normal-2x.webp)

| Method | Target environment | What it does |
| --- | --- | --- |
| Docker | Docker and Compose | Builds an image from the artifact or pulls a registered image, then starts the app |
| Installer | Node.js 24 and PM2 | Installs or upgrades the app using `@nocobase/app-installer` |

We recommend building images and running deployments inside your own infrastructure so production configuration, databases, and secrets remain strictly under your control. Always back up your production database before upgrading, and verify login and critical business flows afterward.

To automate execution, hand the deployment guide to a local Coding Agent with access to your production server. Studio itself never deploys directly to production.

## Record a production version

After deploying and verifying your production environment, record the deployed version at the bottom of the deployment guide—or select **Record as production version** from the version's more actions menu.

Studio computes which completed tasks are contained in that Git commit and marks them as live in production. Recording simply logs the team's confirmed production version and never triggers any deployment.

## Production rollback recalculation

If you need to roll back production, follow these steps in order:

1. Restore the previous container image on your production server, or roll back to the target version using the installer.
2. If the upgrade included database migrations, restore your pre-upgrade database backup as well.
3. Once production is verified healthy, record the rolled-back version number in Studio.

Studio immediately recalculates commit ancestry against the recorded production version: changes no longer present in the live version have their production marks cleared and return to **Pending release**, while each task's **Done** status remains intact.
