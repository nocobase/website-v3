---
title: Publish tenant application versions
metaDescription: Upload a tenant application's version package manually or push it from CI, rename the application, organize the portal catalog, and release a version to production tenants after testing.
---

Once the platform is deployed and its deployment nodes are ready, publish the tenant application on it before provisioning any customer.

Each version of the tenant application is a version package (`dist.tar.gz`) that contains the application and all of its portals. Publishing a version takes three steps:

1. Build the version package.
2. Send it to the platform; the new version starts in **Testing**.
3. Test it with test tenants, then release it to production tenants.

A released version can be used both to provision new tenants and to upgrade existing ones.

## Prepare the version package

[Enable tenant support](../../../../develop/multi-app/multi-tenant/develop-tenant-app.md) before building. Neither `sub-app` alone nor a tenant ID declaration provides license sync. The last command below displays the variable declarations from the archive.

Developers build the version package in the root directory of the tenant application project. The target must match the machine the deployment node runs on, for example Linux x64 with Node.js 24:

```bash
pnpm build --target linux-x64 --node-version 24 --tar
tar -tzf storage/exports/dist.tar.gz
tar -xOzf storage/exports/dist.tar.gz dist/variables.json
```

Check the portals and dependencies in `storage/exports/dist.tar.gz`. If the project defines `check:portal-archive`, run `pnpm check:portal-archive storage/exports/dist.tar.gz` and resolve any failures before uploading. Increase the version in `package.json` whenever the content changes. When a [remote node](remote-nodes.md) has a different operating system, CPU architecture or Node.js version from the local node, tenants on it can only use versions built for its environment.

## Send the version package to the platform

There are two ways: an administrator **uploads it manually** in the interface, or the tenant application's **CI pushes it automatically**. Both have the same result:

- The new version appears in **Apps & versions** with the status **Testing**.
- The portals in the package are registered in the **Portal catalog**, where their display names, icons and descriptions can be edited.
- No tenant is provisioned and no existing tenant is upgraded. Testing and release work the same way afterwards; see [Release to production tenants after testing](#release-to-production-tenants-after-testing).

### Upload manually

1. Open **Apps & versions** and click **Upload version package**.
2. Choose `dist.tar.gz`. The application name and version are read from the package; you do not type them.
3. Optionally enter a **Version note**, such as "Lab demo". The note is shown when choosing a version; deployment and upgrade records still use the version number.
4. Click **Upload**.

![The Upload version package dialog with dist.tar.gz selected and a version note entered.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-version-upload.png)

A package of about 100 MB usually takes a minute or two to upload. The first time an application is uploaded, a card for it appears at the top of the page, named after the application's display name in the package.

### Push from CI

Use this when the tenant application's development team releases from CI after tagging, so that administrators do not upload each version by hand.

**1. Create an API key**

On the platform, open **System settings → API keys** and click **New key**:

| Field | What to enter |
| --- | --- |
| Name | Who uses it and where, such as "Finance app CI" |
| May push | Choose **Specific applications**; with **All applications**, the key can also push new applications that are not on the platform yet |
| Expires | Pushes fail once the key expires; rotate it or create a new one |

![New API key: enter a name, then choose the applications it may push and when it expires.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-api-key-create.png)

The key is shown only once after it is created. Copy it into a CI secret variable such as `NB_PLATFORM_API_KEY`, never into the code repository. The key can only upload new versions of the chosen applications; it cannot release versions or reach any other platform function. In the key list you can rotate, edit, disable or delete keys; rotating invalidates the old key at once, so update the CI variable too.

**2. Push from CI**

Build as in [Prepare the version package](#prepare-the-version-package), then push. Click **How to push** on the **API keys** page to copy the command with the platform address already filled in:

```bash
OPERATION_KEY=$(node -e "console.log(Date.now() + '.' + crypto.randomUUID())")
curl --fail-with-body -X POST "https://tenants.example.com/main/api/deployment/artifacts/import" \
  -H "x-api-key: $NB_PLATFORM_API_KEY" \
  -H "Idempotency-Key: $OPERATION_KEY" \
  -H "Content-Type: application/gzip" \
  --data-binary @storage/exports/dist.tar.gz
```

![The push command and notes in the How to push dialog.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-api-key-guide.png)

Generate a new `Idempotency-Key` for each push; retrying with the same value after a network interruption does not upload twice. When a push fails, the command exits with a non-zero status and the CI job shows as failed.

### When an upload or push fails

A manual upload explains the reason in the dialog; for a CI push, the reason is in the command output. Common cases:

- The same version number was already uploaded with different content. A rebuild that changes the content needs a new version number; uploading the identical file again does not register it twice.
- If the archive lacks `NOCOBASE_TENANT_ID` or any required license sync declarations, the platform cannot provision a new hosted tenant. Enable `tenant`, rebuild and upload a new version.
- For a CI push, the key is disabled or expired, or the application is outside the applications the key may push.

## Rename the application and change its icon

The name on the application card comes from the application's display name in the package and may differ from the product name customers know. In **Apps & versions**, open the action menu at the top right of the application card and choose **Edit application** to change:

- **Display name**: the application name shown throughout the platform, such as changing "Portal Workspace" to "SmartLab".
- **Icon**: choose a built-in icon or upload a PNG, JPEG or WebP image.
- **Industry**: used for the industry statistics on the platform overview.

The package name comes from the version package and identifies the application on the platform; it cannot be changed.

For an application that is no longer sold, choose **Disable application** in the same menu: new tenants can no longer be created with it, while existing tenants keep running and upgrading. Disabled applications move under **Disabled** at the top right of the page and can be restored at any time.

![Edit application: change the display name, icon and industry.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-app-edit.png)

## Organize the portal catalog

Portals are registered in the **Portal catalog** from version packages and cannot be added or removed by hand. In the portal catalog you can edit how portals are presented and group portals that are often sold together into combinations.

### Edit how a portal is presented

Find the portal in the **Portals** tab and click **Edit display information** to change its name, icon and description. Every tenant sees these settings; tenant administrators can also give a portal a display name for their own organization in their tenant application.

![Portal catalog: portals by application, the version each first appeared in, and how many tenants have it.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-portal-catalog.png)

### Set up common combinations

In the **Common combinations** tab, click **New combination**:

1. Choose the application. The application cannot be changed after the combination is created.
2. Enter a name, such as "Lab full suite".
3. Enter the internal users (at least 1), and optionally the external users and the default term.
4. Select the portals the combination includes and click **Save**.

![New common combination: choose the application, enter the name, user counts and default term, and select portals.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-portal-combo.png)

When creating a tenant or adjusting its portals, choose the combination in **Apply a common combination** to fill in its portals and user counts at once; you can still change them.

To stop offering a combination for now, choose **Disable** in its action menu: it can no longer be chosen when creating tenants or adjusting portals, and you can **Enable** it again later. Editing, disabling or deleting a combination does not affect tenants that are already provisioned.

## Release to production tenants after testing

A version has one of these statuses:

| Status | Who can use it |
| --- | --- |
| Testing | Only test tenants, for provisioning and upgrades |
| Released | Both production and test tenants |
| Deprecated | No longer used for new provisioning or upgrades; tenants already on it are not affected |

Test a new version with test tenants first: create a tenant whose purpose is **Test**, or choose **More → New test tenant** in a production tenant's details to create a test tenant with its version, portals and user limits; see [Create a test tenant from a production tenant](create-tenants.md#create-a-test-tenant-from-a-production-tenant). Once it works, click **Release to production tenants** in the version details and optionally enter **Update notes for tenants** (or click **Write release notes** to let the assistant draft them). Tenant administrators see these notes when they upgrade.

![The release dialog. Releasing only lets production tenants upgrade to this version; it does not upgrade any tenant.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-version-release.png)

After the release, the version's status changes to **Released**.

![A released version: the version list on the left and the version details on the right.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-version-released.png)

The version details have four tabs:

- **Tenants**: which tenants use this version and which can upgrade to it. For upgrading, see [Upgrade tenants](upgrade.md).
- **Portals**: the portals this version contains.
- **Changelog**: what changed in each version.
- **Build information**: the package name, build target and other details, used to confirm that it matches the deployment node.

If a version has a problem, choose **Deprecate this version** in the more menu of the details; choose **Restore this version** when needed.

> [!NOTE]
> Publishing a new version does not upgrade existing tenants automatically. Select them in the version details and run the upgrade.

Once a version is released, use it to [provision tenants](create-tenants.md).
