---
title: Tenant management
metaDescription: "Customer lifecycle guide for provider operations and support: 4-step provisioning for live, test, and private tenants, first sign-in and initial admin password, 30-second live portal and renewal updates, read-only expiry protection, audited troubleshooting, and trash recovery."
minimumEdition: enterprise
---

Once app versions and portal bundles are ready, operations and customer-success teams manage every customer's full lifecycle—from onboarding and mid-term upsells to troubleshooting and offboarding—under **Tenants**.

![Tenants list separating Live and Test tenants with quick filters for Private, Needs attention, Expiring in 30 days, Upgradable, and Disabled alongside user quotas, licensed portals, versions, and expiry countdowns](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-list.webp)

## Provisioning new tenants

First create at least one platform account for the customer's tenant administrator under **Accounts** (**leave the platform role empty**—platform roles only control provider console access and are not needed for tenant SSO; regular customer staff are managed inside the tenant app). Then click **New tenant** and follow the four-step wizard:

1. **Basic info & delivery mode**:
   - Choose purpose (**Live** / **Test**) and deployment mode (**Platform-hosted** / **Private deployment**);
   - Pick the application and version (live tenants only accept Released versions; test tenants can use Testing versions; the app cannot be changed after creation);
   - For hosted tenants, choose a deployment node (healthy nodes with sufficient free memory are recommended; unhealthy nodes are disabled with reasons) and configure the tenant's **isolated database** (SQLite works for trials; production supports dedicated PostgreSQL, KingbaseES, MySQL, SQL Server, Oracle, Dameng, and OceanBase instances—pre-create an empty database or dedicated schema per customer and click **Test connection**; never share one database or schema across tenants).
2. **Portals & license**: Select purchased portals (or apply a **Common combination**), set internal and external user caps (external cap appears when external portals are selected), and choose the license expiry date.
3. **Sign-in & tenant administrators**: Keep **Platform sign-in (SSO)** enabled and select the customer's tenant admin account(s) (remove yourself if you are not managing that customer's app).
4. **Review & provision**: Hosted tenants automatically run **Save tenant & entitlements → Deploy isolated instance → Configure SSO → Issue license & install portals → Set admin & verify** (typically ~1 minute on a local node):

![Completed tenant provisioning screen showing all 5 automated steps with timings, basic info, running instance, and dedicated PostgreSQL database](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-create.webp)

- **First sign-in & local initial password**: After provisioning completes, save the tenant's **initial admin password** (**shown only once**, used for emergency recovery via `<tenant-url>/login?auth=local` if SSO is unavailable; hosted tenants can reset it from tenant details, also shown once). When the customer admin clicks **Sign in with platform account**, their first sign-in grants tenant admin access—check the **Sub-app** column on **Tenant admins** to confirm.
- **Resume failed provisions or switch node**: If any step fails (such as a wrong database password or insufficient node memory), inspect **Deployment log** or click **Diagnose**, resolve the cause, and click **Retry from failed step** (existing resources are reused without duplicating instances). On insufficient memory, either free memory and retry, or click **Switch node** for a never-started tenant.
- **Test-tenant safeguards**: Test tenants are excluded from production metrics and support **outbound isolation** (blocking real emails, SMS, IM messages, and external webhooks) and **automatic deletion on expiry**. From any live tenant's **More › New test tenant** menu, support can also spin up a matching-config test tenant to reproduce issues without copying customer data.
- **Private deployment offline delivery**: Selecting **Private deployment** skips hosting and marks the tenant **Self-hosted**. Download the signed **offline license file** and `nocobase-tenant.env` from **Delivery & versions**, hand them to the customer with the app package, and **record delivery**. The customer places `nocobase-tenant.env` beside `dist/`, starts the app, and imports the license under **System settings › Version & license**; later renewals or add-on modules simply import a re-issued license file.

## License updates and renewals

Click any tenant to open its seven-tab detail view (**Overview, Tenant admins, License & portals, Sign-in, Instance & version / Delivery & versions, Backup & restore, and Activity log**):

![Tenant detail overview showing customer info, running app instance, and 30/90-day database size, file storage, and 7-day active user trends](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-detail.webp)

- **30-second live updates (no restart)**: Adding or removing portals, adjusting user caps, clicking **Renew** under **License & portals**, or updating **Tenant admins** syncs to hosted tenants automatically within roughly **30 seconds** (verify by comparing Issued vs. Applied revision; if temporarily offline, instances run on the last license for up to 1 hour). Unchecking a portal revokes access only—**it never deletes customer business data**.
- **Automatic read-only protection on expiry**: When a license expires, the tenant switches to **read-only mode** (data stays readable while writes pause) until renewed. Use the **Expiring in 30 days** filter on the list to track 7-day active users and prior outreach notes.
- **Contract reference tracking**: Record a **contract number** and note whenever adjusting licenses or renewing so financial and compliance audits stay traceable in the **Activity log**.
- **Usage & activity trends**: Hosted tenant overviews chart 30/90-day database growth, file storage, and 7-day active users (remote nodes report 7-day active users and directly reachable PostgreSQL/MySQL sizes; local files and SQLite on remote nodes are not measured yet).

## Audited read-only troubleshooting

When a customer reports an issue, support never needs to ask for the customer's admin password:

1. Click **Enter tenant to troubleshoot** in the top-right corner of the tenant detail page and record a reason and time window.
2. Enter the tenant in **read-only mode** to inspect pages and data; entry time, operator, and exit are logged automatically for audit.
3. **Customer-controlled access policy**: Each customer chooses in their own tenant settings whether provider troubleshooting is **Disabled**, **Requires temporary approval**, or **Always allowed** (not available for private or disabled tenants).

## Disabling, restoring, and trash

- **Cross-node migration**: When rebalancing capacity, retiring a server, or recovering from an offline remote node, click **Migrate to another node** from a hosted tenant's detail view (see [Deployment nodes › Migrating tenants across nodes](nodes.md#migrating-tenants-across-nodes)).
- **Disable tenant**: Pause a customer's license and stop their hosted instance to free node memory while preserving all data; re-enable anytime.
- **Delete & Trash**: Only disabled tenants can be deleted. Deleted tenants move to **Trash** (top-right of the list) first and can still be restored before permanent cleanup.

## Next steps

- Manage host capacity, remote nodes, maintenance windows, and tenant migration: [Deployment nodes](nodes.md)
- Roll out new versions in batches or deliver offline private upgrade packages: [Releases & upgrades](releases.md)
- Delegate tenant scopes and audited read-only troubleshooting to support teams: [Security & permissions](security-and-permissions.md)
