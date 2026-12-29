---
title: Enable multi-portal in an existing application
metaDescription: Upgrade an existing application to the latest Enterprise edition and enable multi-portal.
deprecated: true
---

Multi-portal is an Enterprise capability. Upgrade your application to the latest Enterprise version, then enable multi-portal. Enabling it registers the plugin and adds the portal generator dependency. Your layout, routes and business code stay in place.

## Check your application version

From the application root, inspect the `nocobase` field in `package.json`.

```bash
node -p "JSON.stringify(require('./package.json').nocobase, null, 2)"
```

| Current application | Next step |
| --- | --- |
| `templatePackage` is `@nocobase/app-template-default` (Community) | Upgrade to the latest Enterprise version, then enable multi-portal |
| `templatePackage` is `@nocobase/app-template-multi-portal` (legacy template) | Upgrade to the latest Enterprise version, then enable multi-portal |
| `edition` is `enterprise` and `defaultTemplateVersion` predates the latest Enterprise version | Upgrade to the latest Enterprise version, then enable multi-portal |
| `edition` is `enterprise` and the template is up to date | [Enable multi-portal](#enable-multi-portal) |

Check the latest Enterprise template version.

```bash
npm view @nocobase/app-template-enterprise@beta version --registry=https://pkg-v3.nocobase.com/
```

These upgrade steps do not cover Professional applications (`edition: pro`).

## Upgrade to the latest Enterprise version

[Configure the commercial package registry](../../developing-apps/overview.md#configure-the-commercial-package-registry) in the environment where your agent runs. For a Git project, commit or stash your changes so the working tree is clean. Back up the database before upgrading.

The application's `nocobase-app-upgrade` Skill compares the current template with the latest Enterprise template and merges changes file by file, preserving your code, configuration and data. Open an agent in the application root, confirm it can read `AGENTS.md` and `.agents/skills/nocobase-app-upgrade/SKILL.md`, and ask:

```prompt
Upgrade this app to the latest Enterprise version. Keep my code, configuration and data.
Show me which files will change and what you need me to decide. Wait for my confirmation before making changes, then run the checks.
```

The agent creates a branch and proposes a plan. If you and the template both changed a file, it asks how to merge it. Once you confirm, it merges the template, updates dependencies and synchronizes the Skills.

After the upgrade, verify the following:

- In `package.json`, `templatePackage` is `@nocobase/app-template-enterprise`, `edition` is `enterprise` and `defaultTemplateVersion` matches the latest version.
- Start the application and open **System settings → Cluster readiness**.
- Existing pages and data are present, and `pnpm typecheck`, `pnpm test` and `pnpm build` pass.

If multi-portal was previously enabled, the upgrade restores the default layout and route files it replaced and keeps `multi-portal` in `capabilities`. Update existing portal packages as described in [Migrate portal code](migrate.md#migrate-portal-code).

## Enable multi-portal

Preview the changes from the application root, review them, then apply them.

```bash
pnpm app:enable multi-portal
pnpm app:enable multi-portal --apply
pnpm install
pnpm nocobase config check
```

The preview lists the files to add, update and remove. If a local edit conflicts, the command lists the conflicts and writes nothing. Save your changes, reconcile the listed files and preview again. An empty change list means multi-portal is already enabled and there is nothing to apply.

## Verify My portals and Portal management

Restart the application.

```bash
pnpm dev
```

Sign in as an administrator and check the following:

- **My portals** opens at `/portals`. The old `/workbench` URL redirects there.
- **System settings → Portal management** opens.
- `client/plugins.ts` and `server/plugins.ts` both register the multi-portal plugin.

Both lists are empty until you add a portal. Continue with [Generate your first portal](quickstart.md#generate-your-first-portal).
