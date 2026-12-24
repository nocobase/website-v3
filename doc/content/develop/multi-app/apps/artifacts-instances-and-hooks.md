---
title: "Artifacts, instances, and deployment extensions"
metaDescription: Publish and manage build artifacts and versions, create and operate hosted application instances, wire version publication and deployment hooks, and take over deployment pages and API routes.
---

Publish immutable child application versions from build artifacts, create and operate hosted instances across runtime nodes, and extend or customize `@nocobase/app-plugin-deployment` with publication hooks and ejected pages or API routes.

## Manage build artifacts

### Application packages, versions and artifacts

`package.json.name` identifies an application package. A version represents an immutable delivery; its artifact is the uploaded deployment archive. A package can have several versions, and one version can serve several instances.

The `sub-app` project template is a development scaffold. Deployment selects a built and published version, not that scaffold.

### Upload and publish artifacts

From a child project, build, upload, and publish in one command:

```bash
pnpm nocobase deploy artifact upload --build --yes
```

The first upload creates the application package. Alternatively, run `pnpm build --tar` and obtain `storage/exports/dist.tar.gz`. In Main, open **System settings → Deployment management → Build artifacts**, select **Upload build artifact**, review its package name, version, and validation results, then submit.

Uploading neither creates instances nor upgrades existing ones. Give changed code a new version. Do not delete and replace old content to reuse a version number.

![The uploaded child-app package contains a published version and its instance count.](https://static-docs.nocobase.com/v3/core/multi-app/hd-build-artifacts.png)

### Inspect build platforms, runtime requirements and configuration

Open a version to inspect its platform, Node.js requirements, database drivers, Platform SSO dependency, configuration example, and variable declarations. These declarations inform the instance creation form.

The runtime node must match the OS, CPU architecture, libc, and runtime requirements. Install and register missing drivers or plugins in the child project, then rebuild. Instance settings cannot add dependencies missing from an archive.

Archives distribute code and runtime dependencies, not a particular instance's database, uploads, secrets, or `config.yml`.

![Version details show build compatibility and associated application instances.](https://static-docs.nocobase.com/v3/core/multi-app/hd-artifact-version.png)

### Create several instances from one version

Choose **Create application instance** from a version or package's more menu. Give each instance a distinct ID, name, and runtime node, with its own database and business configuration. Platform SSO credentials are also issued separately.

Publish once and deploy several times without rebuilding identical code. See [Choose a version and runtime node to create an instance](#choose-a-version-and-runtime-node-to-create-an-instance) below for creation details.

### View instances associated with a version

Use the package's **Application instances** tab to inspect deployments, then open an instance to verify its actual version. An available-update notice does not mean an upgrade has happened. Use instance state and the deployment record to confirm completion.

### Deprecate, restore and delete versions

Deprecate versions you no longer recommend through their more menu. Deprecation does not stop running instances. Restore a version to make it available again.

Check references and UI guidance before deletion. CLI deletion requires repeating the version, for example `artifact delete 0.0.1 --confirm-delete 0.0.1 --yes`. Substitute the real version and proceed only when it is no longer needed. Server-side reference and state checks still apply. Deleting artifacts is not a way to delete instances.

## Manage application instances

### Choose a version and runtime node to create an instance

In **System settings → Deployment management → Application instances**, select **Create instance**, or start from a version's more menu under Build artifacts.

Choose a package, version, and available runtime node. Supply a display name and unique instance ID, then configure the database, instance settings, initial administrator, and platform access. The ID affects the access path; `main` is reserved by Main.

Check runtime requirements and required settings before submitting. Main creates a deployment record. Nodes requiring approval wait first; others proceed through deployment phases. Verify the real application only after completion and a healthy runtime state.

![Choose a version, runtime node and database, then review the access address before creating an instance.](https://static-docs.nocobase.com/v3/core/multi-app/hd-create-instance.png)

### Inspect runtime state and open the application

Instance details show the actual version, runtime node, and address. **Open application** opens the instance; other maintenance actions are in the more menu. The workbench supplies ordinary users' entry points.

Running describes process state. It does not prove login or business functionality. Check real pages after first deployment, upgrades, and login configuration changes.

![The instance list shows the running state and current version.](https://static-docs.nocobase.com/v3/core/multi-app/hd-application-instances.png)

### Save the initial administrator account

When Main generates the initial administrator, the detail page offers **View and save**. An authorized administrator should store the credentials securely and confirm saving. Main then stops retaining the password. The project deployment CLI cannot read it.

This account is created during initialization only. Editing initialization settings does not reset an existing password. Use the child's local login and account recovery mechanisms for later maintenance.

![Save the generated administrator credentials before confirming. The password is masked here.](https://static-docs.nocobase.com/v3/core/multi-app/hd-save-initial-admin.png)

### Change the name and instance configuration

Rename through the more menu. This changes the display name, not the instance ID or access path.

The **Configuration** tab shows effective settings and provides editing. An installed instance's database type cannot change. Main owns issued SSO credentials; do not overwrite them through ordinary configuration. Publish a new version first if you need another plugin or database driver.

Review changes and acknowledge a verified backup before applying configuration. The operation may restart the instance. Follow its deployment record and inspect effective settings afterward.

![The Configuration tab shows the runtime and effective instance settings.](https://static-docs.nocobase.com/v3/core/multi-app/hd-instance-configuration.png)

### Start, stop and restart

Choose the action from the more menu, wait for its operation to finish, and refresh status. Stopping retains data and platform entry settings, allowing a later start. Restart interrupts connections; schedule it around business usage.

Disabling a platform entry controls platform access. Stopping an instance controls its runtime process.

### Upgrade versions

[Upload and publish the new version](#upload-and-publish-artifacts), then choose upgrade from the instance's more menu. Review its version, configuration changes, required variables, and database requirements. Resolve conflicts, confirm backups, and submit.

Afterward, verify the target version, login, business data, and critical operations. A version downgrade does not reverse database migrations and is not a general recovery method.

### Handle deployment approvals

Operations on nodes requiring approval remain pending. Another administrator with approval permission must review the instance, version, configuration, and impact before approving or rejecting. The requester cannot approve their own operation.

If node configuration or instance state changes before approval, follow the prompt to recheck or regenerate the request. Pending approval is not success. Do not change nodes simply to bypass required approval.

### Inspect deployment records and runtime logs

An instance's **Deployment history** lists creation, configuration, upgrades, and lifecycle operations. Global **Deployment records** provides a cross-instance view. Open a record for phases, errors, and deployment logs. The instance's **Logs** tab shows runtime output instead.

Record the instance ID, operation ID, time, and error code when investigating. Size and retention limits can affect logs; missing logs do not prove an operation never ran.

![Deployment records collect operations across application instances.](https://static-docs.nocobase.com/v3/core/multi-app/hd-deployment-records.png)

![Deployment logs show extraction, activation and successful completion.](https://static-docs.nocobase.com/v3/core/multi-app/hd-deployment-logs.png)

![Runtime logs show application output for troubleshooting.](https://static-docs.nocobase.com/v3/core/multi-app/hd-runtime-logs.png)

### Investigate failures and recover interrupted operations

Read the specific error and instance logs first. Determine whether the cause is node availability, platform incompatibility, a database connection, missing variables, or callback policy. Fix it, then use the retry or recovery action offered by the original operation.

For a timeout, disconnected request, or unknown outcome, query the original record before acting again. Do not immediately delete the instance, create another with the same ID, or clear operation files. Recovery remains subject to permissions, current state, and approval rules.

For CLI receipts and exit codes, see [Develop and deploy child applications](develop-sub-apps.md#deploy-with-agents-and-ci).

### Delete instances and retain data

Verify the instance ID and save necessary backups before deletion. Removal retains persistent data by default. Purging it requires an explicit option and additional confirmation. Retention is not automatic migration or one-click instance restoration.

Main revokes platform access before removing runtime resources. On failure, inspect the original deployment record to avoid leaving an active entry or repeating deletion. For externally connected applications, Main manages enrollment only; their original operators retain runtime and data ownership.

## Deployment extensions and route overrides

Host applications integrating `@nocobase/app-plugin-deployment` can hook into version publication, authorize custom deployment workflows, coordinate managed proxy moves, and take over individual deployment pages or API routes.

### Version publication extensions and deployment hooks

- **Transactional version commit (`onVersionCommit`)**: Set `onVersionCommit` on `DeploymentOptions` to maintain an application's catalog inside the same `DatabaseConnection` transaction as the published version and mutation receipt. The callback receives `{ version, artifact }` (`version.packageId`, `version.version`, and `artifact.portalPackages`) and must use only that transaction connection for catalog work. Version commits are serialized per application; throwing rolls back all database changes in the commit and allows a retry, while replays and repeat publication of identical content under the same label skip the callback.
- **Portal package discovery (`artifact.portalPackages`)**: Lists packages selected from the archive's root runtime dependencies whose manifests declare `nocobase.portal`. An empty array (`[]`) confirms that a complete scan found no portals, while `null` means the snapshot is unknown (predating discovery or missing a declared runtime dependency manifest). Keep existing catalog entries when the snapshot is unknown. Uploading the same digest under a new version label can fill an unknown snapshot within the version transaction; once recorded, the array stays immutable, and publishing an already stored artifact reuses its recorded snapshot.
- **Host-authorized operations (`registerOrigin`)**: For host-owned workflows that submit queued deployment operations, register a source via `deployment.registerOrigin(namespace, { subject, authorize })` before processing begins and pass `{ origin: { namespace, operation, objects } }` in the submission options. Grant the fixed subject only the required plugin permissions and authorize system operations separately from user operations; the hook rechecks authorization at `submit`, `approve`, and `execute`.
- **Managed proxy address changes**: A server-owned integration can return `proxyUrl` from `prepare` for an explicitly authorized, sourced configure operation on a running proxy. Declare the operation in `changesConfiguration(origin)` so `prepare` still runs when user variables are unchanged, read `origin` and `previousIntegrationVariables` (without exposing them in receipts or responses), and let Deployment freeze `proxyUrl` for Host retries and commit it inside the activation transaction.

### Take over deployment pages and API routes

Applications can copy individual Deployment pages and HTTP endpoints into `client/overrides/` and `server/overrides/` using `plugin eject`:

```bash
pnpm nocobase plugin eject @nocobase/app-plugin-deployment --list
pnpm nocobase plugin eject @nocobase/app-plugin-deployment deploymentPackages deploymentListPackages
pnpm nocobase plugin eject --check
```

Pass the camelCase route name for a page (such as `deploymentPackages`) or the OpenAPI operation ID for an API route (such as `deploymentListPackages`). Run `pnpm nocobase plugin eject --check` after editing your application-owned copies.

- **Client page overrides**: Use `@nocobase/app-plugin-deployment/client/page-kit/*` to keep data loading and state behavior—pass custom columns to `DeploymentListTable`, and pass `extendRequest` to `DeploymentActionEditor` for application-owned fields in lifecycle or approval dialogs.
- **Server API overrides**: Import guards and schemas from `@nocobase/app-plugin-deployment/server/route-kit`. Keep `requireDeploymentSignIn` and `requireDeploymentPermission` before input validation on management routes, and preserve each route's HTTP method, path, operation ID, and idempotency handling.
- **Daemon management and HTTP protocol routes**: Applications can also take over the six Daemon management units (`deploymentIssueDaemonRegistration`, `deploymentGetDaemonRegistration`, `deploymentRevokeDaemonRegistration`, `deploymentUpdateDaemonPolicy`, `deploymentCheckDaemonAccess`, `deploymentRevokeDaemonCredential`) and the copyable Daemon HTTP protocol routes. Preserve `deployment.nodes/manage` and ticket-ownership or node-scope checks, keep the installer script public, share manifest/resolution/download admission through `daemonDistributionOptions(app)`, and apply `noStoreDaemonDistribution` from the route kit. Deployment continues to handle the WebSocket upgrade.
