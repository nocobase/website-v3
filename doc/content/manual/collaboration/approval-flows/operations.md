---
title: Deployment and operations
description: Checks before approvals go live, multi-instance deployment and storage migration, the prerequisites and recovery for writes to other databases, and notification reconciliation.
---

For releasing versions, Git delivery and people across environments, see [Versions, publishing and delivery](versions.md); for day-to-day request management, see [Manage approval requests](manage.md).

## Checks before going live

First run through it in an isolated environment with the same template, database, account permissions and notification channels as production:

1. **Registration**: confirm the approval plugin (and the Pro plugin for Pro) is registered on the server, the client and the command line; see [Register the plugin](quickstart.md#register-the-plugin).
2. **People**: test with the approval's test people or synthetic accounts, never real people. Check named people environment by environment; see [Environments and people](versions.md#environments-and-people).
3. **Entries and data scope**: sign in as an applicant, a handler, a copy recipient and a read-only observer, refresh, and check the entries, requests and fields each one sees.
4. **Enabling**: in approval management, check the version, people and field permissions, have a person with publish permission enable it, and take a new request through every branch.
5. **Records**: note the request numbers, times, actors and conclusions. Do not copy form contents, email bodies, raw exceptions or credentials into troubleshooting notes.

## Multi-instance deployment and storage migration

Several application instances must share one public address, session configuration, database, file storage, queue and lock, and each needs its own `SNOWFLAKE_WORKER_ID`. Never give each instance an empty storage directory of its own. After deployment, verify sign-in, attachment downloads and concurrent writes across instances.

Before switching the deployment directory or migrating the database, pause writes and back up the database and this application's persistent file storage to the same point in time:

- **Single machine**: with the default local disk, keep the original application's `storage` directory, or point `APP_STORAGE_DIR` at the restored directory.
- **Several instances**: use one shared object storage and check each instance's disk name, bucket, prefix and read and write permissions.
- **Request attachments**: restore the objects on each disk by the `disk` and `key` in the file records. A request snapshot and a business record may share one file object, so restoring only the approval collections misses files.
- **The approval Skills** (Pro): with the [Agents](../../agent/online-agent.md) plugin, the Skill library's versions and file lists are in the database, and the files are on the disk named by `agents.skills.disk` (the default disk when unset), or under `agents/skills/blobs/` in the application storage without Drive. Skill source files in the deployment package do not replace the files of versions already in the library.

After migrating, finish the database migration in an isolated environment first, then start two instances at once and check that:

- with Pro, the Skill library has exactly one `nocobase-app-plugin-approvals` and one `nocobase-app-plugin-approvals-pro`, both instances open the same version, and the version number stays the same after a restart;
- a test attachment uploaded on one instance opens on the other, with its request and linked business record, and old and new attachments download with the same content.

After restoring only the database, the service may still pass health checks. On `SKILL_INSTALL_FAILED` or an approval Skill installation warning, use the file key and error in the log to tell a missing object, denied access and unavailable storage apart. Stop switching traffic, restore the same application's storage or fix the configuration and permissions, restart and check again as above. Do not delete the Skill, rebuild versions or clear file records to make the warning go away.

## Writes to other databases (Pro)

Hooks can write to other databases (external data sources), for example when an approval ends. This is a Pro feature; Community hooks write only to the application's main database. These writes run after the approval's transaction commits, and need the prerequisites below; without them, do not turn this on.

### Prerequisites

1. Create and register the receipt collection `approvalHookReceipts` in every target database written to: a string primary key `id` that holds at least 64 characters and an integer `affectedRows`.
2. Give the application account read, insert, update and delete permission on the receipts, and only the minimum permissions it needs on business tables. Prove with a rollback test that a receipt and its business write commit in the same transaction.
3. Turn on the concurrency service; with several instances, share one lock backend. Confirm that the application's background jobs run and that audit transport works.
4. Check the connections, tables, operations, fields and filters in the hook code against what is expected, and review data access in the confirmation dialog before enabling.

### Automatic and manual retries

Each write is tried up to three times, waiting one second before the first retry and doubling each time. When it still fails, the approval details' activity shows External sync failed with the sync number, connection and target table.

1. Restore the target database's connection and permissions first.
2. An administrator with both View all approvals and Manage approvals clicks **Retry** on the original request. Only that request's failed syncs are retried. Do not create a second write task by hand, and do not delete receipts.
3. If the request is rejected or times out waiting for the lock, refresh and try again. An accepted retry has only started: check the receipt, affected rows and business record in the target database by the original sync number, and confirm that the activity shows it completed.

Administrators can see the automatic retry events `hook_outbox_retry` with `approvals documents events`. With auditing on, a manual retry is recorded as `approvalFlows.retryExternalSync` with the actor, sync number and result.

### Receipt cleanup

Thirty days after a successful sync, receipts are cleaned up in the background in batches of up to 100 per round; unconfirmed receipts are kept. Check cleanup warnings and the target database's delete permission, and never edit sync states by hand.

## Reconcile notifications

Approval notifications are delivered person by person after an action completes. Nothing persistent resends them between the approval and the notification platform, so a process that exits midway can miss some, not always with a warning. When the business requires reliable delivery:

1. Receive each enabled channel once with a test account and check the language, visible fields, deduplication and the request link. The default email channel sends only the title and body and does not turn in-app links into email links; if people must open the request from the email, leave that channel out for now.
2. From each round's tasks and events, list who should have been notified. People with the event turned off, without an available channel, or disabled or deleted are not included.
3. Find each person's record in the notification log. For built-in events, the per-person key is `approvalFlows:<run>:<event>:<fact>:user:<user>`. When a record exists, check the delivery status of each channel and retry failed deliveries in the notification platform.
4. Mark entries without a record as unconfirmed and hand them to an authorized maintainer. Do not resend with a different key, and do not run the approval again to send a notification. While a request is in progress, you can send a reminder within your permissions; for a finished one, tell the people through an approved channel.
