---
title: Service tokens
metaDescription: Index of publicly exported ServiceTokens across NocoBase 3 server and client runtimes, core libraries, and official Community, Professional, and Enterprise plugins, with canonical import subpaths and service interfaces.
---

This page indexes publicly exported `ServiceToken` symbols across NocoBase 3's server runtime, client runtime, core libraries, and official Community, Professional, and Enterprise plugins. See [Dependency injection container](../framework/dependency-injection.md) for container and lifecycle semantics, and [Core packages and plugins](packages-and-plugins.md) for package editions and installation policies.

## Resolution and import rules

- **Server resolution:** Resolve a required service with `app.container.resolve(token)` (throws if unbound). For optional integrations, check `app.container.has(token)` first, or use `app.container.resolveIfCreated(token)` to read an already-created instance without triggering instantiation.
- **Client resolution:** In React components, call `useService(token)` from `@nocobase/app-client`. Inside client `ServiceProvider` classes and plain client services, resolve dependencies through `app.container.resolve(token)`.
- **Prefer dedicated subpaths:** Always import the original token exported by its owning package. When both a root barrel and a focused subpath exist (such as `@nocobase/app-server/logging` or `<plugin>/server/tokens`), prefer the focused subpath to keep dependencies narrow.
- **Never recreate tokens:** `createServiceToken()` matches by object identity, not by string equality. Recreating a token with the same string ID will not match the container's binding.
- **Declare owning packages as peers:** Keep packages whose tokens you import in `peerDependencies` (and mark optional integrations with `optional: true` in `peerDependenciesMeta`) to prevent duplicate installations from splitting runtime token identity.

```ts
import { loggingToken } from '@nocobase/app-server/logging';
import { databaseManagerToken } from '@nocobase/db';

const logger = app.container.resolve(loggingToken).getLogger('orders');
const db = app.container.resolve(databaseManagerToken);
```

## Server runtime and core library tokens

Many `@nocobase/app-server` tokens are also re-exported from the package root; prefer the focused subpaths listed below.

### Database and sample data

| Import subpath | Token | Service interface | Purpose |
| --- | --- | --- | --- |
| `@nocobase/db` | `databaseManagerToken` | `DatabaseManager` | Manage database connections, collections, Repositories, migrations and transactions |
| `@nocobase/app-server/database` | `databaseTaskHooksToken` | `DatabaseTaskHooks` | Register lifecycle hooks around database migrations and maintenance tasks |
| `@nocobase/app-server/database` | `databaseTaskCoordinatorToken` | `AppDatabaseTaskCoordinator` | Coordinate serialized execution of migration, setup and seeding tasks |
| `@nocobase/app-server/sample-data` | `sampleDataToken` | `SampleDataService` | Register and run application and plugin sample data loaders |

### HTTP, OpenAPI, CLI and WebSocket

| Import subpath | Token | Service interface | Purpose |
| --- | --- | --- | --- |
| `@nocobase/app-server/router` | `routerToken` | `Hono` | Root server HTTP router for mounting endpoints and middleware |
| `@nocobase/app-server/router` | `apiDocsToken` | `ApiDocsService` | Collect and publish OpenAPI document metadata |
| `@nocobase/app-server/router` | `cliToken` | `CliService` | Aggregate and publish the remote business CLI manifest (`/api/cli/manifest`) |
| `@nocobase/app-server/router` | `repositoryIdempotencyToken` | `RepositoryIdempotencyConfig` | Configure idempotency keys and replay handling for Repository HTTP writes |
| `@nocobase/app-server/application` | `webSocketRegistryToken` | `AppWebSocketRegistry` | Register server WebSocket upgrade routes and connection handlers |

### Configuration and cluster sync

| Import subpath | Token | Service interface | Purpose |
| --- | --- | --- | --- |
| `@nocobase/app-server/config` | `configStoreRegistryToken` | `ConfigStoreRegistry` | Register persistent runtime configuration store backends |
| `@nocobase/app-server/config` | `configStoreToken` | `ConfigStore` | Read and write the active runtime configuration store |
| `@nocobase/app-server/config` | `configNotifierRegistryToken` | `ConfigNotifierRegistry` | Register cross-instance configuration change notifiers |
| `@nocobase/app-server/config` | `configNotifierToken` | `ConfigChangeNotifier` | Publish and subscribe to configuration change events across instances |
| `@nocobase/app-server/config` | `restartOrchestratorToken` | `RestartOrchestrator` | Coordinate restarts or reloads required by configuration updates |
| `@nocobase/app-server/config` | `configNodeStatusReaderToken` | `ConfigNodeStatusReader` | Read configuration versions and sync status across cluster nodes |

### Infrastructure and utilities

| Import subpath | Token | Service interface | Purpose |
| --- | --- | --- | --- |
| `@nocobase/app-server/caching` | `cachingToken` | `Caching` | Application cache, counters and Bloom filter service |
| `@nocobase/app-server/drive` | `driveManagerToken` | `NocoBaseDriveManager` | Manage local, S3, OSS and custom file storage drives |
| `@nocobase/app-server/logging` | `loggingToken` | `Logging` | Obtain module-scoped structured loggers |
| `@nocobase/app-server/i18n` | `i18nToken` | `I18nRuntime` | Server-side localization loading, locale resolution and translation functions |
| `@nocobase/app-server/id-generator` | `idGeneratorToken` | `IdGeneratorService` | Generate globally unique distributed Snowflake IDs |
| `@nocobase/app-server/id-generator` | `idGeneratorImplementationToken` | `IdGeneratorImplementation` | Supply or replace the underlying Snowflake worker allocation and ID generator |
| `@nocobase/app-server/secrets` | `secretsServiceToken` | `SecretsService` | Seal and unseal stored secrets with AES-256-GCM using the application keyring |
| `@nocobase/app-server/session` | `sessionManagerToken` | `NocoBaseSessionManager` | Manage server-side sessions and pluggable session stores |
| `@nocobase/app-server/mailers` | `mailSenderFactoryToken` | `MailSenderFactory` | Create configured SMTP or Resend mail senders |
| `@nocobase/app-server/runtime-modules` | `runtimeModulesToken` | `RuntimeModuleCompiler` | Compile and load dynamic runtime script and UI code modules |
| `@nocobase/audit` | `auditServiceToken` | `AuditService` | Emit structured request and business audit events |

### Async jobs, queues, message broker and realtime

| Import subpath | Token | Service interface | Purpose |
| --- | --- | --- | --- |
| `@nocobase/app-server/queue` | `queueServiceToken` | `QueueService` | Create and manage asynchronous application queues |
| `@nocobase/app-server/message-broker` | `messageBrokerServiceToken` | `MessageBrokerService` | Publish and subscribe to middleware-neutral message channels |
| `@nocobase/app-server/jobs` | `jobExecutorServiceToken` | `JobExecutorService` | Register and schedule ordinary background and recurring jobs |
| `@nocobase/app-server/jobs` | `managedJobExecutorServiceToken` | `ManagedJobExecutorService` | Obtain the managed job executor with unified lifecycle tracking |
| `@nocobase/app-server/realtime` | `realtimeServiceToken` | `RealtimeService` | Authorize realtime topics and push events to subscribed clients |
| `@nocobase/app-server/realtime` | `realtimePrincipalResolverToken` | `RealtimePrincipalResolver` | Resolve the authenticated principal for a realtime connection |
| `@nocobase/app-server/realtime` | `realtimeBrokerRegistryToken` | `RealtimeBrokerRegistry` | Register cross-instance realtime fan-out brokers (such as Redis Pub/Sub) |

## Client runtime tokens

All client runtime tokens are exported from `@nocobase/app-client` for browser components and client services.

| Import subpath | Token | Service interface | Purpose |
| --- | --- | --- | --- |
| `@nocobase/app-client` | `apiClientToken` | `ApiClient` | Client HTTP, streaming and remote Repository request client |
| `@nocobase/app-client` | `realtimeClientToken` | `RealtimeClient` | Browser realtime connection, reconnection and topic subscription client |
| `@nocobase/app-client` | `toasterToken` | `Toaster` | Trigger standard shadcn toast feedback (prefer `useToaster()` in components) |

## Official Community plugin tokens

Community plugins export server service and extension-point tokens, along with client tokens where UI extensibility is supported.

### Authentication, authorization, users and API keys

| Import subpath | Token | Service interface | Purpose |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-authentication/server` | `authenticationToken` | `Auth` | Auth runtime and route guard middleware (`required()`, `optional()`, etc.) |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsServiceToken` | `AuthenticationSettingsService` | Read and update sign-in methods and account security settings |
| `@nocobase/app-plugin-authentication/server` | `userAdministrationServiceToken` | `UserAdministrationService` | Create, disable and remove users and revoke sessions |
| `@nocobase/app-plugin-authentication/server` | `signInMethodsToken` | `SignInMethodRegistry` | Register extra sign-in methods or hide built-in providers in Auth settings |
| `@nocobase/app-plugin-authentication/server` | `authenticatorTypesToken` | `AuthenticatorTypeRegistry` | Register custom server authenticator types (such as LDAP or IM sign-in) |
| `@nocobase/app-plugin-authentication/server` | `authenticationAuthorizationToken` | `Authorization` | Optional one-way core authorization bridge used by Authentication |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsAccessToken` | `MiddlewareHandler` | Guard middleware protecting read access to authentication settings |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsConfigureAccessToken` | `MiddlewareHandler` | Guard middleware protecting updates to authentication settings |
| `@nocobase/app-plugin-authentication/client` | `authenticationClientToken` | `unknown` | Browser Better Auth client instance |
| `@nocobase/app-plugin-authentication/client` | `authenticationPermissionCheckToken` | `AuthenticationPermissionCheck` | Client permission check callback wired by Authorization for Auth pages |
| `@nocobase/app-plugin-authentication/client` | `clientAuthenticatorTypesToken` | `ClientAuthenticatorTypeRegistry` | Register browser sign-in buttons, forms and security panels |
| `@nocobase/app-plugin-authorization/server` | `authorizationToken` | `AppAuthorization` | Server authorization middleware, permission guards and record scope resolution |
| `@nocobase/app-plugin-authorization/client` | `authorizationClientToken` | `AuthorizationClient` | Client permission snapshot loading and access checks |
| `@nocobase/app-plugin-authorization/client` | `authorizationSettingsToken` | `AuthorizationSettings` | Authorization settings page configuration (also from `/client/settings`) |
| `@nocobase/app-plugin-users/server/tokens` | `userManagementServiceToken` | `UserManagementService` | User listing, profiles, invitations, role assignments and status management |
| `@nocobase/app-plugin-users/server/tokens` | `userRoleScopeRegistryToken` | `UserRoleScopeRegistry` | Register role-scoped user visibility rules |
| `@nocobase/app-plugin-users/server/tokens` | `userAccountEventsToken` | `UserAccountEvents` | Subscribe to user account creation, update and status events |
| `@nocobase/app-plugin-users/server/tokens` | `userScopeServiceToken` | `UserScopeService` | Evaluate user scope filters and visible member sets |
| `@nocobase/app-plugin-users/server/tokens` | `userPreferencesServiceToken` | `UserPreferencesService` | Read and update per-user preferences |
| `@nocobase/app-plugin-users/server/tokens` | `setPrimaryDepartmentToken` | `SetPrimaryDepartment` | Hook for updating a member's primary department |
| `@nocobase/app-plugin-users/client` | `userScopeTypesToken` | `UserScopeTypeRegistry` | Register client user-scope picker types |
| `@nocobase/app-plugin-api-keys/server` | `apiKeyScopesToken` | `ApiKeyScopes` | Register and resolve API key permission scopes and object sources |
| `@nocobase/app-plugin-api-keys/server` | `memberApiKeysToken` | `MemberKeys` | Manage personal member API keys |
| `@nocobase/app-plugin-api-keys/server` | `scopedApiKeysToken` | `ScopedApiKeys` | Validate and manage scoped API keys |
| `@nocobase/app-plugin-api-keys/server` | `systemApiKeysToken` | `SystemApiKeys` | Manage non-human system API keys |
| `@nocobase/app-plugin-api-keys/server` | `idleApiKeysToken` | `IdleKeys` | Sweep and notify on idle API keys |
| `@nocobase/app-plugin-auth-ldap/server/tokens` | `authLdapServiceToken` | `AuthLdapService` | LDAP and Active Directory authentication and directory sync |
| `@nocobase/app-plugin-auth-ldap/server/tokens` | `ldapDirectoryFactoryToken` | `LdapDirectoryFactory` | Factory creating or substituting LDAP directory clients |
| `@nocobase/app-plugin-verification/server/tokens` | `verificationServiceToken` | `VerificationService` | Issue and verify one-time codes and step-up credentials |

### Department, files and core capabilities

| Import subpath | Token | Service interface | Purpose |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-department/server/tokens` | `departmentQueryServiceToken` | `DepartmentQueryService` | Query department members, leaders, user departments and reporting superiors |
| `@nocobase/app-plugin-department/server/tokens` | `departmentScopeServiceToken` | `DepartmentScopeService` | Build `mine` and `mineAndBelow` department scope filters |
| `@nocobase/app-plugin-department/server/tokens` | `departmentExtensionsToken` | `DepartmentExtensions` | Register superior edge sources, member editors, removal hooks and change listeners |
| `@nocobase/app-plugin-department/server/tokens` | `departmentSourcesToken` | `DepartmentSourcesRegistry` | Register selectable department sources for constrained pickers |
| `@nocobase/app-plugin-department/client` | `departmentClientExtensionsToken` | `DepartmentClientExtensions` | Add custom actions and editor sections to department member pages |
| `@nocobase/app-plugin-file/server` | `serverFileRepositoryManagerToken` | `ServerFileRepositoryManager` | Register server file repositories and handle uploads and content reads |
| `@nocobase/app-plugin-file/client` | `clientFileRepositoryManagerToken` | `ClientFileRepositoryManager` | Manage client file uploads and file repository lookups |
| `@nocobase/app-plugin-file/client` | `fileUploadLimitsToken` | `FileUploadLimits` | Read effective client upload size limits per storage drive |
| `@nocobase/app-plugin-concurrency/server` | `concurrencyServiceToken` | `ConcurrencyService` | Run guarded critical sections with business mutexes and concurrency limits |
| `@nocobase/app-plugin-message-broker/server` | `messageBrokerOutboxRelayToken` | `OutboxRelay` | Control transactional outbox polling and event delivery |
| `@nocobase/app-plugin-scheduler/server` | `schedulerReadinessToken` | `SchedulerReadiness` | Inspect cluster readiness status of the scheduler backend |
| `@nocobase/app-plugin-scheduler/server/tokens` | `schedulerServiceToken` | `SchedulerService` | Legacy scheduler extension point (deprecated; use `jobExecutorServiceToken` from `@nocobase/app-server/jobs`) |
| `@nocobase/app-plugin-table-views/server/tokens` | `tableViewSourcesToken` | `TableViewSourceRegistry` | Register table sources supporting personal and default table views |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoModeServiceToken` | `DemoModeService` | Inspect demo mode state, visitor accounts and reset lifecycle |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoConfigurationToken` | `DemoConfigurationService` | Read and update demo write protection and scheduled reset settings |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoDataToken` | `DemoDataService` | Register, seed and reset application-owned demo datasets |

### Notifications and mail

| Import subpath | Token | Service interface | Purpose |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-notification/server` | `notificationServiceToken` | `NotificationService` | Dispatch business notifications and query delivery state |
| `@nocobase/app-plugin-notification/server` | `notificationExtensionRegistryToken` | `NotificationExtensionRegistry` | Register custom notification types, channels and renderers |
| `@nocobase/app-plugin-notification/server` | `notificationTemplateRegistryToken` | `NotificationTemplateRegistry` | Register and render multi-channel notification templates |
| `@nocobase/app-plugin-notification/server` | `notificationUserLocalesToken` | `NotificationUserLocales` | Resolve recipient preferred locales for localized delivery |
| `@nocobase/app-plugin-notification/client` | `notificationChannelTypesToken` | `NotificationChannelTypeRegistry` | Register channel configuration forms in Notification settings |
| `@nocobase/app-plugin-notification/client` | `notificationPreferenceSectionsToken` | `NotificationPreferenceSectionRegistry` | Register custom sections on the user notification preferences page |
| `@nocobase/app-plugin-notification-in-app/server` | `inAppNotificationStoreToken` | `InAppStore` | Store and query in-app inbox messages and read states |
| `@nocobase/app-plugin-notification-in-app/client` | `inboxRenderersToken` | `InboxRenderers` | Register custom inbox item renderers for specific notification types |
| `@nocobase/app-plugin-notification-in-app/client` | `inboxSourcesToken` | `InboxSources` | Plug additional message sources into the in-app inbox |
| `@nocobase/app-plugin-notification-providers/server` | `smsProviderRegistryToken` | `SmsProviderRegistry` | Register SMS provider adapters (also from `/sms`) |
| `@nocobase/app-plugin-notification-providers/server` | `userPhoneDirectoryToken` | `UserPhoneDirectory` | Resolve user phone numbers for SMS notification delivery |
| `@nocobase/app-plugin-notification-web-push/server/tokens` | `webPushServiceToken` | `WebPushService` | Manage Web Push subscriptions and send push notifications |
| `@nocobase/app-plugin-mail/server` | `mailServiceToken` | `MailService` | Send messages, query mailboxes and trigger mailbox sync |
| `@nocobase/app-plugin-mail/server` | `mailProviderRegistryToken` | `MailProviderRegistry` | Register custom mail sync and sending provider adapters |
| `@nocobase/app-plugin-mail/server` | `mailCredentialVaultToken` | `MailCredentialVault` | Store and read encrypted mailbox OAuth and password credentials |
| `@nocobase/app-plugin-mail/client` | `mailClientToken` | `MailClient` | Client mailbox data access and state coordination |
| `@nocobase/app-plugin-mail/client` | `mailExtensionsToken` | `MailExtensions` | Register custom actions and linked panels in the mail UI |

### Agents, approvals and knowledge

| Import subpath | Token | Service interface | Purpose |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-agents/server/tokens` | `agentsToken` | `Agents` | Composite agents runtime: agents, model gateway, conversations, runs, runners and distribution |
| `@nocobase/app-plugin-agents/server/tokens` | `agentsAccessToken` | `AgentsAccess` | Resolve caller business action scopes for Agents |
| `@nocobase/app-plugin-agents/server/tokens` | `skillPolicyToken` | `SkillPolicy` | Guard protected skills from admin API edits, deletions or attachments |
| `@nocobase/app-plugin-agents/server/tokens` | `usagePolicyToken` | `UsagePolicy` | Control which agent runs are visible in usage reports |
| `@nocobase/app-plugin-agents/server/tokens` | `mcpServiceToken` | `McpService` | Manage MCP catalogs, tool invocations and settings |
| `@nocobase/app-plugin-agents/server/tokens` | `cliAccessServiceToken` | `CliAccessService` | Manage branded remote CLI catalogs, artifacts and access configuration |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalDefinitionsServiceToken` | `ApprovalDefinitionsService` | Manage approval definition versions, activation and version lookup |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalEngineToken` | `ApprovalEngine` | Core engine driving approval document and task execution |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalViewsToken` | `ApprovalViews` | Approval center read model: lists, counts, detail, timeline and expected path |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalDocumentsToken` | `ApprovalDocuments` | Write service for creating, saving, submitting and withdrawing documents |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalActionsToken` | `ApprovalActions` | Execute approval task actions such as approve, reject, transfer and add approver |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalManagementToken` | `ApprovalManagement` | Manage versions, environment people, settings and initiators |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalPackagesToken` | `ApprovalPackages` | Startup package import and repository delivery tracking |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalFunctionsToken` | `ApprovalFunctions` | Register and invoke custom approval code functions (also from `/server`) |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalExtensionsToken` | `ApprovalExtensionRegistry` | Register approval step, assignee and runtime extensions |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalAccessRegistryToken` | `ApprovalAccessRegistry` | Register custom approval access evaluators |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalNoticeExtensionsToken` | `ApprovalNoticeExtensions` | Register custom approval notification events |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLifecycleRuntimeToken` | `ApprovalLifecycles` | Underlying record lifecycle runtime backing approval documents |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalsConfigToken` | `ApprovalsConfig` | Resolved approvals plugin configuration validated at boot |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLocalSyncToken` | `boolean` | Flag indicating local sync mode without importing server working directory |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLockRunnerToken` | `LockRunner` | Shared distributed lock runner backed by the concurrency plugin |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeToken` | `Knowledge` | Manage knowledge spaces, versioned Markdown documents, proposals and snapshots |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeIndexingToken` | `KnowledgeIndexing` | Manage document chunking, vector indexing jobs and semantic search |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeIndexingExtensionsToken` | `KnowledgeIndexingRegistry` | Register custom knowledge indexing providers and embedding backends |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeAccessToken` | `KnowledgeAccessResolver` | Resolve caller read and write access to spaces and documents |
| `@nocobase/app-plugin-knowledge/client/indexing` | `knowledgeIndexingFormsToken` | `IndexingFormRegistry` | Register client configuration forms for knowledge indexing providers |

## Commercial plugin tokens (Professional and Enterprise)

The following public tokens are exported by commercial plugins under Professional or Enterprise licenses.

| Import subpath | Edition | Token | Service interface | Purpose |
| --- | --- | --- | --- | --- |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalProCapabilitiesToken` | `ApprovalProCapabilities` | Report commercial approval capabilities and frontend build readiness (also from `/server`) |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalDesignerToken` | `ApprovalDesignerService` | Manage online visual designer drafts and publishing |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalDelegationsToken` | `ApprovalDelegations` | Manage personal approval delegation rules |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalCommandsToken` | `ProDocumentCommands` | Execute commercial approval document commands (handover, voting, etc.) |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalPrintsToken` | `ApprovalPrints` | Manage approval document print templates and exports |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalTestRunsToken` | `PackageTestRuns` | Execute and inspect approval package test runs |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalUiCodeToken` | `ApprovalUiCode` | Compile and manage custom approval step UI code |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalHookOutboxToken` | `HookOutbox` | Deliver external approval connections and outbound webhooks |
| `@nocobase/app-plugin-audit/server/tokens` | `enterprise` | `auditStoreToken` | `AuditStore` | Persist, query and prune database audit logs |
| `@nocobase/app-plugin-audit/server/tokens` | `enterprise` | `auditExportsToken` | `AuditExports` | Create and stream asynchronous CSV and Excel audit log exports |
| `@nocobase/app-plugin-cluster-readiness/server` | `enterprise` | `distributedStatusToken` | `DistributedStatusRegistry` | Register subsystem multi-instance readiness probes |
| `@nocobase/app-plugin-cluster-readiness/client` | `enterprise` | `distributedStatusSlotsToken` | `DistributedStatusSlots` | Register custom diagnostic UI slots on the Cluster Readiness page |
| `@nocobase/app-plugin-department-pro/server/route-kit` | `enterprise` | `directSuperiorsToken` | `DirectSuperiors` | Manage direct superior edges and cycle reconciliation (exported via `route-kit` for ejected routes) |
| `@nocobase/app-plugin-department-pro/server/route-kit` | `enterprise` | `changeLogExportsToken` | `ChangeLogExports` | Manage department change-log export jobs (exported via `route-kit` for ejected routes) |
| `@nocobase/app-plugin-deployment/server/tokens` | `enterprise` | `deploymentServiceToken` | `DeploymentService` | Manage application packages, runtime nodes, instances and deployment pipelines |
| `@nocobase/app-plugin-deployment/server/tokens` | `enterprise` | `deploymentOptionsToken` | `DeploymentOptions` | Read resolved deployment plugin runtime options |
| `@nocobase/app-plugin-deployment/server` | `enterprise` | `daemonConnectionsToken` | `DaemonConnections` | Manage live control connections to remote App Daemon nodes |
| `@nocobase/app-plugin-deployment/server/hosting` | `enterprise` | `mainDeploymentNodesToken` | `MainDeploymentNodes` | List deployment nodes available in main-app hosting mode |
| `@nocobase/app-plugin-deployment/server/hosting` | `enterprise` | `mainDeploymentHostToken` | `LocalDeploymentHost \| null` | Access the local deployment host bound to the main application |
| `@nocobase/app-plugin-deployment/client/settings` | `enterprise` | `hostingPlatformToken` | `HostingPlatform` | Inject platform access and integration components into managed instance pages |
| `@nocobase/app-plugin-identity-provider/server/tokens` | `enterprise` | `identityProviderServiceToken` | `IdentityProviderService` | Core OpenID Connect identity provider service (also from `/server`) |
| `@nocobase/app-plugin-identity-provider/server/tokens` | `enterprise` | `identityApplicationAccessToken` | `IdentityApplicationAccess` | Evaluate member access to connected OIDC client applications |
| `@nocobase/app-plugin-multi-app/server` | `enterprise` | `platformAccessServiceToken` | `PlatformAccessService` | Manage child application catalog and member access grants |
| `@nocobase/app-plugin-multi-app/server` | `enterprise` | `platformAccessOptionsToken` | `PlatformAccessOptions` | Read Multi-app platform access configuration |
| `@nocobase/app-plugin-multi-portal/server/tokens` | `enterprise` | `portalCenterServiceToken` | `PortalCenterService` | Manage portal manifests, routing dispatch and portal directory |
| `@nocobase/app-plugin-snowflake-worker/server/tokens` | `enterprise` | `snowflakeWorkerStoreToken` | `WorkerStore` | Read and maintain cluster Snowflake worker ID leases |

## Route-kit tokens for ejected routes

Many official plugins also expose `/server/route-kit` (or `/server/route-kit/*`, `/server/picker-kit`) subpaths that export route-scoped internal tokens (for example `authenticatorAdministrationToken` in `authentication`, `notificationRuntimeToken` in `notification`, `schedulerAdministrationToken` in `scheduler`, `mailAssemblyInfoToken` in `mail`, `demoWriteGuardToken` in `demo-mode`, `daemonCredentialsToken` in `deployment`, and `directSuperiorsToken` and `changeLogExportsToken` in `department-pro`).

These subpaths are reserved for routes ejected into an application via `pnpm nocobase plugin eject` so customized route files continue sharing the plugin's guards and internal services. General application and plugin code should depend on `/server`, `/server/tokens`, or `/client` instead. See [Source customization](../plugins/delivery/source-customization.md) for ejection boundaries and compatibility rules.

## Related documentation

- Container state machine, token identity rules, and test double registration: [Dependency injection container](../framework/dependency-injection.md)
- Register and resolve application services on the server and client: [Server › Services and container](../app/server/services-and-container.md), [Client › Services and container](../app/client/services-and-container.md)
- Rules for reusing `route-kit` tokens inside ejected plugin routes: [Source customization](../plugins/delivery/source-customization.md)
