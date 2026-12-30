---
title: Environments
metaDescription: Configure Shared App Host and Docker hosted environments, manage host capacity, test application variables, protected approvals, rollbacks, and PR preview lifecycles.
---

**Environments** host PR preview applications and shared team test applications so developers, QA engineers, and stakeholders can test code changes and release artifacts at dedicated URLs without setting up local environments.

![Runtime modes and lifecycle policies for preview and test environments](https://static-docs.nocobase.com/studio-en-environments-20261111-normal-2x.webp)

## Runtime modes

Administrators create and maintain preview and test environments under **Environments**. Each environment defines its own URL pattern, environment variables, runtime mode, and capacity policy:

- **Shared App Host (In process)**: The default mode, built for deploying application archive packages. Studio hosts multiple applications inside a shared App Host subprocess—lightweight, fast to start, and well suited for PR previews and standard test environments.
- **Docker**: Built for deploying container image artifacts, running each test application in its own isolated container.

An environment's runtime mode cannot be changed after creation. To migrate from archive packages to container images, create a new Docker test environment. Production applications run on your own infrastructure rather than Studio hosted environments—see [Releases](../release/overview.md).

### Add a Shared App Host environment

1. In **Environments**, click **Add environment** and enter a name and ID (for example, **Staging** and `staging`).
2. Choose the purpose (**Previews** or **Testing**) and select **In process** as the runtime mode.
3. Configure the public URL pattern—such as `https://apps.example.com/{appId}/` or a path-prefixed pattern like `https://apps.example.com/test/{appId}/` (if using subdomains, prepare DNS and TLS certificates in advance, and configure your reverse proxy to forward the matching paths).
4. Set the application limit along with idle stop and dormancy timers as needed, then save.

### Add a Docker test environment

1. Confirm that the Studio host can reach the local Docker Engine. Enable Docker under `releases` in `config.yml` and specify a listening port (the example below assumes the reverse proxy and Studio run on the same host), then restart Studio:

   ```yaml
   releases:
     docker:
       enabled: true
       host: 127.0.0.1
       port: 13200
   ```

2. In **Environments**, add an environment with **Testing** as the purpose and **Docker** as the runtime mode. Enter a public URL pattern (such as `https://apps.example.com/{appId}/`) and configure your reverse proxy to forward that domain directly to the Docker listener (`127.0.0.1:13200` in this example—Studio's main port does not proxy these requests).

   ![Select Testing and Docker runtime mode and enter the public URL pattern](https://static-docs.nocobase.com/studio-en-test-host-20261218-c660b10226.webp)

3. Select or add a container registry with its URL, namespace, and pull credentials (public images support anonymous pulls), click **Test connection**, and save.
4. Deploy a release containing a container image artifact. Studio runs a health check on the new container during deployment; if it fails, the existing container continues serving traffic without interruption.

## Shared App Host capacity

The **Shared App Host capacity** card on the **Environments** page monitors available memory and concurrency load on the host. In-process preview and test applications share memory on the Studio host:

- Before starting any application, Studio checks available capacity.
- When capacity is tight, Studio automatically stops eligible idle applications to reclaim memory.
- If no idle applications can be reclaimed, the UI reports that capacity is full. Retry later, lower the application cap or shorten the idle stop timeout, or expand host memory following [Hardware and capacity planning](../setup/hardware.md).

## Manage test applications

### Create and continuously deploy

Create test applications from **Environments** or a project's **Releases** page, or let your CI pipeline auto-create one on its first artifact upload. The deployment dialog offers three setup paths: an Agent setup prompt, CI workflow generation, and manual CLI commands.

For continuous test deployments, choose branch-push or Git-tag triggers in the deployment panel, specify the target test environment and application directory, and generate a workflow for each trigger. Once deployed, open the application's detail view to inspect deployment history and startup logs, or to stop, wake, or delete it.

### Environment variables and sample data

Environment-level variables apply to every application in that environment; application-level variables with the same name override environment-level values. If a deployment is missing required variables, the deployment page lists them directly.

When **Load sample data on deploy** is enabled on an environment, both initial deployments and redeployments load any sample data not yet written. To disable sample data for a single application, set `APP_SAMPLE_DATA=false` in that application's variables and click **Apply & restart**.

For example, to point an inventory test application at a dedicated PostgreSQL test database:

1. Provision the test database and a database user with read/write permissions.
2. Open the test application under **Releases**, switch to the **Variables** tab, and check the variables declared by the artifact along with the database drivers bundled in the application.
3. Fill in the database connection settings and add `DB_PASSWORD` marked as a secret:

   ```dotenv
   DB_DIALECT=postgres
   DB_HOST=db.example.com
   DB_PORT=5432
   DB_DATABASE=inventory_test
   DB_USERNAME=inventory_app
   ```

4. Click **Apply & restart**, inspect the startup logs to confirm the database connects cleanly, and create a record in the application followed by a page refresh to verify persistence.

![Review application variables and click Apply & restart](https://static-docs.nocobase.com/studio-en-app-vars-20261119-6810922c1e.webp)

Application variables apply only to that specific test application. If you need to keep existing SQLite data before switching databases, migrate it manually first.

## Deployment approvals and rollback

### Protected environments and approvals

For important shared test environments, enable **Protected** in the environment settings and designate approvers:

- When a member with deployment permission submits a deployment request, another approver reviews the target application and artifact in their [Inbox](../use/my-tasks.md#inbox) and approves it. Designated approvers can deploy directly.
- Agent-initiated deployments inherit the initiating member's permissions, but approvals must always be completed by a human.
- In unprotected environments, Studio retains the auto-generated initial administrator credentials until the application is deleted. In protected environments, copy the credentials into your team's password manager, click **I've saved it**, and confirm a second time—Studio then purges the stored credentials immediately.

### Roll back a version

Select any previous release from a test application's **Deployment history** to roll back, or run `nb-studio app rollback` from the CLI. Rollbacks obey the same approval rules configured on the environment.

> [!NOTE]
> Rolling back restores only the application version and does not revert database changes. Back up test data before deploying schema changes. After a rollback completes, task test-deployment badges recalculate automatically while task completion statuses remain unchanged.

<span id="preview-lifecycle"></span>

## Preview application lifecycle

View all PR preview URLs and build statuses inside a hosted environment with the **Previews** purpose, or for a single project under **Releases › Previews** (see [PR Previews](../configure/pr-previews.md) for configuring preview builds).

![Inspect PR previews and their build statuses](https://static-docs.nocobase.com/studio-en-previews-20261111-normal-2x.webp)

Studio's built-in preview environment applies the following lifecycle defaults (adjustable in the environment's capacity and idle settings):

| Trigger | System behavior |
| --- | --- |
| 10 minutes idle | Stops the application process to free memory; wakes automatically on the next visit |
| 24 hours idle | Enters dormancy and removes extracted files while preserving configuration and data (the next visit takes slightly longer while files are prepared again) |
| PR merged, closed, or manually destroyed | Permanently deletes the preview application and its data |

By default, up to 20 preview applications are kept concurrently. For team-wide use, configure a dedicated preview domain and a restricted system user—see [Configuration reference](../reference/config.md#previews-and-release-artifacts).
