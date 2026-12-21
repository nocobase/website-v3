---
title: Team mailboxes
metaDescription: "Search synced correspondence across all members in NocoBase 3 Team mailboxes (/mailboxes/team), understand visible scope, read-only inspection and attachment downloads, permitted batch handling, and permission isolation."
---

**Team mailboxes** (`/mailboxes/team`) brings together synced email across all members for team leads, customer support or sales managers, and compliance reviewers handling handovers, full customer timeline reviews, and audits.

Members with **Team mailboxes** access open it from the Mail workspace sidebar footer. If a role has **Team mailboxes** permission without personal mailbox access, opening **Mailboxes** (`/mailboxes`) from the main menu lands directly on **Team mailboxes**.

![Team mailboxes filtered by the @acme-corp.example domain, showing customer correspondence across multiple members and accounts](/assets/manual/foundation/mail-team.webp)

## Visible scope and boundaries

Understanding what Team mailboxes includes—and intentionally excludes—clarifies how it differs from other Mail views:

- **Included**: Every message synced into the application from connected member accounts, including historical messages from accounts that have been **deactivated** (not removed) so teams can continue reviewing customer context during handovers.
- **Excluded**: Remote folders excluded from a member's sync scope, accounts that have been **removed**, and member-only local annotations (**private notes, to-do markers, and local labels**).
- **Isolated from Mail administration**: [Providers and administration](admin.md) exposes only account health and operational logs—never subjects or message bodies. Reading cross-member email content always requires **Team mailboxes** permission.
- **Distinct from shared sending addresses**: If a team uses a shared inbox such as `support@` or `sales@` to reply externally, connect it as a regular account in [Mail settings](accounts.md). Team mailboxes never sends or replies on another member's behalf.

## Cross-member filtering

Combine filters across the toolbar to locate conversations quickly (on narrow screens, filters collapse into a bottom sheet):

- **Subject keyword**: Matches message subjects across members.
- **Member and account**: Narrow down to a specific **Member** and then a specific **Account** when reviewing a single person's handover.
- **Address or `@domain`**: Enter an exact email address (such as `hannah.cole@acme-corp.example`) or `@domain` (such as `@acme-corp.example`) to pull every synced exchange from sales, support, and finance matching that address or domain, without false positives from similar domains or body mentions.
- **Read status, folder, and starred**: Layer **Unread / Read**, **Inbox / Sent**, and **Starred only**. Each row identifies both the owning member and the source mailbox.

## Read-only inspection and attachments

Selecting any row opens a read-only detail drawer on the right:

- **No side effects or proxy sending**: Opening a message **never marks it read** in the member's mailbox, never triggers remote fetches or state changes, and disables Reply and Forward so reviewers cannot accidentally send as someone else.
- **Full headers and attachments**: Displays From, To, Cc, owning member and account, folder names, timestamp, and rendered body, with direct attachment downloads.
- **Sequential review**: Step through results with the previous/next buttons in the header or the left and right arrow keys (`←` / `→`).

## Permitted batch handling

When managers also need to triage mailbox state across the team, grant the `mail.team` **Handle** action in [Roles and permissions](../roles-and-permissions.md):

- Select multiple rows to run **Mark as read**, **Mark as unread**, **Star**, **Unstar**, or **Archive**.
- Every batch action requires explicit confirmation before syncing the status change back to the member's mailbox. Roles without **Handle** stay strictly read-only and do not see batch controls.

## Permissions and online Agent access

In [Roles and permissions](../roles-and-permissions.md), **Team mailboxes** page access and its two actions are granted independently:

- **View only (`mail.team` View)**: Fits compliance reviewers, managers, and cross-functional leads. This action is also selectable for online Agents so an Agent can summarize cross-team customer email without gaining permission to send mail.
- **View and Handle (`mail.team` View + Handle)**: Fits support leads or operations managers who need to archive or update read/star states across member mailboxes.

## Related documentation

- Personal multi-account inbox, composing, notes, and to-dos: [Mail workspace](workspace.md)
- Connect, deactivate, or remove personal mailbox accounts: [Mail settings](accounts.md)
- Configure providers and troubleshoot global sync and send logs: [Providers and administration](admin.md)
- Review overall Mail permissions and Agent integration: [Mailboxes overview](overview.md)
