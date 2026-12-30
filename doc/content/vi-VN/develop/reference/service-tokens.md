---
title: Service tokens
metaDescription: "Mục lục các ServiceToken được xuất công khai trên runtime server và client của NocoBase 3, các thư viện lõi và các plugin chính thức bản Community, Professional và Enterprise kèm subpath import chuẩn và giao diện dịch vụ tương ứng."
---

Trang này lập mục lục các biểu tượng `ServiceToken` được xuất công khai trên runtime server, runtime client, các thư viện lõi và các plugin chính thức bản Community, Professional và Enterprise của NocoBase 3. Xem [Dependency injection container](../framework/dependency-injection.md) để hiểu ngữ nghĩa container và vòng đời, và [Các gói lõi và plugin](packages-and-plugins.md) để biết phiên bản và chính sách cài đặt từng gói.

## Quy tắc resolve và import

- **Resolve phía server:** resolve dịch vụ bắt buộc bằng `app.container.resolve(token)` (ném lỗi nếu chưa được ràng buộc). Với các tích hợp tùy chọn, kiểm tra `app.container.has(token)` trước, hoặc dùng `app.container.resolveIfCreated(token)` để đọc thực thể đã tạo sẵn mà không kích hoạt khởi tạo mới.
- **Resolve phía client:** trong thành phần React, gọi `useService(token)` từ `@nocobase/app-client`. Bên trong các lớp `ServiceProvider` phía client và dịch vụ client thuần túy, resolve phụ thuộc qua `app.container.resolve(token)`.
- **Ưu tiên subpath chuyên biệt:** luôn import đúng token gốc do gói sở hữu xuất ra. Khi tồn tại cả điểm xuất gốc lẫn subpath tập trung (chẳng hạn `@nocobase/app-server/logging` hoặc `<plugin>/server/tokens`), hãy ưu tiên subpath tập trung để giữ phạm vi phụ thuộc gọn nhẹ.
- **Không bao giờ tự tạo lại token:** `createServiceToken()` đối khớp theo định danh đối tượng (object identity), không theo giá trị chuỗi. Tạo mới một token có cùng chuỗi ID sẽ không khớp với đăng ký trong container.
- **Khai báo gói sở hữu trong `peerDependencies`:** đặt các gói mà bạn import token vào `peerDependencies` (và đánh dấu tích hợp tùy chọn bằng `optional: true` trong `peerDependenciesMeta`) để tránh việc cài trùng bản sao gói làm tách rời định danh token lúc chạy.

```ts
import { loggingToken } from '@nocobase/app-server/logging';
import { databaseManagerToken } from '@nocobase/db';

const logger = app.container.resolve(loggingToken).getLogger('orders');
const db = app.container.resolve(databaseManagerToken);
```

## Token của runtime server và thư viện lõi

Nhiều token của `@nocobase/app-server` cũng được tái xuất từ gốc gói; hãy ưu tiên các subpath chuyên biệt liệt kê dưới đây.

### Cơ sở dữ liệu và dữ liệu mẫu

| Subpath import | Token | Giao diện dịch vụ | Mục đích |
| --- | --- | --- | --- |
| `@nocobase/db` | `databaseManagerToken` | `DatabaseManager` | Quản lý kết nối cơ sở dữ liệu, collection, Repository, migration và giao dịch |
| `@nocobase/app-server/database` | `databaseTaskHooksToken` | `DatabaseTaskHooks` | Đăng ký hook vòng đời xung quanh migration và tác vụ bảo trì cơ sở dữ liệu |
| `@nocobase/app-server/database` | `databaseTaskCoordinatorToken` | `AppDatabaseTaskCoordinator` | Điều phối thực thi tuần tự các tác vụ migration, thiết lập và seed |
| `@nocobase/app-server/sample-data` | `sampleDataToken` | `SampleDataService` | Đăng ký và chạy các trình nạp dữ liệu mẫu của ứng dụng và plugin |

### HTTP, OpenAPI, CLI và WebSocket

| Subpath import | Token | Giao diện dịch vụ | Mục đích |
| --- | --- | --- | --- |
| `@nocobase/app-server/router` | `routerToken` | `Hono` | HTTP router gốc của server để gắn endpoint và middleware |
| `@nocobase/app-server/router` | `apiDocsToken` | `ApiDocsService` | Thu thập và xuất bản siêu dữ liệu tài liệu OpenAPI |
| `@nocobase/app-server/router` | `cliToken` | `CliService` | Tổng hợp và xuất bản manifest CLI nghiệp vụ từ xa (`/api/cli/manifest`) |
| `@nocobase/app-server/router` | `repositoryIdempotencyToken` | `RepositoryIdempotencyConfig` | Cấu hình khóa lũy đẳng và xử lý phát lại cho các thao tác ghi HTTP của Repository |
| `@nocobase/app-server/application` | `webSocketRegistryToken` | `AppWebSocketRegistry` | Đăng ký route nâng cấp WebSocket và handler kết nối trên server |

### Cấu hình và đồng bộ cụm

| Subpath import | Token | Giao diện dịch vụ | Mục đích |
| --- | --- | --- | --- |
| `@nocobase/app-server/config` | `configStoreRegistryToken` | `ConfigStoreRegistry` | Đăng ký các backend kho lưu trữ cấu hình bền vững lúc chạy |
| `@nocobase/app-server/config` | `configStoreToken` | `ConfigStore` | Đọc và ghi kho lưu trữ cấu hình lúc chạy đang hoạt động |
| `@nocobase/app-server/config` | `configNotifierRegistryToken` | `ConfigNotifierRegistry` | Đăng ký bộ thông báo thay đổi cấu hình giữa các instance |
| `@nocobase/app-server/config` | `configNotifierToken` | `ConfigChangeNotifier` | Phát và nhận sự kiện thay đổi cấu hình giữa các instance |
| `@nocobase/app-server/config` | `restartOrchestratorToken` | `RestartOrchestrator` | Điều phối khởi động lại hoặc nạp lại khi cập nhật cấu hình yêu cầu |
| `@nocobase/app-server/config` | `configNodeStatusReaderToken` | `ConfigNodeStatusReader` | Đọc phiên bản cấu hình và trạng thái đồng bộ trên các nút cụm |

### Hạ tầng và tiện ích

| Subpath import | Token | Giao diện dịch vụ | Mục đích |
| --- | --- | --- | --- |
| `@nocobase/app-server/caching` | `cachingToken` | `Caching` | Dịch vụ bộ nhớ đệm, bộ đếm và bộ lọc Bloom của ứng dụng |
| `@nocobase/app-server/drive` | `driveManagerToken` | `NocoBaseDriveManager` | Quản lý ổ đĩa lưu trữ tệp cục bộ, S3, OSS và tùy chỉnh |
| `@nocobase/app-server/logging` | `loggingToken` | `Logging` | Lấy logger có cấu trúc theo phạm vi mô-đun |
| `@nocobase/app-server/i18n` | `i18nToken` | `I18nRuntime` | Nạp tài nguyên đa ngôn ngữ phía server, phân giải locale và hàm dịch |
| `@nocobase/app-server/id-generator` | `idGeneratorToken` | `IdGeneratorService` | Sinh ID phân tán Snowflake duy nhất toàn cục |
| `@nocobase/app-server/id-generator` | `idGeneratorImplementationToken` | `IdGeneratorImplementation` | Cung cấp hoặc thay thế cài đặt cấp phát Snowflake worker và bộ sinh ID tầng dưới |
| `@nocobase/app-server/secrets` | `secretsServiceToken` | `SecretsService` | Niêm phong và giải niêm phong bí mật lưu trữ bằng AES-256-GCM sử dụng vòng khóa ứng dụng |
| `@nocobase/app-server/session` | `sessionManagerToken` | `NocoBaseSessionManager` | Quản lý phiên phía server và kho phiên có thể thay thế |
| `@nocobase/app-server/mailers` | `mailSenderFactoryToken` | `MailSenderFactory` | Tạo trình gửi thư SMTP hoặc Resend theo cấu hình |
| `@nocobase/app-server/runtime-modules` | `runtimeModulesToken` | `RuntimeModuleCompiler` | Biên dịch và nạp động các mô-đun mã script và giao diện lúc chạy |
| `@nocobase/audit` | `auditServiceToken` | `AuditService` | Phát sự kiện kiểm toán yêu cầu và nghiệp vụ có cấu trúc |

### Tác vụ bất đồng bộ, hàng đợi, message broker và thời gian thực

| Subpath import | Token | Giao diện dịch vụ | Mục đích |
| --- | --- | --- | --- |
| `@nocobase/app-server/queue` | `queueServiceToken` | `QueueService` | Tạo và quản lý các hàng đợi bất đồng bộ của ứng dụng |
| `@nocobase/app-server/message-broker` | `messageBrokerServiceToken` | `MessageBrokerService` | Xuất bản và đăng ký các kênh thông điệp độc lập với middleware |
| `@nocobase/app-server/jobs` | `jobExecutorServiceToken` | `JobExecutorService` | Đăng ký và lập lịch tác vụ nền thông thường cùng tác vụ định kỳ |
| `@nocobase/app-server/jobs` | `managedJobExecutorServiceToken` | `ManagedJobExecutorService` | Lấy bộ thực thi tác vụ được quản lý có theo dõi vòng đời thống nhất |
| `@nocobase/app-server/realtime` | `realtimeServiceToken` | `RealtimeService` | Phân quyền các topic thời gian thực và đẩy sự kiện tới client đã đăng ký |
| `@nocobase/app-server/realtime` | `realtimePrincipalResolverToken` | `RealtimePrincipalResolver` | Phân giải chủ thể đã xác thực cho kết nối thời gian thực |
| `@nocobase/app-server/realtime` | `realtimeBrokerRegistryToken` | `RealtimeBrokerRegistry` | Đăng ký broker phát tán thời gian thực giữa các instance (như Redis Pub/Sub) |

## Token của runtime client

Toàn bộ token runtime phía client được xuất từ `@nocobase/app-client` cho các thành phần trình duyệt và dịch vụ client.

| Subpath import | Token | Giao diện dịch vụ | Mục đích |
| --- | --- | --- | --- |
| `@nocobase/app-client` | `apiClientToken` | `ApiClient` | Trình khách yêu cầu HTTP, streaming và Repository từ xa phía client |
| `@nocobase/app-client` | `realtimeClientToken` | `RealtimeClient` | Trình khách kết nối thời gian thực, tự kết nối lại và đăng ký topic trên trình duyệt |
| `@nocobase/app-client` | `toasterToken` | `Toaster` | Kích hoạt thông báo toast chuẩn của shadcn (ưu tiên dùng `useToaster()` trong component) |

## Token của các plugin Community chính thức

Các plugin Community xuất các token dịch vụ và điểm mở rộng phía server, cùng với các token phía client ở những nơi hỗ trợ mở rộng giao diện.

### Xác thực, phân quyền, người dùng và API keys

| Subpath import | Token | Giao diện dịch vụ | Mục đích |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-authentication/server` | `authenticationToken` | `Auth` | Runtime xác thực và middleware bảo vệ route (`required()`, `optional()`, v.v.) |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsServiceToken` | `AuthenticationSettingsService` | Đọc và cập nhật phương thức đăng nhập cùng cài đặt bảo mật tài khoản |
| `@nocobase/app-plugin-authentication/server` | `userAdministrationServiceToken` | `UserAdministrationService` | Tạo, vô hiệu hóa, xóa người dùng và thu hồi phiên |
| `@nocobase/app-plugin-authentication/server` | `signInMethodsToken` | `SignInMethodRegistry` | Đăng ký phương thức đăng nhập bổ sung hoặc ẩn nhà cung cấp có sẵn trong cài đặt Auth |
| `@nocobase/app-plugin-authentication/server` | `authenticatorTypesToken` | `AuthenticatorTypeRegistry` | Đăng ký loại bộ xác thực server tùy chỉnh (như LDAP hoặc đăng nhập qua nền tảng IM) |
| `@nocobase/app-plugin-authentication/server` | `authenticationAuthorizationToken` | `Authorization` | Cầu nối phân quyền lõi một chiều tùy chọn được Authentication sử dụng |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsAccessToken` | `MiddlewareHandler` | Middleware bảo vệ quyền đọc cài đặt xác thực |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsConfigureAccessToken` | `MiddlewareHandler` | Middleware bảo vệ quyền cập nhật cài đặt xác thực |
| `@nocobase/app-plugin-authentication/client` | `authenticationClientToken` | `unknown` | Thực thể trình khách Better Auth trên trình duyệt |
| `@nocobase/app-plugin-authentication/client` | `authenticationPermissionCheckToken` | `AuthenticationPermissionCheck` | Callback kiểm tra quyền phía client do Authorization nối dây cho các trang Auth |
| `@nocobase/app-plugin-authentication/client` | `clientAuthenticatorTypesToken` | `ClientAuthenticatorTypeRegistry` | Đăng ký nút đăng nhập, biểu mẫu và bảng điều khiển bảo mật trên trình duyệt |
| `@nocobase/app-plugin-authorization/server` | `authorizationToken` | `AppAuthorization` | Middleware phân quyền server, lớp bảo vệ quyền và phân giải phạm vi bản ghi |
| `@nocobase/app-plugin-authorization/client` | `authorizationClientToken` | `AuthorizationClient` | Nạp ảnh chụp quyền phía client và kiểm tra quyền truy cập |
| `@nocobase/app-plugin-authorization/client` | `authorizationSettingsToken` | `AuthorizationSettings` | Cấu hình trang cài đặt phân quyền (cũng xuất từ `/client/settings`) |
| `@nocobase/app-plugin-users/server/tokens` | `userManagementServiceToken` | `UserManagementService` | Danh sách người dùng, hồ sơ, lời mời, gán vai trò và quản lý trạng thái |
| `@nocobase/app-plugin-users/server/tokens` | `userRoleScopeRegistryToken` | `UserRoleScopeRegistry` | Đăng ký quy tắc phạm vi hiển thị người dùng theo vai trò |
| `@nocobase/app-plugin-users/server/tokens` | `userAccountEventsToken` | `UserAccountEvents` | Đăng ký lắng nghe sự kiện tạo, cập nhật và đổi trạng thái tài khoản người dùng |
| `@nocobase/app-plugin-users/server/tokens` | `userScopeServiceToken` | `UserScopeService` | Đánh giá bộ lọc phạm vi người dùng và tập thành viên nhìn thấy được |
| `@nocobase/app-plugin-users/server/tokens` | `userPreferencesServiceToken` | `UserPreferencesService` | Đọc và cập nhật tùy chọn riêng theo từng người dùng |
| `@nocobase/app-plugin-users/server/tokens` | `setPrimaryDepartmentToken` | `SetPrimaryDepartment` | Hook cập nhật phòng ban chính của thành viên |
| `@nocobase/app-plugin-users/client` | `userScopeTypesToken` | `UserScopeTypeRegistry` | Đăng ký loại bộ chọn phạm vi người dùng phía client |
| `@nocobase/app-plugin-api-keys/server` | `apiKeyScopesToken` | `ApiKeyScopes` | Đăng ký và phân giải phạm vi quyền cùng nguồn đối tượng cho API key |
| `@nocobase/app-plugin-api-keys/server` | `memberApiKeysToken` | `MemberKeys` | Quản lý API key cá nhân của thành viên |
| `@nocobase/app-plugin-api-keys/server` | `scopedApiKeysToken` | `ScopedApiKeys` | Xác thực và quản lý scoped API key |
| `@nocobase/app-plugin-api-keys/server` | `systemApiKeysToken` | `SystemApiKeys` | Quản lý API key hệ thống không gắn với người thật |
| `@nocobase/app-plugin-api-keys/server` | `idleApiKeysToken` | `IdleKeys` | Quét và thông báo các API key không hoạt động |
| `@nocobase/app-plugin-auth-ldap/server/tokens` | `authLdapServiceToken` | `AuthLdapService` | Xác thực LDAP và Active Directory cùng đồng bộ thư mục |
| `@nocobase/app-plugin-auth-ldap/server/tokens` | `ldapDirectoryFactoryToken` | `LdapDirectoryFactory` | Factory tạo hoặc thay thế trình khách thư mục LDAP |
| `@nocobase/app-plugin-verification/server/tokens` | `verificationServiceToken` | `VerificationService` | Phát hành và xác minh mã một lần cùng thông tin xác minh tăng cường |

### Phòng ban, tệp tin và các năng lực lõi

| Subpath import | Token | Giao diện dịch vụ | Mục đích |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-department/server/tokens` | `departmentQueryServiceToken` | `DepartmentQueryService` | Truy vấn thành viên phòng ban, trưởng phòng, phòng ban của người dùng và cấp trên báo cáo |
| `@nocobase/app-plugin-department/server/tokens` | `departmentScopeServiceToken` | `DepartmentScopeService` | Xây dựng bộ lọc phạm vi phòng ban `mine` và `mineAndBelow` |
| `@nocobase/app-plugin-department/server/tokens` | `departmentExtensionsToken` | `DepartmentExtensions` | Đăng ký nguồn quan hệ cấp trên, trình sửa thành viên, hook xóa và listener thay đổi |
| `@nocobase/app-plugin-department/server/tokens` | `departmentSourcesToken` | `DepartmentSourcesRegistry` | Đăng ký nguồn phòng ban có thể chọn cho bộ chọn giới hạn |
| `@nocobase/app-plugin-department/client` | `departmentClientExtensionsToken` | `DepartmentClientExtensions` | Thêm thao tác tùy chỉnh và mục chỉnh sửa vào trang thành viên phòng ban |
| `@nocobase/app-plugin-file/server` | `serverFileRepositoryManagerToken` | `ServerFileRepositoryManager` | Đăng ký file repository phía server, xử lý tải lên và đọc nội dung |
| `@nocobase/app-plugin-file/client` | `clientFileRepositoryManagerToken` | `ClientFileRepositoryManager` | Quản lý tải tệp lên phía client và tra cứu file repository |
| `@nocobase/app-plugin-file/client` | `fileUploadLimitsToken` | `FileUploadLimits` | Đọc giới hạn dung lượng tải lên đang áp dụng phía client theo từng ổ đĩa |
| `@nocobase/app-plugin-concurrency/server` | `concurrencyServiceToken` | `ConcurrencyService` | Chạy vùng găng được bảo vệ với mutex nghiệp vụ và giới hạn đồng thời |
| `@nocobase/app-plugin-message-broker/server` | `messageBrokerOutboxRelayToken` | `OutboxRelay` | Điều khiển polling outbox theo giao dịch và phân phối sự kiện |
| `@nocobase/app-plugin-scheduler/server` | `schedulerReadinessToken` | `SchedulerReadiness` | Kiểm tra trạng thái sẵn sàng cụm của backend bộ lập lịch |
| `@nocobase/app-plugin-scheduler/server/tokens` | `schedulerServiceToken` | `SchedulerService` | Điểm mở rộng bộ lập lịch cũ (đã lỗi thời; hãy dùng `jobExecutorServiceToken` từ `@nocobase/app-server/jobs`) |
| `@nocobase/app-plugin-table-views/server/tokens` | `tableViewSourcesToken` | `TableViewSourceRegistry` | Đăng ký nguồn bảng hỗ trợ chế độ xem bảng cá nhân và mặc định |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoModeServiceToken` | `DemoModeService` | Kiểm tra trạng thái chế độ demo, tài khoản khách tham quan và vòng đời đặt lại |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoConfigurationToken` | `DemoConfigurationService` | Đọc và cập nhật cấu hình bảo vệ ghi demo và lịch đặt lại |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoDataToken` | `DemoDataService` | Đăng ký, nạp dữ liệu mẫu và đặt lại tập dữ liệu demo thuộc ứng dụng |

### Thông báo và thư tín

| Subpath import | Token | Giao diện dịch vụ | Mục đích |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-notification/server` | `notificationServiceToken` | `NotificationService` | Điều phối gửi thông báo nghiệp vụ và truy vấn trạng thái phân phối |
| `@nocobase/app-plugin-notification/server` | `notificationExtensionRegistryToken` | `NotificationExtensionRegistry` | Đăng ký loại thông báo, kênh và bộ kết xuất tùy chỉnh |
| `@nocobase/app-plugin-notification/server` | `notificationTemplateRegistryToken` | `NotificationTemplateRegistry` | Đăng ký và kết xuất mẫu thông báo đa kênh |
| `@nocobase/app-plugin-notification/server` | `notificationUserLocalesToken` | `NotificationUserLocales` | Phân giải ngôn ngữ ưu tiên của người nhận để gửi bản dịch phù hợp |
| `@nocobase/app-plugin-notification/client` | `notificationChannelTypesToken` | `NotificationChannelTypeRegistry` | Đăng ký biểu mẫu cấu hình kênh trong cài đặt Thông báo |
| `@nocobase/app-plugin-notification/client` | `notificationPreferenceSectionsToken` | `NotificationPreferenceSectionRegistry` | Đăng ký mục tùy chỉnh trên trang tùy chọn thông báo của người dùng |
| `@nocobase/app-plugin-notification-in-app/server` | `inAppNotificationStoreToken` | `InAppStore` | Lưu trữ và truy vấn tin nhắn hộp thư trong ứng dụng cùng trạng thái đã đọc |
| `@nocobase/app-plugin-notification-in-app/client` | `inboxRenderersToken` | `InboxRenderers` | Đăng ký bộ kết xuất mục hộp thư tùy chỉnh cho từng loại thông báo cụ thể |
| `@nocobase/app-plugin-notification-in-app/client` | `inboxSourcesToken` | `InboxSources` | Cắm thêm nguồn thông điệp bổ sung vào hộp thư trong ứng dụng |
| `@nocobase/app-plugin-notification-providers/server` | `smsProviderRegistryToken` | `SmsProviderRegistry` | Đăng ký adapter nhà cung cấp SMS (cũng xuất từ `/sms`) |
| `@nocobase/app-plugin-notification-providers/server` | `userPhoneDirectoryToken` | `UserPhoneDirectory` | Phân giải số điện thoại người dùng để gửi thông báo SMS |
| `@nocobase/app-plugin-notification-web-push/server/tokens` | `webPushServiceToken` | `WebPushService` | Quản lý đăng ký Web Push và gửi thông báo đẩy |
| `@nocobase/app-plugin-mail/server` | `mailServiceToken` | `MailService` | Gửi thư, truy vấn hộp thư và kích hoạt đồng bộ hộp thư |
| `@nocobase/app-plugin-mail/server` | `mailProviderRegistryToken` | `MailProviderRegistry` | Đăng ký adapter nhà cung cấp đồng bộ và gửi thư tùy chỉnh |
| `@nocobase/app-plugin-mail/server` | `mailCredentialVaultToken` | `MailCredentialVault` | Lưu và đọc thông tin xác thực OAuth cùng mật khẩu hộp thư đã mã hóa |
| `@nocobase/app-plugin-mail/client` | `mailClientToken` | `MailClient` | Truy cập dữ liệu hộp thư và điều phối trạng thái phía client |
| `@nocobase/app-plugin-mail/client` | `mailExtensionsToken` | `MailExtensions` | Đăng ký thao tác tùy chỉnh và bảng liên kết trong giao diện thư tín |

### Agent, phê duyệt và kho tri thức

| Subpath import | Token | Giao diện dịch vụ | Mục đích |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-agents/server/tokens` | `agentsToken` | `Agents` | Runtime tổng hợp của Agent: agent, cổng model, hội thoại, lượt chạy, runner và phân phối |
| `@nocobase/app-plugin-agents/server/tokens` | `agentsAccessToken` | `AgentsAccess` | Phân giải phạm vi thao tác nghiệp vụ của người gọi cho Agent |
| `@nocobase/app-plugin-agents/server/tokens` | `skillPolicyToken` | `SkillPolicy` | Bảo vệ các skill được khóa khỏi thao tác sửa, xóa hoặc đính kèm qua API quản trị |
| `@nocobase/app-plugin-agents/server/tokens` | `usagePolicyToken` | `UsagePolicy` | Kiểm soát những lượt chạy agent nào hiển thị trong báo cáo mức sử dụng |
| `@nocobase/app-plugin-agents/server/tokens` | `mcpServiceToken` | `McpService` | Quản lý danh mục MCP, gọi công cụ và cài đặt |
| `@nocobase/app-plugin-agents/server/tokens` | `cliAccessServiceToken` | `CliAccessService` | Quản lý danh mục CLI từ xa mang thương hiệu riêng, gói cài đặt và cấu hình truy cập |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalDefinitionsServiceToken` | `ApprovalDefinitionsService` | Quản lý phiên bản định nghĩa phê duyệt, kích hoạt và tra cứu phiên bản |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalEngineToken` | `ApprovalEngine` | Engine lõi điều khiển chứng từ phê duyệt và thực thi tác vụ |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalViewsToken` | `ApprovalViews` | Mô hình đọc trung tâm phê duyệt: danh sách, số đếm, chi tiết, dòng thời gian và lộ trình dự kiến |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalDocumentsToken` | `ApprovalDocuments` | Dịch vụ ghi để tạo, lưu, trình duyệt và thu hồi chứng từ |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalActionsToken` | `ApprovalActions` | Thực thi thao tác trên tác vụ phê duyệt như duyệt, từ chối, chuyển tiếp và thêm người duyệt |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalManagementToken` | `ApprovalManagement` | Quản lý phiên bản, nhân sự môi trường, cài đặt và người khởi tạo |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalPackagesToken` | `ApprovalPackages` | Nhập gói khi khởi động và theo dõi bàn giao từ kho mã nguồn |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalFunctionsToken` | `ApprovalFunctions` | Đăng ký và gọi các hàm mã phê duyệt tùy chỉnh (cũng xuất từ `/server`) |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalExtensionsToken` | `ApprovalExtensionRegistry` | Đăng ký phần mở rộng bước phê duyệt, người xử lý và runtime |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalAccessRegistryToken` | `ApprovalAccessRegistry` | Đăng ký bộ đánh giá quyền truy cập phê duyệt tùy chỉnh |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalNoticeExtensionsToken` | `ApprovalNoticeExtensions` | Đăng ký sự kiện thông báo phê duyệt tùy chỉnh |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLifecycleRuntimeToken` | `ApprovalLifecycles` | Runtime vòng đời bản ghi nền tảng đứng sau chứng từ phê duyệt |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalsConfigToken` | `ApprovalsConfig` | Cấu hình plugin phê duyệt đã phân giải và kiểm tra khi boot |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLocalSyncToken` | `boolean` | Cờ chỉ báo chế độ đồng bộ cục bộ không nhập thư mục làm việc của server |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLockRunnerToken` | `LockRunner` | Trình chạy khóa phân tán dùng chung dựa trên plugin concurrency |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeToken` | `Knowledge` | Quản lý không gian tri thức, tài liệu Markdown có phiên bản, đề xuất và ảnh chụp |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeIndexingToken` | `KnowledgeIndexing` | Quản lý phân đoạn tài liệu, tác vụ lập chỉ mục vector và tìm kiếm ngữ nghĩa |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeIndexingExtensionsToken` | `KnowledgeIndexingRegistry` | Đăng ký nhà cung cấp lập chỉ mục tri thức và backend embedding tùy chỉnh |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeAccessToken` | `KnowledgeAccessResolver` | Phân giải quyền đọc và ghi của người gọi đối với không gian và tài liệu |
| `@nocobase/app-plugin-knowledge/client/indexing` | `knowledgeIndexingFormsToken` | `IndexingFormRegistry` | Đăng ký biểu mẫu cấu hình phía client cho nhà cung cấp lập chỉ mục tri thức |

## Token của các plugin thương mại (Professional và Enterprise)

Các token công khai sau được xuất từ các plugin thương mại theo giấy phép Professional hoặc Enterprise.

| Subpath import | Phiên bản | Token | Giao diện dịch vụ | Mục đích |
| --- | --- | --- | --- | --- |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalProCapabilitiesToken` | `ApprovalProCapabilities` | Báo cáo năng lực phê duyệt thương mại và trạng thái sẵn sàng build frontend (cũng xuất từ `/server`) |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalDesignerToken` | `ApprovalDesignerService` | Quản lý bản nháp và xuất bản trên trình thiết kế trực quan trực tuyến |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalDelegationsToken` | `ApprovalDelegations` | Quản lý quy tắc ủy quyền phê duyệt cá nhân |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalCommandsToken` | `ProDocumentCommands` | Thực thi lệnh chứng từ phê duyệt thương mại (bàn giao, bỏ phiếu, v.v.) |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalPrintsToken` | `ApprovalPrints` | Quản lý mẫu in chứng từ phê duyệt và xuất tệp |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalTestRunsToken` | `PackageTestRuns` | Thực thi và kiểm tra các lượt chạy thử gói phê duyệt |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalUiCodeToken` | `ApprovalUiCode` | Biên dịch và quản lý mã giao diện bước phê duyệt tùy chỉnh |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalHookOutboxToken` | `HookOutbox` | Gửi kết nối phê duyệt ra bên ngoài và outbound webhook |
| `@nocobase/app-plugin-audit/server/tokens` | `enterprise` | `auditStoreToken` | `AuditStore` | Lưu trữ, truy vấn và dọn nhật ký kiểm toán trên cơ sở dữ liệu |
| `@nocobase/app-plugin-audit/server/tokens` | `enterprise` | `auditExportsToken` | `AuditExports` | Tạo và truyền luồng các tệp xuất CSV và Excel của nhật ký kiểm toán bất đồng bộ |
| `@nocobase/app-plugin-cluster-readiness/server` | `enterprise` | `distributedStatusToken` | `DistributedStatusRegistry` | Đăng ký đầu dò trạng thái sẵn sàng đa instance cho các phân hệ |
| `@nocobase/app-plugin-cluster-readiness/client` | `enterprise` | `distributedStatusSlotsToken` | `DistributedStatusSlots` | Đăng ký ô giao diện chẩn đoán tùy chỉnh trên trang Cluster Readiness |
| `@nocobase/app-plugin-department-pro/server/route-kit` | `enterprise` | `directSuperiorsToken` | `DirectSuperiors` | Quản lý cạnh cấp trên trực tiếp và đối soát vòng lặp (xuất qua `route-kit` cho route đã eject) |
| `@nocobase/app-plugin-department-pro/server/route-kit` | `enterprise` | `changeLogExportsToken` | `ChangeLogExports` | Quản lý tác vụ xuất nhật ký thay đổi phòng ban (xuất qua `route-kit` cho route đã eject) |
| `@nocobase/app-plugin-deployment/server/tokens` | `enterprise` | `deploymentServiceToken` | `DeploymentService` | Quản lý gói ứng dụng, nút runtime, instance và đường ống triển khai |
| `@nocobase/app-plugin-deployment/server/tokens` | `enterprise` | `deploymentOptionsToken` | `DeploymentOptions` | Đọc tùy chọn runtime đã phân giải của plugin triển khai |
| `@nocobase/app-plugin-deployment/server` | `enterprise` | `daemonConnectionsToken` | `DaemonConnections` | Quản lý kết nối điều khiển trực tiếp tới các nút App Daemon từ xa |
| `@nocobase/app-plugin-deployment/server/hosting` | `enterprise` | `mainDeploymentNodesToken` | `MainDeploymentNodes` | Liệt kê các nút triển khai khả dụng trong chế độ lưu trữ trên ứng dụng chính |
| `@nocobase/app-plugin-deployment/server/hosting` | `enterprise` | `mainDeploymentHostToken` | `LocalDeploymentHost \| null` | Truy cập host triển khai cục bộ gắn với ứng dụng chính |
| `@nocobase/app-plugin-deployment/client/settings` | `enterprise` | `hostingPlatformToken` | `HostingPlatform` | Tiêm thành phần truy cập nền tảng và tích hợp vào các trang instance được quản lý |
| `@nocobase/app-plugin-identity-provider/server/tokens` | `enterprise` | `identityProviderServiceToken` | `IdentityProviderService` | Dịch vụ lõi nhà cung cấp danh tính OpenID Connect (cũng xuất từ `/server`) |
| `@nocobase/app-plugin-identity-provider/server/tokens` | `enterprise` | `identityApplicationAccessToken` | `IdentityApplicationAccess` | Đánh giá quyền truy cập của thành viên vào các ứng dụng khách OIDC kết nối |
| `@nocobase/app-plugin-multi-app/server` | `enterprise` | `platformAccessServiceToken` | `PlatformAccessService` | Quản lý danh mục ứng dụng con và quyền truy cập của thành viên |
| `@nocobase/app-plugin-multi-app/server` | `enterprise` | `platformAccessOptionsToken` | `PlatformAccessOptions` | Đọc cấu hình truy cập nền tảng Multi-app |
| `@nocobase/app-plugin-multi-portal/server/tokens` | `enterprise` | `portalCenterServiceToken` | `PortalCenterService` | Quản lý manifest portal, điều phối định tuyến và danh bạ portal |
| `@nocobase/app-plugin-snowflake-worker/server/tokens` | `enterprise` | `snowflakeWorkerStoreToken` | `WorkerStore` | Đọc và duy trì các lease Snowflake worker ID trong cụm |

## Token `route-kit` cho các route đã eject

Nhiều plugin chính thức cũng mở các subpath `/server/route-kit` (hoặc `/server/route-kit/*`, `/server/picker-kit`) xuất các token nội bộ giới hạn trong phạm vi route (ví dụ `authenticatorAdministrationToken` trong `authentication`, `notificationRuntimeToken` trong `notification`, `schedulerAdministrationToken` trong `scheduler`, `mailAssemblyInfoToken` trong `mail`, `demoWriteGuardToken` trong `demo-mode`, `daemonCredentialsToken` trong `deployment`, và `directSuperiorsToken` cùng `changeLogExportsToken` trong `department-pro`).

Những subpath này dành riêng cho các route đã được eject vào ứng dụng qua `pnpm nocobase plugin eject` để các tệp route tùy biến tiếp tục chia sẻ lớp bảo vệ và dịch vụ nội bộ của plugin. Mã nguồn ứng dụng và plugin thông thường nên phụ thuộc vào `/server`, `/server/tokens` hoặc `/client`. Xem [Tùy biến mã nguồn](../plugins/delivery/source-customization.md) để biết ranh giới eject và quy tắc tương thích.

## Tài liệu liên quan

- Máy trạng thái container, quy tắc định danh token và đăng ký bản thay thế kiểm thử: [Container Dependency Injection](../framework/dependency-injection.md)
- Đăng ký và phân giải dịch vụ ứng dụng ở phía server và client: [Máy chủ › Dịch vụ và container](../app/server/services-and-container.md), [Client › Dịch vụ và container](../app/client/services-and-container.md)
- Quy tắc tái sử dụng token `route-kit` trong các route plugin đã tách mã nguồn: [Tùy biến mã nguồn](../plugins/delivery/source-customization.md)
