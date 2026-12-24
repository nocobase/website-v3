---
title: Overview
metaDescription: "Overview of NocoBase 3 Approvals (Community and Pro): visual design, online AI building, Git delivery, approval center vs. admin management, edition boundaries, and core safety guarantees."
---

NocoBase 3 includes built-in enterprise **Approvals**: self-contained forms linked to your business data, dynamic routing by organization structure and business rules, server-enforced per-step field permissions, and versioned releases—publishing a new version does not affect requests already in progress.

![Settings › Approvals designer showing the active version, Ask Agent, Simulate submission, discount-based branches, and step reviewer configuration](https://static-docs.nocobase.com/v3/manual/foundation/approvals-designer.webp)

## Three ways to build and ship approvals

Different roles can build approvals the way they work best, all on top of the same engine and data model:

- **Visual designer (Pro)**: Configure form fields, drag approval, task, branch, and CC steps, and set field permissions, assignees, and notifications directly in the admin console.
- **Online AI builder (Pro)**: Describe what you need in plain language inside the browser—the approvals assistant builds or edits forms, branches, permissions, and notifications into a candidate draft for you to review and activate.
- **Coding Agent & Git delivery (Community & Pro)**: Keep approval definitions alongside your application source code so your Coding Agent can author flows, external integrations, and automated tests for Git review and deployment.

## Two entry points

- **Approval center (available to all signed-in members)**: Open **Approvals** from the main sidebar to switch into the dedicated approval workspace—start requests, handle pending tasks, track submissions and drafts, review history, check CC'd items, and manage **Approval delegation** (Pro).
- **Approval management (administrators)**: Open **Settings › Approvals** to manage **Flows** (inspect or design forms, flows, notifications, version history, and Git deliveries) and **Documents** (view all requests, handle unassigned queues, reassign tasks, terminate requests, and run bulk handovers).

## Community vs. Pro capabilities

Community ships the complete runtime engine, approval center, and read-only admin inspector; Pro adds the visual designer, online AI builder, advanced routing and voting, external writeback, and delegation/handover on the exact same data:

| Area | Community (open source) | Pro (commercial extension) |
| --- | --- | --- |
| **Approval center & handling** | Start requests, drafts, pending tasks, started by me, handled by me, CC'd to me (manual read/unread), approve/reject/complete/return/withdraw/cancel/comment, admin terminate | Adds personal **transfer**, pre/post **add signer**, **admin reassignment**, reminders, **business Agent pre-review**, **printing** (standard or custom templates), and **CSV export** |
| **Forms & flow building** | Git-based delivery and startup import; full **read-only flow viewer** (basic info, form preview, flowchart, step list, notifications, documents, version switching, people assignment, deleting unused versions/flows) | Adds **visual designer** (form editor, import from business tables, canvas/list/events/code views), **online AI builder** (form completion & Ask Agent), and online package import/export |
| **Routing, voting & rules** | Named people, roles, applicant (with optional self-auto-approve); any-one, unanimous, sequential; return to applicant, previous step, or any visited step; block on empty assignee | Adds dynamic routing by org structure, reporting line, or form fields, **live assignee preview with match reasons**, **percentage/headcount voting**, consecutive deduplication, **per-step candidate restrictions**, and admin queue or auto-approve on empty assignee |
| **Versioning & testing** | Immutable version isolation, version history, activation/rollback, pause new submissions, delete unused versions and empty flows | Adds **copy version**, **simulate submission**, **in-app automated test runner**, and **version diff** |
| **Notifications, hooks & ops** | Per-step field permissions, 8 app-wide notification templates; runtime execution of Git-delivered hooks | Adds flow/step notification overrides, online event hook management, **reliable external database writeback with retry**, **custom step pages**, **personal delegation**, **bulk task handover**, and **bulk approver replacement** |

## Three core safety guarantees

- **Open requests stay isolated**: The moment a version receives its first real submission, it locks permanently. Every future edit goes into a new version so open requests finish on the exact form and flow they started with.
- **People activate every release**: Online AI edits, uploaded packages, and Git imports all land as candidate drafts—never silently replacing production. An authorized administrator reviews the changes and clicks **Use this version** to go live.
- **Agents advise; people decide**: Business agents can inspect related orders, customer credit, or inventory and post pre-review notes on the timeline, but starting, approving, rejecting, withdrawing, canceling, and transferring always require a real person.

## Guide map

1. **[Approval center & daily tasks](participate.md)**: End-user and reviewer guide—the five views, handling actions, withdraw vs. cancel, transfers/add signers/reassignment, Agent pre-review, printing, and export.
2. **[Forms, flows & builders](form-and-flow.md)**: Admin builder guide—building with online AI, form design and business table snapshots, per-step field permissions, dynamic routing preview, and five approval modes.
3. **[Versioning, testing & release](versions-and-release.md)**: Release guide—version lifecycle, open-request isolation, simulation, automated tests, version diff, one-click rollback, and Git delivery collaboration.
4. **[Notifications, hooks & operations](notifications-and-operations.md)**: Integration and ops guide—8 notification events and 3-tier overrides, pre-submit checks and reliable external writeback, personal delegation, bulk handover, approver replacement, and permissions/audit.
