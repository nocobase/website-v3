---
title: Mail workspace
metaDescription: "Use the NocoBase 3 Mail workspace (/mailboxes) to send, receive, and organize multi-account email, filter by exact address or domain, use drafts, scheduled send, and send separately, and add local private notes, to-dos, and labels."
---

Once a mailbox is connected in [Mail settings](accounts.md), members open **Mailboxes** (`/mailboxes`) from the left main menu to handle day-to-day email across their own accounts inside a dedicated workspace. For cross-member search and review, see [Team mailboxes](team.md).

## Workspace layout and multi-account switching

Entering **Mailboxes** replaces the main application menu with Mail's dedicated workspace sidebar so the interface never shows nested double sidebars:

![The Mail workspace with the dedicated sidebar and footer entries on the left, the conversation list with account tags, labels, attachments, and thread counts in the middle, and a multi-message thread with to-do status and a private note on the right](/assets/manual/foundation/mail-workspace.webp)

- **Top actions and account selector**: The top provides **Back** (to return to the main menu) and **Compose**, followed by an account picker that switches between **All accounts** and any single connected mailbox.
- **Unified views and custom folders**: With **All accounts** selected, the top aggregates **Inbox**, **Unread**, **Starred**, **Sent**, **Drafts**, **Archive**, **Spam**, and **Trash** across accounts, while custom folders expand per account below. Collapsing the desktop sidebar to icon mode preserves hover labels and unread dots.
- **Footer shortcuts**: Shows **Team mailboxes**, **Mail settings** (with a red badge whenever an account needs reauthorization), and **Mail administration** according to your role. Switching among these pages keeps the sidebar account state, unread counts, and open composer intact.

## Searching, filtering, and organizing mail

### Keyword search and exact participant filtering

- **Keyword search**: The top search bar matches message subjects, snippets, and sender/recipient headers.
- **Combined filters**: Open **Filter** to combine **Unread**, **Starred**, **Has attachments**, **Has notes**, and **Participant**.
- **Exact address and `@domain` matching**: Enter a full email address (such as `hannah.cole@acme-corp.example`) or `@domain` (such as `@acme-corp.example`) in **Participant** to return every locally synced email whose sender, To, or CC matches that exact address or domain, without false matches from look-alike domains or body mentions.

### Batch actions, attachments, and raw messages

- **Bulk triage**: Select multiple messages or conversations to mark read or unread, apply labels, archive, or delete in one step.
- **Attachments and `.eml` downloads**: Preview and download attachments directly while reading; where supported by the provider, click **Download raw message** (`.eml`) for archival or troubleshooting.
- **IMAP / SMTP large-body and feature differences**: Background IMAP sync fetches message bodies up to `2 MiB`; larger messages sync headers and attachments first and offer **Load body** on demand while reading (up to `16 MiB`). IMAP / SMTP does not support remote draft sync, native provider labels, or moving messages across arbitrary folders.

## Composing, drafts, scheduled send, and send separately

Click **Compose** in the sidebar, or **Reply**, **Reply all**, or **Forward** inside a thread, to open the shared composer:

- **Identities and reusable assets**: Switch among connected sending accounts and aliases, apply saved signatures and [templates](accounts.md), format rich text, embed inline images, and upload attachments.
- **Auto-saved drafts and scheduled send**: Unsent messages auto-save as local drafts. Turning on **Schedule send** keeps the message in **Drafts** with a scheduled badge; click **Cancel schedule** before editing its recipients or body.
- **Send separately**: Enabling **Send separately** delivers an individual copy to each deduplicated recipient (up to `100` recipients per send) so recipients cannot see one another. CC and BCC are disabled in this mode, and per-recipient results are grouped under one batch in **Mail settings › Activity**.
- **Understanding delivery outcomes**: **Provider accepted** confirms that the mail provider accepted the request, not that the recipient's inbox received it. If a timeout leaves the status as **Outcome unknown**, check your original mailbox's Sent folder before retrying in **Activity**.

## Private notes, to-dos, and local labels

While reading a conversation, you can attach local workflow context that **stays inside the application and is never synced back to the mail server**:

- **Private notes**: Record follow-up context, discount approvals, or internal handoff notes without ever exposing them in external replies.
- **To-do markers**: Flag messages that need follow-up as **To do**, then check them off or clear the marker when finished.
- **In-app labels**: Tag messages with colored labels (such as account tier, renewal stage, or billing status) and filter them from the sidebar bottom.

## Related documentation

- Search and review synced correspondence across all members: [Team mailboxes](team.md)
- Connect accounts and manage signatures, templates, labels, and personal activity: [Mail settings](accounts.md)
- Configure mail providers, runtime parameters, and global logs: [Providers and administration](admin.md)
- Review Mail permissions and how Agents embed mail into business pages: [Mailboxes overview](overview.md)
