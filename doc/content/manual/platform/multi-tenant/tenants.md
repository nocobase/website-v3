---
title: Tenant management
metaDescription: "Customer lifecycle guide for provider operations and support: 4-step provisioning for live, test, and private tenants, 30-second live portal and renewal updates, read-only expiry protection, audited troubleshooting, and trash recovery."
minimumEdition: enterprise
---

Once app versions and portal bundles are ready, operations and customer-success teams manage every customer's full lifecycle—from onboarding and mid-term upsells to troubleshooting and offboarding—under **Tenants**.

![Tenants list separating Live and Test tenants with quick filters for Private, Needs attention, Expiring in 30 days, Upgradable, and Disabled alongside user quotas, licensed portals, versions, and expiry countdowns](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-list.webp)

## Provisioning new tenants

First create at least one platform account for the customer's tenant administrator under **Accounts** (**leave the platform role empty**—platform roles only control provider console access and are not needed for tenant SSO). Then click **New tenant** and follow the four-step wizard:

1. **Basic info & delivery mode**:
   - Choose purpose (**Live** / **Test**) and deployment mode (**Platform-hosted** / **Private deployment**);
   - Pick the application and version (live tenants only accept Released versions; test tenants can use Testing versions);
   - For hosted tenants, choose a deployment node (healthy nodes with sufficient free memory are recommended; unhealthy nodes are disabled with reasons) and configure the database. SQLite works for trials. PostgreSQL and KingbaseES tenants can share a database if you create a separate schema for each tenant in advance. For MySQL and all other external database types, create a separate empty database for each tenant in advance. Tenants cannot share it. Test the connection to the external database.
2. **Portals & license**: Select purchased portals (or apply a **Common combination** in one click), set internal and external user caps (external cap appears when external portals are selected), and choose the license expiry date. Enterprise `tenant` treats all people as internal users, so the external limit does not apply.
3. **Sign-in & tenant administrators**: Keep **Platform sign-in (SSO)** enabled and select the customer's tenant admin account(s) (remove yourself if you are not managing that customer's app).
4. **Review & provision**: Hosted tenants automatically run **Save tenant & entitlements → Deploy isolated instance → Configure SSO → Issue license & install portals → Set admin & verify** (typically ~1 minute on a local node):

![Completed tenant provisioning screen showing all 5 automated steps with timings, basic info, running instance, and dedicated PostgreSQL database](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-create.webp)

With platform sign-in enabled, opening the tenant URL while signed out of the app starts platform authentication automatically. An existing platform session may take you straight back to the app. Choosing local sign-in, signing out or encountering a sign-in error prevents automatic redirection on that login page.

On first sign-in with the designated platform account, the tenant administrator returns to the tenant workspace and automatically receives administrator access.

Employees without a platform account can append `/login?auth=local` to the tenant app URL and sign in with a local account created by the tenant administrator. Keep the tenant path, for example `/acme/login?auth=local`.

- **Resume failed provisions cleanly**: If any step fails (such as a wrong database password or insufficient node memory), inspect **Deployment log** or click **Diagnose**, resolve the cause, and click **Retry from failed step**—existing resources are reused without duplicating instances or losing data.
- **Test-tenant safeguards**: Test tenants are excluded from production metrics and support **outbound isolation** (automatically blocking real emails, SMS, IM messages, and external webhooks so tests never spam real customers) and **automatic deletion on expiry**. From any live tenant's **More › New test tenant** menu, support can also spin up a matching-config test tenant to reproduce issues without copying customer data.
- **Private deployment offline delivery**: Selecting **Private deployment** skips hosting and marks the tenant **Self-hosted**. Download the signed **offline license file** and environment file from **Delivery & versions**, hand them to the customer with the app package, and record delivery. The customer imports the license inside their tenant app after first start; later renewals or add-on modules simply import a re-issued license file. Enterprise `tenant` provides online sync. Offline import requires separate app support.

## License updates and renewals

Click any tenant to open its seven-tab detail view (**Overview, Tenant admins, License & portals, Sign-in, Instance & version / Delivery & versions, Backup & restore, and Activity log**):

![Tenant detail overview showing customer info, running app instance, and 30/90-day database size, file storage, and 7-day active user trends](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-detail.webp)

- **30-second live updates (no restart)**: Adding or removing portals, adjusting user caps, or clicking **Renew** under **License & portals** syncs to hosted tenants automatically within roughly **30 seconds** (verify by comparing Issued vs. Applied revision). Unchecking a portal revokes access to its pages and APIs while preserving **customer business data**.
- **Automatic read-only protection on expiry**: When a license expires, the tenant switches to **read-only mode** (data stays readable while writes pause) until renewed. Use the **Expiring in 30 days** filter on the list to track 7-day active users and prior outreach notes.
- **Contract reference tracking**: Record a **contract number** and note whenever adjusting licenses or renewing so financial and compliance audits stay traceable in the **Activity log**.
- **Usage & activity trends**: Hosted tenant overviews chart 30/90-day database growth, file storage, and 7-day active users to spot adoption and capacity needs early.

## Audited read-only troubleshooting

When a customer reports an issue, support never needs to ask for the customer's admin password:

1. Click **Enter tenant to troubleshoot** in the top-right corner of the tenant detail page and record a reason and time window.
2. Enter the tenant in **read-only mode** to inspect pages and data; entry time, operator, and exit are logged automatically for audit.
3. **Customer-controlled access policy**: Each customer chooses in their own tenant settings whether provider troubleshooting is **Disabled**, **Requires temporary approval**, or **Always allowed**.

## Disabling, restoring, and trash

- **Disable tenant**: Pause a customer's license and optionally stop their hosted instance to free node memory while preserving all data; re-enable anytime with one click.
- **Delete & Trash**: Only disabled tenants can be deleted. Deleted tenants move to **Trash** (top-right of the list) first and can still be restored before permanent cleanup.
