---
title: Skills
metaDescription: Maintain reusable Agent Skills packages under System settings › AI › Skills with the online workbench, zip import/export, global attachment priority, and immutable version diffing and restore.
---

Open **System settings › AI › Skills** (`/settings/skills`) to package team SOPs, SLA rules, troubleshooting checklists, tone guidelines, and helper scripts into reusable skills. Online agents read the latest skill automatically—no repeating rules in chat and no code redeploys when policies change.

![System settings › AI › Skills list showing skill names, descriptions, Global attachment badges, file counts, version numbers, and update timestamps](/assets/manual/foundation/agents/skills-list.webp)

Search by name or description, and filter by **All skills**, **Attached globally**, or **Not attached globally**.

## Skill structure and limits

Skills follow the open **Agent Skills** directory layout—a required `SKILL.md` entry file plus optional supporting files:

- **`SKILL.md`**: Required. Declares `name` (lowercase letters, digits, and hyphens, up to 64 chars) and `description` (up to 1024 chars) in YAML front matter, plus optional `compatibility`, `license`, `metadata`, and `allowed-tools`. Changing `name` renames the skill and its directory.
- **`references/`**: Supporting reference tables, policies, and examples.
- **`scripts/`**: Executable helper scripts agents may run (files under `scripts/` or marked executable show a `Script` badge).
- **`assets/`**: Templates, images, or static resources.

Built-in capacity limits are enforced on save and import:

| Limit | Maximum |
| --- | --- |
| `SKILL.md` size | 200 KB |
| Supporting files (excluding `SKILL.md`) | 200 files |
| Single supporting file size | 5 MB |
| Total skill size (`SKILL.md` + all files) | 20 MB |
| Single file upload or `.zip` import | 25 MB |

> [!NOTE] Storage and empty folders
> Skill blobs are deduplicated by content and stored on the default [File storage](../file-storage.md) disk (or `agents.skills.disk`). Empty folders are not persisted—add at least one file inside a new folder before saving.

## Creating, importing, and editing skills

Click **New skill** (`/settings/skills/new`) to author from a template, or **Import** to upload a `.zip` archive (`SKILL.md` at the archive root or inside its single top-level folder). Click any skill to open its detail workbench:

![Skill detail workbench showing the SKILL.md, references, and scripts file tree, rendered Markdown preview, Global attachment toggle, and version history](/assets/manual/foundation/agents/skills-detail.webp)

- **Online workbench**: Click **Edit** to create files or folders, drag-and-drop uploads, rename, download, replace, or toggle executable bits (`SKILL.md` cannot be renamed or deleted). Wide screens show split Markdown edit/preview; narrow screens toggle **Write / Preview**, and images or PDFs preview inline.
- **Export, re-import, and concurrency**: Click **Export** for a portable `<name>-v<version>.zip` or **Import new version** to replace from an archive. Optimistic version checks detect concurrent edits and offer **Load latest version** on conflict.
- **Permissions**: Viewing, exporting, and comparing require **Skills** View permission; creating, importing new skills, deleting, and toggling global attachment require **Skills** Manage permission. Editing existing skills can also be delegated to business owners via **Agents and skills › Edit** (scoped to own created skills or all skills).

## Global attachment and override priority

Under **Attachments** on the skill detail page, turning on **Global attachment** saves immediately so every future online agent run receives the skill. All current attachment targets (global, application scopes, and working directories) are listed below.

When multiple levels attach skills to the same run, NocoBase merges them in order and **later levels override an earlier skill with the same slug**:

```text
Global attachment → Application scopes (e.g., module or project) → Working directory (Workdir)
```

Skills bundled with the application's CLI are delivered alongside these attached skills.

## Versioning, diffing, and rollback

Every save creates an immutable version record:

- **Always latest**: Add an optional version note (up to 500 characters) when saving or importing; agents automatically use the latest version.
- **File-by-file comparison**: Click **Compare** on any older row under **Versions** to inspect line-by-line diffs for `SKILL.md` and every supporting file against the current version.
- **Non-destructive restore**: Click **Restore** on a previous version to save its snapshot as a new version (`vN+1`) without erasing intermediate history.

## Related guides

- See skills in action with a customer support triage workflow: [Online Agents](../../agent/online-agent.md)
- Manage the Chat Agents and Coding Agents that consume skills: [Agents management](agents.md)
- Configure the underlying storage disk and upload limits: [File storage](../file-storage.md)
