---
title: Knowledge base
metaDescription: "Learn how NocoBase 3's Knowledge base plugin organizes spaces, manages Markdown articles, versions, file uploads with text extraction, change proposals, full-text and global semantic indexing, Online Agent retrieval, and three-layer permissions."
---

NocoBase 3 ships with a standalone **Knowledge base** plugin (`@nocobase/app-plugin-knowledge`) for maintaining team documentation, operating procedures, and reference files inside your application. It supports multi-space organization, version history, change proposal reviews, built-in full-text search with optional semantic indexing, and per-node access control.

Knowledge **does not depend on AI, Agents, or Projects**. Teams can enable and use it on its own as a structured documentation workspace. When [Agents](agents/overview.md) is also enabled, [Online Agents](../agent/online-agent.md) automatically search Knowledge under the active user's permissions and can submit change proposals for human review.

- **Install policy**: Preinstalled in both the default Community template and the Enterprise template, disabled by default until enabled.
- **Default entry**: Appears in the main sidebar as **Knowledge** (`/knowledge`), and can also be embedded inside custom business pages such as a project's Knowledge tab.

## Enabling Knowledge and knowledge spaces

Check the plugin's status and copy its enable command under [System settings › Plugins](plugins.md), or ask your local agent to enable it and wire up your application's spaces.

Content is organized into **knowledge spaces** so teams can separate ownership while reusing shared guidance:

- **Default and business spaces**: Run a shared system knowledge space (for company policies or engineering standards) alongside scoped spaces per project, product line, customer, or department.
- **Space inheritance**: A business space can inherit a shared space (for example, each project inherits company-wide guidelines). Inherited documents appear read-only in the tree and are included automatically in search, eliminating duplicate copies.
- **Tree hierarchy**: Each space holds folders, Markdown articles, and uploaded files up to **4 levels deep** (files cannot contain child items).

![Knowledge workspace showing the search bar, pending review queue, multi-folder tree with a restricted lock icon on the left, and the rendered Markdown Deployment Checklist with version, verified badge, and actions on the right](/assets/manual/foundation/knowledge-workspace.webp)

## Writing articles, uploading files, and version history

### Markdown articles and version history

Knowledge provides a collaborative Markdown authoring workflow out of the box:

- **Editing and metadata**: Write in Markdown with live preview and an auto-generated table of contents. Alongside the title and body, each document supports a stable URL `slug` (used in links and agent references) and a one-line `summary` (read by search and agents).
- **Version history and conflict protection**: Every save creates a new version with an optional change note. Optimistic version checks prevent concurrent edits from silently overwriting each other.
- **Diff comparison and verification**: Open **History** to inspect past versions and compare changes in **Inline** or **Split** diff layouts. Editors can **Mark verified** to record who checked the current version and when without bumping the version number, making stale documentation easy to spot.
- **Archiving and restore**: Outdated documents can be **Archived** so they disappear immediately from the default tree, search results, and agents while keeping full version history. Toggle **Show archived** at the bottom of the tree to browse or restore them later.

### File uploads and text extraction

Besides Markdown articles, members can drag and drop or upload existing documents into any space or folder:

- **Authorized storage and size limit**: Files are stored through [File storage](file-storage.md) with a default single-file limit of **100 MiB**. Every preview and download passes through Knowledge's own permission checks so private files never bypass space or node rules.
- **Automatic text extraction**: Uploaded files are parsed asynchronously in a background worker for search and agent reading, supporting **PDF, DOCX, DOC, XLSX, XLS, XLSM, CSV, PPTX, TXT, MD, and JSON**.
- **No OCR**: Images, scanned PDFs without embedded text, and unsupported binary formats are saved as-is (**Stored only**). Authorized users can still preview or download them, but no text is extracted.
- **Preview, extracted text, and replacement**: File pages provide both a **Preview** tab and an **Extracted text** tab (showing the exact text read by search and AI, with one-click copy). Editors can **Replace** a file to create a new version or click **Extract again** if extraction failed.

## Change proposals and review

To let contributors and AI help keep documentation current without granting direct write access, Knowledge separates proposing a change from approving it:

- **Three proposal kinds**: Members with **Propose** access—or agents acting on their behalf—can submit a **New document** (article or file), a **Change** (edited article content or replacement file), or **Still holds** (confirming a document remains accurate), each accompanied by a reason.
- **Diff review and decisions**: Editors see pending counts in the sidebar (**Pending review**) and on individual documents. Opening a proposal lets reviewers read the reason under **Overview**, inspect line-by-line edits in **Inline** or **Split** layout under **Changes**, and click **Accept** (creating a new version or updating verification while recording the reviewer) or **Reject** with an optional comment. Proposers can withdraw pending proposals before a decision.
- **Stale proposal guard**: If the document changed after the proposal was drafted, the review view warns that the base version is outdated so editors never overwrite newer edits by accident.

![Knowledge proposal review showing the Changes tab with inline added and removed lines highlighted, Inline and Split toggles, and the Comment, Reject, and Accept bar at the bottom](/assets/manual/foundation/knowledge-proposal.webp)

## Search and semantic indexing

### Full-text search and section chunking

Built-in keyword search works immediately as soon as Knowledge is enabled, with no vector database or model setup required:

- **Cross-space quick search**: Press `⌘K` (`Ctrl+K` on Windows and Linux) or click the search bar to search titles and body text across every space and inherited space you can read.
- **Structure-aware section chunking**: Markdown articles and extracted file text are split into sections by heading depth (levels 1 to 3 by default; Word documents keep their headings, each PDF or slide page and each spreadsheet sheet starts a level-2 section, and long heading-less text splits between paragraphs without breaking code blocks or tables).
- **Section inspection and search testing**: Choose **View sections** from a document's menu to highlight its sections and line ranges. Space managers can also override **Section settings** per space and run **Search test** to see each hit's keyword rank, semantic rank, fused score, and rerank score.

### Enabling global semantic indexing

When your library grows and you want meaning-based recall alongside keyword matching, enable optional application-wide semantic indexing:

- **Two built-in vector backends**: Add an instance under `knowledge.indexing` in your application's `config.yaml` (or existing `config.yml`) and restart the application:
  - **SQLite vector database (`sqlite-vec`)**: Stores vectors in a local SQLite file on the application server with no extra database service required; well suited for single-host deployments.
  - **PostgreSQL vector database (`pgvector`)**: Stores and searches vectors in PostgreSQL with the `vector` extension; well suited for existing PostgreSQL deployments or multi-instance clusters sharing one index.
- **Reuses model services with isolated storage**: In **Knowledge index settings**, pick an embedding model from a provider configured under [Agents › Model services](agents/models.md). Knowledge uses Model services strictly as a model gateway and keeps its vector storage separate from Agents' own vector tables.
- **Background rebuilds and safe fallback**: Enabling indexing, switching vector instances, or changing the embedding model prompts for confirmation (noting potential embedding charges) and rebuilds in the background with live document and chunk progress plus **Retry failed work**. Any published index stays live until its replacement finishes; when indexing is off, building, or unavailable, built-in text search always remains available.

## Working with Online Agents

When both Knowledge and [Agents](agents/overview.md) are enabled, Online Agents integrate with Knowledge automatically without custom prompt wiring:

- **On-demand retrieval by default**: Online Agents receive built-in Knowledge retrieval instructions and automatically search and read relevant sections when a user asks about internal policies, runbooks, or project background.
- **Always-search mode**: Dedicated support or policy-assistant flows can configure session context so the agent checks Knowledge before answering every new request.
- **Follows the user's real permissions**: Every agent lookup runs strictly under the active user's space and node permissions. Agents cannot see unauthorized or restricted entries, cannot read archived documents, and cannot download raw binary files directly.
- **Read and propose only**: Agents acting on a user's behalf can at most read documents and submit change proposals (capped at 3 proposals per run). They can never directly edit, archive, change permissions, or decide proposals.

## Permissions and security boundaries

Knowledge organizes access into three layers enforced consistently across browsing, search, file downloads, and Online Agent retrieval:

| Layer | Where it is configured | What it controls |
| --- | --- | --- |
| **Role-level permissions** | [System settings › Roles & permissions](roles-and-permissions.md) | Sidebar page access (**Knowledge**) and four business actions: **Read**, **Propose**, **Edit** (edit, archive, verify, and decide proposals), and **Manage** (manage node permissions and space chunking). Each action scopes to **Spaces related to me** or **All** (editing or managing system knowledge requires **All**). |
| **Node-level permissions** | **Permissions** dialog on any folder, article, or file | Defaults to **Inherit from its parent** (optionally adding people or roles with higher access). Switching to **Only the people listed** restricts access, displays a lock icon and restricted badge, and applies to descendants unless overridden; space managers always retain access. |
| **Global indexing permissions** | [System settings › Roles & permissions](roles-and-permissions.md) (System settings tab) | Independent **Knowledge indexing** grants split into **Read**, **Configure**, and **Rebuild**. Because global indexing spans all spaces and may incur embedding costs, space **Manage** access does not imply indexing admin rights. |

![Node permissions dialog for API Security Standards set to Only the people listed, granting Operations Can edit and Alice Chen Can read while noting that space managers keep access and agents read and propose at most](/assets/manual/foundation/knowledge-permissions.webp)

## Asking your Agent to enable and configure Knowledge

To enable Knowledge, connect business spaces, turn on semantic search, or tighten access rules, describe your goal in plain language to your local agent:

```prompt
Please enable the Knowledge base and place it in the main sidebar.
I need two kinds of spaces: a company-wide shared knowledge base that everyone can read and only administrators can edit,
plus an isolated knowledge space for each project where project members can edit and company-wide policies are inherited automatically.
```

```prompt
Help me enable semantic search for the Knowledge base using a lightweight local SQLite vector index connected to our configured embedding model.
Show me the configuration changes and confirm with me before editing files or triggering a full index rebuild.
```

```prompt
Configure our online support assistant to check the Operations guidelines in the Knowledge base before answering customer questions.
If it spots an outdated step, allow it only to submit a change proposal with a reason so our operations team can review and approve it.
```

## Related docs

- Configure Model services, Chat Agents, and Coding Agents: [Application foundation › Agents](agents/overview.md)
- Connect chat, embedding, and reranking providers: [Model services](agents/models.md)
- Connect business modules and permissions to Online Agents: [Online Agents](../agent/online-agent.md)
- Manage page access, Knowledge actions, and indexing grants: [Roles & permissions](roles-and-permissions.md)
- Understand underlying storage disks and upload size limits: [File storage](file-storage.md)
- Inspect preinstalled plugins and enable commands: [Plugins](plugins.md)
- Developer guide for custom spaces, subject providers, and embedded views: [Core › Knowledge plugin](../../core/using-plugins/agents-and-knowledge/knowledge.md)
