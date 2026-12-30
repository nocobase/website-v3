---
title: Best practices guide
metaDescription: Separate My Sessions and My Tasks, follow the three-step design, execution, and acceptance flow, and prepare self-contained task briefs for NocoBase Studio.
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

No bulky stage gates or manual handoffs—daily development simplifies to three clear steps (see [PR Previews](../configure/pr-previews.md) and [Accept and merge](../use/accept.md)):

<div class="sbp-steps">
  <div class="sbp-step">
    <div class="sbp-step-num">01</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Agent solution design</div>
        <span class="sbp-badge sbp-badge-primary">My Sessions</span>
      </div>
      <p>Discuss requirements, boundaries, and the implementation plan with an Agent in <strong>My Sessions</strong>, attaching a lightweight prototype following NocoBase frontend conventions when UI changes apply. <strong>Confirm the implementation plan is complete with zero open items</strong> before writing the self-contained brief, acceptance criteria, and starting tasks.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">02</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Agent execution</div>
        <span class="sbp-badge sbp-badge-info">My Tasks</span>
      </div>
      <p>Start the task so the Lead Agent coordinates coding, checks, and preview builds autonomously. Avoid casual chatter during execution—if the task enters <strong>Blocked</strong> or needs a mid-run change, reply with a specific directive; settle complex questions in <strong>My Sessions</strong> first.</p>
    </div>
  </div>
  <div class="sbp-step">
    <div class="sbp-step-num">03</div>
    <div class="sbp-step-body">
      <div class="sbp-step-head">
        <div class="sbp-step-title">Agent acceptance</div>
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
          <p>Verify real pages and business flows in the <strong>preview environment</strong>; use <strong>My Sessions</strong> with an Agent when diagnosing edge cases, then merge once confirmed.</p>
        </div>
      </div>
    </div>
  </div>
</div>

## Four essential guidelines for solution design

<p class="sbp-desc">Execution quality is capped by the input handed over in step 1. Keep these four rules intact:</p>

<div class="sbp-grid-2">
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Rule 01</span>
      <div class="sbp-rule-title">Leave no context out</div>
    </div>
    <p>Each task executes independently and cannot guess implicit decisions discussed in a session unless they are written into the task.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Do</span>Make the brief self-contained: goal, scope, non-goals, and acceptance criteria.</div>
      <div><span class="sbp-no">Avoid</span>Writing a one-line title and expecting the task to infer rules or constraints.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Rule 02</span>
      <div class="sbp-rule-title">Finalize the plan with zero open items; skip bulky docs &amp; ZIPs</div>
    </div>
    <p>Settle every decision with zero TBD items before starting. Write core logic, field rules, and acceptance criteria directly in the body, with at most a lightweight prototype.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Do</span>Put the finalized plan directly in the task body (zero TBD) + a lightweight single-page prototype.</div>
      <div><span class="sbp-no">Avoid</span>Starting with unresolved questions or dropping a huge doc or <code>.zip</code> archive for the task to unpack.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Rule 03</span>
      <div class="sbp-rule-title">Do not paste external links directly</div>
    </div>
    <p>Isolated runtimes lack your personal login session to read restricted links, and external documents can drift over time.</p>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Do</span>Digest external references in <strong>My Sessions</strong> first and paste confirmed conclusions into the task body.</div>
      <div><span class="sbp-no">Avoid</span>Dropping wiki, doc, or Figma URLs as the task's only specification.</div>
    </div>
  </div>
  <div class="sbp-rule">
    <div class="sbp-rule-head">
      <span class="sbp-rule-num">Rule 04</span>
      <div class="sbp-rule-title">Follow NocoBase frontend conventions in prototypes</div>
    </div>
    <p>Align prototypes with the existing UI system from day one to avoid mismatched styles, custom wrappers, or rework.</p>
    <div class="sbp-pills" aria-label="NocoBase frontend conventions">
      <span class="sbp-pill">shadcn/ui primitives</span>
      <span class="sbp-pill">Semantic tokens</span>
      <span class="sbp-pill">Single PageHeader action</span>
      <span class="sbp-pill">DataTable + … row menu</span>
      <span class="sbp-pill">Sheet / Dialog / AlertDialog</span>
    </div>
    <div class="sbp-dodont">
      <div><span class="sbp-ok">Do</span>Reuse standard layouts, primitives, and theme tokens so code translates cleanly.</div>
      <div><span class="sbp-no">Avoid</span>Inventing bespoke styling that conflicts with the rest of the application.</div>
    </div>
  </div>
</div>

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
    </tbody>
  </table>
</div>

## Reusable task description template

<p class="sbp-desc">After finalizing the design in <strong>My Sessions</strong> with zero open items, use this template so context is complete and Gate 1 self-checks have clear criteria.</p>

```markdown title="Task description template (Markdown)"
## Background and goal
- Problem to solve and expected outcome (one sentence on core value)

## Implementation plan (finalized, no open items)
- Affected pages / modules / APIs / tables: list explicitly
- Core business rules and interaction logic (fully settled, zero TBD items):
  1. Rule 1 (key fields, state transitions, permissions)
  2. Rule 2 (validation messages, empty states, edge cases)

## Out of scope
- Explicitly list what will not change to prevent scope drift

## Lightweight prototype (optional)
- Attach a concise single-page prototype following NocoBase frontend conventions (shadcn/ui, semantic tokens, standard layout)
- Do not attach bulky PRDs, ZIP archives, or restricted external links

## Acceptance criteria (task self-check + preview verification)
1. [Behavior] Concrete, verifiable behavior and expected outcome
2. [UI / conventions] Follows NocoBase frontend conventions across light/dark themes and narrow viewports
3. [Edge cases / permissions] Invalid input and unauthorized access behave as specified
4. [Delivery] Required checks pass and the preview environment verifies all items above
```

<div class="sbp-summary" aria-label="Quick summary">
  <div class="sbp-summary-item">
    <strong>My Sessions = Think &amp; decide</strong>
    <span>Discuss requirements, investigate issues, finalize plans, and assist acceptance here.</span>
  </div>
  <div class="sbp-summary-item">
    <strong>My Tasks = Execution sub-agent</strong>
    <span>Send finalized plans and concrete directives only—no chatter or open questions.</span>
  </div>
  <div class="sbp-summary-item">
    <strong>Clean input = Right first time</strong>
    <span>Zero open items, complete context, no bulky archives or raw links, prototypes aligned with NocoBase UI rules.</span>
  </div>
</div>
