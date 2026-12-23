---
title: Roles and permissions
metaDescription: Understand NocoBase's unified authorization model—page access, business operations, row-level scopes, field-level read/write permissions, default/sharing/restriction rules, pre-save diff review, and permission checks shared across people, API keys, and business agents.
---

**Roles and permissions** provides one unified authorization model covering menus and pages, business operations, **row-level data scopes**, **field-level read/write permissions**, and high-risk human confirmation. Requests from the browser, [business agents](business-agents.md), the [app CLI](cli-and-mcp.md), and [API keys](api-keys.md) all pass through the same server-side checks, with row and field rules enforced directly at the database query layer.

- **Admin entry**: **System settings › Roles & permissions** (`/main/settings/roles`)

## One permission model for roles, API keys, and business agents

| Principal | Permission source | Page access | Row-level data scope | `humanOnly` actions |
| --- | --- | --- | --- | --- |
| **Role (person)** | One or more assigned roles (**union** across roles) | **Yes** | Role scopes combined with data rules | **Allowed** (browser session) |
| **API key** | Personal key = user's permissions ∩ selected scopes; System key = dedicated permission set | No | Personal keys follow the user and may narrow further; system keys ignore "my" scopes while still obeying restriction rules | **Blocked** |
| **Business agent** | Follows invoking user's business operations by default (excluding System settings), optionally capped by a custom ceiling | No | Always inherits the invoking member | **Blocked** |

High-risk operations such as editing roles, managing API keys, deleting users, or voiding critical orders are marked **`humanOnly`** so only signed-in humans in a browser can execute them—never API keys or business agents.

## Configure roles and the four permission dimensions

![System settings › Roles & permissions: 1 top-level tabs, 2 role list, 3 four permission dimensions, 4 business operations and row-level scopes](/assets/manual/foundation/roles-editor.webp)

Match each area in the screenshot above:

1. **Roles / Data rules / Permission check**: Configure baseline role permissions, layer cross-team sharing or ceilings, and diagnose effective access for any member or API key.
2. **Role list**: Built-in **System administrator (`root`)** holds full access (at least one member must remain assigned) and **Member (`member`)** holds baseline permissions—assign sensitive business operations to dedicated business roles (such as sales rep, sales manager, finance).
3. **Four dimensions**:
   - **Page access**: Controls menu visibility and direct URL access (roles only); hides unchecked pages and blocks direct visits without gating API data.
   - **Business operations**: Enforces server-side API and database access.
   - **System settings**: Delegates specific admin modules (for example, Notifications and Schedules only).
   - **Members**: Manages role membership (shared with [Users](users.md), applied immediately); edits to the other three tabs open **Review & save** first, listing every added, removed, or widened grant and flagging high-risk changes before they take effect.
4. **Operations, row scopes, and field permissions**:
   - **Row-level scopes**: Pick row scopes directly on each operation—out of the box: **All records, Records I own, Records I created, My departments, My departments and subdepartments, Custom filter, Specific records**, or link an action to view scope (**Same as view**). In the screenshot for `sales_rep`, Orders and Customers are scoped to **Records I own**, Edit links to **Same as view**, and **Approve** is marked **Sensitive** and left unchecked.
   - **Field-level permissions**: Control **readable and writable fields independently per operation** (view, create, edit, export)—for example, hiding `costPrice` and `margin` when sales reps view orders, or allowing edits only to notes while locking final price. Field rules are stripped or blocked on the server so the UI, API, exports, and agents stay identical.

## Refine row visibility with Data rules

When role scopes alone cannot express baseline access, condition-based or record-specific cross-team sharing, or strict ceilings, switch to **Data rules**:

> **Effective rows = (Default access + Role scopes + Sharing rules) ∩ Restriction rules**

Prerequisite: **Data rules never grant an action**—a user must already hold the operation (such as `Orders › View`).

![System settings › Roles & permissions › Data rules showing Default access, Sharing rules, and Restriction rules](/assets/manual/foundation/roles-data-rules.webp)

- **Default access (baseline rows)**: For example, anyone holding `Orders › View` can see their own orders, or everyone can read published announcements—configured once instead of per role. Because it unions with role scopes, setting it to "All records" cannot be narrowed by a role alone.
- **Sharing rules (condition-based or specific-record sharing)**: Share records matching a **filter condition** (such as all East-region orders over `$500k` shared continuously with the enterprise director) or **specific records** (such as three key orders shared with the after-sales lead during month-end delivery) with chosen users or roles without exposing the whole table (cannot share "All records").
- **Restriction rules (hard ceiling, highest priority)**: For example, interns assigned to a Sales role must never see archived or confidential contracts—add a restriction rule **specifying what remains allowed** (such as `status ≠ archived`); anything outside is denied by the server, overriding every role and sharing rule.

## Diagnose and verify with Permission check

When someone reports missing records—or when auditing an API key or a newly built module—open **Permission check** (system administrators only):

![System settings › Roles & permissions › Permission check inspecting effective access and page/operation consistency](/assets/manual/foundation/roles-permission-check.webp)

- **Check access**: Pick any member, system key, or personal key to inspect effective permissions and page/operation consistency (such as a page allowed without its view operation). Click **Why?** on any item to trace exact roles, data rules, or `humanOnly` blocks.
- **Configuration health**: Scans for stale grants, unmounted resources, or untitled routes.

## Ask your coding agent to declare business permissions

Pages without declared permissions default to system administrators only, row scopes compile into database queries, and `pnpm nocobase authorization check` statically catches missing guards:

```prompt
Build a Contracts module:
Legal specialists can view and edit only their own contracts; legal managers can view all contracts in their department and subdepartments.
Mark "Void contract" as high risk and human-only for legal managers (blocked for API keys and business agents), and do not attach contract permissions to the built-in Member role.
```

## Related docs

- Manage accounts and role assignments: [Users](users.md)
- Department-based row scopes: [Organization](organization.md)
- Personal and system credentials: [API keys](api-keys.md)
- Hiding menus vs. revoking access: [Pages and menus](pages-and-menus.md)
- Developer reference: [Develop › Permissions](../../core/using-plugins/authorization/permissions.md)
