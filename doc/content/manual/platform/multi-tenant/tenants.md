---
title: Tenant management
metaDescription: "Manage the full tenant lifecycle in the NocoBase Multi-tenant Platform: create tenant admin accounts, provision live/test/self-hosted tenants, handle first sign-in and initial admin passwords, recover failed provisioning, adjust licenses live in 30 seconds, run audited read-only support, and manage the recycle bin."
minimumEdition: enterprise
---

Once releases and portal bundles are ready, operations and support teams handle every customer from onboarding and renewals to troubleshooting and offboarding under **Tenants**.

![Tenants list separating Live and Test tenants with quick filters for Private, Needs attention, Expiring in 30 days, Upgradable, and Disabled alongside user quotas, licensed portals, versions, and expiry countdowns](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-list.webp)

## Provision a new tenant

### Prepare tenant admin accounts

Customer tenant admins sign in to their tenant using a **platform account** via SSO. Before provisioning, create their account under **Accounts** (name, email, optional username, and initial password):

> [!NOTE] Do not assign platform roles to tenant admins
> Platform roles only control access to the provider console and are unrelated to signing in to a tenant app. Leave platform roles empty when creating accounts for customer admins.

Do not create regular customer employees in the platform—tenant admins manage their own staff inside the tenant application.

### Provision hosted and test tenants

Click **Tenants › New tenant** and follow the four-step wizard:

1. **Basic info & deployment**:
   - Choose purpose (**Live** / **Test**) and deployment mode (**Platform-hosted** / **Self-hosted**).
   - Select the app and version (live tenants accept Released versions only; the app cannot be changed after provisioning).
   - For platform-hosted tenants, select a **deployment node** (defaults to the operator's default node or recommends the node with the most free memory; unavailable nodes are disabled with reasons) and configure a **dedicated database** (SQLite for quick trials; for production, create an empty PostgreSQL or MySQL database in advance and click **Test connection**—never share one database between tenants).
2. **Portals & license**: Select purchased portals (or load a **Common combination**), set internal/external user caps, and choose the expiry date.
3. **Sign-in & tenant admins**: Keep **Platform sign-in (SSO)** enabled and add at least one tenant admin (remove yourself from the default list if you do not manage this customer).
4. **Confirm & provision**: Click **Create & provision**. Platform-hosted tenants progress automatically through **Save tenant & license → Deploy dedicated instance → Configure SSO → Issue license & install portals → Set up admins & verify** (about 1 minute on a local node):

![Completed tenant provisioning screen showing all 5 automated steps with timings, basic info, running instance, and dedicated PostgreSQL database](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-create.webp)

- **Test tenant controls**: Test tenants are excluded from live metrics and support custom lifetimes (`7 days`, `30 days`, `1 year`, or a specific date), **Outbound isolation** (enabled by default to block real emails, SMS, IM notifications, and external webhooks), and **Auto-delete on expiry** (permanently deletes the instance and data when expired).
- **Clone settings into a test tenant**: To reproduce a customer issue or preview an upgrade without touching customer data, open any live tenant and click **More › New test tenant**. The wizard copies the version, portals, and quotas—**never real business data**.

### Self-hosted offline delivery

For **Self-hosted** tenants, the platform does not deploy an instance and displays the tenant as **Customer-hosted**:

1. Open the tenant's **Delivery & version** tab and download the **offline license file** and **tenant config file** (`nocobase-tenant.env`).
2. Deliver both files with the application package to the customer and click **Register delivery**.
3. Before first startup, the customer places `nocobase-tenant.env` next to `dist/`, starts the app, signs in with the initial admin, and imports the license under **System settings › Version & license** (only the initial admin can sign in before import).
4. For renewals or portal add-ons later, download an updated license file from the platform for the customer to re-import.

### First sign-in and local initial password

After a hosted tenant finishes provisioning, confirm two items:

- **Save the local initial admin password**: The completion screen and **Overview** prompt you to view and save the tenant's **initial admin password** (**shown only once**). Keep it for emergency local recovery via `<tenant-url>/login?auth=local` if SSO or the platform is unreachable. If lost later, hosted tenants support **Reset initial admin password** from tenant details (the new password is also shown once).
- **Verify tenant admin SSO sign-in**: Confirm all selected portals show available under **License & portals**, then share the tenant URL. When the customer admin clicks **Sign in with platform account**, their first sign-in automatically grants tenant admin rights. Check the **Sub-app** column on **Tenant admins** to verify whether each admin has signed in.

### Provisioning failures and retry

- While queued or running, you can click **Cancel provisioning**.
- If a step fails, the progress view highlights the failed step and error. Inspect **Deployment logs** or click **Diagnose** (AI analysis), fix the cause, and click **Retry from failed step**—the platform reuses already-created resources without duplicating instances or wiping data. If a database connection failed before instance creation, click **Edit database connection** and retry.
- **Insufficient node memory**: Free memory on the node and click **Retry provisioning**, or click **Switch node** to move a never-started tenant to another node while preserving its settings and license (re-enter the external database password if applicable).

## License updates, renewals, and usage trends

Open any tenant to manage **Overview, Tenant admins, License & portals, Sign-in methods, Instance & version (or Delivery & version), Backups & restore, and Activity logs**:

![Tenant detail overview showing customer info, running app instance, and 30/90-day database size, file storage, and 7-day active user trends](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-detail.webp)

### Live portal updates and quotas

- **Applies within 30 seconds (no restart)**: Portal changes, user cap edits, renewals, and tenant admin updates sync to hosted tenants automatically within roughly **30 seconds**. Compare **Issued** vs. **Active on instance** revision numbers (such as `r3`) on **License & portals** to confirm sync.
- **Unchecking a portal never deletes data**: Removing a portal only revokes access; the portal is not uninstalled and business data remains intact if re-enabled later.
- **Offline grace period**: If an instance temporarily loses contact with the platform, it keeps running on its last valid license for up to 1 hour; missing sync for over 7 days raises a License sync alert.
- **Managing tenant admins**: Every tenant keeps at least one admin. Removing an admin revokes their tenant admin role and platform login within ~30 seconds without affecting separate roles granted inside the tenant.

### Expiry read-only mode and renewal tracking

- **Automatic read-only on expiry**: Expired tenants stay accessible in **read-only mode** (users can view data but cannot create or edit records; all data is preserved) and return to read-write immediately upon renewal.
- **Renewal follow-up & contract references**: Filter the list by **Expiring in 30 days** to see **7-day active users** and **Last contacted** (with optional AI renewal reminder drafting). Enter an optional **Contract number** and notes during renewals or license edits; they are recorded in **Activity logs** and searchable by contract number.
- **Resource & activity trends**: Hosted tenants show 30/90-day database size, file storage, and 7-day active users on **Overview** (remote-node tenants report 7-day active users and directly reachable PostgreSQL/MySQL sizes; local files and SQLite on remote nodes are not measured yet).

## Audited read-only support

When customers report issues, support engineers do not need to ask for customer passwords:

1. Click **Enter tenant to troubleshoot** in the top-right corner of the tenant detail page, specifying a reason and duration.
2. Once approved, enter the tenant with **read-only access**. Entry time, operator, reason, and exit time are logged automatically and visible to the tenant admin.
3. **Customer-controlled access policy**: Tenant admins choose in their own tenant whether provider troubleshooting is **Disabled**, **Requires temporary approval**, or **Always allowed**. Self-hosted and disabled tenants do not support read-only entry.

## Disable, restore, and recycle bin

- **Disable a tenant**: Suspends the license and stops the hosted instance to free node memory while preserving all databases and files. Re-enable anytime.
- **Delete & recycle bin**: Only **disabled** tenants can be deleted. Deleted tenants move into the **Recycle bin** in the top-right corner of the list and can be restored until permanently purged.

## Related docs

- Upload versions and upgrade tenants in batches: [Releases & upgrades](releases.md)
- Handle node capacity and instance operations: [Deployment nodes](nodes.md)
- Automatic tenant backups, restores, and external backups: [Backups & alerts](backups-and-alerts.md)
