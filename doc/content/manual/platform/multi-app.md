---
title: Multi-app
metaDescription: "Split independent business systems with Enterprise multi-app: prepare main and child apps, manage build artifacts, runtime nodes, and instances under Application hosting, connect external apps, and enforce clear SSO and permission boundaries."
minimumEdition: enterprise
---

When distinct business systems (such as customer, order, and warehouse management) need separate teams, independent codebases, isolated databases and configurations, and independent release schedules—while giving employees one platform sign-in and a unified launcher—use **Multi-app**.

## What is Multi-app

In a multi-app architecture, the **Main application** serves as the platform control plane, providing user accounts, platform single sign-on (SSO), the **My Apps** launcher, managed application hosting, and external application admission. Each **child application** is a completely independent NocoBase 3 app with its own repository, database, configuration, and versions.

::figure architecture-style+architecture-apps | The platform app and business apps run independently and connect through centralized authentication.

### Core concepts and relationships

| Concept | Role and responsibility |
| --- | --- |
| **Main application** | Platform control plane and unified entry point providing accounts, platform SSO, **My Apps** (`/my-apps`), and **System settings › Application hosting** |
| **Child application** | Independently developed business project with its own code, plugins, database schema, and versions (and optionally its own [Multi-portal](multi-portal.md) setup) |
| **Build artifacts and versions** | Deployment archives (`dist.tar.gz`) built from a child project and uploaded to Main as immutable versions under an application package |
| **Runtime nodes** | Host processes that run managed instances, supporting the built-in **Local Host** node as well as **remote nodes** connected through `nocobase-daemon` |
| **Application instances** | Concrete deployments created from a specific version and runtime node, each with its own database, configuration, secrets, and URL path (one version can power multiple instances) |
| **External applications** | Standalone NocoBase apps, OIDC-capable third-party systems, or regular websites hosted elsewhere that register an entry card and optional platform SSO with Main |

A typical managed delivery flow follows **develop & build child app → upload artifact & publish version → create instance on a runtime node → grant role access & launch from My Apps**. Uploading a version never creates or upgrades existing instances automatically.

## Prepare Main and child applications

Main and child applications are **independently created Enterprise projects** that do not embed each other's source code. Start by [configuring commercial registry access](../../core/developing-apps/overview.md).

- **Create a Main application** (or run `pnpm app:enable multi-app --apply` in an existing Enterprise app):

  ```bash
  pnpm create @nocobase/app@beta platform --template=multi-app --template-tag=beta
  cd platform
  pnpm nocobase config init
  pnpm nocobase config check
  ```

- **Create a child application** (or run `pnpm app:enable sub-app --apply` in an existing Enterprise app):

  ```bash
  pnpm create @nocobase/app@beta customer-app --template=sub-app --template-tag=beta
  cd customer-app
  pnpm nocobase config init
  pnpm nocobase config check
  ```

To combine multi-portal with either Main or a child app, run `pnpm app:enable multi-portal --apply` after enabling `multi-app` or `sub-app`.

Before going live, set a stable public origin (`app.publicOrigin`, scheme, host, and port only, without `/main`) in Main's `config.yml`, and configure your reverse proxy to forward both Main's base path and all child instance mount paths with WebSocket support (see [Reverse proxy and HTTPS](../operations/deployment/reverse-proxy.md)).

## Host child applications

Authorized administrators open **System settings › Application hosting** to work across five management pages: **Build artifacts**, **Application instances**, **External applications**, **Runtime nodes**, and **Deployment records**.

### Upload build artifacts and manage versions

Under **System settings › Application hosting › Build artifacts**, publish immutable versions in either of two ways:

- **Deployment CLI (recommended)**: run `pnpm nocobase deploy init` and authorize in the browser (`pnpm nocobase deploy auth`) from the child project root, then run `pnpm nocobase deploy artifact upload --build --yes` to build, validate, and upload in one step.
- **UI upload**: build `storage/exports/dist.tar.gz` with `pnpm build --tar`, then upload the archive from **Build artifacts**.

Inspect each version's details to verify target OS, CPU architecture, Node.js requirements, bundled database drivers, and declared configuration variables. Published versions are immutable; older versions can be **deprecated** (blocking new deployments or upgrades while keeping running instances online), **restored**, or deleted once no instance references them.

![Build artifacts list under Application hosting showing the Customer Hub package, latest version, version count, and instance count](/assets/manual/platform/multi-app-build-artifacts.webp)

### Create and operate application instances

Open **System settings › Application hosting › Application instances** and create a new instance (or launch creation directly from a published version):

1. Select the package, version, and an available runtime node, then set a display name and unique instance ID (the ID shapes the public path and cannot use Main's reserved `main`).
2. Configure an **isolated database** for the instance (SQLite works for evaluation; use dedicated PostgreSQL or MySQL databases in production), instance parameters, and platform SSO.
3. Wait for deployment to succeed, then **view and safely store the generated initial administrator credentials** from the instance detail prompt (Main stops storing the password after confirmation).

![Application instances list under Application hosting showing the running Customer Hub instance and its active version](/assets/manual/platform/multi-app-instances.webp)

From the instance detail view, operators manage the full lifecycle:

- **Start, stop, and restart**: stopping preserves business data and platform entry configuration so the instance can start again later.
- **Update configuration (with live reload support)**: preview changes to `config.yml` or environment variables before applying. When every changed path supports live reload, Main publishes the new configuration to the running instance **without restarting**; changes to environment variables or bootstrap settings prompt for backup confirmation and redeploy cleanly.
- **Upgrade versions**: after publishing a new version, select it in the instance actions, review configuration and database compatibility, confirm backups, and upgrade.
- **Backup and restore**: when the node has the required database client tools, run complete instance backups, restore from history, or migrate an instance between online nodes.
- **Delete instances**: deletion removes runtime resources while **preserving persistent data by default**; local data is purged only when explicitly selected and confirmed with the instance ID.

### Manage local and remote runtime nodes

Open **System settings › Application hosting › Runtime nodes** to inspect every node's status, listen address, live memory load, and active instance count.

![Application hosting sidebar menu and Runtime nodes page showing a ready Local Host node and the Add remote node button](/assets/manual/platform/multi-app-runtime-nodes.webp)

- **Local Host**: configured in Main's `config.yml` and started automatically alongside Main for immediate single-host hosting.
- **Remote nodes**: when a single server runs short on capacity or workloads need server isolation, click **Add remote node** and follow the wizard to install and register `nocobase-daemon` on another Linux server. End users still access instances through Main's public URL.
- **Node policies**: on a node's Configuration tab, operators can pause or resume new deployments, require deployment approval, choose the default target node, and configure automatic Host restart under sustained memory pressure.

### Handle deployment approvals and inspect logs

When a node enables **deployment approval** (`approvalRequired`), create, upgrade, configure, and delete requests pause in **Awaiting approval** until **another** authorized administrator reviews the target version, configuration diff, and impact and approves it (requestors cannot self-approve).

When troubleshooting, use the two log views according to the stage:

- **Deployment records and deployment logs** (**Application hosting › Deployment records** or an instance's **Deployment history**): tracks unpacking, config publication, migration, and activation steps, and lets you recover interrupted operations from the original record.
- **Runtime logs** (**Logs** inside instance details): streams the child application process's own stdout and stderr output for investigating runtime errors.

## Connect external applications

Existing business applications hosted on their own servers do not need to move into Main's runtime hosting. Register them under **System settings › Application hosting › External applications**:

| Mode | When to use | What the platform provides |
| --- | --- | --- |
| **Application-owned sign-in (link)** | Plain websites, third-party SaaS, or apps not ready for SSO changes | Displays an entry card in **My Apps**; users sign in with the target app's own flow |
| **Platform SSO** | Standalone NocoBase apps with `@nocobase/app-plugin-platform-sso`, or OIDC-capable third-party systems | Issues a dedicated `clientId` and `clientSecret` (shown once upon enrollment) for unified sign-in |

Disabling an external entry hides its card and blocks new SSO logins without affecting the target server or its data; detaching immediately revokes its platform SSO credentials and removes all role access grants.

![External applications list under Application hosting showing the attached Partner Portal entry, address, sign-in method, and status](/assets/manual/platform/multi-app-external-apps.webp)

## Single sign-on, access grants, and permission boundaries

### Launch and switch from My Apps

After signing in, members open **My Apps** (`/my-apps`; legacy `/multi-app/workbench` redirects here) in the main sidebar to see all managed instances and external applications granted to them.

![My Apps page listing cards for the attached Partner Portal external application and the hosted Customer Hub instance](/assets/manual/platform/multi-app-my-apps.webp)

Inside any managed child app or Platform SSO-enabled NocoBase app, the header **application switcher** lets users switch directly between authorized apps or return to Main without entering credentials again.

![Inside the hosted Customer Hub child application signed in via platform SSO, with the header application switcher open to jump to other apps or return to My Apps](/assets/manual/platform/multi-app-child-switcher.webp)

### Grant applications to roles and API keys

Open **System settings › Roles & permissions**, select a role, and open the **Applications** tab to toggle access per application (covering both managed instances and external apps).

- Ordinary roles receive **no application access by default**; administrators must grant each application explicitly.
- Scoped [API keys](../foundation/api-keys.md) can likewise only be granted applications that the key creator is authorized to access.
- On each instance or external application's **Platform access** card, **Platform entry** and **Platform SSO** are independent toggles: turning off entry hides platform access, while turning off SSO keeps the URL reachable via local sign-in.

![Applications tab in Roles & permissions allowing administrators to toggle role access per hosted instance or external application](/assets/manual/platform/multi-app-role-applications.webp)

### Platform identity vs. child business permissions

Keep the security boundary clear: **platform SSO proves who the user is, not what they can do inside a child application**.

- Main administrators do **not** automatically become child administrators, and Main roles are never synced into child apps.
- What pages, actions, and records a signed-in user can access inside a child app is governed exclusively by that child app's own **Roles & permissions**.
- Every managed child keeps a local recovery sign-in URL (`<child-url>/login?auth=local`) so its initial administrator can configure business roles or maintain the app if platform SSO is unavailable.

## Further reading

- Full walkthrough for setting up Main and deploying your first child app: [Core › Multi-app quickstart](../../core/architecture/multi-app/quickstart.md)
- Child development, `deploy.yml`, and CI/Agent deployment workflows: [Core › Develop and deploy child apps](../../core/architecture/multi-app/development.md)
- Main configuration, artifact storage (local, S3, OSS), and backup boundaries: [Core › Configure Main and runtime nodes](../../core/architecture/multi-app/nodes.md)
- Artifact lifecycle, instance operations, external integration, and SSO troubleshooting: [Core › Manage build artifacts](../../core/architecture/multi-app/artifacts.md), [Core › Manage application instances](../../core/architecture/multi-app/management.md), [Core › Connect existing apps](../../core/architecture/multi-app/external-apps.md), [Core › Single sign-on and permissions](../../core/architecture/multi-app/single-sign-on.md)
