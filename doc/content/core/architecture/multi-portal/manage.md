---
title: Manage portals
metaDescription: Install, open and uninstall portals, inspect their status, retry failed operations and deploy updates with the application.
deprecated: true
---

## Open Portal management

Sign in with an administrator account that has portal management permissions and open **System settings → Portal management**. Viewing, installing and uninstalling are separate management permissions, independent of portal access.

The list shows registered portals, descriptions and installation status. Search by name or description, or filter by **All**, **Installed** or **Not installed**.

Portal management operates on code already included in the application. To add a new portal, [generate and register it](quickstart.md#generate-your-first-portal) and restart the development server. In production, rebuild and deploy the application. The management page does not download portals from npm.

![Portal management with names, descriptions, installation status and row actions](https://static-docs.nocobase.com/v3/core/multi-portal/manage/list.png)

The **…** menu on each row offers actions according to the portal's status.

| Portal status | Available actions |
| --- | --- |
| Not installed | Install |
| Installed | Open, Uninstall |
| Failed | Retry |
| Installing, upgrading or uninstalling | Wait for the operation to finish |

## Install and open a portal

1. Find a portal marked **Not installed** and select **… → Install**.
2. Wait while the application checks dependencies, runs the portal's database tasks and starts the portal.
3. When the status changes to **Installed**, select **… → Open**.

New portals start uninstalled. Configure the required database connections and drivers before installing. Install any portals this portal depends on first.

Once installed, administrators can open it from My portals. Other members see it after an administrator grants their role access to the portal and its pages. See [Portal permissions](access.md).

![Actions for an installed portal](https://static-docs.nocobase.com/v3/core/multi-portal/manage/actions.png)

## Uninstall and reinstall a portal

1. Select **Uninstall** from an installed portal's **…** menu.
2. Read the confirmation message and select **Uninstall**, or select **Cancel** to leave the portal installed.
3. Wait for the status to change to **Not installed**.

![Uninstall confirmation explaining that data and configuration are retained](https://static-docs.nocobase.com/v3/core/multi-portal/manage/uninstall.png)

Uninstalling closes entry and stops the portal's runtime resources. **Business data, configuration and database task history are retained**, along with the source and database. Opening the portal URL shows a message that the portal is not installed. If another installed portal depends on this one, uninstall the dependent portal first.

To restore the portal, select **… → Install**. The application uses task history to process outstanding work and keeps the existing data.

## Inspect status and retry failed operations

The portal is unavailable during installation, upgrade or removal. If the status is **Failed**, check the failed stage in the list and consult the server logs.

| Failed stage | What to check |
| --- | --- |
| Dependency check failed | Are the required portals installed? Does another installed portal still depend on this one? |
| Database setup failed | Check connections, drivers, database account privileges and errors in migrations or seeds. |
| Portal startup or cleanup failed | Check service errors and whether resources can start and be released. |

After fixing the cause, select **… → Retry**. The earlier install or uninstall resumes using each connection's task history. A multi-connection operation may be partially complete, with no overall rollback. Keep installation state, task history and executed migrations intact.

If the page reports that the portal has changed, refresh before choosing an action. Restarting the application also attempts to recover operations that started but did not finish.

## Upgrade and deploy with the application

Portal code is built, released and upgraded with the application. Portal management has no separate version selector.

- **Database upgrades.** Installed portals run new migrations and seeds on startup or with `pnpm nocobase db apply`. Uninstalled portals remain uninstalled. For startup execution, enable migration and seed `autoRun` for the relevant connections. An explicit database plan must cover all required tasks.
- **Deployment archive.** Run `pnpm build --tar` to package the portals with the application. Import validates portal metadata, including paths and icons, and reports invalid values at upload.
- **Portal URL.** Keep `nocobase.portal.key` stable after release so members' saved links keep working.
- **Historical source.** Retain migration and seed files even after uninstalling a portal so its history can be verified and it can be reinstalled.

Before release, back up data and verify the upgrade path. See [Publish an application release](../../deployment/publish-app-release.md).
