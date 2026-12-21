---
title: Deployment and operations
description: Checks before taking approvals live, multi-instance deployment and storage migration, prerequisites and recovery for cross-database writes, notification reconciliation, and auditing.
---

For approval versions, Git delivery and people across environments, see [Versions and delivery](versions.md); for day-to-day request management, see [Manage approval requests](manage.md).

## Before going live

First run through everything in an isolated environment with the same template, database, account permissions and notification channels as production:

1. **Registration**: confirm that the Approvals plugin (and, for Pro, the Pro plugin) is registered in all three places: server, client and command line. See [Register the plugins](quickstart.md#register-the-plugins).
2. **People**: test with the approval's test people or synthetic accounts, not real people. Check named people environment by environment; see [Environments and people](versions.md#environments-and-people).
3. **Entry points and data scope**: sign in as an applicant, a handler, a CC recipient and a read-only observer in turn, refresh the page, and check the entry points, requests and fields each can see.
4. **Use the version and enable**: check the version, people and field permissions in approval management. Someone with the "Manage approval flows" permission chooses to use the version and enables the approval; then submit a new request and take it through each branch.
5. **Check the delivery**: confirm the target environment has the correct `APPROVALS_ENV_FILE` (Pro), the import log has no `unknownUsers` or `missing`, and the commit in the version's origin matches `dist/approvals/manifest.json`.
6. **Record**: note the request numbers, times, operators and conclusions. Do not copy form content, email bodies, raw exceptions or credentials into troubleshooting records.

## Multi-instance deployment and storage migration

Multiple application instances must share the same public URL, session configuration, database, file storage, queue and locks, and each instance needs a different `SNOWFLAKE_WORKER_ID`. Do not give each instance its own empty storage directory. After deploying, verify cross-instance sign-in, attachment reads and concurrent writes separately.

Before switching the deployment directory or migrating the database, pause writes and back up the database and this application's persistent file storage to the same point in time:

- **Single machine**: with the default local disk, keep the original application's `storage` directory, or point `APP_STORAGE_DIR` at the restored directory.
- **Multiple instances**: use the same shared object storage, and check each instance's disk name, bucket, prefix and read/write permissions.
- **Request attachments**: restore each disk's objects by the `disk` and `key` in the file records. Request snapshots and business records may share one file object, so restoring only the approval tables misses files.
- **Approval Skills** (Pro): with the [Agents](../../agent/online-agent.md) plugin enabled, the Skill library's versions and file lists are in the database, and the files are on the disk set by `agents.skills.disk` (the default disk when unset), or under `agents/skills/blobs/` in the application storage when there is no Drive. The Skill source files in the deployment package cannot replace the files of versions already in the library.

After migrating, finish the database migration in an isolated environment first, then start both instances together and check:

- Pro: the Skill library has exactly one `nocobase-app-plugin-approvals` and one `nocobase-app-plugin-approvals-pro`, both instances can open the same version, and the version numbers stay the same after a restart;
- upload a test attachment from one instance, open the request and the related business record from the other, and confirm that both old and new attachments download with the same content.

When only the database was restored, the service may still pass health checks. When you see `SKILL_INSTALL_FAILED` or an approval Skill installation warning, use the file key and error in the log to tell apart a missing object, denied access and unavailable storage; stop the traffic switch, restore the same application's storage or fix the configuration and permissions, restart and check again as above. Do not clear the warning by deleting Skills, recreating versions or clearing file records.

## Cross-database writes

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Hooks can write data to an external database (an external data source) at moments such as the end of an approval; this capability comes with Pro, and Community hooks write only to the application's main database. These writes run only after the approval's transaction commits. Meet the following prerequisites first; otherwise do not enable them.

### Prerequisites

1. Every target database you write to must have the receipt table `approvalHookReceipts` created and registered in advance: a string primary key `id` holding at least 64 characters, and an integer field `affectedRows`.
2. The application account has read, insert, update and delete permissions on the receipt table, and only the minimum needed permissions on the business tables. Use a rollback test to confirm that the receipt and the business write commit in the same transaction.
3. Enable the concurrency service; with several instances, share one lock backend. Confirm that the application's background jobs run and audit transport works.
4. Check the connections, tables, operations, fields and filters against the hook code, and review the data access in the confirmation dialog before enabling.

### Automatic and manual retries

Each write is attempted at most three times; the first retry waits one second, and each later one doubles. If it still fails, the request's activity shows "External sync failed" with the sync ID, connection and target table.

1. Restore the target database's connection and permissions first.
2. An administrator with both "View all approvals" and "Manage approvals" clicks **Retry** on the original request. This retries only this request's failed sync; do not create another write-back task by hand, and do not delete receipts.
3. When the request is denied or times out waiting for a lock, refresh and try again. A message that the retry was accepted only means it has started; check the receipt, affected rows and business records in the target database by the original sync ID, and confirm the activity shows it as completed.

Administrators can view the automatic retry event `hook_outbox_retry` with `approvals documents events`; with auditing on, a manual retry is recorded as `approvalFlows.retryExternalSync`, with the operator, sync ID and result.

### Receipt cleanup

Thirty days after a sync succeeds, its receipt is cleaned up in the background in batches of at most 100 per round; unconfirmed receipts are kept. When checking, look for cleanup warnings and delete permission on the target database; do not change sync states by hand.

## Notification reconciliation

Approval notifications are delivered person by person after an action completes. There is no persistent resend queue between submitting the approval and the notification platform receiving it, so if the process exits midway, notifications may be lost, possibly without a warning. When your business needs reliable delivery:

1. For each enabled channel, receive one notification with a test account and check the language, visible fields, deduplication and request link. The default email channel sends only the title and body and does not turn in-app links into links in the email; if readers must reach the request by clicking the email, do not use this channel yet.
2. From the tasks and events of each round of the request, list who should have been notified at the time; disabled events, people without an available channel, and disabled or deleted people are excluded.
3. Look up each person's record in the notification log. The per-person ID of a built-in event is `approvalFlows:<run ID>:<event>:<fact>:user:<user ID>`. When you find a record, check the delivery status of each channel, and retry failed deliveries on the notification platform as the original delivery.
4. Mark people with no record as unconfirmed and pass them to a maintainer with permission to investigate. Do not resend with a different ID, and do not rerun the approval to resend notifications. While the request is still in progress, you can remind as your permissions allow; once it has ended, inform people manually through an approved channel.

## Audit

Auditing is off by default; while it is off, administrator actions are recorded only in each request's activity. After you configure an audit target in `config.yml` and restart the application, the following actions are written to the audit record with the resource `approvalFlows`: termination (with reason), activating and rolling back versions, deleting versions and approvals, changing settings, adding people to a version, and importing approval packages. Pro also records assigning handlers, handover by person (the person handing over, the person taking over and the count; previews are not recorded), retrying external sync, and creating, changing and copying versions.

```yaml
audit:
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl # the actual file name includes the date, for example logs/audit.2026-12-14.000000.jsonl
```

- **Community and Pro**: auditing only writes files, and there is no viewing page in the application. Read the JSON Lines files in the configured directory, one record per line, with `action` such as `approvalFlows.terminate` or `approvalFlows.handover`. In a handover record, `source` is the person handing over and `targets` are the person taking over and the number moved; in a termination record, `targets` are the request number and the reason. Only one application instance can write to a directory; with several instances, give each a different path.
- **Enterprise**: register the [Audit logs](../../../core/using-plugins/application-support/audit-logs.md) plugin and add a `driver: database` target to `audit.transports`, then filter and export by action, resource and operator in **System settings › Audit logs**.
