---
title: Knowledge base
metaDescription: "Store team policies, manuals, and files in NocoBase 3 Knowledge base: multi-space organization and inheritance, versioned Markdown, automatic file text extraction, change proposals and review, full-text and optional semantic search, and three-tier permissions."
---

NocoBase 3 ships with a standalone **Knowledge base** module so teams and business agents read from the same up-to-date policies, SOPs, and product manuals. It **does not require AI or Agent modules**—you can run it purely as an internal documentation hub. When paired with [Business agents](business-agents.md), agents automatically search and cite documents within the active user's permissions and submit change proposals for human review instead of editing directly.

- **Availability**: Pre-installed in default and Enterprise templates (disabled by default); enable via [Plugins](plugins.md) or ask your Coding Agent.
- **Default entry**: **Knowledge** in the main menu (`/main/knowledge`), or embedded inside project and business pages.

## Workspace layout and spaces

![Knowledge base workspace with callouts for search and pending review queue, multi-space tree with restricted lock, and versioned Markdown document with verified status](https://static-docs.nocobase.com/v3/manual/foundation/knowledge-workspace-annotated.webp)

1. **Search and pending review queue**: Press `⌘K` / `Ctrl+K` for instant cross-space search; editors triage incoming member and agent proposals from **Pending review**.
2. **Multi-space tree and inheritance**: Organize content into company, department, project, or customer spaces with folders, Markdown articles, and uploaded files (up to 4 levels deep). A business space can **inherit** a shared company space so policies appear read-only in its tree and search results with zero duplication; restricted nodes display a lock icon.
3. **Versioned Markdown and verification**: Every save creates an immutable version with conflict protection and inline/side-by-side diffs. Editors can mark a document **Verified** (recording reviewer and date without bumping the version) to spot stale docs, or archive and restore outdated items anytime.

## File uploads and change proposal review

- **Managed uploads with automatic text extraction**: Drag and drop files (stored via [File storage](file-storage.md), default `100 MiB` limit) and background workers automatically extract searchable text from **PDF, DOCX/DOC, XLSX/XLS/XLSM, CSV, PPTX, TXT, MD, and JSON**. Images and scanned PDFs are stored as-is without OCR for authorized preview and download.
- **Propose first, publish after review**: Readers with propose access—or agents acting on their behalf—can submit **new document**, **edit/replace**, or **still valid** proposals with rationale. Editors inspect inline or split diffs and **Accept** (creating a new version) or **Reject**; if the document changed in the meantime, a drift warning prevents overwriting newer edits.

![Knowledge base proposal review screen showing highlighted line diffs, inline/split toggle, and reject or accept controls](https://static-docs.nocobase.com/v3/manual/foundation/knowledge-proposal.webp)

## Full-text search and optional semantic indexing

- **Built-in full-text search out of the box**: No vector database or LLM is required to start. Articles and extracted file text are chunked automatically by heading structure (without splitting code blocks or tables); space admins can customize chunking and inspect recall rankings via **Search test**.
- **Optional global semantic index**: When your library grows, configure `knowledge.indexing` in `config.yml` and pick an embedding model from [Model services](models.md):
  - **`sqlite-vec`**: Stores vectors in a local SQLite file with zero extra services—ideal for single-instance setups.
  - **`pgvector`**: Shares vectors via PostgreSQL's `vector` extension—ideal for multi-instance clusters.
- **Zero-downtime rebuilds**: Enabling indexing or switching models rebuilds in the background (with per-item retry) while the previous index keeps serving; if semantic indexing is off or unavailable, full-text search continues seamlessly.

## Agent integration and three-tier permissions

With [Business agents](business-agents.md) enabled, agents automatically look up relevant passages when questions touch policies or procedures (and can be instructed to search on every turn for dedicated support roles). Access rules are enforced consistently across browsing, search, downloads, and agent calls:

| Tier | Configured in | Controls |
| --- | --- | --- |
| **Role permissions** | [System settings › Roles and permissions](roles-and-permissions.md) | Menu access and **Read, Propose, Edit, Manage** actions scoped to related spaces or all spaces |
| **Node permissions** | **Permissions** dialog on any folder, article, or file | Inherits parent by default; switch to **Only people in this list** to narrow access (lock icon shown; space admins retain management) |
| **Global index permissions** | [Roles and permissions](roles-and-permissions.md) (System settings tab) | Separate **View, Configure, and Rebuild** controls for the app-wide semantic index |

**Agent guardrails**: Agents inherit the caller's exact space and node rights, never see restricted or archived docs, cannot download raw binaries, and are capped at reading and submitting change proposals (default max 3 per run)—never editing, archiving, changing permissions, or approving proposals directly.

## Ask your Coding Agent to set up knowledge spaces

```prompt
Enable the Knowledge base and add it to the main navigation.
Create a "Company Policies" space readable by everyone and editable only by admins, plus an automatic knowledge space for each project that project members can edit and that inherits "Company Policies".
```

```prompt
Have our online support assistant search the "Product Docs" knowledge space before answering customer questions and cite the matching passages. If it spots an outdated procedure, allow it only to submit a change proposal with rationale for the product owner to review.
```

## Related documentation

- Let agents search and cite knowledge within user permissions: [Business agents](business-agents.md)
- Connect embedding and rerank models: [Model services](models.md)
- Configure space actions and global index permissions: [Roles and permissions](roles-and-permissions.md)
- Configure file storage disks and upload limits: [File storage](file-storage.md)
- Check pre-installed plugin status: [Plugins](plugins.md)
- Developer guide for custom spaces and embedding: [Develop › Knowledge plugin](../../core/using-plugins/agents-and-knowledge/knowledge.md)
