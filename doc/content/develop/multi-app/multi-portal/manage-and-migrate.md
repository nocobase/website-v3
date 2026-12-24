---
title: Managing portals and migration
metaDescription: Install, open, and uninstall portals, inspect status and retry failed operations, deploy updates with the application, and migrate legacy portals.
---

Manage installed portals in **System settings → Portal management**, ship portal updates alongside your application, and migrate applications or portal packages created with earlier multi-portal layouts.

## Manage portals

### Open Portal management

Sign in with an administrator account that has portal management permissions and open **System settings → Portal management**. Viewing, installing, and uninstalling are separate management permissions, independent of portal access.

The list shows registered portals, descriptions, and installation status. Search by name or description, or filter by **All**, **Installed**, or **Not installed**.

Portal management operates on code already included in the application. To add a new portal, [generate and register it](quickstart-and-setup.md#generate-your-first-portal) and restart the development server. In production, rebuild and deploy the application. The management page does not download portals from npm.

![Portal management with names, descriptions, installation status and row actions](https://static-docs.nocobase.com/v3/core/multi-portal/manage/list.png)

The **…** menu on each row offers actions according to the portal's status.

| Portal status | Available actions |
| --- | --- |
| Not installed | Install |
| Installed | Open, Uninstall |
| Failed | Retry |
| Installing, upgrading or uninstalling | Wait for the operation to finish |

### Install and open a portal

1. Find a portal marked **Not installed** and select **… → Install**.
2. Wait while the application checks dependencies, runs the portal's database tasks, and starts the portal.
3. When the status changes to **Installed**, select **… → Open**.

New portals start uninstalled. Configure the required database connections and drivers before installing. Install any portals this portal depends on first.

Once installed, administrators can open it from My portals. Other members see it after an administrator grants their role access to the portal and its pages. See [Access and isolation](access-and-isolation.md).

![Actions for an installed portal](https://static-docs.nocobase.com/v3/core/multi-portal/manage/actions.png)

### Uninstall and reinstall a portal

1. Select **Uninstall** from an installed portal's **…** menu.
2. Read the confirmation message and select **Uninstall**, or select **Cancel** to leave the portal installed.
3. Wait for the status to change to **Not installed**.

![Uninstall confirmation explaining that data and configuration are retained](https://static-docs.nocobase.com/v3/core/multi-portal/manage/uninstall.png)

Uninstalling closes entry and stops the portal's runtime resources. **Business data, configuration, and database task history are retained**, along with the source and database. Opening the portal URL shows a message that the portal is not installed. If another installed portal depends on this one, uninstall the dependent portal first.

To restore the portal, select **… → Install**. The application uses task history to process outstanding work and keeps the existing data.

### Inspect status and retry failed operations

The portal is unavailable during installation, upgrade, or removal. If the status is **Failed**, check the failed stage in the list and consult the server logs.

| Failed stage | What to check |
| --- | --- |
| Dependency check failed | Are the required portals installed? Does another installed portal still depend on this one? |
| Database setup failed | Check connections, drivers, database account privileges, and errors in migrations or seeds. |
| Portal startup or cleanup failed | Check service errors and whether resources can start and be released. |

After fixing the cause, select **… → Retry**. The earlier install or uninstall resumes using each connection's task history. A multi-connection operation may be partially complete, with no overall rollback. Keep installation state, task history, and executed migrations intact.

If the page reports that the portal has changed, refresh before choosing an action. Restarting the application also attempts to recover operations that started but did not finish.

### Upgrade and deploy with the application

Portal code is built, released, and upgraded with the application. Portal management has no separate version selector.

- **Database upgrades.** Installed portals run new migrations and seeds on startup or with `pnpm nocobase db apply`. Uninstalled portals remain uninstalled. For startup execution, enable migration and seed `autoRun` for the relevant connections. An explicit database plan must cover all required tasks.
- **Deployment archive.** Run `pnpm build --tar` to package the portals with the application. Import validates portal metadata, including paths and icons, and reports invalid values at upload.
- **Portal URL.** Keep `nocobase.portal.key` stable after release so members' saved links keep working.
- **Historical source.** Retain migration and seed files even after uninstalling a portal so its history can be verified and it can be reinstalled.

Before release, back up data and verify the upgrade path. See [Build and upgrade](../../app/engineering/build-and-upgrade.md).

## Migrate legacy portals

### Identify portals that need migration

Early versions replaced application layout and route files with a portal shell. Portals used `portal.ts` descriptors and absolute routes, and the application shell rendered their layout. An intermediate version shared `portal-routes.ts` between client and server. Portals now use an independent layout from the multi-portal plugin and declare pages once in `client/routes.ts`. The application only registers the plugin.

Migrate the application or portal if any of the following apply:

- The application contains `client/layouts/portal-shell.tsx`, or My portals is still called Workbench (`/workbench`).
- The portal package contains `portal.ts`.
- `client/routes.ts` contains absolute paths such as `/portals/<portal>/…`.
- The package has a `portal-routes.ts` file, passes `components` to `definePortalRoutes`, or passes `routeManifest` when registering the portal on the server.

Commit or stash all changes and start with a clean working tree. Back up the database first. The migration preserves your data.

### Restore the default application layout

Start with the application. [Upgrading an existing application to Enterprise](quickstart-and-setup.md#enable-multi-portal-in-an-existing-application) restores files previously replaced by multi-portal. Skip this step if you already upgraded to the latest Enterprise version. During an Enterprise upgrade you can also run the new release's `node scripts/app-capability.mjs multi-portal --app . --from <previous-enterprise>`. This restores the same files together with changes for other capabilities. See “Upgrade an application to a newer Enterprise version” in the application's README.

If you updated only the multi-portal plugin, use its restore command. Preview the changes from the application root before applying them.

```bash
node node_modules/@nocobase/app-plugin-multi-portal/scripts/restore-default-layout.mjs
node node_modules/@nocobase/app-plugin-multi-portal/scripts/restore-default-layout.mjs --apply
pnpm install
```

The command uses the application's `presets/` to identify the original generated files. It restores only exact matches.

- A change to even one translation or one paragraph of `README.MD` or `AGENTS.md` counts as a conflict. The command lists conflicts and their originals under `presets/content/` and writes nothing. Save your edits, restore the originals, rerun the command, and then reapply your edits.
- A file to be changed that is a symbolic link or sits under a linked directory also counts as a conflict.
- If `presets/` is missing, pass `--from <unpacked-enterprise-release>` pointing to the Enterprise release that generated the application.
- Applications that also enabled multi-app keep its routes and guidance.

Keep the registrations in `client/plugins.ts` and `server/plugins.ts` and run the application's checks after restoring the files.

### Migrate portal code

Complete these four steps for each portal in the application.

**Move portal metadata to package.json**

Move the metadata from `portal.ts` to the portal package's `package.json`.

```json
{
  "name": "@nocobase/app-portal-inventory",
  "nocobase": {
    "title": { "en-US": "Inventory", "zh-CN": "库存" },
    "description": { "en-US": "Manage materials and stock", "zh-CN": "管理物料和库存" },
    "portal": { "key": "inventory", "icon": "Warehouse", "tone": 1 }
  }
}
```

- Move titles and descriptions from `nocobase.portal.locales` to `nocobase.title` and `nocobase.description`.
- If the final segment of the old entry URL differs from the default (the package name without `@nocobase/app-portal-`), set `nocobase.portal.key` to that segment to preserve existing URLs.
- Copy `icon` and `tone`. Remove the old locale entries, `schemaVersion`, and `modules`.

Update consumers of `portal.ts`. Use `portalFromPackage(manifest)` on the server and `usePortal()` in portal pages. Remove `portal.ts`, its `./portal` export in `package.json`, and its explicit TypeScript configuration entry.

Leave executed seeds intact. If an executed seed imports `portal.ts`, retain a compatibility file at the original path. New seeds read the manifest directly.

**Switch to definePortalRoutes**

1. Use `definePortalRoutes({ manifest, layout, routes })` in `client/routes.ts`. Remove the `/portals/<portal>` prefix to make paths relative. Give each page a `componentLoader` and add `navigation` for pages that belong in the menu. See [Define page routes](develop-a-portal.md#define-page-routes).
2. If the portal has `portal-routes.ts`, move its entries into `routes`. Move each loader keyed by page name in `components` to the corresponding route's `componentLoader`, then remove `portal-routes.ts`.
3. Register only portal metadata on the server: `register({ ...portalFromPackage(manifest), defaultInstalled: false })`. Remove `routeManifest`, `modules`, `definePortalRouteManifest`, and the `@nocobase/app-plugin-multi-portal/shared/routes` import.
4. Remove the outer `<Layout>` from page components so each renders only its own content.

Preserve existing role grants by keeping their route `name` or `group` keys.

- For a page that used `module: 'reports'`, or whose name differed from its grant key, set `group` to the old grant key, for example `group: 'reports'`.
- Add `access: 'own'` to children that need independent grants.
- Keep existing custom `authz` checks.

**Switch to PortalLayout**

Use `PortalLayout` from `@nocobase/app-plugin-multi-portal/client/layout` in `client/layout.tsx`.

```tsx
<PortalLayout logo={<Logo title={title} />} switcher={<PortalSwitcher />} />
```

Route `navigation` generates the menu, so remove old menu arrays from the layout. Move wrappers shared by multiple pages into this layout. Keep page copy in locale files and use `usePortalText()` to display the portal name in the logo. See [Navigation and portal layout](develop-a-portal.md#navigation-and-portal-layout) for other props.

**Update links and APIs**

- Change links from `/workbench` to `/portals`.
- Replace `GET /api/portalCenter/workbench` with `GET /api/portalCenter/myPortals`.
- `myPortals` lists installed portals to which the member has portal access. It no longer returns `href`, `landing`, or `modules`. For member-facing links use `useMyPortals()`, which supplies an `href` the member can actually open.
- Replace `requireModule` in protected APIs with `requirePortalAccess` and a business action check. Where a page grant alone previously protected an operation, grant the corresponding business action to the affected roles and API keys and check it in the endpoint.
- Existing business endpoints can retain their URLs and continue checking `requirePortalAccess`. For new endpoints, use `definePortalApiRoutes` under `/api/portals/<key>` as described in [Define portal APIs](develop-a-portal.md#define-portal-apis). If you move existing endpoints there, update their callers too.

### Verify role grants and portal behavior

On upgrade, migration `202611250001_portal_access_grants` adds portal access to existing roles and scoped API keys with saved page grants. Portal-wide grants keep their scope, and keys remain bounded by their owners' permissions. Review each role under **Roles and permissions → Portals**.

- Check each portal's access switch and open count against the old settings. **Open x/y** counts grants that open at least one page after ancestor checks. A separately granted child with a closed parent stays selected but does not count.
- Confirm new pages have not been granted unintentionally.

Check each portal:

- Enter from My portals and the switcher. Check navigation, header actions, and the user menu.
- The old `/workbench` URL redirects to My portals and the previous portal URL still opens.
- Check pages and business endpoints as an administrator, an authorized member, and a member without access. Compare results with the pre-migration behavior.
- A member with portal access but no accessible page cannot enter and does not see the portal in My portals.

Finally, run the portal and application checks.

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm build
```
