---
title: Configure checks and previews
description: Choose a repository check source and a PR preview build mode using GitHub as an example.
---

For a new repository, start with Agent self-checks and let the Agent build PR previews. You can choose the check source and preview builder independently. If CI already runs your checks, keep using it.

## Choose a check source

Open **Project settings › Code repositories**. Under **Checks**, keep the default Agent self-checks for a new repository.

If GitHub Actions already runs checks, edit **Checks**, select **GitHub Actions**, and save. Studio reads the results from GitHub.

![Select GitHub Actions as the repository check source](https://static-docs.nocobase.com/studio-guide-en-checks-20261127-a6340eebb255.webp)

## Choose a preview build mode

1. On the same repository card, edit **Previews**.
2. Choose **Agent build** and save. At delivery, the Agent builds the application with the project scripts and publishes the preview. Choose **No build** for a repository that does not need previews.

![Choose a build mode in the Previews drawer](https://static-docs.nocobase.com/studio-guide-en-preview-20261127-ad12d3e0f876.webp)

## Next steps

Next, [invite members](invite.md) to the project. For other repository settings, see [Configure repository checks](../configure/checks.md) and [Configure PR previews](../configure/pr-previews.md).

Initialization usually pushes directly to the default branch. Once the first development task has a PR, open **Code & previews** on that task. Check the results and commit, then [open the preview](../release/previews.md) if enabled.
