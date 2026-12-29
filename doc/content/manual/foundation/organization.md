---
title: Organization
metaDescription: Maintain your department tree, primary and concurrent memberships, department heads, and job titles under System settings › Departments, plus Enterprise org charts, reporting lines, Excel import, change plans, change logs, and natural-language org import with coding agents.
---

**Organization** maintains one shared directory for departments, memberships, job titles, and reporting lines. Once maintained here, owning-department form fields, "My departments / My departments and subdepartments" scopes in [Roles & permissions](roles-and-permissions.md), and "Department head / Superior" routing in approvals all stay automatically in sync.

- **Admin entry**: **System settings › Departments** (`/main/settings/department/members`)
- **Editions**: Department tree, memberships, heads, and job titles are built into Community and above; **Org chart, direct-manager reporting lines, Excel bulk import, change plans, and change logs** require Enterprise.

## Departments, memberships, and job titles

Members come from [Users](users.md) (service accounts and system API keys cannot join departments):

![System settings › Departments: 1 tabs including Enterprise views, 2 multi-level department tree, 3 members and job titles, 4 Excel import and add members](/assets/manual/foundation/departments-members.webp)

1. **Tabs**: Community includes **Departments & members** and **Job titles**; Enterprise adds **Org chart**, **Reporting**, **Change plans**, and **Change log**.
2. **Department tree**: Unlimited nesting and multiple top-level departments (names cannot contain `/`). Each node shows deduplicated headcount including subdepartments, with a quick filter for unassigned users. Deleting a department guides reassignment of members and historical records.
3. **Members & job titles**:
   - **Primary & concurrent memberships**: A member can belong to multiple departments, with exactly one **primary department** (used as the starting point for superior lookups).
   - **Department heads**: Zero or more heads per department for approval routing—being marked a head **does not grant extra data permissions**.
   - **Job titles**: Shared title catalog; members can hold different titles per department, and in-use titles can be disabled rather than deleted.
4. **Adding & bulk import**: Add members in the UI, import an Excel workbook in Enterprise, or ask your coding agent in plain language to import an existing company roster or sync from HR / Feishu / DingTalk.

### Department data scopes and approval routing

- **Data scopes**: Any business table with an owning-department column (`departmentId`) automatically unlocks **My departments** and **My departments and subdepartments** in [Roles & permissions](roles-and-permissions.md).
- **Finding heads & superiors**: Approval and workflow routing resolves the requester's primary department head, walking up the tree to the nearest ancestor with a head if none is set directly.

## Enterprise capabilities

Enabling the Enterprise organization plugin keeps existing departments and permissions intact while adding five capabilities:

- **Org chart**: Interactive top-down visualization flagging departments with **No head**, with branch focus and clean light-background PNG/SVG export.

![Enterprise Org chart visualizing departments, heads, and active headcount with branch focus and PNG/SVG export](https://static-docs.nocobase.com/v3/manual/foundation/departments-org-chart-v2.webp)

- **Reporting lines & direct superiors**: Alongside auto-derived **department superiors (solid lines)**, assign up to 10 **direct superiors (dashed lines)** for matrix or cross-department reporting. Every edit **blocks circular reporting loops** with the full chain shown; inspect any person's full upward chain under **Reporting**.

![Reporting chart showing solid lines for department superiors and dashed lines for cross-department direct superiors](https://static-docs.nocobase.com/v3/manual/foundation/departments-reporting-v2.webp)

- **Excel bulk import**: Pre-validates the entire workbook before applying changes atomically—errors prevent partial writes and provide an annotated error file.
- **Change log & export**: Automatically records every department, member, head, title, reporting-line, and import change, as well as applied change plans, searchable by operator, date, and type with export support.
- **Change plans**: Prepare organizational changes in a separate draft, review them, and apply them atomically, either immediately or at a scheduled time.

### Change plans

For department mergers or bulk transfers that need preparation and a coordinated switchover, select **New plan** under **Change plans** and arrange the changes in a draft. **The current organization and business permissions remain unchanged until the plan takes effect.** Use the four areas below to prepare and apply the plan:

![Plan editor: 1 plan steps, 2 edit area, 3 changes, 4 plan actions](/assets/manual/foundation/departments-plan.webp)

1. **Plan steps**: The three-step progress indicator shows the current stage: adjust, review, or apply. It also explains what is blocking the plan when there are unresolved issues or no changes yet.
2. **Edit area**: Use **Departments & members** and **Job titles** to adjust departments, memberships, job titles, and direct superiors, or select **Import from Excel** to add changes to the draft in bulk. Switch to **Org chart** and **Reporting** to compare the organization and reporting chains before and after the changes.
3. **Changes**: The panel on the right updates as you edit, showing differences from the current organization. Search or filter by change type, then select an entry to locate its department, member, or job title. Conflicts with the current organization appear under **Issues to resolve** at the top; resolve them all before confirming. If conflicts arise after confirmation, cancel confirmation and resolve them in the draft.
4. **Plan actions**: Select **Back** at any time; the draft saves automatically. Use **Edit plan details** to update its name, note, or effective time. After reviewing the changes, select **Confirm plan** and choose **Apply now** or **At the planned time**. All changes apply atomically. Until the plan takes effect, **Cancel confirmation** returns it to a draft. Once applied, the changes cannot be undone and are automatically recorded in the change log.

> [!NOTE] Timing and downtime
> - Schedule large organizational changes outside peak business hours.
> - If the system is restarting or offline at the scheduled time, the plan will not run later to catch up. When the system recovers, it automatically returns the plan to a draft and notifies the person who confirmed it to confirm again.

## Admin permissions

Under [Roles & permissions](roles-and-permissions.md), `department.read` grants read-only viewing of departments, titles, and reporting chains; `department.manage` grants structure edits, direct superiors, bulk import, change-plan management, and change-log viewing/export. Members without `department.manage` cannot see the **Change plans** tab.

## Ask your Coding Agent to import or connect departments

Beyond editing in the UI or uploading Excel, hand your existing org chart, CSV/Excel roster, or HR directory to your coding agent to import directly or wire into approvals and permissions:

```prompt
Import org-roster.csv from the project directory into this app's departments and users:
Create the multi-level department tree, create member accounts, and assign primary/concurrent departments, job titles, and department heads. Show me a summary preview before applying.
```

```prompt
Add an owning department field to Sales Orders defaulting to the creator's primary department.
Sales managers can view orders for their department and subdepartments; orders over $500k go to the department head first, then the direct manager.
```

## Related docs

- Manage member accounts and roles: [Users](users.md)
- Configure department-based row scopes: [Roles & permissions](roles-and-permissions.md)
- Developer references: [Develop › Departments & members](../../core/using-plugins/departments/members.md) · [Org chart & reporting](../../core/using-plugins/departments/org-chart-and-reporting.md)
