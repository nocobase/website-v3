---
title: Best practices guide
metaDescription: Separate My Sessions and My Tasks, set turnaround expectations, combine local Coding Agents with Studio acceptance, batch small tasks, and reuse development and PR acceptance templates.
---

<p class="sbp-lead">Effective collaboration in Studio relies on a clear boundary: <strong>My Sessions is for discussing requirements, finalizing plans, and assisting with acceptance; My Tasks is strictly for execution.</strong> Treat every task as an execution-only sub-agent, and daily development narrows into a fast three-step loop.</p>

## Two core workspaces with clear boundaries

Knowing when to talk in [My Sessions](../join/runner-agent.md) and when to dispatch to [My Tasks](../use/my-tasks.md) is the foundation of using Studio well.

<div class="sbp-grid-2">
  <div class="sbp-card sbp-card-session">
    <div class="sbp-card-head">
      <div class="sbp-card-title">My Sessions</div>
      <span class="sbp-badge sbp-badge-primary">Main chat · Think &amp; decide</span>
    </div>
    <p class="sbp-card-sub">For <strong>requirements, problem analysis, solution design, and assisted review</strong>.</p>
    <ul class="sbp-list">
      <li>Clarify ambiguous requests, business context, scope, and non-goals</li>
      <li>Investigate root causes and compare technical or UX options</li>
      <li>Finalize the execution plan, lightweight prototype, and acceptance criteria</li>
      <li>Split and create tasks, and help verify issues during acceptance</li>
    </ul>
    <div class="sbp-card-foot"><strong>Style:</strong> Explore freely, ask follow-ups, and resolve every uncertainty here.</div>
  </div>
  <div class="sbp-card sbp-card-task">
    <div class="sbp-card-head">
      <div class="sbp-card-title">My Tasks</div>
      <span class="sbp-badge sbp-badge-info">Sub-agent · Pure execution</span>
    </div>
    <p class="sbp-card-sub">For <strong>receiving a clear plan and delivering end to end</strong>.</p>
    <ul class="sbp-list">
      <li>Lead Agent orchestrates steps and dispatches execution Agents</li>
      <li>Runs checks, builds, and deploys the PR preview environment</li>
      <li>Self-checks the result against the task's acceptance criteria first</li>
      <li>Publishes the delivery report and preview link and moves to <strong>In Review</strong></li>
    </ul>
    <div class="sbp-card-foot"><strong>Style:</strong> Give concrete, unambiguous directives—<strong>avoid open questions</strong>.</div>
  </div>
</div>

<div class="sbp-callout" role="note">
  <div class="sbp-callout-title">Core rule: treat each task as an execution-only sub-agent—never discuss requirements inside a task</div>
  <p>Tasks run asynchronously across orchestrated steps. Chatting about requirements, debating minor details, or asking open questions inside a task creates <strong>long turnaround times on every round-trip</strong> and often drives premature edits that <strong>miss the mark and cause rework</strong>.</p>
  <p><strong>What to do instead:</strong> move all discussion, investigation, and tradeoffs back to <strong>My Sessions</strong>; return to the task only with a concrete directive.</p>
</div>

## Collaboration model: one main session dispatching multiple execution tasks

::figure studio-best-practices-style+studio-sessions-and-tasks | My Sessions converges requirements into finalized plans and dispatches them; Tasks 1, 2, and 3 execute independently.

## Simplified three-step development flow

Daily development follows three clear steps (see [PR Previews](../configure/pr-previews.md) and [Accept and merge](../use/accept.md)):

<div class="sbp-steps">
  <div class="sbp-step">
    <div class="sbp-step-num">01</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Solution design</div>
        <span class="sbp-badge sbp-badge-primary">My Sessions</span>
      </div>
      <p>Discuss requirements, boundaries, and the plan with an Agent in <strong>My Sessions</strong>, attaching a lightweight prototype aligned with your project's frontend conventions when UI changes apply. <strong>Confirm the plan is complete with zero open items</strong> before writing the self-contained brief, acceptance criteria, and starting tasks.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">02</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Agent execution</div>
        <span class="sbp-badge sbp-badge-info">My Tasks</span>
      </div>
      <p>Start the task so the Lead Agent coordinates coding, checks, and preview builds autonomously. Avoid casual chatter during execution—if the task enters <strong>Blocked</strong> and needs a decision, work out the options in <strong>My Sessions</strong> first, then reply to the task with a clear directive.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">03</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Self-check and human acceptance</div>
        <span class="sbp-badge sbp-badge-success">My Tasks &amp; My Sessions</span>
      </div>
      <p>Acceptance runs through two gates—Agent self-check inside the task first, human sign-off in preview second:</p>
      <div class="sbp-substeps">
        <div class="sbp-substep">
          <div class="sbp-substep-label">Gate 1 · Task self-check</div>
          <p>Before moving to <strong>In Review</strong>, Agents check every item in the task's <strong>acceptance criteria</strong>, pass checks, and attach the delivery report and preview link.</p>
        </div>
        <div class="sbp-substep">
          <div class="sbp-substep-label">Gate 2 · Human preview review (Agent-assisted)</div>
          <p>Confirm the preview reflects the latest commit, then test core flows and permissions as <strong>real business roles</strong> (using <strong>My Sessions</strong> when diagnosing edge cases). If sending a task back, state the <strong>account used, steps taken, actual result, and expected result</strong>; merge once verified.</p>
        </div>
      </div>
    </div>
  </div>
</div>

## Four essential guidelines for solution design

<p class="sbp-desc">Execution quality depends heavily on the brief handed over in step 1. Check these four rules before starting a task:</p>

<div class="sbp-grid-2">
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Rule 01</span>
      <div class="sbp-rule-title">Keep briefs self-contained with zero TBD—cover permissions and edge cases</div>
    </div>
    <p>Each task executes independently and cannot recall implicit session agreements. Settle every decision with zero TBD items before starting, explicitly covering <strong>permissions, impact on existing data, out-of-scope items, and verifiable acceptance criteria</strong>.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Do</span>Put goals, scope, permission and legacy-data rules, and testable acceptance criteria directly in the brief.</div>
      <div><span class="sbp-no">Avoid</span>Writing only a one-line title or happy path and leaving open questions for the task to guess.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Rule 02</span>
      <div class="sbp-rule-title">Read the codebase first and reuse existing capabilities</div>
    </div>
    <p>Select the target project in <strong>My Sessions</strong> and have the Agent inspect existing tables, components, and built-in capabilities (such as permissions, approvals, and file storage) before designing changes—so plans fit the real architecture instead of reinventing wheels.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Do</span>Have the session Agent inspect the current codebase and identify reusable modules before finalizing the plan.</div>
      <div><span class="sbp-no">Avoid</span>Designing without selecting the project or guessing APIs and tables from memory.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Rule 03</span>
      <div class="sbp-rule-title">Digest materials in My Sessions; skip bulky docs, ZIPs, and restricted links</div>
    </div>
    <p>Isolated runtimes lack your personal login session to open restricted links, and external docs can drift over time; bulky multi-page PRDs or <code>.zip</code> archives also bury key constraints and invite misreads.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Do</span>Digest external docs, specs, or archives in <strong>My Sessions</strong> first and paste concise confirmed conclusions into the task body.</div>
      <div><span class="sbp-no">Avoid</span>Attaching huge PRDs or <code>.zip</code> files, or dropping wiki, doc, or Figma URLs as the only specification.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Rule 04</span>
      <div class="sbp-rule-title">Prototype UI changes first and follow project frontend conventions</div>
    </div>
    <p>Layouts and complex interactions are hard to align through text alone—generate a lightweight single-page HTML prototype in <strong>My Sessions</strong> first, aligned with your project's UI system. For NocoBase apps, this typically means reusing:</p>
    <div class="sbp-pills" aria-label="Example project frontend conventions">
      <span class="sbp-pill">shadcn/ui primitives</span>
      <span class="sbp-pill">Semantic theme tokens</span>
      <span class="sbp-pill">Existing page layouts</span>
      <span class="sbp-pill">Standard form &amp; table patterns</span>
      <span class="sbp-pill">Consistent Dialog / Sheet usage</span>
    </div>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Do</span>Align layouts with a lightweight single-page prototype reusing existing components and theme tokens to cut rework.</div>
      <div><span class="sbp-no">Avoid</span>Describing complex UIs purely in text or inventing bespoke styling that conflicts with the rest of the app.</div>
    </div>
  </div>
</div>

## Practical scenarios and turnaround expectations

<p class="sbp-desc">Understanding why a single Studio task takes longer—and combining local Coding Agents with <strong>My Sessions</strong> at the right stage—reduces wait times and rework.</p>

### Why a Studio task takes longer

A local Coding Agent stops once it finishes writing code for one person. A standard Studio task automates the full team delivery pipeline in the background (see [Workflows](../project/workflows.md)):

- **End-to-end automated pipeline**: Sets up an isolated branch, loads project skills and memory, drafts a plan when needed, implements changes and automatically fixes failed repository checks, runs an **independent cross-model review from another provider**, deploys a live PR preview, and self-checks against acceptance criteria before compiling the delivery report.
- **What you gain**: Longer asynchronous turnaround per task buys hands-off parallel execution and team-grade delivery reliability, freeing people to focus on design and acceptance.
- **How to speed up small changes**: Switch low-risk edits (such as copy or label updates) to the **Lightweight** workflow in task properties, and enable **No preview required** when no live UI preview is needed (see [PR Previews](../configure/pr-previews.md)).

### Build the foundation with a local Coding Agent, then accept in Studio

Different stages need different balances of instant feedback and governance—you do not have to force every stage into one mode:

- **0-to-1 foundation and heavy exploration**: Initial scaffolding, core page layouts, and rapid prototyping benefit from real-time iteration with a local Coding Agent. Once the foundation is working, push it to the repository and open a PR so Studio handles automated checks, independent cross-model review, and live PR preview acceptance (see the [Existing PR acceptance task template](#existing-pr-acceptance-task-template)).
- **1-to-N ongoing delivery and team collaboration**: Once the base is stable, run everyday features, bug fixes, and parallel team work through Studio's **My Sessions → My Tasks → Preview acceptance** loop. You can also connect your local Coding Agent to Studio via `nb-studio` to check tasks and create issues (see [Use a local Coding Agent](../join/local-agent.md)).

### Split large work into independently verifiable business slices

Avoid packing an entire module into one huge task (oversized PRs, repeated review rejections, hard-to-verify previews) or splitting mechanically by layer ("Task 1 backend, Task 2 frontend", where Task 1 cannot be verified end to end and Task 2 sits waiting).

- **Slice by end-to-end verifiable loops**: Aim for each task to deliver a small, complete user-facing slice that can be demonstrated and accepted on its own in a live preview.
- **Chain order with prerequisites, parallelize only non-overlapping work**: When one slice depends on another, configure **prerequisites** in task properties (see [Raise a request](../use/raise-a-request.md)), and run tasks in parallel only when they touch separate files.

### Batch small tasks with an Agent

After a round of testing, small fixes often pile up (copy tweaks, alignment polish, extra filters). Instead of filling out forms and tracking each one by hand, hand the whole list to an Agent in **My Sessions** (or a local Coding Agent connected via `nb-studio`):

- **Group edits touching the same page or module into one task**: Avoid opening multiple concurrent PRs against the same files, which causes repeated merge conflicts and multiplies review and preview build time.
- **Split independent items in bulk for parallel execution**: Let the Agent draft briefs and acceptance criteria and create the tasks in one batch, pairing low-risk tweaks with the **Lightweight** workflow; then ask the Agent in **My Sessions** to summarize status and items awaiting acceptance across the linked task list.

### Ask an Agent in My Sessions when a task is blocked

When a task enters **Blocked** with a **Needs you** card and you are unsure about business impact, implementation trade-offs, or root causes, do not reply with an open question in the task thread—each round-trip inside a task re-triggers orchestration and adds long waits.

- **Consult with full task context**: Click **Ask Agent** in the top-right corner of the task page (preloaded with that task's context; see [Follow progress](../use/follow-progress.md)), or type `#<task-ID>` in your topic session to pull the blocked task in.
- **Decide first, instruct second**: Have the session Agent read the code and run logs, explain the blocker, and compare options with trade-offs; once you decide, post a clear directive back to the blocked task.

### Capture recurring rules in Skills, Knowledge Base, and Project Memory

Repeating the same coding standards and business constraints in every task brief wastes effort and invites omissions. Store lasting rules where future tasks pick them up automatically:

- **Coding, UI, and review standards**: Save them as [Skills](../project/skills.md) and attach them as standing project skills so you do not have to restate conventions per task.
- **Long-term policies and reference docs**: Maintain them in the [Knowledge Base](../project/knowledge-base.md) for shared human and Agent access with clear permissions.
- **Settled rules and pitfalls from delivery**: Capture them in [Project Memory](../project/project-memory.md) alongside PRs so context carries over across owners and models, and prune outdated entries periodically.

## Communicating inside tasks: directives vs. open questions

<p class="sbp-desc">Before replying in a task, ask yourself: "Does this contain an open question or undecided choice?" If yes, take it to <strong>My Sessions</strong> first.</p>

<div class="sbp-table-wrap">
  <table class="sbp-table">
    <thead>
      <tr>
        <th style="width:18%">Situation</th>
        <th style="width:40%">Avoid (asking / chatting in a task)</th>
        <th style="width:42%">Prefer (decide in session, send a directive)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>UI interaction</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>"Should this creation form use a dialog or a side drawer? Which feels better?"</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>"Change the creation form from a Dialog to a right-side medium Sheet with the same fields; close it and refresh the list on submit."</td>
      </tr>
      <tr>
        <td>Preview bug</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>"Clicking Save does nothing in preview—is the API failing or is the frontend skipping it? Can you check?"</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>Diagnose in <strong>My Sessions</strong> first, then instruct: "Fix the Save button: show field validation errors when invalid, and submit the API request when valid."</td>
      </tr>
      <tr>
        <td>Mid-run scope change</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>"Could you also see if batch export can be added? Skip it if it is too much work."</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>Decide in <strong>My Sessions</strong> whether to include it or split a task; if included, state: "Add a CSV export button to the list toolbar exporting only filtered rows with list view permission."</td>
      </tr>
      <tr>
        <td>Blocked decision</td>
        <td class="sbp-bad"><span class="sbp-mark-bad">✕</span>"This is blocked—between Option A and Option B, which affects existing APIs less? I'm not sure."</td>
        <td class="sbp-good"><span class="sbp-mark-good">✓</span>Compare options in <strong>My Sessions</strong> first, then reply with the decision: "Use Option A: keep existing API fields for backward compatibility, make the new field optional, and add unit tests."</td>
      </tr>
    </tbody>
  </table>
</div>

## Reusable task description template

### Standard development task template

After finalizing the design in **My Sessions** with zero open items, use this template so context is complete and Gate 1 self-checks have clear criteria.

```markdown title="Standard task description template (Markdown)"
## Background and goal
- Problem to solve and expected outcome (one sentence on core value)

## Implementation plan (finalized, no open items)
- Affected pages / modules / APIs / tables: list explicitly (non-engineering owners can ask the session Agent to fill in technical paths from the codebase)
- Core business rules and interaction logic (fully settled, zero TBD items):
  1. Rule 1 (key fields, state transitions, permissions)
  2. Rule 2 (validation messages, empty states, edge cases)

## Out of scope
- Explicitly list what will not change to prevent scope drift

## Lightweight prototype (optional, when UI changes apply)
- Attach a concise single-page prototype following your project's frontend conventions (for NocoBase apps, shadcn/ui components and semantic tokens)
- Do not attach bulky PRDs, ZIP archives, or restricted external links

## Acceptance criteria (task self-check + preview verification)
1. [Behavior] Concrete, verifiable behavior and expected outcome
2. [UI / conventions] (When UI changes apply) Follows your project's frontend conventions across themes and narrow viewports
3. [Edge cases / permissions] Invalid input and unauthorized access behave as specified
4. [Delivery] Required checks pass and the preview environment verifies all items above
```

### Existing PR acceptance task template

After finishing initial implementation locally with a local Coding Agent and pushing a PR, create an acceptance task with this structure and link that PR to the task so Agents **run checks, independent cross-model review, preview verification, and fixes directly on the existing PR branch without opening a duplicate PR**:

```markdown title="Existing PR acceptance task template (Markdown)"
## Existing PR and background
- Target repository and PR: <repo> #<PR-number> (branch: <head-branch> -> <base-branch>)
- Execution directive: Base implementation is already pushed to this PR; run checks, independent cross-model review, and fixes directly on this PR branch—do not create a new branch or re-implement from scratch
- Goal: One sentence stating the problem this PR solves and its business value

## Scope of changes and verification setup
- Affected pages / modules / APIs / tables: list the key areas changed
- Verification prerequisites and entry points: required environment variables or seed data, starting page/menu, and test role accounts
- Verified locally: e.g. unit tests and core local UI flows
- Needs Studio verification: e.g. multi-role permissions, edge-case inputs, and live PR preview checks

## Review and fix requirements
- Cross-model review focus: business rule accuracy, permission escalation risks, data compatibility and regressions, project code and UI conventions
- Issue handling: If required checks fail or review flags blocking issues, fix and push directly to this PR branch until checks pass and the preview reflects the latest commit
- Out of scope: Explicitly list items not to refactor in this PR to prevent scope creep

## Acceptance criteria (task self-check + preview verification)
1. [Behavior] Concrete core flows and expected outcomes to verify item by item
2. [Permissions / edge cases] Verify menus, data scope, and blocked unauthorized actions using real business roles (not only admin)
3. [UI / conventions] (When UI changes apply) Follows your project's frontend conventions across themes and narrow viewports
4. [Delivery] Required checks pass, independent review has no blocking items, and the live PR preview is accessible with a delivery report and evidence
```
