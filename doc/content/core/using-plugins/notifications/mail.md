---
title: "Mailboxes"
description: "Connect personal mailboxes, send and receive mail, synchronize history, and integrate the Mailboxes workspace and Team mailboxes."
deprecated: true
---

## Capabilities

`@nocobase/app-plugin-mail` manages the personal work mailboxes members connect: authorization, synchronization, reading, composing, sending, drafts, attachments, team mailboxes and delivery history. Password recovery, email verification and user invitations are sent through the application mailers (`mailers`), and business notifications through [Notification providers](providers.md); use this plugin to read a member's mailbox or send through their connected account.

The Client plugin registers four pages: **Mailboxes** (`/mailboxes`), **Team mailboxes** (`/mailboxes/team`), **Mail settings** (`/mailboxes/accounts`) and **System settings › Communications › Mailboxes** (`/settings/mail`). It also exports a client and reusable components for embedding in business pages.

## Scenarios and examples

### Example: customer correspondence

1. A member connects an account in **Mail settings**, at the bottom of the Mailboxes sidebar, and chooses an initial synchronization date.
2. Wait for the relevant messages to synchronize.
3. Use `MailClient.listMessages({ participant: 'alice@example.com' })`, or `participant: '@example.com'` for an exact domain.
4. Render the results and let users select a sendable identity when composing.

`participant` matches actual From, To and Cc addresses. Domain matching excludes subdomains. It neither widens mailbox access nor searches unsynchronized remote history. Use `q` separately for fuzzy keyword search.

**Development prompt** (for a Coding Agent working in the application directory):

```prompt
Use the Mailboxes plugin to show, on the customer detail page, the current member's correspondence with the customer's email address or company domain. Support sending with a template directly, and link the returned submission ID to the customer's activity record. Show only synchronized mail the current member is allowed to see.
```

**Done when**: Customer detail shows the user's synchronized correspondence, sends have exact record associations, and other mailboxes remain inaccessible.

## Key principles and implementation

These are the integration areas and expected interface changes for this example. They describe development work; use the actual file layout of your application.

| Integration area | Code or configuration change | UI and behavior change |
| --- | --- | --- |
| Mail config and app composition | Integrate `mailConfig`; add providers online or declare them in `mail.providers` | Authorization and synchronization use real configuration |
| client/plugins.ts navigation options | Register `mail()` and control main menu entries through `routes` as needed | The four built-in pages are available; members connect mailboxes and send and receive in the workspace |
| Customer detail and send callback | Query `participant` and retain submission IDs | Show authorized synchronized mail and trace send outcomes |

### Configuration

Register both runtimes and apply migrations. Explicitly compose Mail configuration:

```ts
// server/config/mail.ts
import { mailConfig } from '@nocobase/app-plugin-mail/server';
export default mailConfig;
```

Add this factory under `mail` in `defaultAppConfigs()` and update its configuration type. Administrators can add Gmail, Microsoft 365 and IMAP / SMTP providers online in **System settings › Communications › Mailboxes** (credentials are kept in configuration storage); `mail.providers` is an optional configuration starting point, and custom provider types are still declared in configuration.

For OAuth, register the callback URL with the provider. The callback is bound to the initiating browser and current user through a short-lived HttpOnly cookie, so the callback URL and the initiating request must be on the same host. `mail.oauthReturnUrl` defaults to `/mailboxes/accounts` (**Mail settings**); set it explicitly only if you hide or move that page.

The built-in credential store encrypts OAuth tokens and IMAP / SMTP passwords with `secrets.keys` (rotate them with `nocobase secrets rotate`). IMAP / SMTP requires STARTTLS when implicit TLS is off, and by default rejects loopback, private, link-local and cloud metadata addresses (`MAIL_HOST_NOT_ALLOWED`). To reach a plaintext or private relay server, allow it only through the deployment settings `mail.imapSmtp.allowPlaintext` (`MAIL_IMAP_SMTP_ALLOW_PLAINTEXT`) and `mail.imapSmtp.allowedPrivateHosts` (`MAIL_IMAP_SMTP_ALLOWED_PRIVATE_HOSTS`). Push webhook URLs saved at runtime must use `app.publicOrigin`; Gmail push can instead verify Pub/Sub OIDC tokens when `mail.gmailPushAudience` and `mail.gmailPushServiceAccount` are configured.

### Built-in pages and extensions

The Client plugin registers four pages by default. Replace a whole page by route name through `routeComponentOverrides`:

| Route name | Path | Location | Permission |
| --- | --- | --- | --- |
| `mail` | `/mailboxes` | Main navigation **Mailboxes** | `page:mail.workspace/access` |
| `mailTeam` | `/mailboxes/team` | **Team mailboxes** at the bottom of the Mailboxes sidebar | `page:mail.team/access` |
| `mailAccounts` | `/mailboxes/accounts` | **Mail settings** at the bottom of the Mailboxes sidebar | `mail.workspace/use` |
| `mailSettings` | `/settings/mail` | **System settings › Communications › Mailboxes** | `page:settings.mail/access` |

The former addresses `/mail`, `/mail/team`, `/mail/accounts`, and `/me/mail` redirect to these pages with their query and hash.

Pass `mail({ workspaceRoutes: false })` to turn off the `/mailboxes`, `/mailboxes/team`, and `/mailboxes/accounts` pages and these redirects; pass `mail({ routes: { mail: false, mailTeam: false } })` to hide only the main navigation entries while keeping the routes and permissions. To assemble pages yourself or embed mail in business modules, reuse exports from `/client` and `/client/components`:

- `MailAccountsPage` and `MailWorkspacePage` (point `accountsHref` to the account page when assembling a workspace yourself);
- `MailClient` and `mailClientToken` for `/api/mail` calls;
- `/client/components` for the composer, message lists, conversations, labels, signatures and other components.

API permissions are split by resource: `mail.workspace` (`use`, `send`; every `/api/me/mail/*` personal mailbox API also requires `mail.workspace/use`), `mail.team` (`view`, `process`; team mailboxes do not show members' drafts, notes, to-dos or labels), `mail.admin` (`read`, `manage`) and `mail.settings` (`manage`).

## AI development constraints and verification

### Plugin-specific development constraints

- System settings and team mailboxes do not replace personal authorization. Retain mailbox access checks; `participant` does not widen access.
- Keep exact address/domain matching separate from fuzzy `q`. Do not imply queries inspect unsynchronized remote mail.
- Check OAuth return paths, sync boundaries and send states. Investigate the specific submission before retrying an unknown outcome.

### Verification and extension

Verify callbacks, synchronization, reading, sending, drafts and attachments. Distinguish submission, failure and unknown outcomes. Associate business records with the exact returned submission IDs rather than the newest history row. `GET /api/mail/conversations` paginates by conversation, and `MailMessageList` takes `rows` (the old `messages` prop is deprecated).

Server integrations use `mailServiceToken`; custom providers register through `mailProviderRegistryToken`. Render capabilities actually supported by the provider. Review migration requirements for upgrades with existing data: participant indexes and IMAP-location migrations can require an offline maintenance window.

Related: [Notification providers](providers.md), [Authentication](../authentication/sign-in.md), [Manage plugins](../../developing-apps/manage-plugins.md).

These are acceptance requirements for your integration, not claims of completed live verification. Ask the Agent to report actual changes, executed checks and unverified items. See [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing) and [Testing](../../developing-apps/testing-and-acceptance.md) for project guidance, Skills and shared checks.

Source: [public plugin entries and implementation](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-mail).
