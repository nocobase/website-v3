---
title: Providers and administration
metaDescription: "Configure Gmail, Microsoft 365, and IMAP / SMTP providers in NocoBase 3 System settings › Mailboxes (/settings/mail), adjust global sync, log retention, and instant-push settings, and troubleshoot all accounts and logs."
---

Administrators manage mail providers, global runtime settings, all member account statuses, and organization-wide sync and send logs under **System settings › Mailboxes** (`/settings/mail`), also reachable via **Mail administration** in the Mail workspace footer. This console **displays only connection health and operational metadata—never email subjects, message bodies, or plaintext secrets**.

![Mailboxes administration in System settings showing the reauthorization and 24-hour failure alert banner above the configured Providers table](/assets/manual/foundation/mail-settings.webp)

Whenever any account needs reauthorization or a sync or send failed within the last 24 hours, a summary banner appears at the top with quick-jump buttons (**View accounts**, **View failed synchronizations**, **View failed sends**), and tab badges reflect current attention counts. Handled failure banners can be dismissed until a newer failure arrives.

## Configuring mail providers

On the **Providers** tab, click **Add provider** to create or edit a provider online—changes take effect immediately and secrets are encrypted with the application master key (`secrets.keys`). You can also open the page's built-in configuration guide to declare providers in `config.yml` (changes in `config.yml` require restarting the application).

### Gmail / Google Workspace

- Enable the Gmail API in Google Cloud Console, create OAuth 2.0 web client credentials, and register the **OAuth redirect URL** shown on the Mailboxes settings page (defaults to `<publicOrigin>/mail/oauth/callback`).
- Enter **Client ID** and **Client Secret**. To use instant push notifications, also enter the full Google Cloud Pub/Sub topic name (`pushTopicName`, formatted as `projects/<project>/topics/<topic>`).
- For larger teams hitting Gmail API rate limits, configure the quota project ID (`quota.projectId`) and per-user or per-project per-minute quota limits under advanced fields.

### Microsoft 365

- Register an application in the Microsoft Entra admin center, add the page's **OAuth redirect URL** as a Web redirect URI, grant delegated Microsoft Graph mail read/write and send permissions, and create a client secret.
- Enter **Client ID**, **Client Secret**, and **Tenant** (`common` for work and personal accounts, `organizations` for work accounts only, or a specific directory tenant ID).

### IMAP / SMTP / corporate mail

- Enter the IMAP server (default port `993`, TLS) and SMTP server (default port `465` TLS, or STARTTLS on ports such as `587`).
- **TLS certificate verification**: Enabled by default. Turning it off for an internal self-signed mail server keeps a persistent **Needs attention** note on the provider row.
- **Sent copy mode**: Most SMTP servers save sent mail automatically (**Saved by server**, default). If outgoing mail does not appear in Sent, switch to **Saved by app** and specify the target folder name (such as `Sent`) if needed.

### Disabling, deleting, and status notes

- Provider rows automatically surface actionable notes underneath the provider name: TLS certificate check disabled, missing OAuth client secret, accounts needing reauthorization, a disabled provider that still has accounts, or a Gmail provider without a Pub/Sub push topic.
- Providers with connected member accounts—or declared statically in `config.yml`—**cannot be deleted**, but can be **Disabled** at any time to immediately pause sync and sending for associated accounts.

## Runtime configuration and instant new mail

Switch to the **Runtime configuration** tab to adjust global sync and logging settings online with immediate effect:

![Runtime configuration tab in System settings › Mailboxes showing automatic sync interval, messages per sync batch, log retention, instant new mail toggle, and OAuth redirect URL](/assets/manual/foundation/mail-runtime.webp)

| Setting | Default and range | Description |
| --- | --- | --- |
| **Automatic sync interval** | Default `5` minutes (`1–10,080` min) | How often background jobs check each active account for new mail |
| **Messages per sync batch** | Default `100` (`1–200`) | Maximum messages fetched per batch; lower this if a provider rate-limits requests |
| **Log retention** | Default `90` days (`0–3,650` days) | Days to keep finished sync and send logs (`0` keeps them forever); never deletes emails or active/scheduled jobs |
| **Receive new mail instantly** | Off by default | Enables Gmail (Pub/Sub) and Microsoft 365 (Graph subscriptions) push notifications instead of waiting for polling; IMAP / SMTP always uses polling |
| **OAuth redirect and return URLs** | `/mail/oauth/callback`, `/mailboxes/accounts` | Redirect URL to register in Google/Microsoft consoles, and the post-authorization landing page (a return URL still set to `/mail/accounts` keeps working) |

Key operational details for runtime configuration and instant push:

- **Public HTTPS and push secret**: Turning on **Receive new mail instantly** requires a publicly reachable HTTPS webhook URL and a push secret (32 to 128 letters, digits, underscores, or hyphens). When enabled for the first time, the generated Google Cloud push endpoint URL is shown only once—copy and store it immediately.
- **Environment variables and locks**: If deployment sets a `MAIL_*` environment variable (such as `MAIL_AUTOMATIC_SYNC_INTERVAL_MS` or `MAIL_PUSH_WEBHOOK_SECRET`) or lists a setting under `config.locked`, that row appears read-only with its configuration source; update deployment config and restart to change it (see [Application configuration](../../operations/configuration.md)).
- **Multi-instance deployment**: In a multi-node [cluster deployment](../../operations/cluster/overview.md), point `MAIL_JOBS` to a shared Redis jobs backend so sync polling and push renewals coordinate cleanly across nodes.

## Global accounts and log troubleshooting

### Accounts

Use the **Accounts** tab to filter every member's mailbox by connection status (Active, Needs reauthorization, Connecting, Suspended, Revoked, Removing, Removal failed), provider, or keyword, inspect the last sync timestamp, and jump straight to that account's sync logs. To respect credential and privacy boundaries, administrators cannot reauthorize or remove another member's personal account—notify the member to update it in [Mail settings](accounts.md).

### Sync logs and Send logs

- Filter synchronization and outbound delivery logs across members by account, outcome, and time range to inspect error codes and summaries without exposing message contents.
- Administrators with `mail.admin` **Manage** permission can **Retry** or **Cancel** failed or pending sync and send jobs from a signed-in browser session (API keys are refused).

## Related documentation

- Connect personal accounts and manage signatures, templates, labels, and activity: [Mail settings](accounts.md)
- Daily personal inbox workflows: [Mail workspace](workspace.md)
- Cross-member search and review: [Team mailboxes](team.md)
- Review Mail permissions and security boundaries: [Mailboxes overview](overview.md)
- Environment variables, config locks, and shared Redis queues: [Application configuration](../../operations/configuration.md), [Cluster deployment](../../operations/cluster/overview.md)
- Developer guide for custom providers and Mail APIs: [Develop › Mail](../../../core/using-plugins/notifications/mail.md)
