---
title: Forms, flows & builders
metaDescription: "Learn how to build approvals in NocoBase 3: online AI building, form fields and business-table snapshots, server-enforced step field permissions, conditional branches, dynamic routing preview, and five approval modes."
---

NocoBase 3 Approvals combines self-contained forms, direct links to your business tables, and dynamic routing driven by form values and organization structure. With Pro, admins can configure everything visually or build and iterate directly with the **online AI builder**; Community provides a complete read-only admin inspector for reviewing Git-delivered flows and configuring people.

## Visual builder (Pro)

Open any approval workflow under **System settings › Approvals** to configure forms and flows directly in the visual designer:

![Settings › Approvals visual designer showing the flow canvas, discount branches, step configuration panel, and simulation controls](https://static-docs.nocobase.com/v3/manual/foundation/approvals-designer.webp)

- **Design forms**: Add fields, defaults, and validation rules under **Form fields**, or import fields from existing business tables and preview the start form.
- **Build flows visually**: Add approval, task, conditional branch, and CC steps on the canvas, and configure assignees, voting modes, field permissions, notifications, and hooks in the side panel. Switch between **Flowchart, Step list, Events, and Code** views anytime.
- **Test before release**: Edits stay in a draft version so you can preview matched approvers, run simulated submissions, and compare version diffs before activating.

## Online AI builder (Pro)

You do not have to wire every field and branch by hand. Once your app has an enabled chat model and [Business Agents](../business-agents.md), administrators can build or update approvals right inside the designer using plain language:

![Ask Agent inside the approval flow designer: describing a rule that routes discounts over 15% to Finance for a 60% vote; the assistant updates the flow and field permissions into a candidate draft for admin review](https://static-docs.nocobase.com/v3/manual/foundation/approvals-ask.webp)

- **Complete form with Agent**: On a new approval's Form fields page, describe what information applicants should submit, which fields are required, and what defaults to prefill—the Agent generates or completes the full set of fields and validations.
- **Ask Agent in the flow designer**: Click **Ask Agent** in the top-right corner to create a workflow from scratch or adjust existing logic—for example, *"Add a branch for discounts over 15% that routes to Finance for a 60% vote, lets Finance edit the discount rate with a required note, and then goes to the general manager."* The Agent updates the canvas, field permissions, and notification settings directly.
- **Draft-only safety rail**: Every change made by the online AI **saves only to a candidate draft version**—it never touches the live production version. After the Agent finishes, run **Simulate submission** and **Version diff**, then activate manually when satisfied. Organizations that prohibit online AI edits can disable agent writes in app configuration.

> [!TIP] Online AI vs. local Coding Agent
> - **Online AI (in browser)**: Ideal for business admins creating new approvals, editing fields, adjusting branches, assignees, field permissions, and notifications, then simulating immediately.
> - **Coding Agent (in your repository)**: Ideal for writing complex external database (ERP) validation and writeback hooks, building custom React step UIs, or shipping approvals through Git review and CI.

## Form design and business-table integration

Form schemas lock per approval version so historical requests always display the exact fields that existed when they were submitted:

![Approval Form fields tab showing field list and start-form preview toggle, Add field, Import from business table, and Complete with Agent](https://static-docs.nocobase.com/v3/manual/foundation/approvals-form-v2.webp)

### Field types, dynamic defaults, and validation

- **Business field types**: Single/multi-line text, numbers, **currency** (fixed currency and decimal places), **percentage**, single/multi-select (with multilingual labels), date/time/timezone-aware datetime, boolean switch, people (single/multi), and **file attachments** backed by [File storage](../file-storage.md) with inline image preview and download.
- **Dynamic defaults and validation**: Auto-fill today's date, current timestamp (in the applicant's timezone), or current applicant; configure min/max ranges, text length, format checks, and row limits, distinguishing fields always required even in drafts from fields required only when submitting at a specific step.
- **Title template and summary fields**: Customize how request titles render (for example combining applicant, customer, and order number) and pick up to 3 summary fields shown on pending task cards. Any field referenced in the title should remain visible across start, resubmit, approval, and CC steps to avoid exposing private data.

### Import from business tables, linked records, and snapshots

- **Import from business tables**: Click **Import from business table** to reuse fields from existing business collections (automatically filtered by the current admin's read permissions, excluding system and internal approval tables).
- **Linked records and line-item subtables**: Let applicants select existing business records (enforcing their own data read permissions and optional filters) or enter multi-row line items.
- **Automatic submission snapshots**: Selecting linked records or subtable rows automatically captures a clean snapshot at submission time, with optional editable columns during review—even if someone edits the underlying business table later, the approval record preserves the exact values that were approved.

## Step field permissions and custom pages

### Field permission matrix (server-enforced)

Click any step in the flow (including Start, Resubmit, and CC) to set per-field visibility and editability, with bulk presets or one-click copy from another step:

![Step field permissions matrix configuring Hide, Read, Edit, and Required per field with bulk set and copy-from-step controls](https://static-docs.nocobase.com/v3/manual/foundation/approvals-step.webp)

- **Four levels**: **Hide** (field data is omitted from responses), **Read**, **Edit**, and **Required** (CC steps support Hide and Read).
- **Enforced on the server**: Hidden and read-only rules are checked server-side on every request, blocking tampered submissions; unlisted fields stay hidden by default.

### Custom step UI (Pro)

Auto-generated forms cover most workflows (and you can freely reorder start-form fields). When a step needs multi-column layouts, live margin calculators, custom quote comparisons, or mode-specific layouts across start, revise, act, and view, Pro lets you mount a custom page on Start or any step while reusing the host's form state, permissions, and action buttons. If a custom page ever fails to load, the host automatically falls back to the standard permitted form so requests never get stuck.

## Flow design, dynamic routing, and voting

The flow designer lets you switch between **Flowchart, Step list, Events, and Code** views (Community provides read-only Flowchart and Step list views), while the right panel configures step routing, voting, and actions:

![Approval step configuration panel for organization and role routing rules, percentage voting, allowed actions, and empty-assignee policy](https://static-docs.nocobase.com/v3/manual/foundation/approvals-node.webp)

### Four step types and branching

- **Approval**: Decision step with routing, voting mode, return targets, action toggles (reject, transfer, add signer, required comments), field permissions, notifications, and event hooks.
- **Handle**: Non-voting execution step (such as finance payout, contract stamping, or warehouse receiving), completable by either any one assignee or all assignees.
- **Conditional branch**: Evaluates rules against form fields, applicant attributes, or upstream step outcomes in priority order, always ending with a required default fallback branch so no request is stranded.
- **CC**: Place anywhere in the flow (including inside branches) to generate CC records and notifications as soon as the flow passes that point.

### Dynamic routing and live match preview

- **Grouped assignee rules**: Community supports **named people, roles, and the applicant** (with optional auto-approve when the applicant approves their own request). Pro integrates with [Organization](../organization.md) to add **department members (optionally including sub-departments), department heads, direct manager, reporting-line managers, form people fields, and environment-scoped groups**.
- **Preview resolved people and match reasons (Pro)**: Click **Preview users** on any step, pick a sample applicant, and immediately see who matches and **why each person matched** (such as *"East China Sales department head"*)—catching empty steps or misconfigured rules before rollout.
- **Environment-isolated named users**: Specific people picked in the designer stay local to the current environment and are never exported into flow packages, preventing test accounts from leaking into production.

### Five approval modes, candidate limits, and empty-assignee handling

- **Five modes plus deduplication**:
  - **Any one**, **Unanimous** (all must approve; any rejection ends the request), and **Sequential** (ordered review)—available in both Community and Pro.
  - **Percentage vote** (e.g., ≥ 60% approvals, rounded up), **Headcount vote** (passes once required votes are reached; fails early when remaining seats cannot reach the threshold), and **automatic deduplication of consecutive duplicate approvers**—available in Pro.
- **Candidate restrictions (Pro)**: Limit which users are eligible to receive transfers, added signers, admin reassignments, or handovers on sensitive steps.
- **Empty-assignee policy**: When dynamic routing resolves to zero active users, Community blocks the transition with an error; Pro defaults to sending the task to the administrator's **Needs a handler** queue (and notifies admins to assign someone), with options to **auto-approve** or block with an error.
