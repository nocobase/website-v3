---
title: Workspace settings
metaDescription: Configure default task key prefixes, the default role for new members, and shared workspace labels across all projects in Studio.
---

Under **Settings › Workspace**, administrators and owners manage workspace-wide defaults, including the default task key prefix, the role assigned to newly invited members, and shared task labels used across projects. For member accounts and permission policies, see [Members and roles](members-and-roles.md).

## General settings

Open **Settings › Workspace › General** to configure global defaults for your team:

![Configure the default task key prefix and new member role under Settings › Workspace › General](https://static-docs.nocobase.com/v3/studio/workspace-general-en-20261225.webp)

| Setting | Description |
| --- | --- |
| Task key prefix | The default prefix applied to newly created projects (for example, `NB` generates `NB-1`, `NB-2`, and so on). Individual projects can override this prefix in [Project settings](../project/settings.md). Changing the global prefix does not rename existing tasks |
| Default role for new members | The role automatically assigned when an invited member accepts an invitation and joins the workspace for the first time (defaults to **Member**). This role is applied once on join and can be changed or revoked later in [Members and roles](members-and-roles.md) |

> [!NOTE] Deleting a role set as the default
> If a custom role is currently selected as the **Default role for new members**, switch to a different default role on this page before deleting it from the roles list.

## Global labels

Open **Settings › Workspace › Labels** to create and maintain shared labels available across every project for categorizing tasks, filtering views, and tracking delivery metrics.

![Create and manage shared labels under Settings › Workspace › Labels](https://static-docs.nocobase.com/v3/studio/workspace-labels-en-20261225.webp)

- **Organize by clear dimensions**: Define a concise set of labels by business line, module, urgency, or change type with distinct colors so teammates can filter quickly in [My tasks](../use/my-tasks.md) and **Development › Tasks**.
- **Automatic sync on edits**: Renaming a label or changing its color immediately updates all tasks carrying that label. Deleting a label removes only the label itself without deleting any tasks.
- **Manage from the CLI**: Members signed in to `nb-studio` with the required permissions can also query and manage workspace labels via `nb-studio label`. See the [nb-studio CLI reference](../reference/cli.md).
