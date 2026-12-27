---
title: Members and roles
metaDescription: Invite and manage Studio members, review built-in role permission matrices, configure custom roles, and understand Agent permission boundaries.
---

Studio's role-based access control model lets teams manage onboarding, account status, and operational boundaries consistently—controlling exactly what each member and Agent can access across projects, tasks, runtimes, the knowledge base, and system settings. Member and role management lives under **Settings › Members & permissions**. For workspace defaults such as task key prefixes, the default new-member role, and shared labels, see [Workspace settings](workspace.md).

![View member accounts, roles, and status](https://static-docs.nocobase.com/studio-en-members-20261111-normal-2x.webp)

## Invite members

Administrators and owners can invite new members from **Settings › Members & permissions › Members**. To send invitation emails automatically, configure your public origin and mail provider in `config.yml` first; see [Notifications](notifications.md#invitation-email).

1. Open **Settings › Members & permissions › Members** and click **Invite members**.
2. Enter one or more email addresses separated by newlines, commas, or spaces (up to 50 addresses per batch).
3. Select the projects to add the invitees to as project members, then click **Send invitations**.

![Enter member emails and choose projects to join](https://static-docs.nocobase.com/studio-en-invite-20261111-normal-2x.webp)

If no mailer is configured or email delivery fails, Studio displays **Email not sent**. Click **Copy invitation link** to share the link directly. Invitation links remain valid for 7 days. Once an invitee opens the link and sets their name and password, they join automatically with the default role configured in [Workspace settings](workspace.md).

<span id="personal-settings"></span>

## Accept an invitation and personal settings

When a member receives an invitation link, they confirm the invited email, enter their name, and set a password (at least 8 characters) to sign in. If that email already has an account, sign in to the existing account first before opening the invitation link.

After signing in, click your avatar in the top-right corner and open **Account settings** to configure seven personal sections:

| Section | What you can configure |
| --- | --- |
| Profile | Update display name and username. Contact a workspace owner to change your bound email address |
| Account & security | Change your sign-in password. Saving automatically signs out all other active device sessions |
| Preferences | Switch UI language, color theme, and display density; synced across sessions |
| Notifications | Toggle sound alerts, desktop notifications, and device push notifications (push requires HTTPS; on iPhone, add Studio to the Home Screen from Safari first—see [Notifications](notifications.md)) |
| Agent | Set **Runner preference** (**Auto**, **Prefer shared runtimes**, or **Prefer personal runtimes**) and **Commit attribution** (follows project settings by default; optionally mark the Agent as a co-author) |
| API keys | Create [personal keys](api-keys.md) to call Studio APIs under your own identity |
| Git | Connect a personal Git account (via OAuth, device code, or personal access token, depending on settings in [Git platform integrations](../configure/git.md)) so branch pushes, PRs, and merges are attributed to your personal account |

![Configure interface language and display preferences](https://static-docs.nocobase.com/studio-en-preferences-20261111-normal-2x.webp)

![Personal Git settings and connection requirements](https://static-docs.nocobase.com/studio-en-personal-git-20261111-normal-2x.webp)

Personal Git authorization is optional. For repositories connected in Studio, Agents in tasks and **My Sessions** resolve credentials in the order **personal Git authorization → team/organization connection** and do not fall back to the runner host's local login (see [Git credential order](../configure/git.md#git-credential-order)). Once onboarded, members can start collaborating directly in [My sessions](../join/runner-agent.md) or [Raise a request](../use/raise-a-request.md).

## Account management

The member list supports searching by name, username, or email, as well as filtering between active and disabled accounts.

| Account action | Allowed roles by default |
| --- | --- |
| View member list and roles | Member, Admin, Owner, System Admin |
| Invite members, assign roles, define roles | Admin, Owner, System Admin |
| Edit other accounts' profiles, disable/enable accounts, reset others' passwords | Owner, System Admin |
| Grant or revoke the Owner role | Owner, System Admin |

- **Disable and enable**: Disabling an account immediately blocks sign-in, terminates active sessions, and invalidates the member's personal [API keys](api-keys.md), while preserving all historical tasks, comments, and commits. Re-enable the account anytime to restore access.
- **Change and reset passwords**: Members change their own password under **Account settings › Account & security**. Owners and System Admins can reset another member's password from the member list.
- **High-privilege account protection**: Studio prevents removing the last Owner. Only a System Admin can edit a System Admin account, and only an Owner or System Admin can modify an Owner account.

## Built-in roles and permission matrix

Studio includes four built-in roles covering everyday collaboration through instance-level administration:

| Role | Responsibility |
| --- | --- |
| Member | Submit, track, and accept tasks in accessible projects, manage projects they lead, and connect/maintain personal runtimes |
| Admin | Manage workspace settings, shared runtimes, Agents, Git connections, organization keys, diagnostic logs, member invitations, and roles |
| Owner | All Admin capabilities plus editing member profiles, disabling or enabling accounts, resetting others' passwords, and granting or revoking the Owner role |
| System Admin | Initial administrator account with full instance-level privileges; its role and account status are system-protected and cannot be modified in the standard role list |

The table below summarizes default permissions for common business and system operations across built-in roles:

| Operation category | Member | Admin | Owner | System Admin |
| --- | --- | --- | --- | --- |
| View and work on tasks | Accessible projects and related tasks | All | All | All |
| Project settings and project knowledge | Projects they lead | All | All | All |
| Delete projects and tasks | Not allowed | Allowed | Allowed | Allowed |
| System knowledge management | Only as granted | All | All | All |
| Runtimes | Connect and maintain personal runtimes | Manage shared runtimes | Manage shared runtimes | All |
| Agent and skill configuration | Use enabled capabilities | Manage | Manage | Manage |
| Git connections and organization keys | Not allowed | Manage | Manage | Manage |
| Personal API keys | Controlled by role toggle | Allowed | Allowed | Allowed |
| Diagnostic log export | Not allowed | Allowed | Allowed | Allowed |
| Invite members and manage roles | Not allowed | Allowed | Allowed | Allowed |
| Edit other profiles, disable accounts, reset others' passwords | Not allowed | Not allowed | Allowed | Allowed |
| Grant or revoke the Owner role | Not allowed | Not allowed | Allowed | Allowed |

Even when a regular Member holds task operation permissions, access is still bounded by **project visibility**—they can only see public projects or projects they belong to.

## Custom roles

For finer-grained access control, open **Settings › Members & permissions › Roles** to create a new role or duplicate a built-in role as a starting point, then customize permissions across three dimensions: **Pages**, **Settings**, and **Business actions**.

![View and maintain team roles](https://static-docs.nocobase.com/studio-en-roles-20261111-normal-2x.webp)

- **Business action scopes**: Typically offer **None**, **Related**, and **All**. The exact meaning of **Related** depends on the operation and is described inline in the permission editor (for example, only projects where the member is the project lead).
- **Pairing page and setting permissions**: Page permissions control navigation entry visibility, while business and setting permissions control actual read/write capabilities. For example, to let a member use the Agents, Runtimes, Skills, or Usage pages, grant access to the page first, then grant read or manage permissions on specific settings (such as model pricing) as needed.
- **Prerequisites for deleting a role**: Before deleting a role, reassign any members holding it and ensure it is not selected as the **Default role for new members**.
- **Guard role management permissions**: Anyone with role definition or assignment permissions can grant elevated privileges to themselves or others. Restrict these permissions to administrators responsible for access governance.

<span id="agent-permission-boundaries"></span>

## Agent permission boundaries

Whenever an Agent runs a task or session, it is simultaneously constrained by **the initiator's current permissions** and **the allowlist of actions permitted for Agents** (tasks typically act on behalf of the task owner; sessions act on behalf of the member who started them). Agents can never exceed the initiator's permissions or perform human-only high-risk or approval actions:

| Capability | Lead Agent | Execution Agent | Details |
| --- | --- | --- | --- |
| Task status transitions | Only between **In progress**, **Blocked**, and **In review** | Cannot change task status | Backlog tasks require a human to click **Start**; acceptance requires owner confirmation or all linked PRs merging |
| Branches, pushes, and PRs | Coordinates and dispatches | Can commit branches, push code, and open PRs | Cannot accept tasks or merge PRs on behalf of a human |
| PR preview publishing | Coordinates and dispatches | Depends on repository configuration | Published by Execution Agents when the repository uses **Agent build**; see [PR previews](../configure/pr-previews.md) |
| Knowledge base operations | Read, edit, and manage within initiator's permissions | Read, edit, and manage within initiator's permissions | Cannot archive knowledge entries on behalf of a human; can suggest archiving attachments via `nb-studio kb offer`—see [Knowledge base](../project/knowledge-base.md) |
| Project memory | Reads for context | Updates alongside task PRs | Evolves continuously through PR review and merging; see [Project memory](../project/project-memory.md) |
| Members, roles, API keys, and diagnostic logs | Not allowed | Not allowed | Restricted to authorized human accounts via the web UI or a personal CLI session |

> [!TIP] Same boundaries apply to local Coding Agents
> A local Coding Agent connected to Studio through `nb-studio` operates under your personal account identity and permissions. It cannot access unauthorized projects or perform actions beyond your role. See [Use in a local Coding Agent](../join/local-agent.md).
