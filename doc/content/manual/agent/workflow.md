---
title: Continuous development and collaboration
metaDescription: "Keep a NocoBase app reliable across iterations with coding agents: prototype in HTML first, verify in the browser, persist project rules, and run cross-model reviews."
---

Building the first feature is only the beginning. Real business software goes through repeated rule changes, handoffs, and long-term maintenance. Following this workflow reduces rework, catches business and permission mismatches early, and keeps multi-session collaboration predictable.

## Align on scope and prototype in HTML

Avoid packing an entire system into one prompt. Split work by business module and deliver one clear scope at a time:

1. **Align on business rules first**: Discuss roles, data, workflows, and permissions with your coding agent. For larger projects, you may optionally save agreed decisions in a design note (such as `docs/design.md`) and point to it from `AGENTS.md` so future sessions can reference it—this is a helpful convention, not a requirement.
2. **Generate an HTML prototype before coding (strongly recommended)**: Page layouts, column density, and form interactions are hard to settle in plain text alone. Ask your coding agent to build a **single-file HTML prototype** you can open and click through in the browser first, adjust the UI until it feels right, and only then implement the real frontend and backend code.
3. **Review a plan before major edits**: Before any new feature or large change, ask the agent to outline what it will touch, open decisions, and how it will verify the result.

## Verify in the browser and give concrete feedback

Passing automated tests does not guarantee business rules or permissions are right. Always verify in the running app:

- **Test with real business roles**: Do not verify only as the system administrator. Sign in as a regular role to check hidden menus, row-level data isolation, and blocked sensitive actions.
- **Report issues with facts**: Give four details—**which account, what steps, actual result, and expected result**—instead of vague feedback.
- **Commit after each milestone**: Small Git commits make diffs easy to review and roll back.

## Persist rules and hand off to new sessions

Start a fresh coding agent session once a task finishes rather than letting one long thread accumulate noise:

- **Save recurring conventions**: Store project-wide rules (such as numbering formats, rounding rules, or discount thresholds) in `.agents/rules/` and list them in `AGENTS.md`. Every new session, developer, or model follows them automatically.
- **Hand off cleanly**: In a new session, ask the agent to read `AGENTS.md`, any existing design notes, and recent commits to summarize progress before taking the next task.

## Review code with a second model

A single model can miss its own blind spots. Before merging or releasing important changes, open a read-only review session with a model from another provider:

```prompt
Review the current uncommitted changes against AGENTS.md. Check permission boundaries, data integrity, and potential bugs. List findings by severity without modifying code.
```

Address the real issues, re-run tests, and verify the affected flows in the browser.

## Next steps

- Verify built-in capability reuse and customize standard pages locally: [Reusing and customizing built-in capabilities](built-in-capabilities.md)
- Copy ready-to-use prompts by development and operations stage: [Common prompts](prompts.md)
