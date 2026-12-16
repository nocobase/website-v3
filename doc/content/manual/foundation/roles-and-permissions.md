---
title: Roles & permissions
metaDescription: Configure roles, page access, business operations, row-level data scopes, four-layer data rules, humanOnly guardrails, and permission diagnostics in NocoBase 3.
---

The **Roles & permissions** foundation is provided by `@nocobase/app-plugin-authorization` together with the default access, sharing rules, and restriction rules plugins. It controls which pages a member can open, which actions they can invoke, and which database rows they can read or write.

Every surface—browser clicks, [Online Agent](../agent/online-agent.md) tool calls, [Application CLI](../agent/app-cli.md) commands, and [API key](api-keys.md) requests—is enforced by **this exact same authorization engine**.

- **Administration surface**: **System settings › Accounts & permissions › Roles & permissions** (`/settings/roles`)
- **Top-level tabs**: **Roles** · **Data rules** · **Permission check**

## Managing roles: pages, business operations, system settings, and members

On the **Roles** tab, manage roles in the left sidebar and configure permissions across four sub-tabs on the right:

![Viewing built-in roles, custom business roles, and the Page access, Business operations, System settings, and Members tabs under System settings › Roles & permissions](/assets/manual/foundation/roles-list.png)

A new application includes two built-in roles plus any custom roles added for your business modules (such as `Support agent` and `Support lead` for Customer Support Tickets):

- **System administrator (`root`)**: holds `All permissions` across every existing and future page, operation, and setting (read-only). Use dedicated business roles for day-to-day operations rather than granting `root` broadly.
- **Member (`member`)**: a protected baseline role (`Protected`) intended for shared, non-sensitive defaults. Avoid attaching privileged business operations to `member`.
- **Business roles (e.g., `Support agent`, `Support lead`)**: create roles with `+` or let a local Agent initialize them with your module, then adjust access freely.

Each role is configured across four sub-tabs:

| Sub-tab | What it controls | Notes |
| --- | --- | --- |
| **Page access** | Which main-menu and settings pages a member can see and open | Unchecked pages are hidden from navigation and blocked by direct URL; independent from business operations—use **Adjust operations** to verify matching APIs |
| **Business operations** | Which domain actions (view, create, update, close, etc.) a role can execute and each action's **row-level data scope** | Assign different scopes per role (e.g., `Own assigned tickets` for `Support agent`, `All Records` for `Support lead`); high-risk actions display a `Sensitive` badge |
| **System settings** | Read/write access to administration modules (users, roles, notifications, schedules, file storage, AI, etc.) | Lets you delegate specialized admins without granting full `root` access |
| **Members** | Inspect and manage which members hold this role | Shares the same source of truth as [Users](users.md) |

> [!TIP] The humanOnly guardrail for high-risk actions
> When a business module marks a sensitive operation (such as `Close ticket`) as `humanOnly`, only a live human browser session can execute it. It cannot be granted to any [Online Agent](../agent/online-agent.md) and never appears in the [Application CLI](../agent/app-cli.md) command tree.

## Data rules: how four-layer row scopes combine

When role-level scopes alone cannot express cross-team sharing or strict exclusions, open the **Data rules** tab. The banner states the exact effective formula:

> **Effective row scope = `+ Default access for everyone` + `Role scope` + `Sharing rules` − `Records excluded by restrictions`**

![Viewing the four-layer row-scope formula and the Default access, Sharing rules, and Restriction rules sub-tabs in System settings › Roles & permissions › Data rules](/assets/manual/foundation/roles-data-rules.png)

None of these three rule types grants an operation permission on its own—callers must still hold the underlying action permission:

1. **Default access**: adds a shared baseline record scope for everyone who already holds that operation permission (e.g., public announcements).
2. **Sharing rules**: grants access to additional records for specific subjects (e.g., sharing VIP customer tickets with an escalation group).
3. **Restriction rules**: explicitly **excludes** matching records from the union above, taking highest precedence for confidential, frozen, or region-locked data.

## Permission check and configuration health

When someone asks why they cannot open a page or see a specific ticket—or when auditing an API key—switch to **Permission check** (available to system administrators):

![Inspecting support agent Maya Lin in System settings › Roles & permissions › Permission check, showing active roles, allowed page and operation counts, and Consistent page/operation health](/assets/manual/foundation/roles-permission-check.png)

Two built-in diagnostics eliminate guesswork:

- **Check access**: inspect **A member**, a **System key**, or a **Personal key** to see the server's live effective decision (for example, `Maya Lin` has `1` allowed page, `4` business operations, `0` system settings, and `Consistent` page/operation alignment). Switch to **Check one page or operation** to trace exact allow/deny reasons, or expand **Low-level debug view** for raw policy evaluation.
- **Configuration health**: scans role definitions for mismatches such as a page enabled without its backing read operation, or operations enabled without an entry page.

## Working with Agents

- **Describe access rules in plain language**: tell your local Agent who opens which pages, who runs which actions, which rows each role sees, and which actions must be `humanOnly`. The Agent follows `nocobase-app-plugin-authorization` to declare resources, enforce repository policies on the server, and run `pnpm nocobase authorization check`.
- **Verify in two steps**: confirm the new pages and operations appear in **Roles & permissions**, then inspect the role in **Permission check** and test by signing in as a non-admin member (such as `Maya Lin`) to verify both UI hiding and direct API enforcement.

## Related guides

- Manage accounts and assign roles: [Users](users.md)
- Understand how personal and system API keys intersect with permissions: [API keys](api-keys.md)
- Walk through verifying Support Tickets roles and row scopes: [Build apps with a local Agent](../agent/local-agent.md)
- Developer guide to resources and server policies: [Develop › Permissions](../../core/using-plugins/authorization/permissions.md)
