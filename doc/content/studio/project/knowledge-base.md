---
title: Knowledge Base
metaDescription: Organize shared business rules and reference files in system and project spaces, track verification status, manage permissions, collaborate with Agents, and preview HTML files.
---

The **Knowledge Base** is where your team curates shared business rules, product specifications, policies, and reference files so both team members and Agents work from the same source of truth during planning, development, and acceptance. Unlike [Project Memory](project-memory.md)—which accumulates engineering context automatically inside each code repository—the Knowledge Base is built for long-term human curation, structured browsing, and granular access control.

## Maintain Knowledge Base documents

The Knowledge Base is organized into two types of spaces:

| Space | Purpose | Maintained by |
| --- | --- | --- |
| System knowledge | Company-wide policies, glossaries, and shared background reference across projects | Administrators |
| Project knowledge | Requirements, business rules, source drafts, and attachments for a specific project | Project leads and authorized members |

Browse everything you have access to across spaces under **Develop › Knowledge Base** in the sidebar, or open a project's **Knowledge** tab to focus on that project. Development tasks can reference both the current project's knowledge and any system knowledge the initiator is permitted to view. Press <kbd>⌘K</kbd> (<kbd>Ctrl</kbd>+<kbd>K</kbd> on Windows and Linux) to search document titles and extracted text across spaces.

![Organize business documentation and reference files in the project Knowledge Base](https://static-docs.nocobase.com/studio-en-knowledge-20261111-normal-2x.webp)

To add or upload material:

1. Select the target space or folder (folders nest up to four levels deep).
2. Create a new Markdown article or upload an existing file.
3. Save, inspect the rendered content and extracted text, and update the verification status once confirmed.

Studio automatically extracts text from PDF, Word, Excel, PowerPoint, CSV, plain text, Markdown, and JSON files for full-text search and Agent reading. Images are not processed with OCR, though the original files remain downloadable. When reading a Markdown article, switch to **Preview** for a full-screen view. When you open a file from an Agent citation link, the **Extracted text** view highlights the cited lines so you can verify the source immediately.

## Verification status

Every article and uploaded file carries a verification status so team members and Agents can distinguish approved rules from unreviewed drafts:

- **Verified**: Reviewed and confirmed by the team as an authoritative reference for development and acceptance.
- **Unverified**: Newly uploaded or edited material that has not been reviewed yet—check its accuracy before relying on it.

Every save creates a new version in the document history so you can trace edits over time. Outdated documents can be **Archived** to exclude them from search results and Agent retrieval, and restored whenever needed.

## Access control

Permissions can be configured independently on spaces, folders, articles, and files (inheriting from their parent by default) and granted to specific members, roles, or project members:

- **View**: Read and download documents. Studio does not use a change-proposal approval queue—if a view-only member spots outdated information, they can request an update in a task comment.
- **Edit**: Create, edit, and update documents directly.
- **Manage**: Change access permissions and archive or restore items.

## Agent read and write access

Agents operate strictly within the permissions of the person who initiated the task or session. Whenever the initiator has view, edit, or manage access to a space, the Agent can search, read, draft, update, and organize Knowledge Base entries on their behalf—though Agents can never archive items for a human.

```prompt
Turn the "Tier C supplier order approval rules" we just confirmed in this task into a document and save it under the "Procurement rules" folder in the project Knowledge Base.
```

## Save task attachments to the Knowledge Base

When someone uploads reusable reference material in a task or session—such as a scoring sheet, API specification, or workflow diagram—an Agent can use `nb-studio kb offer` to present a **Save to Knowledge Base** suggestion card. If the uploader or task owner has edit permission in the destination space, they can pick the space and folder right from the card to save it in one click. Files needed only for a single task can simply be left on the task.

## Preview HTML files

`.html` and `.htm` files uploaded to the Knowledge Base, tasks, or sessions support switching between **Rendered page** and **Source** views. Copying the preview link lets you share it with teammates, and only members with read access to the underlying file can open it.

For security, HTML previews render static pages without executing scripts by default. To allow scripts to run inside previews (for example, interactive HTML prototypes), ask an administrator to configure `studio.htmlPreview.origin` on a dedicated domain separate from Studio's main origin—see [Configuration reference](../reference/config.md#html-file-previews).
