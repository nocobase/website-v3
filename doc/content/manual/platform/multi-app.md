---
title: Multi-app
metaDescription: "Split independent business systems with NocoBase Enterprise Multi-app: central build artifacts, runtime nodes, on-demand instances, external app SSO, My Apps and header switcher, and clear permission boundaries."
minimumEdition: enterprise
---

Use **Multi-app** when systems such as CRM, warehouse execution, and finance need separate teams, independent databases and configurations, and their own release cadences—while employees still sign in once with a single platform account and switch effortlessly between apps.

## Roles and core concepts

Multi-app pairs one **Main app** with any number of independent **child apps** and **external applications**:

::figure architecture-style+architecture-apps | The main app handles accounts, SSO, and hosting; each child app runs independently with its own database.

| Concept | Responsibility |
| --- | --- |
| **Main app** | Control plane and unified entry point: platform accounts, OIDC platform SSO, **My Apps**, and **Settings › Application hosting** |
| **Hosted child app** | Independently developed Enterprise app with its own codebase, database, config, and versions (can also enable [Multi-portal](multi-portal.md) internally) |
| **Build artifacts & versions** | Immutable uploaded build archives; one version can be deployed into multiple isolated instances |
| **Runtime nodes** | Servers running hosted instances—the built-in **Local Host** plus **remote nodes** attached via the lightweight node daemon |
| **External applications** | Standalone NocoBase apps, OIDC-capable third-party tools, or ordinary web apps hosted elsewhere and registered for unified entry and optional platform SSO |

The standard hosting lifecycle is: **upload an immutable build artifact → create an isolated instance on a runtime node → grant role access → open from My Apps with single sign-in**. Uploading a new version never modifies running instances automatically.

> Multi-app is an Enterprise capability (obtain commercial licensing via NocoBase Customer Portal). Ask your Coding Agent to initialize a Main app, child app, or enable Multi-app on an existing Enterprise project. Before production rollout, finalize a stable public origin and forward both the Main path and child mount paths (including WebSocket) through your [reverse proxy](../operations/deployment/reverse-proxy.md).

## Hosting child applications

Administrators manage **Build artifacts, Application instances, External applications, Runtime nodes, and Deployment records** under **Settings › Application hosting**.

> [!NOTE] Using the Multi-tenant Platform console
> The Multi-tenant Platform console has no **Settings › Application hosting** menu. Its equivalents are under **Operations monitor** and **Tenants**; see [Nodes, monitoring & backups](multi-tenant/operations.md).

### 1. Build artifacts and immutable versions

Under **Application hosting › Build artifacts**, upload child archives directly in the console or push them automatically from CI / the deploy CLI:

![Settings › Application hosting › Build artifacts listing packages, latest version, version count, instance count, and Upload build artifact](https://static-docs.nocobase.com/v3/manual/platform/multi-app-build-artifacts.webp)

- Published versions are immutable; inspect each version's target OS, CPU architecture, Node.js requirement, and declared variables.
- Deprecate older versions to block new instances or upgrades onto them (without affecting running instances), restore them if needed, or delete versions once no instance or history references them.

### 2. Instances: hot config updates, on-demand sleep, and safe removal

When creating an instance under **Application instances**, pick the package, version, and node, and assign an **isolated database** (SQLite for quick trials; dedicated PostgreSQL or MySQL databases per instance in production). After the first deploy completes, **record the initial administrator password** from the instance detail notice (once acknowledged, Main no longer retains it).

Routine lifecycle operations run directly from the instance detail page:

- **Start, stop, restart & on-demand scaling**: Stopping preserves all data and configuration. Idle or low-traffic instances can stop automatically to reclaim memory and wake up on the next visit.
- **Zero-restart config updates**: Preview how configuration edits apply before saving—dynamic config changes hot-apply to the running instance **without a restart**, while environment or startup changes prompt for backup confirmation and redeploy cleanly.
- **Controlled upgrades, backups & migration**: Upgrade instances to newer versions on your own schedule, run full backups or restores when database tools are available on the node, or migrate instances between online nodes.
- **Safe deletion**: Deleting an instance removes runtime resources while **keeping persistent data** by default; wiping local data requires explicitly checking the cleanup option and retyping the instance ID.

### 3. Local and remote nodes, approvals, and logs

Under **Application hosting › Runtime nodes**, monitor every node's readiness, listen address, active instance count, and memory load:

![Application hosting › Runtime nodes showing Local Host and multiple remote production and staging nodes with live load, instance count, and Add remote node](https://static-docs.nocobase.com/v3/manual/platform/multi-app-runtime-nodes.webp)

- **Local Host**: Starts automatically alongside the Main app for out-of-the-box hosting.
- **Remote nodes**: Click **Add remote node** and follow the wizard to install the lightweight daemon on additional Linux servers; browser traffic continues routing through Main's unified entry point.
- **Node policies & deployment approvals**: Toggle whether a node accepts new deploys, configure memory-pressure reclamation, or enable **deployment approval**—requiring a **second** authorized administrator to approve creates, upgrades, config edits, and deletes (initiators cannot self-approve).
- **Two distinct log streams**: Check **Deployment records / deployment logs** for unpacking, migration, and activation issues (interrupted deploys can resume from the record); check the instance's **Runtime logs** for application errors.

## Attaching external applications

Systems running independently on other servers do not need to be migrated into hosting—register them under **Application hosting › External applications**:

![Application hosting › External applications showing BI Analytics via Platform SSO and Partner Portal via Own sign-in](https://static-docs.nocobase.com/v3/manual/platform/multi-app-external-apps.webp)

| Sign-in method | Best fit | What the platform provides |
| --- | --- | --- |
| **Own sign-in (link)** | Web apps, third-party SaaS, or tools keeping their own login | Entry card in **My Apps** opening the target URL |
| **Platform SSO** | Standalone NocoBase apps or OIDC-capable third-party systems | Dedicated OIDC client credentials (secret shown once on issue) for single sign-in |

Disabling an external entry hides its card and blocks new SSO logins without touching the external system; detaching revokes its SSO client and clears all role grants.

## My Apps, header switcher, and permission boundaries

### Unified launcher and seamless switching

Members open **My Apps** from the main sidebar to launch every hosted child app and external application granted to them:

![My Apps workspace presenting hosted child apps and external applications with Hosted/External and Platform sign-in/Own sign-in badges](https://static-docs.nocobase.com/v3/manual/platform/multi-app-my-apps.webp)

Inside any child app connected via Platform SSO, click the top-right **App switcher** to jump directly to another authorized app or return to **My Apps** without re-entering credentials:

![Header application switcher inside a hosted child app jumping between authorized apps while the child app maintains its own independent users and roles](https://static-docs.nocobase.com/v3/manual/platform/multi-app-child-switcher.webp)

### Role application grants and independent entry/SSO switches

Under **Settings › Roles & permissions**, open a role's **Applications** tab to toggle access per hosted instance or external application:

![Roles & permissions › Applications tab toggling role access for hosted instances and external applications](https://static-docs.nocobase.com/v3/manual/platform/multi-app-role-applications.webp)

- New ordinary roles receive zero application access by default; scoped [API keys](../foundation/api-keys.md) can only pick from applications their creator is permitted to enter.
- On each instance or external application's platform access card, **Platform entry** and **Platform SSO** are independent switches: disabling entry hides access, while disabling SSO keeps credentials intact and falls back to the child app's local login.

### Security boundary: unified sign-in ≠ child permissions

- **Platform SSO proves identity only—it never grants business or admin permissions inside child apps.** A Main administrator does not automatically become a child administrator.
- Once signed in via SSO, what a member can view or edit inside a child app is governed solely by that child app's own **Roles & permissions** (as seen in the switcher screenshot above).
- Every hosted child app retains a local recovery sign-in entry so its initial administrator can bootstrap roles or recover access if platform SSO is unavailable.

## Ask your Coding Agent to build and roll out child apps

Ask your Coding Agent in plain language to package, upload, and stage rollouts from your child repository:

```prompt
Build and upload our "Warehouse Ops" child app to our Main platform, update the staging instance on our test node first, and confirm it starts cleanly before telling me how to roll out to production.
```

## Related docs

- Compare Multi-portal, Multi-app, and Multi-tenant: [Platform overview](overview.md)
- Split workspaces inside one app: [Multi-portal](multi-portal.md)
- Dedicated-instance SaaS delivery: [Multi-tenant](multi-tenant/overview.md)
- Proxy paths and WebSocket forwarding: [Reverse proxy & HTTPS](../operations/deployment/reverse-proxy.md)
- Role and key access control: [Roles & permissions](../foundation/roles-and-permissions.md) · [API keys](../foundation/api-keys.md)
