---
title: Skills
metaDescription: "Manage versioned Agent Skills packages in NocoBase 3: understand how skills attach to Chat Agents and Coding Agents via global attachment or business scopes, edit live or import/export zip archives, and compare or roll back versions safely."
---

**Skills** lets teams package business SOPs, SLA policies, approval checklists, customer-reply standards, and helper scripts so online [Business agents](business-agents.md) (Chat Agents and Coding Agents alike) consistently follow the same rules—without repeating prompts in every conversation or editing source code when policies change.

- **Admin management**: **System settings › AI › Skills** (`/main/settings/skills`)

![System settings › AI › Skills list displaying skill names, descriptions, global attachment badges, file counts, versions, and timestamps](/assets/manual/foundation/agents/skills-list.webp)

## How skills attach to business agents

New administrators often look inside **System settings › AI › Agents** for a per-agent skill checklist. In NocoBase 3, **individual agent detail pages do not attach skills one by one**. Instead, skills attach by **scope** in two ways:

1. **One-click Global attachment (applies to every online agent)**:
   Open any skill's detail page and turn on **Global attachment** under **Attachments** (saves immediately). From that moment on:
   - Every new **Chat Agent** conversation started from the chat panel automatically loads all globally attached skills;
   - Every new **Coding Agent** run dispatched to a runtime receives all globally attached skills by default.
   Globally attached skills show a **Global** badge in the list.
2. **Targeted attachment by module, project, or dedicated entry**:
   If a rule should apply only in one context—such as loading `order-approval-check` exclusively for the order approval pre-review entry, or loading project-specific conventions only inside one project or working directory—leave **Global attachment off** and ask your Coding Agent to bind that skill to the target business scope, project, or entry point. All active bindings are displayed under **Attachments** on the skill detail page.

### Precedence and on-demand reading

- **Three-layer override order**: When multiple layers attach skills with the same `name`, more specific layers override broader ones:
  ```text
  Global attachment → Business scope (module, project, or dedicated entry) → Workdir
  ```
- **Loaded on demand**: Online agents first see each attached skill's `name` and `description` from `SKILL.md` front matter and read the full body or `references/` and `scripts/` files only when the task calls for them—keeping unrelated rules out of the prompt context.

## Package layout and limits

Skills follow the open **Agent Skills** directory standard and support both live workbench editing and `.zip` import/export for backup or migration:

- **`SKILL.md` (required)**: YAML front matter declaring unique `name` (folder name) and `description` (telling agents when to read it), followed by instructions (`200 KB` max).
- **`references/`, `scripts/`, `assets/` (optional)**: Reference tables, executable helper scripts, and template files (up to 200 supporting files, `5 MB` per file, `20 MB` total per skill, `25 MB` max `.zip` upload). Files are deduplicated on [File storage](file-storage.md); empty directories are not saved.

## Version history, rollback, and permissions

- **Immutable versions & safe rollback**: Every save or zip import creates a new version with optimistic conflict detection, and online agents always read the latest version. Use **Compare** for file-by-file diffs; **Restore** saves the chosen snapshot forward as `vN+1` without erasing intermediate history.
- **Role split**: Viewing, exporting, and comparing require skill view permission; creating, importing, deleting, and toggling global attachment require skill manage permission; editing existing skills can additionally be granted to domain owners via business permissions.

## Skills vs. Knowledge base

- **[Skills](skills.md)**: Rules and procedures telling agents *how to work* (approval checklists, reply guardrails, output formats, helper scripts), read on demand according to scope and description.
- **[Knowledge base](knowledge.md)**: Reference documentation for both *people and agents to search* within permissions (company policies, product manuals, PDF/Office files), retrieved and cited on demand.

## Creating and binding a skill with your Coding Agent

```prompt
Create a business skill named order-approval-check instructing our Approval Agent to verify, in order, whether the discount exceeds 15%, whether the customer has invoices overdue by more than 30 days, and whether inventory meets the delivery date, returning a structured Summary / Risks / Recommendation block and never approving or rejecting on the approver's behalf.
Do not attach it globally—bind it only to the Approval Agent entry on the Order Approval detail page.
```

## Related documentation

- Configure the online assistants that read skills: [Business agents](business-agents.md)
- Store searchable team policies and reference files: [Knowledge base](knowledge.md)
- Configure the underlying disk for skill assets: [File storage](file-storage.md)
- Developer guide for skill scope binding: [Develop › Agents plugin](../../core/using-plugins/agents-and-knowledge/agents.md)
