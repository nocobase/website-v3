---
title: Versioning, testing & release
metaDescription: "How NocoBase 3 Approvals handles version control and releases: immutable versions protecting open requests, simulation, in-app automated tests, version diff, one-click rollback, pausing submissions, and Git delivery."
---

One of the biggest risks in live business approvals is editing a rule and breaking dozens of open requests mid-flight. NocoBase 3 bundles each approval's **form fields, step field permissions, flowchart, routing rules, notification overrides, and event hooks** into an immutable version—so edits never disturb open requests, changes can be simulated and diffed before launch, and rollbacks take one click.

## Version lifecycle and open-request isolation

Each approval maintains a full version history with clear boundaries at every stage:

| Version state | Editable (Pro)? | Impact on requests |
| --- | --- | --- |
| **Draft / Candidate** | Fully editable, simulatable, and testable | Does not receive live submissions yet; every new draft, copy, online AI edit, uploaded package, or Git import starts here |
| **Active (unused)** | Still adjustable until the first real submission arrives | Handles all newly submitted requests |
| **Active (used)** | **Permanently locked (read-only)** | Freezes the moment the first real request is submitted; further changes must happen in a new or copied version |
| **Historical version** | Inspect, diff, copy, or re-activate | Stops taking new submissions, while **every open request started under it continues to finish on its original form and flow** |

## Three pre-release checks (Pro)

Before switching a new version live, administrators can verify every change safely inside the designer:

### 1. Simulate submission (zero database side effects)

Click **Simulate submission** in the top-right corner, pick a sample applicant, and fill in test values such as discount rate and order amount. Without creating a real request or locking the draft, the engine traces the exact branch taken, every step visited, and the exact people assigned at each step:

![Simulate submission dialog: choose a test applicant and enter discount and order values to trace the full approval path and resolved assignees without creating a real record](https://static-docs.nocobase.com/v3/manual/foundation/approvals-sim.webp)

### 2. Run automated tests in the designer

When an approval includes automated test cases (authored by developers or your Coding Agent to verify branches, vote thresholds, validations, and notifications), admins can run the suite directly in the designer and inspect pass/fail details per scenario—ensuring a tweak to one branch never regresses another.

### 3. Version diff

Open **Version history**, select a candidate version, and click **Compare with current version**. The diff dialog summarizes every change across steps, branch conditions, voting modes, field permissions, people assignments, and linked scripts before you sign off:

![Version diff dialog comparing candidate V3 against active V2 across steps, field permissions, voting rules, source files, and assignees](https://static-docs.nocobase.com/v3/manual/foundation/approvals-release.webp)

## Activating, copying, rolling back, and package import/export

- **Manual activation (Use this version)**: After reviewing simulation results, test runs, diffs, and any data tables touched by hooks, an authorized administrator clicks **Use this version** to route new submissions to it. Nothing ever replaces production silently.
- **Copy any historical version (Pro)**: Because used versions cannot be modified in place, click **Copy version** on any active or historical version to spin up an editable draft.
- **One-click rollback**: If a new release causes trouble, open Version history, pick the previous stable version, and click **Use this version**. New submissions switch back immediately while requests already submitted on the newer version finish cleanly on their own version.
- **Pause submissions**: Temporarily close an approval so no new requests can be started; all in-progress requests continue normally until completion.
- **Delete unused versions and empty flows**: Candidate versions with zero requests and flows with zero submitted records can be deleted cleanly in both Community and Pro; versions tied to historical records are protected permanently for audit integrity.
- **Import and export flow packages (Pro)**: Export any flow as a package directly from the admin console or upload a package into another environment (imported packages always land as candidate versions awaiting activation).

## Git-based delivery

For teams following structured dev → staging → production workflows, approval definitions can also live right inside the application repository for Git versioning, code review, and CI testing:

- **Imports always create candidates**: When an application starts up or builds with updated flow files from Git, it imports them as **candidate versions** and logs the commit SHA and import result under **Version history › Git deliveries**—never overwriting the version an operator activated in production.
- **Environment-isolated assignees**: Environment-specific people bindings stay separated so staging or test users never carry over into production approvals.
- **Two-way sync (Pro)**: Developers can pull, diff, and push draft versions between the local Git repository and the online designer.

> For repository layout, offline validation and test commands, and CLI sync details, see the developer guide on [Approvals extension development](../../../core/using-plugins/approvals/index.md).
