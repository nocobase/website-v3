---
title: PR previews
description: Open the preview for the task’s commit to verify changes before merging.
---

## Open a task’s preview

1. Open **Code & previews** on the task and find the PR you want to verify.
2. Check the commit shown for the preview. If the PR has newer changes, wait for the new build to be published.
3. Open the preview app. If sign-in is required, anyone who can edit the task can select **Account** on the PR row at the top of the task to copy the initial administrator credentials.

![Open the preview or check the initial account on the issue](https://static-docs.nocobase.com/studio-en-preview-20261218-4281944573.webp)

Try the acceptance scenarios from the delivery report in the app, then return to [task acceptance](../use/accept.md) to accept the delivery or request changes.

If the repository uses **Agent build** and the issue requires a preview, the Agent builds with the plugins and sample data used locally, then signs in to verify the result. Each linked open PR needs a preview of its latest commit before the Agent can submit the issue for review.

If deployment fails, check **Code & previews**. Supply any missing variables and retry. If you changed build modes, upload a new archive using the current mode.

With **Agent build**, you can also give the task ID to an agent in a private conversation to publish a preview or retry a failed deployment. For permissions and commands, see [Inspect and retry a PR preview](../reference/cli.md#inspect-and-retry-a-pr-preview).

An idle preview wakes on the next visit. Studio removes the preview app when the PR is merged or closed. See [Hosted environments](../admin/environments.md#manage-preview-applications).

## Skip a preview

Members with edit access can turn on **No preview environment** in the task properties. Existing previews remain available.

- **Agent build**. When the Lead Agent submits the task for acceptance, Studio no longer requires a preview of the latest commit for each open PR.
- **CI build**. The generated workflow skips the preview on its next run. A running pipeline continues unchanged. If any linked task has this setting on, CI skips the preview for that PR.

See [Configure PR previews for a repository](../configure/pr-previews.md) to change the repository default.
