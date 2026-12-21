---
title: Mail settings
metaDescription: "Connect and synchronize personal mailboxes in NocoBase 3 Mail settings (/mailboxes/accounts), adjust synced folders, maintain signatures, variable-driven templates, and labels, and monitor personal send and sync activity."
---

Members with **Use mailboxes** permission open **Mail settings** (`/mailboxes/accounts`; legacy `/mail/accounts` and `/me/mail` redirect here) from the workspace sidebar footer to manage their own connected accounts, reusable messaging assets, and personal activity logs. Only you can edit your settings; synced messages are visible only to you and roles granted **Team mailboxes** access.

## Connecting and synchronizing personal mailboxes

On the **Accounts** tab, each member can connect one or more work mailboxes using any provider enabled by an administrator in [Providers and administration](admin.md):

![The Accounts tab in Mail settings showing connected mailboxes across providers, Active and Deactivated statuses, and initial sync start dates](/assets/manual/foundation/mail-accounts.webp)

### Two-step initial connection

1. **Connect account**: Click **Connect account**, pick a configured provider, and set the required **Only import mail on or after** date (defaults to one month ago to avoid pulling years of history):
   - **Gmail / Microsoft 365**: Redirects to the provider's OAuth consent screen and returns to **Mail settings** after authorization.
   - **IMAP / SMTP**: Enter the email address, optional login username (defaults to the email address if left blank), password or app-specific password, and optional sender display name.
2. **Choose sync folders**: Once connected, the app fetches the mailbox folder tree. Choose **All folders** (automatically including folders created later) or **Selected folders**, then click **Confirm and sync** to start the initial import.

### Everyday maintenance, reconnecting, and removal

- **Manual sync and folder scope**: Click **Sync** on an account row to run an immediate incremental sync or change synced folders. Narrowing the folder list deletes locally synced messages outside the new scope (with a count preview before confirmation) without touching messages on the mail server.
- **Deactivate and reactivate**: **Deactivate** pauses sync and sending and hides the account from your workspace while keeping already synced messages visible in **Team mailboxes**; you can **Activate** it again at any time.
- **Reconnect on expired authorization**: When an OAuth token expires, a password changes, or access is revoked, a red alert appears on the **Mail settings** footer item and the account row. Click **Reconnect** to reauthorize or update credentials.
- **Remove account**: Removing an account deletes its local synced messages, signatures, logs, and stored credentials inside the application, **without deleting anything on your mail server**.

## Signatures, templates, and labels

The **Signatures**, **Templates**, and **Labels** tabs guard against accidental loss—if you have unsaved edits and switch tabs or navigate away, a confirmation prompt appears before discarding changes.

### Signatures

- Signatures are scoped to individual connected accounts. Mark one signature per account as **Default** to append it automatically to new emails.
- Supports rich text formatting and inline images up to `512 KB` each.

### Templates

**Templates** belong to the current member and speed up recurring outreach such as renewals, billing reminders, and customer onboarding:

![The Templates tab in Mail settings showing saved templates on the left and the active template editor with double-brace field placeholders and the Use now button on the right](/assets/manual/foundation/mail-templates.webp)

- **Field placeholders**: Use double-brace tokens such as `{{record.customer.name}}`, `{{record.contact.name}}`, or `{{record.renewal.date}}` in the subject or body. When applied from a business page, placeholders resolve from the active record; missing fields remain as typed so you can spot and fill them manually.
- **Use now**: Click **Use now** in the top-right corner of the template editor to open the shared workspace composer prefilled with that template (requires **Send mail** permission).

### Labels

Use the **Labels** tab to create, rename, recolor, or delete colored in-app labels. Labels stay local to the application and never sync back to your mail server; deleting a label only removes the tag from messages and never deletes the emails themselves.

## Personal send and sync activity

Switch to the **Activity** tab to inspect sending and synchronization history across all of your own connected accounts:

- **Send activity**: Lists single sends, scheduled sends, and **Send separately** batches collapsed by batch (expandable per recipient with status and error details). Eligible failed sends can be retried directly, and pending or scheduled sends can be canceled before delivery.
- **Sync activity**: Shows trigger time, message count, and duration for automatic, manual, and push-triggered sync runs so you can spot why an account stalled or reported an error.

## Related documentation

- Send, receive, and filter by `@domain` in your personal inbox: [Mail workspace](workspace.md)
- Search and review synced mail across all members: [Team mailboxes](team.md)
- Configure Gmail, Microsoft 365, IMAP / SMTP providers, and runtime settings: [Providers and administration](admin.md)
- Review Mail permissions and embedding mail into business pages: [Mailboxes overview](overview.md)
