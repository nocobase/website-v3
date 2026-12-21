---
title: Mail and mailbox sync
metaDescription: Integrate @nocobase/app-plugin-mail, its /mailboxes workspace sidebar and team mailboxes, mailExtensionsToken slots, participant queries, and server mail services.
---

`@nocobase/app-plugin-mail` connects personal and team mailboxes (Gmail, Microsoft 365, and IMAP/SMTP) to a NocoBase 3 application, managing OAuth/credential storage, incremental synchronization, reading, composing, drafts, attachments, labels, signatures, and delivery tracking. Use [Notifications and delivery channels](notifications.md) for system alerts; use Mail when users read or send through connected mailboxes.

For administrator and end-user configuration in **Mail** (`/mailboxes`, `/mailboxes/team`, `/mailboxes/accounts`) and **System settings › Communications › Mailboxes** (`/settings/mail`), see [Mail](../../../manual/foundation/mail/overview.md).

## Configuration and built-in workspace routes

### Compose server mail configuration

Register `@nocobase/app-plugin-mail/server` and `@nocobase/app-plugin-mail/client`, apply migrations, and explicitly wire `mailConfig` under `mail` in `defaultAppConfigs()`:

```ts
// server/config/mail.ts
import { mailConfig } from '@nocobase/app-plugin-mail/server';

export default mailConfig;
```

Configure named providers under `mail.providers` (`gmail`, `microsoft`, or `imap-smtp`) and keep client secrets in private environment settings. Configure `secrets.keys` / `SECRETS_KEYS` so the default credential vault encrypts stored mailbox tokens rather than falling back to plain JSON. `mail.oauthReturnUrl` defaults to `/mailboxes/accounts`, where OAuth callbacks finalize and reload account state.

### Built-in routes, sidebar, and team mailboxes

Unlike earlier releases that required manually mounting every mail page, `@nocobase/app-plugin-mail/client` now registers the complete Mail workspace out of the box:

| Route ID | Path | Purpose and access |
| --- | --- | --- |
| `mail` | `/mailboxes` | Mail workspace with a route sidebar (Compose, account switcher, folders, labels, unread count badge) and footer links to Team mailboxes, Mail settings, and Mail administration |
| `mailTeam` | `/mailboxes/team` | Shared **Team mailboxes** view integrated inside the Mail workspace (`mail.team/view`, `mail.team/process`) |
| `mailAccounts` | `/mailboxes/accounts` | **Mail settings** for personal mailbox connections, signatures, templates, and labels (`mail.workspace/use`) |
| `mailSettings` | `/settings/mail` | **System settings › Communications › Mailboxes** (`mail.admin/read`, `mail.admin/manage`, `mail.settings/manage`) |

The workspace sidebar automatically shows only footer links the signed-in user is permitted to open; users granted only Team mailboxes land directly on `/mailboxes/team`. The former addresses `/mail`, `/mail/team`, `/mail/accounts`, and `/me/mail` redirect to these pages with their query and hash, so bookmarks and a `mail.oauthReturnUrl` still set to `/mail/accounts` keep working. To omit built-in workspace pages and these redirects, pass `workspaceRoutes: false` (or `routes: { mailTeam: false }`); to show the optional header icon, enable `headerAction: true` or list `mail` in `client/config/header-menu.ts`.

## Extend the Mail workspace (`mailExtensionsToken`)

Rather than duplicating Mail pages, resolve `mailExtensionsToken` from `@nocobase/app-plugin-mail/client` inside a client ServiceProvider's `boot()` to plug business features directly into the workspace:

```ts
import { mailExtensionsToken } from '@nocobase/app-plugin-mail/client';

const mail = this.app.container.resolve(mailExtensionsToken);
mail.providerTypes.add({ type: 'crm-gateway', title: 'CRM gateway' });
mail.slots.messageAside.add({ name: 'customer', component: CustomerAside });
mail.slots.composeToolbar.add({ name: 'quote', component: InsertQuote });
mail.slots.workspaceActions.add({ name: 'logs', component: LogsLink });
mail.templateVariables.add({
  key: 'customer',
  label: 'Customer',
  resolve: ({ to }) => findCustomer(to),
});
mail.composer.onComplete.add((result, rejected, error, details) =>
  recordActivity(details),
);
```

- `slots.messageAside` renders beside the open message (receiving lower-cased addresses), ideal for CRM sidebars.
- `slots.composeToolbar` receives composer helpers (`insertText`, `insertHtml`).
- `composer.onComplete` receives exact submission IDs in `details` so business records associate with the exact send rather than guessing from the newest history row.

For deeper customization, eject pages or endpoints via `pnpm nocobase plugin eject @nocobase/app-plugin-mail --list` (see [Plugin eject and overrides](plugin-eject.md)), or pass `extraTabs` to `useMailAccountsSettings` / `useMailSettings` in ejected settings pages.

## Query correspondence and build custom mail views

### Exact participant queries for CRM views

Resolve `useMailClient()` in React (or `mailClientToken` outside React) to query locally synchronized messages by exact address or exact domain:

```ts
const mail = useMailClient();
const customerMail = await mail.listMessages({
  participant: 'alice@example.com',
});
const companyMail = await mail.listMessages({
  participant: '@example.com',
});
```

`participant` performs exact lower-cased matching on `From`, `To`, and `Cc` headers (`@example.com` excludes subdomains), searches only locally synchronized messages within the caller's mailbox permissions, and remains separate from fuzzy keyword search (`q`). Use `listConversations()` with `MAIL_VIRTUAL_FOLDER_IDS` for thread-grouped lists, and `useMailUnreadCount()` (remounted on session changes) for custom unread badges.

### Composable components and server services

- **Client components (`@nocobase/app-plugin-mail/client/components`)**: `MailAccountConnector`, `MailSignatureManager`, `MailTemplateManager`, `MailLabelManager`, `MailComposer`, `MailWorkspaceComposer`, `MailMessageList`, `MailConversationView`, and `MailboxSidebar`. Prefer built-in conversation views to retain script-disabled HTML frame isolation and authenticated CID image rendering.
- **Server services (`@nocobase/app-plugin-mail/server`)**: resolve `mailServiceToken` for trusted server operations and `mailProviderRegistryToken` to add custom provider adapters.

## Scenarios and Coding Agent prompt

### Example: CRM correspondence sidebar and customer detail mail tab

```text
Use @nocobase/app-plugin-mail to integrate customer correspondence without
duplicating the Mail workspace pages.
Confirm server/config/mail.ts exports mailConfig in defaultAppConfigs(), SECRETS_KEYS
is configured for the credential vault, and mail.oauthReturnUrl uses /mailboxes/accounts.
Register a customer aside panel and composer completion hook via mailExtensionsToken
so outbound emails record exact submission IDs against the customer record.
In the customer detail page, query useMailClient().listMessages({ participant }) by
exact email or @domain, resetting pagination on filter changes and preserving mailbox
isolation. Verify sync, sending, participant filtering, and cross-user denial.
```

**Done when**: Customer detail displays synchronized correspondence for the signed-in user's permitted mailboxes, outbound sends link via exact submission IDs, and other users' mailboxes stay inaccessible.

## Constraints and verification

- **Respect mailbox permissions and sync boundaries**: `participant` never widens access or queries unsynchronized remote history; never fall back from a denied personal request to management endpoints.
- **Handle uncertain delivery safely**: `accepted` indicates provider acceptance, not recipient inbox delivery; `unknown` means the provider may have already sent the message. Inspect submission state before retrying.
- **Plan index upgrades carefully**: participant-index and IMAP-location upgrades on existing production data require a backed-up maintenance window with writes and sync stopped until backfill finishes.
- **Never edit Mail tables directly or log tokens**: recover mailbox mutations through provider-supported restore/move APIs and keep OAuth tokens out of logs and reports.

Related guides: [Notifications and delivery channels](notifications.md), [Authentication and users](authentication-and-users.md), [Managing plugins](plugin-management.md), [Plugin eject and overrides](plugin-eject.md), [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing), and [Testing and checks](../engineering/testing-and-checks.md).
