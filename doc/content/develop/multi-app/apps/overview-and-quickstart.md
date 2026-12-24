---
title: Overview and quickstart
metaDescription: Understand the multi-app architecture—Main, child applications, instances, artifacts, and runtime nodes—and complete your first child build, deployment, and SSO sign-in.
---

Use multiple applications when business systems need independent development, releases, and maintenance while sharing a unified entry point and platform identity. This guide introduces the multi-app model and walks through building, deploying, and signing in to your first child application.

## Overview

### When to use multiple applications

Use multiple applications when business systems need independent development, releases, and maintenance, while employees need a shared entry point and identity. For example, customer and inventory systems can keep separate data and release schedules, with both available from Main's workbench.

For different pages, navigation, and user entry points within one application, consider [multiple portals](../multi-portal/quickstart-and-setup.md). Multiple applications require separate instances, databases, and operational maintenance.

> [!NOTE]
> These guides describe the new multi-app deployment management. Confirm that your package source provides compatible `multi-app` and `sub-app` templates and the project deployment CLI. Source candidates are not necessarily published packages. The former Releases configuration and workflow do not apply here.

### Main, child applications and application instances

| Term | Purpose |
| --- | --- |
| Main | Provides the workbench, platform accounts, single sign-on, and deployment management |
| Child application | An independently developed business project with its own code, dependencies, and versions |
| Application instance | A deployment of an application version, with its own configuration, data, and address |

Creating Main does not create children. One child project can serve several instances, such as separate customer systems for two teams. An instance name is a display label; its ID identifies it and determines its access path.

### Build artifacts, versions and runtime nodes

A child project produces a deployment archive. Uploading it publishes an immutable version under its application package. A runtime node executes deployments and runs instances. Creating an instance requires both a version and a node.

The delivery flow is **child project → build artifact → published version → instance on a runtime node**. Publishing does not automatically create or upgrade instances.

Main currently supports local runtime nodes, each running as an independent App Host process on the same machine. Declare nodes in Main's configuration; Main starts them automatically. The nodes page displays configuration and status. Remote-machine enrollment and Docker orchestration are outside this workflow.

### Data isolation, single sign-on and business permissions

Each instance stores its own business data, configuration, secrets, and files. Instances can use the same database server, but need separate databases or isolated namespaces. Archives do not carry development databases, uploaded files, or instance secrets.

Single sign-on lets enabled platform users authenticate to a child. It does not copy Main's business roles. A Main administrator does not automatically become a child administrator. Each child controls pages, operations, and data access; see [Platform SSO and unified access](platform-sso.md).

### Responsibilities of Main and its plugins

The Main template supplies the shell, system settings, and plugin composition. Deployment provides artifacts, versions, runtime nodes, instances, and deployment operations. Multi-app provides the management pages, workbench entries, and platform access integration. Identity Provider and the child's Platform SSO plugin handle single sign-on.

The Main and child templates include their required integrations. An existing application must integrate them through its own plugin composition; copying a login URL is not enough. For an existing business system, see [Connect existing applications](external-apps.md).

### Workbench and deployment management

Users enter applications from the **Workbench**. Administrators with the relevant permissions use **System settings → Deployment management**:

| Entry | Main operations |
| --- | --- |
| Application instances | Create, configure, upgrade, and operate hosted instances; connect existing applications |
| Build artifacts | Upload archives and maintain versions |
| Runtime nodes | Inspect configuration, availability, and runtime requirements |
| Deployment records | Follow operations, approvals, and logs |

Deployment management and child business permissions are separate. Users do not need management access to use their applications.

![The workbench opens applications available to the signed-in platform user.](https://static-docs.nocobase.com/v3/core/multi-app/hd-workbench.png)

![Deployment management is grouped under System settings.](https://static-docs.nocobase.com/v3/core/multi-app/hd-deployment-settings.png)

## Quickstart

### Prerequisites and environment setup

Prepare Node.js 24 or later, a pnpm version compatible with the selected templates, and download access to both templates (`multi-app` and `sub-app`). The commands require compatible packages already published to your package source. If they are unavailable, obtain an available version first; a workspace source path is not an npm package name. Main needs a stable address, a separate database, and persistent storage, and runtime nodes must meet the artifact's operating system, CPU architecture, libc, and Node.js requirements.

Before starting, [configure the commercial package registry](../../index.md) and read token.

Choose a machine and reserve ports `13230` for Main, `13231` for its runtime node, and `13240` for local child development. This walkthrough uses SQLite so no separate database server is needed. Other supported databases can be configured for your requirements.

Replace every occurrence of the example LAN IP `192.168.1.10` with your machine's address. This HTTP walkthrough is for a controlled private network. For public access, configure [HTTPS and a reverse proxy](main-app-and-nodes.md#configure-https-and-a-reverse-proxy) first.

### Step 1: Create and start Main

From the directory where you keep projects:

```bash
pnpm create @nocobase/app@beta platform --template multi-app --template-tag beta
cd platform
pnpm nocobase config init --dialect sqlite
pnpm nocobase config set server.host=0.0.0.0 server.port=13230 app.publicOrigin=http://192.168.1.10:13230
```

Before the first start, set a unique initial administrator password. `config init` writes configuration; it does not prompt for this password. The following Bash commands read it without showing it or including it in shell history. Save it securely; the default username is `nocobase`. Keep the generated encryption keys and this Main’s database.

```bash
read -r -s -p "Main administrator password: " MAIN_ADMIN_PASSWORD
printf '\n'
export MAIN_ADMIN_PASSWORD
pnpm nocobase config set --from-env users.initialAdmin.password=MAIN_ADMIN_PASSWORD
unset MAIN_ADMIN_PASSWORD
```

Merge the following into the generated `config.yml`. Edit an existing `sso` section instead of creating duplicate YAML keys:

```yaml
sso:
  insecureRedirectOrigins:
    - http://192.168.1.10:13230
```

This Main-side exception permits child login callbacks on that controlled HTTP origin. Check the configuration and start Main.

The development server selects its port separately from `config.yml`. Set `APP_SERVER_PORT` explicitly as below and check that the printed address matches `app.publicOrigin`; free the chosen port if it is occupied.

```bash
pnpm nocobase config check
APP_SERVER_HOST=0.0.0.0 APP_SERVER_PORT=13230 pnpm dev
```

Open `http://192.168.1.10:13230/main/` and sign in as the initial administrator. In **System settings → Deployment management → Runtime nodes**, confirm the default `local` node is available. Main starts it automatically; do not add it through the page.

If unavailable, check for a port conflict on `13231`, a writable node directory, and errors in Main's log. Browsers use Main's port, not the node's internal port.

![The local runtime node is ready before the first instance is created.](https://static-docs.nocobase.com/v3/core/multi-app/hd-runtime-nodes.png)

### Step 2: Create the child application

Keep Main running. In another terminal, return to the parent projects directory:

```bash
pnpm create @nocobase/app@beta child-app --template sub-app --template-tag beta
cd child-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config set server.host=0.0.0.0 server.port=13240 app.publicOrigin=http://192.168.1.10:13240
```

Set a different password for the child’s local administrator before starting it. The commands below use Bash, as in step 1. This account is separate from the administrator generated later for the hosted instance.

```bash
read -r -s -p "Child administrator password: " CHILD_ADMIN_PASSWORD
printf '\n'
export CHILD_ADMIN_PASSWORD
pnpm nocobase config set --from-env users.initialAdmin.password=CHILD_ADMIN_PASSWORD
unset CHILD_ADMIN_PASSWORD
pnpm nocobase config check
APP_SERVER_HOST=0.0.0.0 APP_SERVER_PORT=13240 pnpm dev
```

Open the application entry printed by the child terminal. Sign in using its own initial administrator and check the home page. The template includes the project deployment CLI, platform login, and application switcher. Without platform credentials, local development uses local accounts.

Main and the child have separate databases and configuration. You can stop the child's development process after checking it. The hosted instance will not depend on that process.

![The child project runs locally with its own administrator account.](https://static-docs.nocobase.com/v3/core/multi-app/hd-child-local-home.png)

### Step 3: Configure the child's deployment management

Run these commands in the `child-app` root:

```bash
pnpm nocobase deploy init --server http://192.168.1.10:13230/main --instance dev --id quickstart-child --node local
pnpm nocobase deploy auth
pnpm nocobase deploy validate
pnpm nocobase deploy doctor
```

`init` creates `deploy.yml`. `dev` is its local instance key, `quickstart-child` is the instance ID in Main, and `local` is the runtime node ID. Include `/main` in the server address.

`auth` starts browser authorization. Sign in with a platform account permitted to deploy, review the target Main and authorization request, approve it, and return to the terminal to confirm success. This authorizes project deployment, separately from child user SSO.

The default configuration generates an administrator for the new instance and enables platform SSO. Check the server, instance ID, and node in `deploy.yml` before proceeding.

![Approve the project CLI authorization, then return to the terminal.](https://static-docs.nocobase.com/v3/core/multi-app/hd-cli-authorization.png)

### Step 4: Build and deploy the child

Build and upload the current code:

```bash
pnpm nocobase deploy artifact upload --build --yes
pnpm nocobase deploy instance plan dev --action create
```

Upload publishes an application version and creates its package on the first upload. The build must match the node's platform; follow the CLI's rebuild instructions if it reports a mismatch.

Review the version, node, instance ID, and configuration in the plan. Resolve blockers, then replace `<planId>` with the returned value:

```bash
pnpm nocobase deploy instance create dev --plan <planId> --yes --wait
pnpm nocobase deploy instance status dev
```

If the node requires approval, another authorized administrator must approve the operation in Main. After completion, check that `quickstart-child` is running under **Application instances**, with the expected version and access address.

![The deployed instance is running with platform SSO enabled.](https://static-docs.nocobase.com/v3/core/multi-app/hd-instance-overview.png)

### Step 5: Enter the child and verify login and permissions

In the instance's initial administrator notice, select **View and save**. Store the credentials securely before confirming. Main no longer retains that password after confirmation; the CLI cannot read it either.

![Save the generated administrator credentials before confirming. The password is masked here.](https://static-docs.nocobase.com/v3/core/multi-app/hd-save-initial-admin.png)

Select **Open application** from the workbench or instance detail. This example uses `http://192.168.1.10:13230/quickstart-child/`. Verify:

1. A signed-in platform user reaches the child home page without entering another password.
2. Open the application switcher and return to Main. If other accessible applications exist, test switching to one.
3. Use an ordinary platform user to test business pages and operations. Successful login must not grant child administration rights automatically.
4. Open the child's `/login?auth=local` and confirm that its saved local administrator still works. Configure business roles inside the child.

![Open the application switcher to return to the platform workbench.](https://static-docs.nocobase.com/v3/core/multi-app/hd-application-switcher.png)

For `SSO_REDIRECT_NOT_ALLOWED`, compare the HTTP origin configured in step 1 with the actual access address. Restart Main after editing it, then retry through the original deployment record. See [Platform SSO and unified access](platform-sso.md) for other login failures.

Continue with [Develop and deploy child applications](develop-sub-apps.md) for new versions, configuration updates, and CI.
