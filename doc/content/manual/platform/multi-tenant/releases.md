---
title: Releases & upgrades
metaDescription: "Manage the Multi-tenant Platform release loop: upload or CI-push tenant app archives, curate the portal catalog and bundles, promote testing releases to live, roll out batch upgrades with automatic restore and 30-day rollback, and deliver self-hosted upgrades."
minimumEdition: enterprise
---

Product and release managers run tenant delivery through one continuous loop: **upload or CI-push an archive → organize the portal catalog and bundles → verify on a test tenant and promote to released → upgrade existing tenants in batches**.

## Upload and manage version packages

Build `dist.tar.gz` matching your deployment node's OS, CPU architecture, and Node.js version (see [Develop tenant apps](tenant-app.md#build-the-archive-and-verify-locally)). New versions enter **Apps & versions** either by manual upload or CI push; both land in **Testing**, register declared portals in the **Portal catalog**, and leave running tenants untouched.

![Apps & versions page selecting an application at the top, filtering All/Testing/Released/Disabled versions on the left, and reviewing eligible tenants, portals, changelog, and batch upgrade controls on the right](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-versions.webp)

### Manual upload

1. Open **Apps & versions** and click **Upload package**.
2. Select `dist.tar.gz` (the app name, version, and portal list are read automatically) and add optional **version notes**.
3. The first upload for an app creates an application card at the top. Use its card menu to **Edit app** (display name, icon, industry) or **Disable app** when you stop selling it (existing customers keep running and upgrading).

### CI automatic push and common errors

Automate uploads from your release pipeline without manual intervention:

1. Under **System settings › API keys**, create a push key scoped to **Specific apps** or **All apps** with an expiry date. Copy the key immediately (it is shown only once) and store it as a CI secret such as `NB_PLATFORM_API_KEY`. This key can only upload packages—it cannot release versions or access other console features.
2. Click **Integration guide** on the API keys page to copy the ready-made command for your platform URL:

```bash
OPERATION_KEY=$(node -e "console.log(Date.now() + '.' + crypto.randomUUID())")
curl --fail-with-body -X POST "https://tenants.example.com/main/api/deployment/artifacts/import" \
  -H "x-api-key: $NB_PLATFORM_API_KEY" \
  -H "Idempotency-Key: $OPERATION_KEY" \
  -H "Content-Type: application/gzip" \
  --data-binary @storage/exports/dist.tar.gz
```

Generate a new `Idempotency-Key` per push; retrying the same key after a network interruption avoids duplicate imports. Common push errors:

| Error | Cause and fix |
| --- | --- |
| Version content conflict | Uploaded versions are immutable; bump `package.json` version before rebuilding (re-uploading the exact same archive is a safe no-op) |
| Missing `NOCOBASE_TENANT_ID` | Archive was not built as a tenant app; ensure the `tenant` capability is enabled |
| `401` / `403` rejected | API key expired, disabled, rotated, or does not cover the pushed app |

### Testing vs. released versions

| Status | Who can use it |
| --- | --- |
| **Testing** | Available only for provisioning or upgrading **test tenants** |
| **Released** | Available for both live and test tenants |
| **Disabled** | Blocked for new provisioning and upgrades; tenants already on it are unaffected |

Validate new versions on a test tenant first. When ready, click **Release to live tenants** and add customer-facing release notes (optionally drafted with the built-in AI assistant). **Promoting a version never upgrades existing tenants automatically.**

## Portal catalog and common bundles

Business portals declared in uploaded packages sync automatically to **Portal catalog**:

![Portal catalog grouped by application showing each portal's first-seen version, active tenant count, external-portal filter, and Common combinations tab](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-portals.webp)

- **Curate customer-facing metadata**: Edit each portal's display name, icon, and description, and see its first-seen version and active tenant count. Tenant admins can still customize display names inside their own tenant.
- **Configure common combinations (bundles)**: On the **Common combinations** tab, save standard packages (such as Starter, Growth, Enterprise) with included portals, default internal/external user caps, and default durations. Operators can load a bundle in one click when provisioning or editing tenants; changing or disabling a bundle does not affect existing customers.

## Upgrade tenants

### Batch and single-tenant upgrades

Live tenants can only upgrade to **Released** versions; test tenants can upgrade to Testing or Released versions. Both entry points open the same upgrade drawer:

- **Batch upgrade**: Select the target version in **Apps & versions**, switch to **Tenants**, and review four automatic groups: **Upgradable**, **Not ready** (shows blockers such as stopped or offline instances with direct fix links), **Already on version**, and **Self-hosted**. Select the customers for this batch and click **Upgrade selected tenants**.
- **Single-tenant upgrade**: Start from a tenant's **Overview** or **Instance & version** tab.

Closing the upgrade drawer does not interrupt background execution; full progress and history stay in **Apps & versions › Upgrade history**.

![Batch tenant upgrade progress screen displaying succeeded, failed-and-restored, in-progress, and queued tenants with timings plus AI Diagnose, Retry, and Rollback actions](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-upgrade.webp)

### Pre-upgrade checks and automatic backups

Before starting, the drawer displays **Pre-upgrade checks** (AI impact assessment, missing portal notices, and any external backups requiring confirmation) alongside customer-facing release notes.

- **Local-node hosted tenants** (SQLite / PostgreSQL / MySQL): Run sequentially through **automatic data & file backup → deploy new version & migrate database → health check**. Only the tenant currently upgrading pauses briefly; other customers remain online.
- **Self-managed backup tenants** (remote nodes or other databases): Not backed up automatically and not auto-restored on failure. Back up externally and [register the external backup](backups-and-alerts.md#register-external-backups) beforehand, or explicitly confirm proceeding without one.

### Automatic restore and AI diagnosis

- If a local-node hosted tenant fails migration or health checks, the platform automatically restores it from the pre-upgrade backup so it never gets stuck half-upgraded.
- Click **Diagnose** on any failed row to inspect logs with the built-in AI assistant. Once resolved, click **Retry** (or retry all failed tenants in the batch). If the restore step itself fails, resolve the instance issue and click **Retry restore** using the same pre-upgrade backup.

### 30-day rollback

If a business issue surfaces within **30 days** after a successful upgrade, click **Rollback** in **Upgrade history**, provide a reason, and confirm:

- The platform takes an automatic safety backup of the current state before rolling back.
- Rolling back reverts the app version, database, and uploaded files to the pre-upgrade snapshot—**any data written after the upgrade is overwritten**, which requires explicit confirmation.

## Self-hosted tenant upgrades

The platform does not remotely upgrade self-hosted tenants. Deliver upgrades offline instead:

1. From **Apps & versions › Tenants › Self-hosted** or the tenant's **Delivery & version** tab, select the target version and click **Download upgrade package**.
2. Deliver the package to the customer; the customer backs up their server, replaces the package, and runs the upgrade locally.
3. Once confirmed, click **Register delivery** on **Delivery & version** to record the customer's updated version.

## Related docs

- Package a tenant app and run local checks: [Develop tenant apps](tenant-app.md)
- Provision and manage test and live tenants: [Tenant management](tenants.md)
- Register external backups before remote-node upgrades: [Backups & alerts](backups-and-alerts.md#register-external-backups)
