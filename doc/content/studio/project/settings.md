---
title: Manage projects
metaDescription: Track project delivery progress and manage members, code repositories, default commit attribution, Agent run variables, and project deletion or recovery.
---

A project is the core unit in Studio for organizing code repositories, tasks, workflows, knowledge, and Agent runtime credentials. From a project's workspace, you can track task and release progress at a glance while maintaining separate member access, commit attribution, and environment variables per project.

<span id="project-overview"></span>

## Project overview

The **Overview** tab summarizes task counts, status distribution, and release progress. Any unfinished setup steps—such as connecting a repository or configuring checks and previews—appear under **Next steps**.

![Project overview summarizing tasks and delivery progress](https://static-docs.nocobase.com/studio-en-project-overview-20261111-normal-2x.webp)

Project leads and administrators can open **Settings › General** to update the project name, description, and **Default commit attribution** (either attributing commits solely to the member or listing the Agent as a co-author; individual attribution preferences set in a member's profile take priority over the project default). You can also update the project's status, priority, and start and end dates in its properties.

- Compare completed tasks and delivery cycle times across projects in [Delivery efficiency](../insights/efficiency.md).
- Inspect run status and logs for an individual task in [Follow progress](../use/follow-progress.md).
- Review merged changes and release status in [Releases](../release/overview.md).
- In Enterprise Edition projects, quality testing tasks also appear in the **Tasks** list; view test coverage and findings on the project's **Quality** tab (see [Quality overview](../quality/overview.md)).
- Configure the project's default development workflow, default owner, and resident skills on the **Workflows** tab (see [Workflows](workflows.md)).

## Project members

Open the project's **Members** tab to search for and add existing workspace members. New users must join the workspace first (see [Members and roles](../admin/members-and-roles.md)), or you can assign them to a project directly when sending their invitation.

![Project members and lead settings](https://static-docs.nocobase.com/studio-en-project-members-20261111-normal-2x.webp)

- **Everyone**: all workspace members can view the project.
- **Project members only**: access is restricted to project members and administrators.
- **Project lead**: selected from current project members. Before removing the current project lead, assign another member to take over.

<span id="connect-an-existing-repository"></span>

## Repository settings

Manage connected Git repositories under **Settings › Code repositories**. A project can link multiple repositories, with the first repository in the list serving as the primary repository. Unlinking a repository only disconnects it from the project and never deletes it on your Git platform. Each repository card independently configures check sources, branch rules, and preview builds—see [Checks](../configure/checks.md) and [PR Previews](../configure/pr-previews.md).

![Configure checks, branch rules, and previews on a repository card](https://static-docs.nocobase.com/studio-guide-en-repository-20261127-ef8757adea8b.webp)

**Connect an existing repository**: In **New project**, select **Existing repository** and pick a target repository accessible through your workspace Git connection:

- For an established application, choose **Do not initialize**.
- To add starter application scaffolding, choose **NocoBase application** or initialize from a prompt. The Agent preserves all existing files and opens a new branch and PR with the initialization changes for the owner to accept.
- If you do not have a repository ready yet, select **Add later**. To start from a blank application, see [Create your first project](../setup/new-project.md).

<span id="agent-run-variables"></span>

## Agent run variables

Configure environment variables and secrets for development tasks under **Settings › Agent run variables**. Variables can be scoped to the entire project or to a single repository. When variables share the same name, more specific scopes override broader ones in the order **Project → Repository → Agent**:

- Values are hidden immediately after saving, and revealing a secret logs who viewed it and when.
- When you choose **Read from runtime**, the value stays on the Runner host instead of Studio's database. Operations teams provide it directly on the Runner via `nocobase-runner env set NAME` (see [nocobase-runner CLI](../reference/runner.md#environment-variables)).
- Enable **Shared runtimes only** to ensure work carrying sensitive variables is scheduled exclusively on shared Runtimes and never on personal Runtimes.

> [!NOTE] Agent run variables vs. hosted application variables
> Database connections and third-party configuration required at runtime by preview or test applications belong in [Environments](../admin/environments.md) or the individual application's variables, not in Agent run variables.

## Delete and recover a project

Administrators can delete projects that are no longer maintained from the project's overflow menu. Deleting a project only removes the project grouping—existing tasks remain intact outside the project, and repositories on the Git platform are untouched.

To restore the collaborative view of a removed project, create a new project, reconnect the original Git repository, and move the preserved tasks back into it. Project memory stored in `.nb-studio/memory/` inside the repository becomes available again automatically once reconnected.
