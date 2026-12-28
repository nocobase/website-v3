---
title: Migrate legacy portals
metaDescription: Restore the application's default layout and migrate existing portals to a package manifest, client-declared routes and PortalLayout.
deprecated: true
---

## Identify portals that need migration

Early versions replaced application layout and route files with a portal shell. Portals used `portal.ts` descriptors and absolute routes, and the application shell rendered their layout. An intermediate version shared `portal-routes.ts` between client and server. Portals now use an independent layout from the multi-portal plugin and declare pages once in `client/routes.ts`. The application only registers the plugin.

Migrate the application or portal if any of the following apply:

- The application contains `client/layouts/portal-shell.tsx`, or My portals is still called Workbench (`/workbench`).
- The portal package contains `portal.ts`.
- `client/routes.ts` contains absolute paths such as `/portals/<portal>/…`.
- The package has a `portal-routes.ts` file, passes `components` to `definePortalRoutes`, or passes `routeManifest` when registering the portal on the server.

Commit or stash all changes and start with a clean working tree. Back up the database first. The migration preserves your data.

## Restore the default application layout

Start with the application. [Upgrading an existing application to Enterprise](enable-in-existing-app.md) restores files previously replaced by multi-portal. Skip this step if you already upgraded to the latest Enterprise version. During an Enterprise upgrade you can also run the new release's `node scripts/app-capability.mjs multi-portal --app . --from <previous-enterprise>`. This restores the same files together with changes for other capabilities. See “Upgrade an application to a newer Enterprise version” in the application's README.

If you updated only the multi-portal plugin, use its restore command. Preview the changes from the application root before applying them.

```bash
node node_modules/@nocobase/app-plugin-multi-portal/scripts/restore-default-layout.mjs
node node_modules/@nocobase/app-plugin-multi-portal/scripts/restore-default-layout.mjs --apply
pnpm install
```

The command uses the application's `presets/` to identify the original generated files. It restores only exact matches.

- A change to even one translation or one paragraph of `README.MD` or `AGENTS.md` counts as a conflict. The command lists conflicts and their originals under `presets/content/` and writes nothing. Save your edits, restore the originals, rerun the command and then reapply your edits.
- A file to be changed that is a symbolic link or sits under a linked directory also counts as a conflict.
- If `presets/` is missing, pass `--from <unpacked-enterprise-release>` pointing to the Enterprise release that generated the application.
- Applications that also enabled multi-app keep its routes and guidance.

Keep the registrations in `client/plugins.ts` and `server/plugins.ts` and run the application's checks after restoring the files.

## Migrate portal code

Complete these four steps for each portal in the application.

### Move portal metadata to package.json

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
- Copy `icon` and `tone`. Remove the old locale entries, `schemaVersion` and `modules`.

Update consumers of `portal.ts`. Use `portalFromPackage(manifest)` on the server and `usePortal()` in portal pages. Remove `portal.ts`, its `./portal` export in `package.json` and its explicit TypeScript configuration entry.

Leave executed seeds intact. If an executed seed imports `portal.ts`, retain a compatibility file at the original path. New seeds read the manifest directly.

### Switch to definePortalRoutes

1. Use `definePortalRoutes({ manifest, layout, routes })` in `client/routes.ts`. Remove the `/portals/<portal>` prefix to make paths relative. Give each page a `componentLoader` and add `navigation` for pages that belong in the menu. See [Define page routes](develop.md#define-page-routes).
2. If the portal has `portal-routes.ts`, move its entries into `routes`. Move each loader keyed by page name in `components` to the corresponding route's `componentLoader`, then remove `portal-routes.ts`.
3. Register only portal metadata on the server: `register({ ...portalFromPackage(manifest), defaultInstalled: false })`. Remove `routeManifest`, `modules`, `definePortalRouteManifest` and the `@nocobase/app-plugin-multi-portal/shared/routes` import.
4. Remove the outer `<Layout>` from page components so each renders only its own content.

Preserve existing role grants by keeping their route `name` or `group` keys.

- For a page that used `module: 'reports'`, or whose name differed from its grant key, set `group` to the old grant key, for example `group: 'reports'`.
- Add `access: 'own'` to children that need independent grants.
- Keep existing custom `authz` checks.

### Switch to PortalLayout

Use `PortalLayout` from `@nocobase/app-plugin-multi-portal/client/layout` in `client/layout.tsx`.

```tsx
<PortalLayout logo={<Logo title={title} />} switcher={<PortalSwitcher />} />
```

Route `navigation` generates the menu, so remove old menu arrays from the layout. Move wrappers shared by multiple pages into this layout. Keep page copy in locale files and use `usePortalText()` to display the portal name in the logo. See [Navigation and portal layout](develop.md#navigation-and-portal-layout) for other props.

### Update links and APIs

- Change links from `/workbench` to `/portals`.
- Replace `GET /api/portalCenter/workbench` with `GET /api/portalCenter/myPortals`.
- `myPortals` lists installed portals to which the member has portal access. It no longer returns `href`, `landing` or `modules`. For member-facing links use `useMyPortals()`, which supplies an `href` the member can actually open.
- Replace `requireModule` in protected APIs with `requirePortalAccess` and a business action check. Where a page grant alone previously protected an operation, grant the corresponding business action to the affected roles and API keys and check it in the endpoint.
- Existing business endpoints can retain their URLs and continue checking `requirePortalAccess`. For new endpoints, use `definePortalApiRoutes` under `/api/portals/<key>` as described in [Define portal APIs](develop.md#define-portal-apis). If you move existing endpoints there, update their callers too.

## Verify role grants and portal behavior

On upgrade, migration `202611250001_portal_access_grants` adds portal access to existing roles and scoped API keys with saved page grants. Portal-wide grants keep their scope, and keys remain bounded by their owners' permissions. Review each role under **Roles and permissions → Portals**.

- Check each portal's access switch and open count against the old settings. **Open x/y** counts grants that open at least one page after ancestor checks. A separately granted child with a closed parent stays selected but does not count.
- Confirm new pages have not been granted unintentionally.

Check each portal:

- Enter from My portals and the switcher. Check navigation, header actions and the user menu.
- The old `/workbench` URL redirects to My portals and the previous portal URL still opens.
- Check pages and business endpoints as an administrator, an authorized member and a member without access. Compare results with the pre-migration behavior.
- A member with portal access but no accessible page cannot enter and does not see the portal in My portals.

Finally, run the portal and application checks.

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm build
```
