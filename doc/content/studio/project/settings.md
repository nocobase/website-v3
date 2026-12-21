---
title: Manage projects
description: Track project progress and manage members, repositories, and Agent variables.
---

<span id="project-overview"></span>

## Check project progress

Open a project's **Overview** to see task counts, status distribution, and release progress. Unfinished setup appears under the next steps, such as adding a repository or configuring checks and previews.

![Project overview with task and delivery progress](https://static-docs.nocobase.com/studio-en-project-overview-20261111-normal-2x.webp)

Compare projects in [Delivery efficiency](../insights/efficiency.md). [Follow progress](../use/follow-progress.md) on individual issues or check pending changes in the [release overview](../release/overview.md).

Testing and follow-up tasks use the same project task list. For test coverage and findings, open [Quality](../quality/overview.md).

## Members and visibility

Project leads and administrators can change project settings. Open **Members** to manage access and **Settings** to configure development work.

Search for existing members and add them to the project. New members must [join Studio](../setup/invite.md); an invitation can also assign them to a project.

- **Everyone**: all workspace members can view the project.
- **Project members only**: access is limited to project members and administrators.
- **Project lead**: choose a project member. Assign a new lead before removing the current one.

Change status, priority, and dates in the project properties.

![Project members and lead](https://static-docs.nocobase.com/studio-en-project-members-20261111-normal-2x.webp)

## Configure the project

| Section | Settings |
| --- | --- |
| General | Name, description, and default commit attribution |
| Code repositories | Repositories, checks, branch rules, and previews |
| Agent run variables | Environment variables and secrets for development tasks |

![Configure checks, branch rules, and previews on each repository](https://static-docs.nocobase.com/studio-guide-en-repository-20261127-ef8757adea8b.webp)

The first repository is the primary repository. Removing a link does not delete the repository on the Git platform. See [Configure repository checks](../configure/checks.md), [Configure PR previews](../configure/pr-previews.md), and [Skills](skills.md) for their configuration.

### Default owner

On the project’s **Workflow** tab, project managers can select **Change** at the owner’s start step. Choose the task creator, project lead, or a specific member, then select **Save**. Members can still assign a different owner when creating a task. See [Workflows](../use/multi-role-workflow.md#requester).

![Set the default owner for new tasks on the workflow canvas](https://static-docs.nocobase.com/studio-guide-en-owner-20261127-fc6c92c9ec8e.webp)

### Connect an existing repository

In **New project**, choose **Existing repository** and select a repository available through the Git connection. For an existing application, usually choose no initialization.

To add application scaffolding, choose **NocoBase application** or prompt-based initialization. The Agent preserves existing files and submits changes through a branch and PR for the owner to accept. You can also add a repository later. To start with an empty application, see [Create your first project](../setup/new-project.md).

### Commit attribution

Use the member's identity alone or include the Agent as a co-author. A member's personal preference takes priority over the project default.

### Agent run variables

Set variables for the whole project or a single repository. For the same name, repository values override project values; Agent values override both.

- Values are hidden after saving. Revealing a secret records who viewed it and when.
- For values supplied by a runtime, use `nocobase-runner env set NAME` on that runtime.
- Restrict a variable to shared runtimes when work using it must not run on personal runtimes.

Configure preview and test application variables in [Hosted environments](../admin/environments.md) or the application settings.

## Delete a project

Administrators can delete a project from its additional actions. Tasks remain but leave the project. Git repositories are unaffected.
