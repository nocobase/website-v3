---
title: Roles & permissions
metaDescription: "Learn how roles (people), API keys, and online agents share one authorization foundation in NocoBase 3, how the four permission tabs work, real-world examples of default access, sharing, and restriction rules, and how to diagnose access and verify agent-built code with Permission check."
---

Open **System settings › Roles & permissions** (`/settings/roles`) to control who can open which pages, perform which operations, and reach which rows. Every request—whether from the web interface, an [Online Agent](../agent/online-agent.md), the [Application CLI](../agent/app-cli.md), or an [API key](api-keys.md)—runs through the exact same server-side authorization engine.

At the top of the page are three tabs: **Roles**, **Data rules**, and **Permission check**.

## How roles, API keys, and agents share one permission model

### Boundaries across the three callers

Three kinds of callers act inside an application. All three read the same permission catalog, with clear safety boundaries between them:

| Caller | Where permissions come from | Page access | Row-level data scope | Human-only (`humanOnly`) operations |
| --- | --- | --- | --- | --- |
| **Roles (people)** | One or more roles assigned to a member (multiple roles combine as a **union** for both actions and rows) | **Yes** (the only caller with page access) | Role scope combined with data rules | **Allowed** (signed-in browser session) |
| **API keys** | **Personal key**: holder's access ∩ actions and records chosen on the key; **System key**: its own dedicated permission set created with the key (independent of any owner's roles) | No | Personal keys follow their holder and may narrow to chosen records; system keys represent no person, so "me"-based rules add no rows, while restriction rules still apply | **Blocked** |
| **Online Agents** | Defaults to **Follow current user (business operations only)** (excludes System settings); or **Custom scope** capping allowed actions, still intersected with the active user | No | **Always inherited from the invoking user** (also intersected with key limits when invoked through a key) | **Blocked** |

High-impact actions—such as editing roles, assigning roles, managing API keys, deleting users, or closing sensitive business records—can be marked **Human only (`humanOnly`)** so only a signed-in person in the browser can run them, never an API key or an Online Agent.

### How the four permission tabs divide responsibility

On the **Roles** tab, the left panel lists the built-in **System administrator (`root`)** role (unrestricted, read-only, covers future pages and actions automatically, and always keeps at least one member), the protected **Member (`member`)** role (baseline rights shared by everyone—avoid attaching sensitive business operations here), plus any custom business roles created from scratch or via **Duplicate as new role**.

![Roles tab under System settings › Roles & permissions with Member selected, showing the Business operations list, Sensitive and High risk tags, and permission tabs](/assets/manual/foundation/roles-editor.webp)

Selecting a role opens four core tabs on the right (extensions such as Multi-app or Multi-portal can also contribute tabs like **Applications** and **Portals**):

| Tab | What it controls | Who uses it | Key rules and behavior |
| --- | --- | --- | --- |
| **Page access** | Which sidebar entries and routes open in the browser | **People (roles) only** | Unchecked pages disappear from menus and direct URLs are blocked; guards browser entry only—click **Adjust operations** beside a page to review paired actions |
| **Business operations** | Which actions a caller may run (view, create, edit, approve, etc.) and which **rows** each action reaches | **People, API keys, and Agents** | The server-side gate protecting APIs and database tables; supports **Same as view** scope linking (narrowing View automatically narrows dependent actions) and flags **Sensitive**, **High risk**, and **Human only** actions |
| **System settings** | Entry and management actions for admin modules (Users, Departments, Notifications, File storage, Appearance, AI, etc.) | **People** configure entry and actions; **keys and Agents** opt in to non-`humanOnly` actions only | Listed flat in System settings menu order so you can split specialist admins (for example, Notifications and Schedules without touching Roles); Online Agents leave System settings off by default |
| **Members** | People currently holding this role | **Roles only** | Shares one source of truth with [Users](users.md); **adding or removing members takes effect immediately**, while edits to the first three tabs go through **Review and save** with a summary and high-risk confirmation |

Out of the box, row-level scopes for business operations include **All records**, **Records I own**, **Records I created**, **My department**, **My department and sub-departments** (supplied by the default Departments plugin), **Custom filter** (up to 20 conditions), and **Selected records**—covering most business rules with zero code.

## Using data rules to share or cap records

### How the three rule layers combine

When per-role data scopes alone cannot express baseline access for everyone, temporary cross-team sharing, or hard ceilings for specific groups, switch to the **Data rules** tab.

![Data rules tab under System settings › Roles & permissions showing the combination summary and the Default access, Sharing rules, and Restriction rules sub-tabs](/assets/manual/foundation/roles-data-rules.webp)

All layers combine into one simple rule:

> **Records reached = (Default access + Role scope + Sharing rules) ∩ Restriction rules ceiling**

Keep one principle in mind: **no data rule ever grants a missing operation**. If a caller does not hold `Orders › View`, adding sharing or default access rules still grants zero access to orders.

### Real-world examples and common pitfalls

Using a familiar **Customers, Orders, and Contracts** workflow makes the three layers easy to tell apart:

- **Default access — baseline rows for everyone who holds an operation**
  - **Example**: Every employee allowed `Orders › View` should at minimum see **orders they own** (or everyone with read access should see **published company announcements**). Configure one Default access rule instead of repeating that choice across every role.
  - **Pitfall**: Setting Default access to **All records** cannot be narrowed back down inside an individual role (the two layers are unioned). Narrow the default rule or add a restriction rule instead.
- **Sharing rules — targeted extra access for cross-team collaboration or handovers**
  - **Example**: Sales reps normally see only their own orders, while an after-sales lead needs visibility during a key-account delivery. Create a sharing rule granting the **after-sales lead** (selectable by user, role, or group) view access to **three specific orders** (or **East region orders**). Delete the rule once handover wraps up—no need to open all orders.
  - **Pitfall**: Sharing rules **cannot share All records**; grant full-table access through roles or Default access.
- **Restriction rules — a hard ceiling for specific people (highest priority)**
  - **Example**: Interns belong to the Sales role but must never view archived or confidential contracts. Add a restriction rule for **Interns** and set **Still allowed** to **Status ≠ Archived**—even if a role or sharing rule grants broader access, archived contracts are always refused.
  - **Pitfall (easy to invert)**: Restriction rules ask for **what is still allowed** (a positive ceiling), not a list of records to exclude. Everything outside that allowed scope is automatically denied.

## Diagnosing access with Permission check

When a member asks why an order is missing or a page opens empty—or when you want to verify what an API key can actually reach—switch to **Permission check** (visible to system administrators only):

![Permission check tab under System settings › Roles & permissions showing subject selector, allowed permission summary cards, and Consistent page/operation status](/assets/manual/foundation/roles-permission-check.webp)

- **Check access**:
  - Pick **A member**, **System key**, or **Personal key**;
  - **All permissions** mirrors the role editor layout in read-only mode using live server decisions, and reports whether **Pages and operations** are consistent (catching pages that open empty because the paired view operation is off, or operations whose pages cannot be opened);
  - Switch to **Check one page or operation** (or click **Why?** on any item) to trace every decision layer—key status and limits, granting roles, Default access / Sharing / Restriction layers, or a `humanOnly` block. Engineers can also expand the **Low-level debug view** to inspect database filter conditions.
- **Configuration health**:
  - Scans the entire app for three issues: **stored grants that no longer apply** (leftover grants after business changes, removable from the role), **resources no tab lists** (registered in code but unassignable in the UI), and **pages named only by their path** (routes missing titles).

## Keeping agent-built business code safe and controlled

### Four safeguards against leaks and missing checks

Teams often wonder whether agent-written business code might skip server checks, hide buttons only in the UI, or silently grant access to everyone. NocoBase 3 guards against this with four concrete layers:

1. **Deny-by-default and database-level enforcement**: Business pages without explicit permission default to system administrators only. Server routes authenticate and check authorization before running business logic, row filters are pushed straight into database queries through repository policies, and **Human only** blocks keys and Online Agents automatically.
2. **Static authorization check (`pnpm nocobase authorization check`)**: Scans the project before delivery and flags common mistakes—protected pages missing `authz`, server routes guarding with a page check instead of an action check, `humanOnly` routes mistakenly enabling scoped API keys, queries bound to the wrong table, or missing English/Chinese titles.
3. **Assignment safety test**: The default application template ships a test that boots the real database and fails if initialization silently assigns a business role to "all signed-in users" or hides business grants inside the built-in `member` role.
4. **Runtime verification**: Static checks prove declarations and bindings are valid; **Permission check** plus signing in as a real non-admin member verifies who actually received access and that row isolation works end to end.

When asking your local agent to build a module, state **which roles open which pages, perform which actions, see which rows, and which actions must stay human-only** in plain language:

```prompt
Build a Customers and Orders module:
Sales reps can only view and edit their own customers and orders, while Sales managers can view all orders in their department and sub-departments.
"Void order" is a sensitive action that only Sales managers may confirm in the browser, never via API keys or Online Agents.
```

```prompt
Review the Contracts module we just built:
Make sure no contract permissions are added to the built-in Member role, create separate Legal specialist and Legal manager roles instead, and run the authorization check to confirm nothing is missing.
```

### Verifying delivery with Permission check

After your agent delivers a new business module, run a two-minute check in the admin UI:

1. **Check site-wide health**: Open **System settings › Roles & permissions › Permission check › Configuration health** and verify `0` issues (no unmounted resources, untitled pages, or stale grants).
2. **Inspect target roles and keys**: Switch to **Check access**, inspect a member with the new business role, an unrelated member, and a scoped API key. Verify **Pages and operations** shows **Consistent**, and click **Why?** on key operations to confirm row scopes and **Human only** blocks.
3. **Test as an ordinary member**: Sign in with a non-admin account to confirm menus hide unauthorized pages, lists show only allowed rows, and direct URLs to forbidden pages or other people's record IDs are blocked.

## Related docs

- Manage user accounts and assign roles: [Users](users.md)
- Arrange menus and separate hiding entries from revoking access: [Pages & menus](pages-and-menus.md)
- Issue and govern personal and system API keys: [API keys](api-keys.md)
- Full walkthrough of building a business module with a local agent and verifying permissions: [Build apps with a local agent](../agent/local-agent.md)
- Developer reference for the authorization model and server policy APIs: [Permissions](../../core/using-plugins/authorization/permissions.md)
