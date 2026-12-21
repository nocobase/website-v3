---
title: Audit logs
metaDescription: Learn how NocoBase 3 Enterprise Audit Logs works alongside built-in file auditing, including filtering, detail inspection with redacted snapshots, same-request tracing, background Excel exports, retention management, permissions, and multi-instance deployment.
minimumEdition: enterprise
---

**Audit logs** keep a unified record of key operations across your application so you can see who did what, when and from where, which objects were affected, and how each request ended. Stored entries can only be viewed and exported, never edited or deleted through the UI or API, supporting security investigations, compliance reviews, and troubleshooting.

- **Admin entry**: **System settings › Audit logs** (`/settings/system/audit-logs`, opens the **Logs** tab by default)

## Edition scope and capture boundaries

### Built-in file auditing vs. Enterprise management console

Auditing in NocoBase 3 combines a core open-source runtime with an Enterprise management plugin. Both share the same capture and redaction pipeline and can write to one or more named destinations under `audit.transports` in `config.yml`:

| Capability | Open-source default template (`@nocobase/audit`) | Enterprise plugin (`@nocobase/app-plugin-audit`) |
| --- | --- | --- |
| **Setup** | Included in the default template; activates once destinations are configured | Installed on demand in Enterprise, registered in client/server, and initialized with database migrations |
| **Destinations** | Local **Log file** (`driver: file`, rotated by UTC day and size as `.jsonl`, defaulting to 50 MB per file and 180-day retention) | Application default **Database** (`driver: database`, configure one per app to avoid duplicate rows), optionally alongside file destinations |
| **UI and exports** | No built-in UI; designed for log shippers or offline archiving | Adds **System settings › Audit logs** search and filters, detail drawer, background **Excel (`.xlsx`)** exports, and online retention settings |

> [!NOTE]
> When no destination is configured under `audit.transports`, the application does not collect audit events. Using the Enterprise console requires an Enterprise license, installing and migrating `@nocobase/app-plugin-audit`, and configuring a `driver: database` destination in `config.yml`.

### Automatic coverage and immutability boundaries

Once at least one destination is active, the runtime automatically captures core activity while keeping explicit boundaries for custom routes and sensitive payloads:

- **Built-in coverage**: Authentication, user management, roles and permissions, API keys, dynamic configuration changes (recording config paths without plaintext values), schedules, notifications, mailboxes, approvals, file storage, agents, and audit exports/downloads themselves are instrumented out of the box. Framework-generated Repository write endpoints (`createOne`, `updateOne`, `deleteOne`) are also audited automatically, while Repository queries are explicitly excluded. Custom business routes opt in via explicit audit declarations; enabling `audit.autoDetect` (off by default) additionally captures undeclared documented write routes that define an OpenAPI `operationId`.
- **Actors and outcomes**: Events distinguish four actor types (**User**, **API key**, **Agent run**, and **Anonymous**) and three outcomes (**Succeeded**, **Failed**, and **Denied** for HTTP 401/403). Failed authentication attempts are recorded as failures under an anonymous actor with targets and body snapshots omitted so invalid credentials and account existence are never leaked. Idempotent replays are skipped to avoid duplicate entries.
- **Immutability and non-blocking delivery**: Neither the UI nor the API exposes any way to edit or manually delete audit records; database entries are removed only when they age past the retention period. Each destination enforces a 1-second delivery timeout and a 64-item pending queue limit so audit storage outages never stall business requests (with the trade-off that severe outages or process crashes can leave gaps).

## Search, filtering, and detail inspection

### Filtering logs and browsing limits

Under **System settings › Audit logs**, the **Logs** tab lists entries newest first in your browser's local time zone, displaying the exact UTC offset(s) for visible rows. The view adapts between a desktop table and mobile cards, and any entry opens with a click or by pressing Enter or Space.

![Audit logs list view showing time range buttons, exact search input, expanded More filters, Export button, and rows across User, API key, Agent run, and Anonymous actors with Succeeded, Denied, and Failed outcomes](/assets/manual/foundation/audit-logs-list.webp)

- **Time ranges and exact search**: Switch between **Today**, **Last 7 days** (default), **Last 30 days**, and **Custom** start/end times. The search bar performs exact matches against **User ID**, **API key ID**, **Agent run ID**, primary **record key** (sorted-key JSON for compound keys), **IP address**, or **Request ID**.
- **More filters**: Expand **More filters** to narrow by **Action** and **Resource** (populated from up to 100 recent values observed in the last 90 days, falling back to free-text ID fields when capped or unavailable), **Outcome**, **Actor type**, **User ID**, and **IP address**. All active filters and pagination live in the URL, so refreshing, sharing a link, or switching to the Settings tab and back preserves your view.
- **Browse window and current names**: Choose 20, 50, or 100 rows per page. Interactive paging covers the first **10,000** matching entries; to inspect older matches, narrow your filters or run an export. Displayed actor names are resolved from current user profiles at read time rather than stored as historical snapshots, while underlying stored events and user-ID filters remain unaffected by renames.

### Detail drawer, redacted snapshots, and same-request tracing

Selecting a row opens a detail drawer showing the full context recorded for that request:

![Audit log detail drawer showing action identifiers, affected collection and key, request ID, highlighted redacted fields in request and response snapshots, and the same-request record button in the footer](/assets/manual/foundation/audit-logs-detail.webp)

- **Actor and permission context**: Clearly distinguishes direct user actions from calls made with an API key or an Agent run, showing the key ID or run ID, the acting user, matched permission sets, client IP resolved through trusted proxies, and client user agent. Log, user, API key, run, request, and target key identifiers each provide one-click copy buttons.
- **Verbatim affected objects**: Lists every affected collection (`collection`) and record identifier (`key`), plus the source object (`Through`) for multi-record operations, exactly as recorded without guessing or collapsing records.
- **Snapshots and redaction**: Request and response bodies are **not captured by default** and are only stored as JSON snapshots when permitted by configuration and enabled on the route. Failed requests retain only standard machine-readable error fields (`code`, `status`, `reason`, `domain`), dropping free-form error messages. Before any event is written, passwords, secrets, credential keys, Bearer/Basic headers, JWTs, URL credentials, query strings, and webhook tokens are masked as `******` (highlighted with a notice in the drawer; original values are never stored), alongside any application-level and route-level redaction rules. Payloads exceeding 256 KB raw or **16 KB** serialized are marked as truncated.
- **Same-request tracing and navigation**: The footer lets you jump to **View N records of this request** (filtering by `requestId` across all time) and step directly to the previous or next row in the current list.

## Exporting audit logs

Users with the **Export logs** permission can click **Export** in the top-right corner of the list to export all entries matching the current filters as an **Excel (`.xlsx`)** workbook, without being limited to the current page or the 10,000-row browse window:

1. Apply your desired time range and filters, click **Export** to verify the matching record count and filter summary, then click **Start export**.
2. The server anchors the upper time bound to the click instant and builds the workbook asynchronously in the background (excluding the export action's own audit event). When ready, an [in-app notification](notifications.md) delivers the download link.
3. Open the notification to visit the export download page (`/audit/exports/:exportId`), review the file size and expiry time, and click **Download file**.

Key export behavior and safeguards:

- **Columns and formatting**: Workbooks contain 13 localized columns (ID, Time, Name, Actor type, User ID, Permission sets, IP, Client, Action, Affected object, Through, Result with HTTP status, and Request ID) translated in the requester's language at export initiation. Timestamps stay in ISO 8601 format, formula-like values are stored safely as text, and extra sheets are created automatically if rows exceed Excel's sheet limit. **Request and response body snapshots are never exported.**
- **Private storage requirement**: Generating and storing export files requires a configured private [file storage](file-storage.md) disk with no public URL. Exports cannot start if no eligible private disk is configured.
- **Expiry, ownership, and rate limits**: Files expire after **24 hours** (cleaned up by the nightly retention job), can be downloaded **only by the requester while they still hold the export permission**, and are limited to **10 exports per user per minute**. Starting an export and downloading the file are both audited.

## Audit settings and retention policy

Administrators with the **Configure audit logs** permission can open the **Settings** tab (hidden from users without that permission) to inspect active capture settings and manage database retention online.

![Audit settings tab displaying read-only Recording and Destinations cards with configuration source labels, plus the editable database Retention card](/assets/manual/foundation/audit-logs-settings.webp)

### Recording mode and destinations

The **Recording** and **Destinations** cards are read-only summaries showing the active deployment configuration and where each value comes from (Default, `config.yml`, Environment variable, or Application code):

- **Recording**: Displays whether capture is enabled (`audit.enabled`), whether undeclared write auto-detection is on (`audit.autoDetect`), and whether body snapshots are allowed (`audit.captureBody`), showing a warning if capture is off.
- **Destinations**: Lists each active destination name and driver under `audit.transports` (such as **Database** or **Log file**), warning when no destination is configured or when no database destination feeds this page.

Changes to these startup settings are made in `config.yml` and take effect after restarting the application (see [Application configuration](../operations/configuration.md)).

### Adjusting database retention

The **Retention** card manages how many days audit events remain in the database (`audit.retentionDays`, from **7 to 3,650 days**, defaulting to **180 days**):

- **Live updates and nightly purge**: Saving writes to the dynamic configuration store and takes effect without a restart. A built-in system [schedule](schedules.md) runs daily at **03:00 UTC** to delete expired database records and expired export files in batches; purged records cannot be recovered. This setting applies **only to the database copy**—file destinations manage their own retention independently.
- **Shortening guard and restore**: Whenever a new period (whether entered manually or applied via **Restore the config.yml value / default**) is shorter than the current period, a confirmation dialog warns that older records will be permanently deleted at the next cleanup. Saves carry the configuration revision to prevent concurrent overwrites, and each change is logged as a configuration update event.
- **Environment override and locks**: When `AUDIT_RETENTION_DAYS` is set, `audit.retentionDays` is listed in `config.locked`, or runtime config storage is disabled (`config.store.type: none`), the card turns read-only and displays the reason.

## Permissions and multi-instance deployment

### Permissions

Under **System settings** in [Roles and permissions](roles-and-permissions.md), Audit Logs separates page access from three independent operations so teams can split viewing, exporting, and policy management across different roles:

| Permission | Action | Risk and constraint | Scope |
| --- | --- | --- | --- |
| **Audit logs** (page access) | Access page | Standard | Allows opening **System settings › Audit logs** |
| **Audit logs** (`audit.logs`) | **View logs** | Standard | View the log list, filter options, and log detail drawer |
| **Audit logs** (`audit.logs`) | **Export logs** | Sensitive | Queue background Excel exports and download own export files |
| **Audit logs** (`audit.logs`) | **Configure audit logs** | High risk, **human session only** | View the Settings tab and update or restore database retention; refuses all [API keys](api-keys.md) |

Every Audit Logs management API response carries `Cache-Control: private, no-store` to prevent browsers and intermediaries from caching audit records.

### Multi-instance considerations

When running Audit Logs in a multi-node [cluster deployment](../operations/cluster/overview.md), ensure shared storage and job infrastructure are configured (the **Cluster readiness** page checks these automatically when enabled):

- **Shared event storage**: Local `file` destinations write only to each host's disk, so each node holds only the requests it handled. Use `driver: database` for centralized review, or collect per-instance log files with distinct paths or prefixes.
- **Shared private export disk**: Exports saved to a local filesystem (`fs`) disk can only be downloaded from the instance that generated them. Configure a shared private object store (such as a private S3 or OSS bucket) for exports and keep that disk configured until active exports expire.
- **Shared job backend**: Pair with a shared Redis job backend (see [Schedules](schedules.md)) so export jobs and the daily 03:00 UTC retention cleanup coordinate reliably across nodes.

## Using natural language to add business auditing with an Agent

Built-in modules and standard data write endpoints are audited automatically. When asking an Agent to build custom business flows (such as credit limit changes, order cancellations, or refunds) or adjust redaction rules, describe what should be tracked and what must stay masked in plain language:

```prompt
Add audit logging for our customer and order workflows:
Record credit limit updates, order cancellations, and refund requests so admins can filter them by action in System settings > Audit logs and see the actor, customer or order ID, and whether each request succeeded, failed, or was denied.
Skip regular list queries, make sure customer phone numbers, tax IDs, and payment secrets are never logged, and keep action names translated in both English and Chinese.
```

```prompt
We are preparing for a compliance audit. Please review our audit configuration:
Set default database audit retention to 365 days and also keep a daily rotated local log file for operations archiving.
Keep request bodies on the customer update route for review, but automatically redact tax IDs and webhook secrets before writing them.
```

After the Agent finishes, run one successful test action and one unauthorized attempt, then verify the actor, affected object, outcome, localized action name, and redacted snapshot in **System settings › Audit logs**.

## Related documentation

- Grant least-privilege permissions for viewing, exporting, and configuring audit logs: [Roles and permissions](roles-and-permissions.md)
- Understand how API keys appear as audit actors and `humanOnly` rules: [API keys](api-keys.md)
- Configure a private storage disk for background exports: [File storage](file-storage.md)
- Receive export notifications and inspect the daily cleanup schedule: [Notifications](notifications.md), [Schedules](schedules.md)
- Configure `audit.*` options, environment variables, locks, and clusters: [Application configuration](../operations/configuration.md), [Cluster deployment](../operations/cluster/overview.md)
- Developer guide for `describeAudit`, custom redaction, and ejecting units: [Develop › Database explorer and audit logs](../../develop/app/capabilities/database-explorer-and-audit-logs.md), [Plugins › Audit logs](../../core/using-plugins/application-support/audit-logs.md)
