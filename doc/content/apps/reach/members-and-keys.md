---
title: Members, roles and API keys
description: Invite members to projects, decide what each can do with roles, create custom roles, and manage personal and organization API keys.
---

Members get their permissions from roles, which decide which projects they can see and what they can do. The chat agent and API keys follow the same permissions.

## Invite members

Under **Settings › Members & roles**, click **Invite member**, enter up to 50 email addresses at a time, separated by line breaks, commas or spaces, and choose the projects they join. An invitation link works for 7 days. If email isn't set up, copy the link and send it yourself.

![The members page, listing members with their roles and projects](https://static-docs.nocobase.com/v3/apps/reach/en/members.webp)

Those who accept join with the **Member** role. You can then change their roles and projects, reset their password or remove them. Invitations not accepted yet are in the **Pending invitations** tab.

## Roles and what they can do

There are three built-in roles:

| Role | Projects | What it can do |
| --- | --- | --- |
| **System administrator** | All | Everything, including system settings |
| **Business administrator** | All | All of NocoReach's business features and their administration |
| **Member** | Those they belong to | View data, run research and analysis, create and work on tasks, and use and configure data sources |

A person can have several roles, and their permissions add up.

## Custom roles

In the **Roles** tab, create a role, choose which projects it covers, and tick what it can do:

- **Project work**: view data, run research and analysis, create and work on tasks, and edit project settings;
- **Data sources**: whether each data source can be used and whether it can be configured, set separately;
- **Administration**: create projects, and manage members and roles, organization API keys, skills, the AI team, the network and more.

![The form for a new role, with its project scope and abilities](https://static-docs.nocobase.com/v3/apps/reach/en/role-form.webp)

For example, give an outside consultant a role that can only view data, or give a content editor one that can work on tasks but not change data sources. A role that members still have can't be deleted.

## Personal and organization keys

Other systems and coding agents reach NocoReach with an API key, sent in the `x-api-key` request header. Create one under **Settings › API keys**:

- **Personal keys**: stand for you, with no more permissions than your roles;
- **Organization keys**: stand for the team and suit automation. They keep working after their creator leaves, and are managed by administrators with that permission.

![The form for a new API key, with its project scope, permission and expiry](https://static-docs.nocobase.com/v3/apps/reach/en/api-key.webp)

When you create a key, choose its project scope, its permission (read, read and write, or business administration) and how long it lasts: 1–365 days, 90 by default. The key is shown only once, so save it right away. When you rotate a key, the old one stops working immediately.
