---
title: Audit logs
metaDescription: Compare open-source file auditing and the Enterprise Audit logs console, search and filter events, inspect redacted snapshots, export Excel reports, and manage retention.
minimumEdition: enterprise
---

**Audit logs** maintain an immutable trail of critical actions across your app—recording who did what, when, from where, on which records, and the outcome. Entries cannot be edited or deleted through the UI or API.

- **Admin entry**: **System settings › Audit logs** (`/main/settings/system/audit-logs`)

## Open-source file audit vs. Enterprise console

The open-source file audit and Enterprise audit console share the same collection and redaction engine and can be configured alone or together under `audit.transports` in `config.yml`:

| Capability | Open-source template | Enterprise plugin |
| --- | --- | --- |
| **Storage target** | Local rotating `.jsonl` files (`driver: file`) | Application database (`driver: database`, combinable with file) |
| **UI & export** | None—ship files to external log collectors | Search/filter console, detail drawer, background Excel export, online retention |

> [!NOTE]
> No audit events are recorded until `audit.transports` is configured. The Enterprise console requires enabling the Audit Logs plugin, running its migration, and configuring a `driver: database` transport.

Authentication, users, permissions, API keys, config changes, schedules, notifications, mail, approvals, files, agent runs, audit exports, and standard data mutations are audited automatically (plain read queries are excluded). Events distinguish four actor types (**User, API key, Agent run, Anonymous**) and three outcomes (**Succeeded, Failed, Denied**) using non-blocking delivery so audit errors never stall business traffic.

## Search, redacted snapshots, and Excel export

![System settings › Audit logs filtering operations by time range, action, resource, actor type, and outcome](https://static-docs.nocobase.com/v3/manual/foundation/audit-logs-list.webp)

- **Filtering, before/after diff & request correlation**: Filter by time window, action, resource, outcome, actor type (recording both **actor and delegate** when an agent or API key acts on someone's behalf), user ID, IP, or request ID (up to `10,000` rows browsable in the list; narrow filters or export for older history). Open any row to inspect affected tables, keys, and **field-level before/after diffs**, and jump to every event sharing the same `requestId`.
- **Automatic redaction**: Request/response bodies are off by default; when enabled, passwords, tokens, secrets, JWTs, and webhook credentials are redacted to `******` before storage (truncated past `16 KB`).
- **Background Excel export**: Users with **Export logs** can export all matching rows as `.xlsx` (no 10,000-row cap, body snapshots excluded, formula-injection safe). A 24-hour download link arrives in [Inbox](notifications.md), restricted to the requester and backed by a private [File storage](file-storage.md) disk.

## Retention, permissions, and clusters

- **Retention**: Adjust database retention online under **Settings** (`7–3,650` days, default `180`); a built-in [scheduled job](schedules.md) purges expired records and exports daily at `03:00 UTC`.
- **Separation of duties**: [Roles & permissions](roles-and-permissions.md) splits page access from **View logs**, **Export logs** (sensitive), and **Configure audit logs** (high risk, human browser session only).
- **Cluster deployments**: Use `driver: database` (or external log shippers), a shared private S3/OSS bucket for exports, and a shared Redis job queue for export and daily cleanup tasks.

## Ask your Coding Agent to audit custom business actions

```prompt
Add audit logging to Customers and Orders: record credit-limit updates, order cancellations, and refunds with actor, record number, and outcome so they are filterable in Audit logs. Skip plain list queries and never write customer phone numbers, ID numbers, or payment keys to logs.
```

## Related docs

- Assign view, export, and config permissions: [Roles & permissions](roles-and-permissions.md)
- Private disk for audit exports: [File storage](file-storage.md)
- Cluster and queue setup: [Configuration](../operations/configuration.md) · [Cluster deployment](../operations/cluster/overview.md)
- Developer reference: [Develop › Audit logs](../../core/using-plugins/application-support/audit-logs.md)
