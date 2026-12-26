---
title: Project Memory
metaDescription: Store confirmed business constraints, hard-won lessons, and external reference pointers directly in your repository so every member and Agent reuses them.
---

**Project Memory** captures confirmed business rules, technical constraints, and lessons learned during development and acceptance directly inside your code repository. Whenever a different team member or AI model picks up a future task, Agents load these memories automatically so you never have to repeat the same rules in every task prompt.

## Where memories come from

Project memories are stored as individual files under `.nb-studio/memory/` in your code repository. They go through normal code review and merge alongside the task's pull request, and subsequent tasks in that repository read them automatically.

| Type | What it captures | Example |
| --- | --- | --- |
| Feedback | Team-confirmed practices and corrections | Every Tier C supplier order requires approval regardless of amount |
| Project | Architectural decisions and constraints not obvious from code alone | Number database migrations strictly in merge order |
| Reference | Pointers to authoritative resources outside the repository | Refer to the Supplier Scoring Sheet in the Knowledge Base for rating weights |

Memories should not duplicate what is already clear from the codebase, `README`, or `AGENTS.md`. Ephemeral task progress, execution logs, secrets, and personal information never belong in Project Memory. Use the [Knowledge Base](knowledge-base.md) for living business documentation edited by the team, and [Skills](skills.md) for standardized development and review procedures.

## Review and edit

Open **Develop › Project Memory** in the sidebar and choose a project and repository, or browse directly from the project's **Memory** tab. Filter entries by type or search by keyword, then click any entry to read its full content and see the source commit that introduced it.

![Browse shared Project Memory entries for a repository](https://static-docs.nocobase.com/studio-en-memory-20261111-normal-2x.webp)

Whenever you state a lasting rule in a task comment or session, the Agent evaluates whether it belongs in Project Memory and adds or updates the corresponding file in the task's PR for team review:

```prompt
Remember this project rule: all exported reports must default to the company timezone and append the export date to the filename. Update Project Memory so future export features follow this standard.
```

## Clean up outdated memories

When an existing memory conflicts with newer code, Agents revise or remove it as part of the relevant task PR. You can also ask an Agent in a task comment to clean up stale entries, or open a PR to delete the corresponding files under `.nb-studio/memory/` manually.

In multi-repository projects, each repository maintains its own `.nb-studio/memory/` directory. Entries follow the repository's language convention (defaulting to English if unspecified). Keeping each repository under 50 entries and each entry under 4 KB ensures fast, accurate retrieval.
