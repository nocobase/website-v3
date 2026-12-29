---
title: 服务 Token 索引
metaDescription: 索引 NocoBase 3 服务端与客户端运行时、核心库及社区版、专业版和企业版官方插件公开导出的 ServiceToken、导入子路径、服务接口类型与解析规则。
---

本页索引 NocoBase 3 服务端运行时、客户端运行时、核心库以及社区版、专业版和企业版官方插件公开导出的 `ServiceToken`。各服务接口与容器机制的原理详见[依赖注入容器](../framework/dependency-injection.md)，所属包的版本与安装策略见[核心包与插件索引](packages-and-plugins.md)。

## 解析规则与导入约定

- **服务端解析**：在服务端运行时或插件中，使用 `app.container.resolve(token)` 获取服务实例（未绑定时抛错）；可选依赖先用 `app.container.has(token)` 判断是否已注册，或使用 `app.container.resolveIfCreated(token)` 仅在已实例化时读取。
- **客户端解析**：在 React 组件中使用 `@nocobase/app-client` 导出的 `useService(token)`；在客户端 `ServiceProvider` 或普通客户端服务中通过 `app.container.resolve(token)` 解析依赖。
- **优先从专用子路径导入**：始终直接导入提供方导出的原始 Token。当包同时提供根入口与专用子路径（例如 `@nocobase/app-server/logging` 或 `<plugin>/server/tokens`）时，优先使用专用子路径以缩小依赖面并避免无意引入额外模块。
- **禁止自行重建 Token**：`createServiceToken()` 按对象身份匹配而非字符串字面量。即使传入相同的字符串 ID，自行重建的 Token 也无法命中容器中的原有绑定。
- **保持对等依赖对齐**：在插件中引用其他包或插件导出的 Token 时，将所属包声明在 `peerDependencies` 中；若属于按需判断的可选联动，同时在 `peerDependenciesMeta` 中标记 `optional: true`，避免重复安装导致运行时 Token 身份分裂。

```ts
import { loggingToken } from '@nocobase/app-server/logging';
import { databaseManagerToken } from '@nocobase/db';

const logger = app.container.resolve(loggingToken).getLogger('orders');
const db = app.container.resolve(databaseManagerToken);
```

## 服务端运行时与核心库 Token

`@nocobase/app-server` 的多项服务 Token 同时在包根路径重新导出，推荐优先从下表给出的专用子路径导入。

### 数据库与示例数据

| 导入子路径 | Token | 服务接口类型 | 用途 |
| --- | --- | --- | --- |
| `@nocobase/db` | `databaseManagerToken` | `DatabaseManager` | 管理数据库连接、模型、Repository、迁移与事务 |
| `@nocobase/app-server/database` | `databaseTaskHooksToken` | `DatabaseTaskHooks` | 注册迁移、同步等数据库运维任务的生命周期钩子 |
| `@nocobase/app-server/database` | `databaseTaskCoordinatorToken` | `AppDatabaseTaskCoordinator` | 协调数据库迁移、初始化与种子任务的串行执行 |
| `@nocobase/app-server/sample-data` | `sampleDataToken` | `SampleDataService` | 注册并执行应用与插件的示例数据填充任务 |

### HTTP、OpenAPI、CLI 与 WebSocket

| 导入子路径 | Token | 服务接口类型 | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-server/router` | `routerToken` | `Hono` | 应用服务端根 HTTP 路由器，用于挂载接口与中间件 |
| `@nocobase/app-server/router` | `apiDocsToken` | `ApiDocsService` | 收集与生成应用 OpenAPI 文档元数据 |
| `@nocobase/app-server/router` | `cliToken` | `CliService` | 聚合与发布远程业务 CLI 命令清单（`/api/cli/manifest`） |
| `@nocobase/app-server/router` | `repositoryIdempotencyToken` | `RepositoryIdempotencyConfig` | 配置 Repository HTTP 写接口的幂等键与重放策略 |
| `@nocobase/app-server/application` | `webSocketRegistryToken` | `AppWebSocketRegistry` | 注册服务端 WebSocket 升级路由与连接处理器 |

### 运行时配置与集群同步

| 导入子路径 | Token | 服务接口类型 | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-server/config` | `configStoreRegistryToken` | `ConfigStoreRegistry` | 注册可用的运行时配置持久化存储实现 |
| `@nocobase/app-server/config` | `configStoreToken` | `ConfigStore` | 读写已生效的运行时配置存储 |
| `@nocobase/app-server/config` | `configNotifierRegistryToken` | `ConfigNotifierRegistry` | 注册跨实例配置变更广播通知实现 |
| `@nocobase/app-server/config` | `configNotifierToken` | `ConfigChangeNotifier` | 发布与订阅配置变更事件，保持多实例配置一致 |
| `@nocobase/app-server/config` | `restartOrchestratorToken` | `RestartOrchestrator` | 协调需要平滑重启或重载生效的配置变更 |
| `@nocobase/app-server/config` | `configNodeStatusReaderToken` | `ConfigNodeStatusReader` | 读取集群各运行节点的配置版本与同步状态 |

### 基础设施与通用能力

| 导入子路径 | Token | 服务接口类型 | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-server/caching` | `cachingToken` | `Caching` | 应用缓存、计数器与布隆过滤器服务 |
| `@nocobase/app-server/drive` | `driveManagerToken` | `NocoBaseDriveManager` | 管理本地、S3、OSS 等文件存储驱动实例 |
| `@nocobase/app-server/logging` | `loggingToken` | `Logging` | 获取按模块划分的结构化日志记录器 |
| `@nocobase/app-server/i18n` | `i18nToken` | `I18nRuntime` | 服务端多语言资源加载、语言解析与翻译函数 |
| `@nocobase/app-server/id-generator` | `idGeneratorToken` | `IdGeneratorService` | 生成全局唯一的分布式 Snowflake ID |
| `@nocobase/app-server/id-generator` | `idGeneratorImplementationToken` | `IdGeneratorImplementation` | 替换或提供底层 Snowflake Worker 分配与 ID 生成实现 |
| `@nocobase/app-server/secrets` | `secretsServiceToken` | `SecretsService` | 使用应用密钥环对敏感凭据执行 AES-256-GCM 加密与解密 |
| `@nocobase/app-server/session` | `sessionManagerToken` | `NocoBaseSessionManager` | 管理服务端会话存储与生命周期 |
| `@nocobase/app-server/mailers` | `mailSenderFactoryToken` | `MailSenderFactory` | 按配置创建 SMTP 或 Resend 邮件发送器 |
| `@nocobase/app-server/runtime-modules` | `runtimeModulesToken` | `RuntimeModuleCompiler` | 编译与加载运行时动态脚本或界面代码模块 |
| `@nocobase/audit` | `auditServiceToken` | `AuditService` | 记录结构化业务操作与请求审计事件 |

### 异步任务、队列、消息代理与实时通信

| 导入子路径 | Token | 服务接口类型 | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-server/queue` | `queueServiceToken` | `QueueService` | 创建和管理应用后台异步任务队列 |
| `@nocobase/app-server/message-broker` | `messageBrokerServiceToken` | `MessageBrokerService` | 发布和订阅中间件无关的逻辑消息通道 |
| `@nocobase/app-server/jobs` | `jobExecutorServiceToken` | `JobExecutorService` | 注册和调度普通后台任务与持久化周期任务 |
| `@nocobase/app-server/jobs` | `managedJobExecutorServiceToken` | `ManagedJobExecutorService` | 获取带统一生命周期与运行状态管理的任务执行器 |
| `@nocobase/app-server/realtime` | `realtimeServiceToken` | `RealtimeService` | 校验主题权限并向已订阅客户端推送实时事件 |
| `@nocobase/app-server/realtime` | `realtimePrincipalResolverToken` | `RealtimePrincipalResolver` | 解析实时连接对应的已认证主体身份 |
| `@nocobase/app-server/realtime` | `realtimeBrokerRegistryToken` | `RealtimeBrokerRegistry` | 注册跨实例实时事件分发代理（如 Redis Pub/Sub） |

## 客户端运行时 Token

以下 Token 均由 `@nocobase/app-client` 导出，适用于浏览器端组件与客户端服务。

| 导入子路径 | Token | 服务接口类型 | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-client` | `apiClientToken` | `ApiClient` | 客户端 HTTP、流式响应与远程 Repository 请求客户端 |
| `@nocobase/app-client` | `realtimeClientToken` | `RealtimeClient` | 浏览器端实时事件连接、重连与主题订阅客户端 |
| `@nocobase/app-client` | `toasterToken` | `Toaster` | 统一触发应用标准 shadcn 提示消息（组件中优先使用 `useToaster()`） |

## 社区版官方插件 Token

社区版官方插件既导出服务端业务服务与扩展点 Token，也在需要界面扩展时导出客户端 Token。

### 认证、授权、用户与密钥

| 导入子路径 | Token | 服务接口类型 | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-authentication/server` | `authenticationToken` | `Auth` | 认证实例与路由守卫中间件（`required()`、`optional()` 等） |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsServiceToken` | `AuthenticationSettingsService` | 读取和更新认证方式与账号安全设置 |
| `@nocobase/app-plugin-authentication/server` | `userAdministrationServiceToken` | `UserAdministrationService` | 创建、禁用、删除用户及吊销会话等管理操作 |
| `@nocobase/app-plugin-authentication/server` | `signInMethodsToken` | `SignInMethodRegistry` | 在认证设置页注册额外登录方式或隐藏内置提供方 |
| `@nocobase/app-plugin-authentication/server` | `authenticatorTypesToken` | `AuthenticatorTypeRegistry` | 注册自定义服务端认证器类型（如 LDAP、企业社交登录） |
| `@nocobase/app-plugin-authentication/server` | `authenticationAuthorizationToken` | `Authorization` | 供认证插件单向桥接核心授权能力的内部绑定点 |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsAccessToken` | `MiddlewareHandler` | 读取认证设置接口的前置权限校验中间件 |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsConfigureAccessToken` | `MiddlewareHandler` | 修改认证设置接口的前置权限校验中间件 |
| `@nocobase/app-plugin-authentication/client` | `authenticationClientToken` | `unknown` | 客户端 Better Auth 认证客户端实例 |
| `@nocobase/app-plugin-authentication/client` | `authenticationPermissionCheckToken` | `AuthenticationPermissionCheck` | 认证相关页面向授权模块查询当前用户权限的回调 |
| `@nocobase/app-plugin-authentication/client` | `clientAuthenticatorTypesToken` | `ClientAuthenticatorTypeRegistry` | 注册客户端登录按钮、表单与安全面板扩展 |
| `@nocobase/app-plugin-authorization/server` | `authorizationToken` | `AppAuthorization` | 服务端授权中间件、权限校验守卫与数据范围解析 |
| `@nocobase/app-plugin-authorization/client` | `authorizationClientToken` | `AuthorizationClient` | 客户端权限快照读取与访问控制判断 |
| `@nocobase/app-plugin-authorization/client` | `authorizationSettingsToken` | `AuthorizationSettings` | 权限设置页面配置（也可从 `/client/settings` 导入） |
| `@nocobase/app-plugin-users/server/tokens` | `userManagementServiceToken` | `UserManagementService` | 成员列表、详情、邀请、角色分配与状态管理服务 |
| `@nocobase/app-plugin-users/server/tokens` | `userRoleScopeRegistryToken` | `UserRoleScopeRegistry` | 注册角色可作用的用户数据范围规则 |
| `@nocobase/app-plugin-users/server/tokens` | `userAccountEventsToken` | `UserAccountEvents` | 订阅用户账号创建、更新、禁用等业务事件 |
| `@nocobase/app-plugin-users/server/tokens` | `userScopeServiceToken` | `UserScopeService` | 解析成员筛选范围与可见用户集合 |
| `@nocobase/app-plugin-users/server/tokens` | `userPreferencesServiceToken` | `UserPreferencesService` | 读写用户个人偏好设置 |
| `@nocobase/app-plugin-users/server/tokens` | `setPrimaryDepartmentToken` | `SetPrimaryDepartment` | 接入更新用户主部门的实现钩子 |
| `@nocobase/app-plugin-users/client` | `userScopeTypesToken` | `UserScopeTypeRegistry` | 注册客户端用户范围选择器扩展类型 |
| `@nocobase/app-plugin-api-keys/server` | `apiKeyScopesToken` | `ApiKeyScopes` | 注册与解析 API Key 可授予的权限作用域与对象来源 |
| `@nocobase/app-plugin-api-keys/server` | `memberApiKeysToken` | `MemberKeys` | 管理成员个人 API Key 生命周期 |
| `@nocobase/app-plugin-api-keys/server` | `scopedApiKeysToken` | `ScopedApiKeys` | 校验并管理带作用域约束的 API Key |
| `@nocobase/app-plugin-api-keys/server` | `systemApiKeysToken` | `SystemApiKeys` | 管理不绑定具体自然人的系统级 API Key |
| `@nocobase/app-plugin-api-keys/server` | `idleApiKeysToken` | `IdleKeys` | 巡检与提醒长期未使用的闲置 API Key |
| `@nocobase/app-plugin-auth-ldap/server/tokens` | `authLdapServiceToken` | `AuthLdapService` | LDAP 与 Active Directory 目录认证与同步服务 |
| `@nocobase/app-plugin-auth-ldap/server/tokens` | `ldapDirectoryFactoryToken` | `LdapDirectoryFactory` | 创建或替换 LDAP 目录连接客户端工厂 |
| `@nocobase/app-plugin-verification/server/tokens` | `verificationServiceToken` | `VerificationService` | 签发、核验一次性验证码与二次身份核验凭据 |

### 部门、文件与基础服务

| 导入子路径 | Token | 服务接口类型 | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-department/server/tokens` | `departmentQueryServiceToken` | `DepartmentQueryService` | 查询部门成员、负责人、用户所属部门与汇报上级 |
| `@nocobase/app-plugin-department/server/tokens` | `departmentScopeServiceToken` | `DepartmentScopeService` | 解析“本部门”及“本部门及下级”数据范围过滤条件 |
| `@nocobase/app-plugin-department/server/tokens` | `departmentExtensionsToken` | `DepartmentExtensions` | 注册汇报关系边来源、成员编辑扩展、删除钩子与变更监听 |
| `@nocobase/app-plugin-department/server/tokens` | `departmentSourcesToken` | `DepartmentSourcesRegistry` | 注册受限部门选择器的可选部门范围来源 |
| `@nocobase/app-plugin-department/client` | `departmentClientExtensionsToken` | `DepartmentClientExtensions` | 向部门成员列表与成员编辑抽屉注入客户端扩展区块与操作 |
| `@nocobase/app-plugin-file/server` | `serverFileRepositoryManagerToken` | `ServerFileRepositoryManager` | 管理服务端文件 Repository 注册、上传与内容读取 |
| `@nocobase/app-plugin-file/client` | `clientFileRepositoryManagerToken` | `ClientFileRepositoryManager` | 管理客户端文件上传与文件 Repository 访问 |
| `@nocobase/app-plugin-file/client` | `fileUploadLimitsToken` | `FileUploadLimits` | 读取客户端各存储驱动生效的上传大小限制 |
| `@nocobase/app-plugin-concurrency/server` | `concurrencyServiceToken` | `ConcurrencyService` | 提供业务级互斥锁与并发限制执行能力 |
| `@nocobase/app-plugin-message-broker/server` | `messageBrokerOutboxRelayToken` | `OutboxRelay` | 控制事务发件箱（Outbox）事件中继轮询与投递 |
| `@nocobase/app-plugin-scheduler/server` | `schedulerReadinessToken` | `SchedulerReadiness` | 读取定时任务调度后端的集群就绪状态 |
| `@nocobase/app-plugin-scheduler/server/tokens` | `schedulerServiceToken` | `SchedulerService` | 旧版定时任务扩展入口（已废弃，新代码请使用 `@nocobase/app-server/jobs` 的 `jobExecutorServiceToken`） |
| `@nocobase/app-plugin-table-views/server/tokens` | `tableViewSourcesToken` | `TableViewSourceRegistry` | 注册支持个人列表视图配置的数据表来源 |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoModeServiceToken` | `DemoModeService` | 查询演示模式状态、访客身份与重置生命周期 |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoConfigurationToken` | `DemoConfigurationService` | 读取和更新演示环境写保护与定时重置配置 |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoDataToken` | `DemoDataService` | 注册、加载与重置应用自有的演示数据集 |

### 通知与邮件

| 导入子路径 | Token | 服务接口类型 | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-notification/server` | `notificationServiceToken` | `NotificationService` | 发送业务通知并查询通知投递状态 |
| `@nocobase/app-plugin-notification/server` | `notificationExtensionRegistryToken` | `NotificationExtensionRegistry` | 注册自定义通知类型、投递渠道与渲染扩展 |
| `@nocobase/app-plugin-notification/server` | `notificationTemplateRegistryToken` | `NotificationTemplateRegistry` | 注册与解析多渠道通知正文模板 |
| `@nocobase/app-plugin-notification/server` | `notificationUserLocalesToken` | `NotificationUserLocales` | 查询接收人的首选语言以生成本地化通知内容 |
| `@nocobase/app-plugin-notification/client` | `notificationChannelTypesToken` | `NotificationChannelTypeRegistry` | 注册通知设置页中的渠道配置表单类型 |
| `@nocobase/app-plugin-notification/client` | `notificationPreferenceSectionsToken` | `NotificationPreferenceSectionRegistry` | 在个人通知偏好页注册自定义分组区块 |
| `@nocobase/app-plugin-notification-in-app/server` | `inAppNotificationStoreToken` | `InAppStore` | 读写站内消息记录与未读状态 |
| `@nocobase/app-plugin-notification-in-app/client` | `inboxRenderersToken` | `InboxRenderers` | 为特定通知类型注册站内消息中心自定义渲染器 |
| `@nocobase/app-plugin-notification-in-app/client` | `inboxSourcesToken` | `InboxSources` | 向站内消息中心接入额外消息来源 |
| `@nocobase/app-plugin-notification-providers/server` | `smsProviderRegistryToken` | `SmsProviderRegistry` | 注册短信发送服务商实现（也可从 `/sms` 导入） |
| `@nocobase/app-plugin-notification-providers/server` | `userPhoneDirectoryToken` | `UserPhoneDirectory` | 按用户 ID 解析用于短信通知的手机号目录 |
| `@nocobase/app-plugin-notification-web-push/server/tokens` | `webPushServiceToken` | `WebPushService` | 管理 Web Push 浏览器订阅并发送推送消息 |
| `@nocobase/app-plugin-mail/server` | `mailServiceToken` | `MailService` | 发送邮件、查询邮箱会话与触发邮箱同步 |
| `@nocobase/app-plugin-mail/server` | `mailProviderRegistryToken` | `MailProviderRegistry` | 注册自定义邮件同步与发信服务商适配器 |
| `@nocobase/app-plugin-mail/server` | `mailCredentialVaultToken` | `MailCredentialVault` | 加密存储与读取邮箱账号 OAuth 或密码凭据 |
| `@nocobase/app-plugin-mail/client` | `mailClientToken` | `MailClient` | 邮箱客户端数据访问与状态协调服务 |
| `@nocobase/app-plugin-mail/client` | `mailExtensionsToken` | `MailExtensions` | 注册邮箱界面自定义操作与关联面板扩展 |

### Agent、审批与知识库

| 导入子路径 | Token | 服务接口类型 | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-agents/server/tokens` | `agentsToken` | `Agents` | 聚合 Agent、模型网关、会话、运行任务、Runner 与分发服务 |
| `@nocobase/app-plugin-agents/server/tokens` | `agentsAccessToken` | `AgentsAccess` | 解析调用方在 Agent 业务动作上的权限范围 |
| `@nocobase/app-plugin-agents/server/tokens` | `skillPolicyToken` | `SkillPolicy` | 限制通过管理接口编辑、删除或挂载受保护的 Skill |
| `@nocobase/app-plugin-agents/server/tokens` | `usagePolicyToken` | `UsagePolicy` | 控制用量报表接口中可见的 Agent 运行记录范围 |
| `@nocobase/app-plugin-agents/server/tokens` | `mcpServiceToken` | `McpService` | 管理 MCP 目录、工具调用与连接配置 |
| `@nocobase/app-plugin-agents/server/tokens` | `cliAccessServiceToken` | `CliAccessService` | 管理远程品牌 CLI 目录、下载产物与访问配置 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalDefinitionsServiceToken` | `ApprovalDefinitionsService` | 管理审批流程定义版本、发布激活与版本查找 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalEngineToken` | `ApprovalEngine` | 驱动审批单据与审批任务流转的核心引擎 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalViewsToken` | `ApprovalViews` | 审批中心读模型：列表、计数、单据详情、时间线与预期路径 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalDocumentsToken` | `ApprovalDocuments` | 发起、保存、提交与撤回审批单据的写服务 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalActionsToken` | `ApprovalActions` | 执行同意、驳回、转交、加签等审批动作 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalManagementToken` | `ApprovalManagement` | 管理审批版本、环境成员、全局设置与发起人范围 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalPackagesToken` | `ApprovalPackages` | 审批包启动导入与仓库交付跟踪 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalFunctionsToken` | `ApprovalFunctions` | 注册与调用审批自定义代码函数（也可从 `/server` 导入） |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalExtensionsToken` | `ApprovalExtensionRegistry` | 注册审批节点、审批人解析与扩展处理器 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalAccessRegistryToken` | `ApprovalAccessRegistry` | 注册审批自定义访问控制判定器 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalNoticeExtensionsToken` | `ApprovalNoticeExtensions` | 注册审批流转相关的自定义通知事件 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLifecycleRuntimeToken` | `ApprovalLifecycles` | 审批单据绑定的底层记录生命周期运行时 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalsConfigToken` | `ApprovalsConfig` | 读取启动时校验生效的审批模块配置 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLocalSyncToken` | `boolean` | 标识当前进程是否以本地同步模式加载审批运行时能力 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLockRunnerToken` | `LockRunner` | 由并发插件支撑的审批分布式锁执行器 |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeToken` | `Knowledge` | 管理知识库空间、版本化 Markdown 文档、提案审阅与快照导出 |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeIndexingToken` | `KnowledgeIndexing` | 管理文档分块、向量索引任务与检索查询 |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeIndexingExtensionsToken` | `KnowledgeIndexingRegistry` | 注册自定义知识库索引提供方与嵌入后端 |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeAccessToken` | `KnowledgeAccessResolver` | 解析调用方对知识库空间与文档的读写权限 |
| `@nocobase/app-plugin-knowledge/client/indexing` | `knowledgeIndexingFormsToken` | `IndexingFormRegistry` | 注册客户端知识库索引提供方配置表单 |

## 商业版官方插件 Token（专业版与企业版）

商业版官方插件在专业版或企业版授权下提供以下公开服务 Token。

| 导入子路径 | 版本 | Token | 服务接口类型 | 用途 |
| --- | --- | --- | --- | --- |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalProCapabilitiesToken` | `ApprovalProCapabilities` | 声明审批商业版能力与前端构建就绪状态（也可从 `/server` 导入） |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalDesignerToken` | `ApprovalDesignerService` | 审批在线可视化设计器草稿与发布服务 |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalDelegationsToken` | `ApprovalDelegations` | 管理个人审批委托规则与代理关系 |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalCommandsToken` | `ProDocumentCommands` | 执行商业版审批单据扩展指令（如交接、投票等） |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalPrintsToken` | `ApprovalPrints` | 审批单据打印模板与导出服务 |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalTestRunsToken` | `PackageTestRuns` | 运行与查询审批包自动化测试记录 |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalUiCodeToken` | `ApprovalUiCode` | 编译与管理审批自定义步骤 UI 代码 |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalHookOutboxToken` | `HookOutbox` | 管理审批外部连接与 Webhook 发件箱投递 |
| `@nocobase/app-plugin-audit/server/tokens` | `enterprise` | `auditStoreToken` | `AuditStore` | 审计日志数据库存储、分页检索与保留期清理 |
| `@nocobase/app-plugin-audit/server/tokens` | `enterprise` | `auditExportsToken` | `AuditExports` | 审计日志异步 CSV 与 Excel 导出任务及文件下载 |
| `@nocobase/app-plugin-cluster-readiness/server` | `enterprise` | `distributedStatusToken` | `DistributedStatusRegistry` | 向集群就绪检查注册各子系统的多实例运行状态探测器 |
| `@nocobase/app-plugin-cluster-readiness/client` | `enterprise` | `distributedStatusSlotsToken` | `DistributedStatusSlots` | 向集群就绪页面注册自定义诊断卡片插槽 |
| `@nocobase/app-plugin-department-pro/server/route-kit` | `enterprise` | `directSuperiorsToken` | `DirectSuperiors` | 管理直属上级汇报关系与环路核对（仅经 `route-kit` 导出供接管路由使用） |
| `@nocobase/app-plugin-department-pro/server/route-kit` | `enterprise` | `changeLogExportsToken` | `ChangeLogExports` | 管理部门变更日志导出任务（仅经 `route-kit` 导出供接管路由使用） |
| `@nocobase/app-plugin-deployment/server/tokens` | `enterprise` | `deploymentServiceToken` | `DeploymentService` | 管理应用版本包、运行节点、实例生命周期与部署流水线 |
| `@nocobase/app-plugin-deployment/server/tokens` | `enterprise` | `deploymentOptionsToken` | `DeploymentOptions` | 读取部署插件生效的运行时选项 |
| `@nocobase/app-plugin-deployment/server` | `enterprise` | `daemonConnectionsToken` | `DaemonConnections` | 管理与各远程 App Daemon 节点之间的实时控制连接 |
| `@nocobase/app-plugin-deployment/server/hosting` | `enterprise` | `mainDeploymentNodesToken` | `MainDeploymentNodes` | 主应用托管模式下读取可用部署节点列表 |
| `@nocobase/app-plugin-deployment/server/hosting` | `enterprise` | `mainDeploymentHostToken` | `LocalDeploymentHost \| null` | 获取当前主应用挂载的本地托管宿主实例 |
| `@nocobase/app-plugin-deployment/client/settings` | `enterprise` | `hostingPlatformToken` | `HostingPlatform` | 向托管实例详情页注入平台访问与集成概览组件 |
| `@nocobase/app-plugin-identity-provider/server/tokens` | `enterprise` | `identityProviderServiceToken` | `IdentityProviderService` | OpenID Connect 身份提供方核心服务（也可从 `/server` 导入） |
| `@nocobase/app-plugin-identity-provider/server/tokens` | `enterprise` | `identityApplicationAccessToken` | `IdentityApplicationAccess` | 校验成员对已接入 OIDC 客户端应用的访问权限 |
| `@nocobase/app-plugin-multi-app/server` | `enterprise` | `platformAccessServiceToken` | `PlatformAccessService` | 管理主工作台子应用目录与成员访问授权 |
| `@nocobase/app-plugin-multi-app/server` | `enterprise` | `platformAccessOptionsToken` | `PlatformAccessOptions` | 读取多应用平台接入选项 |
| `@nocobase/app-plugin-multi-portal/server/tokens` | `enterprise` | `portalCenterServiceToken` | `PortalCenterService` | 管理多门户清单、路由分发与门户切换目录 |
| `@nocobase/app-plugin-snowflake-worker/server/tokens` | `enterprise` | `snowflakeWorkerStoreToken` | `WorkerStore` | 读取与维护集群实例的 Snowflake Worker ID 租约存储 |

## 面向接管路由的 `route-kit` Token

部分官方插件还提供 `/server/route-kit`（或 `/server/route-kit/*`、`/server/picker-kit`）子路径，专门导出仅供接管后的路由源码复用的内部服务 Token（例如 `authentication` 的 `authenticatorAdministrationToken`、`notification` 的 `notificationRuntimeToken`、`scheduler` 的 `schedulerAdministrationToken`、`mail` 的 `mailAssemblyInfoToken`、`demo-mode` 的 `demoWriteGuardToken`、`deployment` 的 `daemonCredentialsToken` 以及 `department-pro` 的 `directSuperiorsToken` 与 `changeLogExportsToken`）。

这些子路径只面向通过 `pnpm nocobase plugin eject` 接管到应用源码中的路由文件，以便定制路由继续复用插件自身的权限校验与内部状态。常规应用代码与第三方插件开发请使用上文列出的 `/server`、`/server/tokens` 或 `/client` 公开入口。接管机制与兼容约束见[开放源码定制](../plugins/delivery/source-customization.md)。

## 相关文档

- 依赖注入容器状态机、Token 身份语义与测试替身注册：[依赖注入容器](../framework/dependency-injection.md)
- 在应用服务端与客户端注册和解析业务服务：[服务端 › 服务与容器](../app/server/services-and-container.md)、[客户端 › 服务与容器](../app/client/services-and-container.md)
- 在弹出插件路由中复用 `route-kit` 内部 Token 的兼容约束：[开放源码定制](../plugins/delivery/source-customization.md)
