---
title: Core packages and official plugins
metaDescription: "Complete index of NocoBase 3 runtimes, core libraries, open-source and commercial database dialects, agent/CLI tools, templates, Community/Professional/Enterprise official plugins with their pluginPolicy, and deprecated plugins."
---

This page indexes NocoBase 3's runtimes, libraries, database dialects, tooling, application templates and official plugins across the open-source and commercial repositories. It is a capability directory rather than a mandatory dependency list; each application's `package.json` and `pnpm-lock.yaml` determine what is installed. See [API reference and HTTP conventions](api-and-http-conventions.md) for public interfaces and [Plugin management](../app/capabilities/plugin-management.md) for enabling, disabling and updating plugins.

## Editions and plugin policies

Every official plugin declares its edition (`nocobase.edition`) and installation policy (`nocobase.pluginPolicy`) in `package.json`:

- **Editions:**
  - `community` (field omitted): available in Community, Professional and Enterprise templates.
  - `pro`: requires Professional or Enterprise edition.
  - `enterprise`: requires Enterprise edition.
- **Installation policies (`pluginPolicy`):**
  - `preinstall-and-enable`: declared in `dependencies` with its exported Client, Server and CLI plugin entries registered in the corresponding edition template.
  - `preinstall-only`: preinstalled in `devDependencies` (unregistered by default) so its Agent Skills are immediately available; enable it with `pnpm nocobase plugin register <name>`.
  - `do-not-preinstall`: not included in the template; install and register on demand.
  - `deprecated`: retained for existing applications only; not recommended for new applications.

Import only from package roots or public subpaths declared in `package.json`, never from private `src/` or `dist/` paths. Keep server packages out of client bundles.

## Application runtimes, hosts and templates

| Package | Edition | Purpose |
| --- | --- | --- |
| [`@nocobase/app-client`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-client) | Community | React runtime, routes, menus, services, submission controller and client extensions |
| [`@nocobase/app-server`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-server) | Community | Server runtime, HTTP router, OpenAPI, configuration, mailers, idempotency and resources |
| [`@nocobase/app-cli`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-cli) | Community | Application CLI (`pnpm nocobase`), runtime commands, plugin management, dev and build tooling |
| [`@nocobase/app-websocket`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-websocket) | Community | WebSocket contract and Node server adapter |
| [`@nocobase/app-host`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-host) | Community | Standalone runtime host for NocoBase apps |
| [`@nocobase/app-host-docker`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-host-docker) | Community | Docker activation backend for App Host |
| `@nocobase/app-daemon` | Enterprise | Standalone NocoBase App Daemon for managed App Hosts |
| [`@nocobase/app-template-default`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/templates/app-template-default) | Community | Default application template with standard Community capabilities |
| `@nocobase/app-template-pro` | Professional | Application template composing Default with Professional packages |
| `@nocobase/app-template-enterprise` | Enterprise | Application template composing Default with Professional and Enterprise packages |

## Core libraries

| Package | Edition | Purpose |
| --- | --- | --- |
| [`@nocobase/api-client`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/api-client) | Community | Fetch-based HTTP, streaming and remote Repository client |
| [`@nocobase/audit`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/audit) | Community | Declarative request audit events, configurable transports and JSON Lines file output |
| [`@nocobase/authorization`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/authorization) | Community | Authorization model, permission sets, record access and data scopes |
| [`@nocobase/backup`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/backup) | Community | Application database and local file backup and restore |
| [`@nocobase/caching`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/caching) | Community | Caching interfaces and adapters |
| [`@nocobase/concurrency`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/concurrency) | Community | Business concurrency interfaces, mutex contracts and shared error constructors |
| [`@nocobase/config`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/config) | Community | Composable configuration providers, parsers and merging |
| [`@nocobase/db`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db) | Community | Data models, queries, Repositories, migrations, seeds, transactions and policies |
| [`@nocobase/document-extractor`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/document-extractor) | Community | Worker-isolated local document text extraction |
| [`@nocobase/drive`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/drive) | Community | File storage manager and storage drivers (`fs`, `s3`, `oss`, custom) |
| [`@nocobase/i18n`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/i18n) | Community | Shared client and server localization runtime |
| [`@nocobase/jobs`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/jobs) | Community | Background and recurring job scheduling |
| [`@nocobase/lifecycle`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/lifecycle) | Community | Record states, declared transitions and post-commit effects |
| [`@nocobase/logging`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/logging) | Community | Structured logging interfaces, formatters and file rotation |
| [`@nocobase/mailer`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/mailer) | Community | Bounded SMTP and Resend email delivery |
| [`@nocobase/markdown-mermaid`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/markdown-mermaid) | Community | Lazy-loaded, theme-aware Mermaid rendering in React Markdown |
| [`@nocobase/message-broker`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/message-broker) | Community | Middleware-neutral message publishing and subscriptions |
| [`@nocobase/queue`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/queue) | Community | Application queues, producers and consumers |
| [`@nocobase/realtime`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/realtime) | Community | Realtime protocol, browser client and authorized server topics |
| [`@nocobase/repository-input`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/repository-input) | Community | Portable Repository filter and query input builders shared by client and server |
| [`@nocobase/secrets`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/secrets) | Community | Versioned keyring, per-purpose key derivation and AES-256-GCM sealing |
| [`@nocobase/service-provider`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/service-provider) | Community | Service containers, typed tokens, DI and provider lifecycle |
| [`@nocobase/session`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/session) | Community | Sessions and pluggable session stores |
| [`@nocobase/snowflake`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/snowflake) | Community | Distributed Snowflake ID generation |
| [`@nocobase/tar`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/tar) | Community | Safe creation, inspection and extraction of tar archives |
| [`@nocobase/worker-thread`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/worker-thread) | Community | Isolated single-task execution in a Node.js worker thread |
| `@nocobase/app-daemon-protocol` | Enterprise | Wire protocol for NocoBase App Daemon |
| `@nocobase/portal-metadata` | Enterprise | Portal manifest validation and localized metadata shared by Multi-portal and Deployment |

## Database dialects

`@nocobase/db` integrates with databases through eight official dialect packages — five open-source and three commercial. Dialects are database adapters loaded when configured (not application plugins). See [Database configuration and compatibility](../app/database/database-configuration-and-compatibility.md).

| Package | Database | Edition | Notes |
| --- | --- | --- | --- |
| [`@nocobase/db-sqlite`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-sqlite) | SQLite | Community | Default local development dialect |
| [`@nocobase/db-postgres`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-postgres) | PostgreSQL | Community | Open-source |
| [`@nocobase/db-mysql`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-mysql) | MySQL and MariaDB | Community | Open-source |
| [`@nocobase/db-mssql`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-mssql) | Microsoft SQL Server | Community | Open-source |
| [`@nocobase/db-oracle`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-oracle) | Oracle Database | Community | Open-source |
| `@nocobase/db-dameng` | Dameng (DM) | Professional / Enterprise | Distributed via Pro registry; experimental until validated against the target Dameng server version |
| `@nocobase/db-kingbase` | KingbaseES | Professional / Enterprise | Distributed via Pro registry; PostgreSQL-compatible mode |
| `@nocobase/db-oceanbase` | OceanBase CE | Professional / Enterprise | Distributed via Pro registry; MySQL-compatible tenant |

## Agent and remote CLI packages

| Package | Purpose |
| --- | --- |
| [`@nocobase/acp-bridge`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/acp-bridge) | Connect local coding agents over the Agent Client Protocol (ACP) |
| [`@nocobase/agent-protocol`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/agent-protocol) | Wire protocol schemas and error codes shared by applications, runners and remote CLIs |
| [`@nocobase/agent-runner`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/agent-runner) | Register a machine with applications, claim queued agent runs and drive local coding agents |
| [`@nocobase/app-cli-client`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-cli-client) | Branded business CLI that signs in via browser device auth and executes `/api/cli/manifest` commands |
| [`@nocobase/app-cli-distribution`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-cli-distribution) | Server-side CLI artifact distribution and installation helpers |
| [`@nocobase/cli-envelope`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/cli-envelope) | Shared CLI `--json` output envelope contract and Node version guard |

## Development, testing and deployment tools

| Package | Edition | Purpose |
| --- | --- | --- |
| [`@nocobase/app-skills`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/app/app-skills) | Community | Official Agent Skills for app development, plugin development, upgrades and deployment |
| [`@nocobase/app-testing`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/app-testing) | Community | Application, CLI and client-page test fixtures across supported DB dialects |
| [`@nocobase/db-testing`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-testing) | Community | Portable isolated database fixtures for unit and integration tests |
| [`@nocobase/db-testkit`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db-testkit) | Community | Shared integration-test contracts for `@nocobase/db` dialects |
| [`@nocobase/dev-config`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/dev-config) | Community | Shared TypeScript, Oxlint, ESLint, Prettier, Vitest and Vite configurations |
| [`@nocobase/create-app`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/create-app) | Community | Application scaffolding (`pnpm create @nocobase/app@beta`) |
| [`@nocobase/create-plugin`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/create-plugin) | Community | Plugin scaffolding (`pnpm create @nocobase/plugin@beta`) |
| [`@nocobase/app-installer`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/app-installer) | Community | Install, upgrade and roll back built application archives on servers |
| [`@nocobase/typescript7`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/tools/typescript7) | Community | Native TypeScript compiler tooling for application development |
| `@nocobase/create-portal` | Enterprise | Scaffold a business portal inside a Multi-portal application |
| `@nocobase/deploy-cli` | Enterprise | Project-local package publishing and application deployment commands |

## Official Community plugins

The open-source repository ships 29 active application plugins (alphabetical):

| Package | Policy (`pluginPolicy`) | Purpose |
| --- | --- | --- |
| [`@nocobase/app-plugin-agents`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-agents) | `preinstall-and-enable` | Agents, model services, conversations, runners and served CLI/runner artifacts |
| [`@nocobase/app-plugin-api-keys`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-api-keys) | `preinstall-and-enable` | System and personal API keys with scoped permissions and expiration policies |
| [`@nocobase/app-plugin-approvals`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-approvals) | `preinstall-only` | Approval flows with custom form fields, versioned definitions, approval center and repository delivery |
| [`@nocobase/app-plugin-auth-ldap`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-auth-ldap) | `do-not-preinstall` | Sign in with LDAP directory or Microsoft Active Directory accounts |
| [`@nocobase/app-plugin-authentication`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-authentication) | `preinstall-and-enable` | Sign-in methods, sessions, password recovery and account security |
| [`@nocobase/app-plugin-authorization`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-authorization) | `preinstall-and-enable` | Roles, business permissions, access checks and permission management UI |
| [`@nocobase/app-plugin-authz-default-access`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-authz-default-access) | `preinstall-and-enable` | Default record access scopes for business resources |
| [`@nocobase/app-plugin-authz-restriction-rules`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-authz-restriction-rules) | `preinstall-and-enable` | Conditional restriction rules narrowing record visibility |
| [`@nocobase/app-plugin-authz-sharing-rules`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-authz-sharing-rules) | `preinstall-and-enable` | Record sharing rules extending visibility across members |
| [`@nocobase/app-plugin-concurrency`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-concurrency) | `preinstall-and-enable` | Application-owned concurrency services and process-local mutexes |
| [`@nocobase/app-plugin-config`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-config) | `preinstall-and-enable` | Database runtime configuration store, instance sync and Appearance settings |
| [`@nocobase/app-plugin-database-explorer`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-database-explorer) | `preinstall-and-enable` | Read-only browser for database connections, collections, fields, indexes and constraints |
| [`@nocobase/app-plugin-demo-mode`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-demo-mode) | `do-not-preinstall` | Isolated demo datasets, visitor accounts, write protection, scheduled resets and simulated agent models |
| [`@nocobase/app-plugin-department`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-department) | `preinstall-and-enable` | Shared department directory services, membership management and extension points |
| [`@nocobase/app-plugin-file`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-file) | `preinstall-and-enable` | File repositories, upload endpoints and stable content URLs |
| [`@nocobase/app-plugin-foundation`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-foundation) | `preinstall-and-enable` | Plugin inventory showing installed/registered plugins, versions and management commands |
| [`@nocobase/app-plugin-i18n`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-i18n) | `preinstall-and-enable` | Application localization integration and interface language switching |
| [`@nocobase/app-plugin-knowledge`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-knowledge) | `preinstall-only` | Versioned Markdown document spaces with search, vector indexing, proposals, review and snapshot export |
| [`@nocobase/app-plugin-mail`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-mail) | `preinstall-and-enable` | Team and personal mailboxes, sending, resumable sync and pluggable providers |
| [`@nocobase/app-plugin-message-broker`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-message-broker) | `preinstall-and-enable` | Transactional outbox, inbox and relay for publishing events and idempotent consumption |
| [`@nocobase/app-plugin-notification`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-notification) | `preinstall-and-enable` | Notification types, storage, delivery runtime, logs and personal delivery preferences |
| [`@nocobase/app-plugin-notification-in-app`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-notification-in-app) | `preinstall-and-enable` | Authenticated in-app inbox channel, inbox page and header notification shortcut |
| [`@nocobase/app-plugin-notification-providers`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-notification-providers) | `preinstall-and-enable` | Built-in notification channels and providers (email, Feishu/DingTalk bots, SMS) |
| [`@nocobase/app-plugin-notification-web-push`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-notification-web-push) | `preinstall-and-enable` | Browser and mobile Web Push subscriptions and delivery |
| [`@nocobase/app-plugin-scheduler`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-scheduler) | `preinstall-and-enable` | Code-declared scheduled jobs, run history and enable/disable controls |
| [`@nocobase/app-plugin-table-views`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-table-views) | `preinstall-only` | Personal table column visibility, widths, sort, default filters and export, with shared defaults |
| [`@nocobase/app-plugin-template-print`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-template-print) | `preinstall-only` | Skill-only package guiding DOCX and PDF template printing (no Client/Server/CLI runtime entries) |
| [`@nocobase/app-plugin-users`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-users) | `preinstall-and-enable` | User administration, profiles, invitations, role assignments and session revocation |
| [`@nocobase/app-plugin-verification`](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/plugins/app-plugin-verification) | `do-not-preinstall` | One-time verification codes, verified phone numbers and step-up identity verification |

## Official commercial plugins (Professional and Enterprise)

The commercial repository ships 17 active application plugins (alphabetical). Distribution is through the Pro npm registry and subject to the applicable commercial license.

| Package | Minimum edition | Policy (`pluginPolicy`) | Purpose |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-approvals-pro` | `pro` | `preinstall-only` | Online designer, custom step UI, external connections, personal delegation, handover, voting and online Agent for Approvals |
| `@nocobase/app-plugin-audit` | `enterprise` | `do-not-preinstall` | Database audit transport, audit log management page, Excel exports and retention |
| `@nocobase/app-plugin-caching-redis` | `enterprise` | `preinstall-only` | Share cached values, counters and Bloom filters across instances with Redis |
| `@nocobase/app-plugin-cluster-readiness` | `enterprise` | `preinstall-and-enable` | Multi-instance readiness diagnostics and Agent Skills for cluster configuration |
| `@nocobase/app-plugin-concurrency-redis` | `enterprise` | `preinstall-only` | Redis Mutex backend coordinating locks and concurrency limits across instances |
| `@nocobase/app-plugin-department-pro` | `enterprise` | `do-not-preinstall` | Enterprise extensions for the department directory (`@nocobase/app-plugin-department`) |
| `@nocobase/app-plugin-deployment` | `enterprise` | `preinstall-only` | Manage runtime nodes and application instances, deploy application packages and view history |
| `@nocobase/app-plugin-identity-provider` | `enterprise` | `preinstall-only` | OpenID Connect identity provider letting a main app authenticate members for connected apps |
| `@nocobase/app-plugin-jobs-redis` | `enterprise` | `preinstall-only` | Redis backend for ordinary and recurring background jobs across instances |
| `@nocobase/app-plugin-lifecycle-coordination` | `pro` | `preinstall-only` | Coordinate parent record lifecycles waiting on conditional branches and child processes |
| `@nocobase/app-plugin-message-broker-rabbitmq` | `enterprise` | `preinstall-only` | Publish and consume messages through pre-provisioned RabbitMQ exchanges and queues |
| `@nocobase/app-plugin-multi-app` | `enterprise` | `preinstall-only` | Manage which child applications members can open from the main workspace |
| `@nocobase/app-plugin-multi-portal` | `enterprise` | `preinstall-only` | Manage isolated business portals and portal switching inside a single application |
| `@nocobase/app-plugin-platform-sso` | `enterprise` | `preinstall-only` | Single sign-on letting members sign in to child applications with their platform account |
| `@nocobase/app-plugin-queue-redis` | `enterprise` | `preinstall-only` | Redis and BullMQ queue backend across application instances |
| `@nocobase/app-plugin-realtime-redis` | `enterprise` | `preinstall-only` | Redis Pub/Sub realtime event delivery across application instances |
| `@nocobase/app-plugin-snowflake-worker` | `enterprise` | `preinstall-only` | Automatic Snowflake worker ID allocation across instances and diagnostics |

## Deprecated plugins

The following plugins carry `nocobase.pluginPolicy: "deprecated"`. Existing applications can continue using them, but new applications should use the listed replacements instead:

| Package | Edition | Status and recommended replacement |
| --- | --- | --- |
| `@nocobase/app-plugin-organization` | `community` | Deprecated; use `@nocobase/app-plugin-department` for new applications |
| `@nocobase/app-plugin-organization-pro` | `enterprise` | Deprecated; use `@nocobase/app-plugin-department` with optional `@nocobase/app-plugin-department-pro` for new applications |
| `@nocobase/app-plugin-approval` | `pro` | Deprecated legacy lifecycle-bound approval plugin; use `@nocobase/app-plugin-approvals` (and optional `@nocobase/app-plugin-approvals-pro`) for new applications |
| `@nocobase/app-plugin-task-center` | `pro` | Deprecated; not recommended for new applications (existing applications may continue using it) |

## Versioning and scaffolding

- Packages are versioned independently; a package's major version alone does not indicate NocoBase 2 vs 3. Always reproduce installations from `pnpm-lock.yaml`, and check peer dependencies together during upgrades.
- Create a new application with `pnpm create @nocobase/app@beta` (`@nocobase/create-app`) and a new plugin with `pnpm create @nocobase/plugin@beta` (`@nocobase/create-plugin`).
- See [CLI reference](cli.md) for `plugin register`, `plugin unregister`, `plugin remove`, `plugin update`, `plugin inspect` and `plugin eject`, and [Cluster adaptation](../app/engineering/cluster-adaptation.md) for combining Redis, RabbitMQ, Snowflake Worker and Cluster Readiness in multi-instance deployments.
