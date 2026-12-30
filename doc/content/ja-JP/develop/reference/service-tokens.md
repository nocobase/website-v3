---
title: サービストークン一覧
metaDescription: NocoBase 3 のサーバーおよびクライアントランタイム、コアライブラリ、Community、Professional、Enterprise 公式プラグインが公開する ServiceToken、インポートサブパス、サービスインターフェースと解決ルールの一覧です。
---

このページでは、NocoBase 3 のサーバーランタイム、クライアントランタイム、コアライブラリ、および Community、Professional、Enterprise の公式プラグインが公開エクスポートしている `ServiceToken` を一覧しています。コンテナとライフサイクルの仕組みは [依存性注入コンテナ](../framework/dependency-injection.md)、各パッケージのエディションと導入ポリシーは [コアパッケージとプラグイン一覧](packages-and-plugins.md) を参照してください。

## 解決ルールとインポート規約

- **サーバー側の解決**：必須のサービスは `app.container.resolve(token)` で解決します（未登録の場合は例外を送出）。任意の連携先は先に `app.container.has(token)` で確認するか、生成済みのインスタンスだけを取得する `app.container.resolveIfCreated(token)` を使用します。
- **クライアント側の解決**：React コンポーネント内では `@nocobase/app-client` の `useService(token)` を使用します。クライアントの `ServiceProvider` や通常のクライアントサービス内では `app.container.resolve(token)` で依存を解決します。
- **専用サブパスからのインポートを優先**：常に提供元がエクスポートしている元のトークンをインポートしてください。パッケージルートと専用サブパス（例：`@nocobase/app-server/logging` や `<plugin>/server/tokens`）の両方がある場合は、依存範囲を最小限に抑えるため専用サブパスを優先します。
- **トークンを再作成しない**：`createServiceToken()` は文字列の一致ではなくオブジェクトの同一性で照合されます。同じ文字列 ID でトークンを作り直しても、コンテナ内の既存バインディングとは一致しません。
- **ピア依存関係をそろえる**：トークンをインポートする所属パッケージは `peerDependencies` に宣言し、任意連携の場合は `peerDependenciesMeta` に `optional: true` を設定してください。重複インストールによる実行時トークンの分裂を防げます。

```ts
import { loggingToken } from '@nocobase/app-server/logging';
import { databaseManagerToken } from '@nocobase/db';

const logger = app.container.resolve(loggingToken).getLogger('orders');
const db = app.container.resolve(databaseManagerToken);
```

## サーバーランタイムとコアライブラリのトークン

`@nocobase/app-server` の多くのトークンはパッケージルートからも再エクスポートされていますが、下の表に示す専用サブパスからのインポートを推奨します。

### データベースとサンプルデータ

| インポートサブパス | トークン | サービスインターフェース | 用途 |
| --- | --- | --- | --- |
| `@nocobase/db` | `databaseManagerToken` | `DatabaseManager` | データベース接続、コレクション、Repository、マイグレーション、トランザクションの管理 |
| `@nocobase/app-server/database` | `databaseTaskHooksToken` | `DatabaseTaskHooks` | マイグレーションや保守タスク前後のライフサイクルフック登録 |
| `@nocobase/app-server/database` | `databaseTaskCoordinatorToken` | `AppDatabaseTaskCoordinator` | マイグレーション、初期化、シードタスクの直列実行を調停 |
| `@nocobase/app-server/sample-data` | `sampleDataToken` | `SampleDataService` | アプリおよびプラグインのサンプルデータ投入タスクを登録および実行 |

### HTTP、OpenAPI、CLI、WebSocket

| インポートサブパス | トークン | サービスインターフェース | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-server/router` | `routerToken` | `Hono` | エンドポイントやミドルウェアを登録するサーバー HTTP ルートルーター |
| `@nocobase/app-server/router` | `apiDocsToken` | `ApiDocsService` | OpenAPI ドキュメントのメタデータを収集および公開 |
| `@nocobase/app-server/router` | `cliToken` | `CliService` | リモート業務 CLI のコマンドマニフェスト（`/api/cli/manifest`）を集約および配信 |
| `@nocobase/app-server/router` | `repositoryIdempotencyToken` | `RepositoryIdempotencyConfig` | Repository HTTP 書き込み API の冪等キーとリプレイ動作を設定 |
| `@nocobase/app-server/application` | `webSocketRegistryToken` | `AppWebSocketRegistry` | サーバー WebSocket アップグレードルートと接続ハンドラーを登録 |

### 設定とクラスター同期

| インポートサブパス | トークン | サービスインターフェース | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-server/config` | `configStoreRegistryToken` | `ConfigStoreRegistry` | ランタイム設定を永続化するストア実装を登録 |
| `@nocobase/app-server/config` | `configStoreToken` | `ConfigStore` | 有効なランタイム設定ストアの読み書き |
| `@nocobase/app-server/config` | `configNotifierRegistryToken` | `ConfigNotifierRegistry` | インスタンス間の設定変更通知プロバイダーを登録 |
| `@nocobase/app-server/config` | `configNotifierToken` | `ConfigChangeNotifier` | 設定変更イベントを発行および購読し複数インスタンス間で同期 |
| `@nocobase/app-server/config` | `restartOrchestratorToken` | `RestartOrchestrator` | 再起動やリロードが必要な設定変更の反映手順を調停 |
| `@nocobase/app-server/config` | `configNodeStatusReaderToken` | `ConfigNodeStatusReader` | クラスター各ノードの設定バージョンと同期状態を参照 |

### インフラストラクチャとユーティリティ

| インポートサブパス | トークン | サービスインターフェース | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-server/caching` | `cachingToken` | `Caching` | アプリのキャッシュ、カウンター、ブルームフィルター機能 |
| `@nocobase/app-server/drive` | `driveManagerToken` | `NocoBaseDriveManager` | ローカル、S3、OSS およびカスタムのストレージドライバー管理 |
| `@nocobase/app-server/logging` | `loggingToken` | `Logging` | モジュール単位の構造化ロガーを取得 |
| `@nocobase/app-server/i18n` | `i18nToken` | `I18nRuntime` | サーバー側の翻訳リソース読み込み、ロケール解決、翻訳関数提供 |
| `@nocobase/app-server/id-generator` | `idGeneratorToken` | `IdGeneratorService` | グローバル一意な分散 Snowflake ID を生成 |
| `@nocobase/app-server/id-generator` | `idGeneratorImplementationToken` | `IdGeneratorImplementation` | Snowflake ワーカー割り当てと ID 生成の下位実装を提供または差し替え |
| `@nocobase/app-server/secrets` | `secretsServiceToken` | `SecretsService` | アプリのキーリングを用いて AES-256-GCM で機密情報を暗号化および復号 |
| `@nocobase/app-server/session` | `sessionManagerToken` | `NocoBaseSessionManager` | サーバー側のセッション管理と差し替え可能なセッションストア |
| `@nocobase/app-server/mailers` | `mailSenderFactoryToken` | `MailSenderFactory` | 設定済み SMTP または Resend のメール送信クライアントを生成 |
| `@nocobase/app-server/runtime-modules` | `runtimeModulesToken` | `RuntimeModuleCompiler` | 実行時の動的スクリプトや UI コードモジュールをコンパイルおよびロード |
| `@nocobase/audit` | `auditServiceToken` | `AuditService` | 構造化されたリクエストおよび業務操作の監査イベントを記録 |

### 非同期ジョブ、キュー、メッセージブローカー、リアルタイム通信

| インポートサブパス | トークン | サービスインターフェース | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-server/queue` | `queueServiceToken` | `QueueService` | 非同期バックグラウンドキューの作成と管理 |
| `@nocobase/app-server/message-broker` | `messageBrokerServiceToken` | `MessageBrokerService` | ミドルウェア非依存の論理メッセージチャネルでの発行および購読 |
| `@nocobase/app-server/jobs` | `jobExecutorServiceToken` | `JobExecutorService` | 通常バックグラウンドジョブおよび永続的な定期ジョブの登録と実行 |
| `@nocobase/app-server/jobs` | `managedJobExecutorServiceToken` | `ManagedJobExecutorService` | 統一的なライフサイクル追跡付きのジョブ実行基盤を取得 |
| `@nocobase/app-server/realtime` | `realtimeServiceToken` | `RealtimeService` | リアルタイムトピックの認可と購読クライアントへのイベント配信 |
| `@nocobase/app-server/realtime` | `realtimePrincipalResolverToken` | `RealtimePrincipalResolver` | リアルタイム接続に対応する認証済みプリンシパルを解決 |
| `@nocobase/app-server/realtime` | `realtimeBrokerRegistryToken` | `RealtimeBrokerRegistry` | 複数インスタンス間のリアルタイム配信ブローカー（Redis Pub/Sub など）を登録 |

## クライアントランタイムのトークン

クライアントランタイムのトークンはすべて `@nocobase/app-client` からエクスポートされます。

| インポートサブパス | トークン | サービスインターフェース | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-client` | `apiClientToken` | `ApiClient` | クライアントの HTTP、ストリーミング、リモート Repository 呼び出しクライアント |
| `@nocobase/app-client` | `realtimeClientToken` | `RealtimeClient` | ブラウザーのリアルタイム接続、再接続、トピック購読クライアント |
| `@nocobase/app-client` | `toasterToken` | `Toaster` | 標準の shadcn トースト通知を表示（コンポーネント内では `useToaster()` を推奨） |

## Community 公式プラグインのトークン

Community 公式プラグインは、サーバー側の業務サービスや拡張ポイントのトークンに加え、UI 拡張が必要な領域ではクライアント側トークンも公開しています。

### 認証、認可、ユーザー、API キー

| インポートサブパス | トークン | サービスインターフェース | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-authentication/server` | `authenticationToken` | `Auth` | 認証ランタイムとルート保護ミドルウェア（`required()`、`optional()` など） |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsServiceToken` | `AuthenticationSettingsService` | サインイン方式とアカウントセキュリティ設定の読み書き |
| `@nocobase/app-plugin-authentication/server` | `userAdministrationServiceToken` | `UserAdministrationService` | ユーザー作成、無効化、削除、セッション失効などの管理操作 |
| `@nocobase/app-plugin-authentication/server` | `signInMethodsToken` | `SignInMethodRegistry` | 認証設定画面への追加サインイン方式登録や組み込みプロバイダー非表示 |
| `@nocobase/app-plugin-authentication/server` | `authenticatorTypesToken` | `AuthenticatorTypeRegistry` | カスタムサーバー認証器種別（LDAP やチャット連携サインインなど）を登録 |
| `@nocobase/app-plugin-authentication/server` | `authenticationAuthorizationToken` | `Authorization` | 認証プラグインからコア認可へ単方向接続する任意バインディング |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsAccessToken` | `MiddlewareHandler` | 認証設定読み取り API を保護する認可ミドルウェア |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsConfigureAccessToken` | `MiddlewareHandler` | 認証設定変更 API を保護する認可ミドルウェア |
| `@nocobase/app-plugin-authentication/client` | `authenticationClientToken` | `unknown` | ブラウザー側の Better Auth クライアントインスタンス |
| `@nocobase/app-plugin-authentication/client` | `authenticationPermissionCheckToken` | `AuthenticationPermissionCheck` | 認証関連ページから認可モジュールへ権限照会するコールバック |
| `@nocobase/app-plugin-authentication/client` | `clientAuthenticatorTypesToken` | `ClientAuthenticatorTypeRegistry` | クライアントのサインインボタン、フォーム、セキュリティパネル拡張を登録 |
| `@nocobase/app-plugin-authorization/server` | `authorizationToken` | `AppAuthorization` | サーバー認可ミドルウェア、権限ガード、レコードスコープ解決 |
| `@nocobase/app-plugin-authorization/client` | `authorizationClientToken` | `AuthorizationClient` | クライアントの権限スナップショット読み込みとアクセス判定 |
| `@nocobase/app-plugin-authorization/client` | `authorizationSettingsToken` | `AuthorizationSettings` | 権限設定画面の設定データ（`/client/settings` からもインポート可能） |
| `@nocobase/app-plugin-users/server/tokens` | `userManagementServiceToken` | `UserManagementService` | ユーザー一覧、プロフィール、招待、ロール割り当て、状態管理 |
| `@nocobase/app-plugin-users/server/tokens` | `userRoleScopeRegistryToken` | `UserRoleScopeRegistry` | ロールごとのユーザー可視範囲ルールを登録 |
| `@nocobase/app-plugin-users/server/tokens` | `userAccountEventsToken` | `UserAccountEvents` | ユーザーアカウントの作成、更新、状態変更イベントを購読 |
| `@nocobase/app-plugin-users/server/tokens` | `userScopeServiceToken` | `UserScopeService` | ユーザースコープ条件と可視メンバー集合を評価 |
| `@nocobase/app-plugin-users/server/tokens` | `userPreferencesServiceToken` | `UserPreferencesService` | ユーザー個別の設定値を読み書き |
| `@nocobase/app-plugin-users/server/tokens` | `setPrimaryDepartmentToken` | `SetPrimaryDepartment` | ユーザーの主所属部門を更新するための接続フック |
| `@nocobase/app-plugin-users/client` | `userScopeTypesToken` | `UserScopeTypeRegistry` | クライアントのユーザースコープ選択器種別を登録 |
| `@nocobase/app-plugin-api-keys/server` | `apiKeyScopesToken` | `ApiKeyScopes` | API キーに付与可能な権限スコープと対象ソースを登録および解決 |
| `@nocobase/app-plugin-api-keys/server` | `memberApiKeysToken` | `MemberKeys` | メンバー個人の API キー管理 |
| `@nocobase/app-plugin-api-keys/server` | `scopedApiKeysToken` | `ScopedApiKeys` | スコープ制限付き API キーの検証と管理 |
| `@nocobase/app-plugin-api-keys/server` | `systemApiKeysToken` | `SystemApiKeys` | 個人に紐づかないシステム API キーの管理 |
| `@nocobase/app-plugin-api-keys/server` | `idleApiKeysToken` | `IdleKeys` | 長期間未使用の API キー検出と通知処理 |
| `@nocobase/app-plugin-auth-ldap/server/tokens` | `authLdapServiceToken` | `AuthLdapService` | LDAP および Active Directory の認証とディレクトリ同期 |
| `@nocobase/app-plugin-auth-ldap/server/tokens` | `ldapDirectoryFactoryToken` | `LdapDirectoryFactory` | LDAP ディレクトリクライアントの生成および差し替えファクトリー |
| `@nocobase/app-plugin-verification/server/tokens` | `verificationServiceToken` | `VerificationService` | ワンタイム認証コードとステップアップ認証資格情報の発行および検証 |

### 部署、ファイル、基盤機能

| インポートサブパス | トークン | サービスインターフェース | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-department/server/tokens` | `departmentQueryServiceToken` | `DepartmentQueryService` | 部署メンバー、責任者、所属部署、レポート上長の検索 |
| `@nocobase/app-plugin-department/server/tokens` | `departmentScopeServiceToken` | `DepartmentScopeService` | `mine` および `mineAndBelow` の部署データスコープ条件を生成 |
| `@nocobase/app-plugin-department/server/tokens` | `departmentExtensionsToken` | `DepartmentExtensions` | 上長関係ソース、メンバー編集拡張、削除フック、変更リスナーを登録 |
| `@nocobase/app-plugin-department/server/tokens` | `departmentSourcesToken` | `DepartmentSourcesRegistry` | 制限付き部署選択器で利用する選択可能部署ソースを登録 |
| `@nocobase/app-plugin-department/client` | `departmentClientExtensionsToken` | `DepartmentClientExtensions` | 部署メンバー一覧と編集ドロワーにカスタム操作と入力セクションを追加 |
| `@nocobase/app-plugin-file/server` | `serverFileRepositoryManagerToken` | `ServerFileRepositoryManager` | サーバー側ファイル Repository の登録、アップロード、内容取得を管理 |
| `@nocobase/app-plugin-file/client` | `clientFileRepositoryManagerToken` | `ClientFileRepositoryManager` | クライアント側ファイルアップロードとファイル Repository 参照を管理 |
| `@nocobase/app-plugin-file/client` | `fileUploadLimitsToken` | `FileUploadLimits` | ストレージドライブごとのクライアントアップロードサイズ上限を取得 |
| `@nocobase/app-plugin-concurrency/server` | `concurrencyServiceToken` | `ConcurrencyService` | 業務ミューテックスと同時実行数制御による排他実行を提供 |
| `@nocobase/app-plugin-message-broker/server` | `messageBrokerOutboxRelayToken` | `OutboxRelay` | トランザクションアウトボックスのポーリングとイベント中継を制御 |
| `@nocobase/app-plugin-scheduler/server` | `schedulerReadinessToken` | `SchedulerReadiness` | スケジューラーバックエンドのクラスター稼働準備状態を参照 |
| `@nocobase/app-plugin-scheduler/server/tokens` | `schedulerServiceToken` | `SchedulerService` | 旧スケジューラー拡張入口（非推奨。新規実装は `@nocobase/app-server/jobs` の `jobExecutorServiceToken` を使用） |
| `@nocobase/app-plugin-table-views/server/tokens` | `tableViewSourcesToken` | `TableViewSourceRegistry` | 個人ビューおよび共通既定ビューに対応するテーブルソースを登録 |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoModeServiceToken` | `DemoModeService` | デモモード状態、訪問者アカウント、リセットライフサイクルを参照 |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoConfigurationToken` | `DemoConfigurationService` | デモ環境の書き込み保護や定期リセット設定を読み書き |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoDataToken` | `DemoDataService` | アプリ所有のデモデータセットの登録、投入、リセットを実行 |

### 通知とメール

| インポートサブパス | トークン | サービスインターフェース | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-notification/server` | `notificationServiceToken` | `NotificationService` | 業務通知の送信と配信状態の参照 |
| `@nocobase/app-plugin-notification/server` | `notificationExtensionRegistryToken` | `NotificationExtensionRegistry` | カスタム通知種別、配信チャネル、レンダリング拡張を登録 |
| `@nocobase/app-plugin-notification/server` | `notificationTemplateRegistryToken` | `NotificationTemplateRegistry` | マルチチャネル通知テンプレートの登録と描画 |
| `@nocobase/app-plugin-notification/server` | `notificationUserLocalesToken` | `NotificationUserLocales` | 受信者の優先ロケールを解決し多言語通知を生成 |
| `@nocobase/app-plugin-notification/client` | `notificationChannelTypesToken` | `NotificationChannelTypeRegistry` | 通知設定画面のチャネル設定フォーム種別を登録 |
| `@nocobase/app-plugin-notification/client` | `notificationPreferenceSectionsToken` | `NotificationPreferenceSectionRegistry` | 個人通知設定ページにカスタムセクションを登録 |
| `@nocobase/app-plugin-notification-in-app/server` | `inAppNotificationStoreToken` | `InAppStore` | アプリ内受信箱メッセージと既読状態の読み書き |
| `@nocobase/app-plugin-notification-in-app/client` | `inboxRenderersToken` | `InboxRenderers` | 特定の通知種別向け受信箱カスタムレンダラーを登録 |
| `@nocobase/app-plugin-notification-in-app/client` | `inboxSourcesToken` | `InboxSources` | アプリ内受信箱へ追加のメッセージソースを接続 |
| `@nocobase/app-plugin-notification-providers/server` | `smsProviderRegistryToken` | `SmsProviderRegistry` | SMS 送信プロバイダーアダプターを登録（`/sms` からもインポート可能） |
| `@nocobase/app-plugin-notification-providers/server` | `userPhoneDirectoryToken` | `UserPhoneDirectory` | SMS 通知配信向けにユーザーの電話番号を解決 |
| `@nocobase/app-plugin-notification-web-push/server/tokens` | `webPushServiceToken` | `WebPushService` | Web Push ブラウザー購読の管理とプッシュ通知配信 |
| `@nocobase/app-plugin-mail/server` | `mailServiceToken` | `MailService` | メール送信、メールボックス参照、同期実行 |
| `@nocobase/app-plugin-mail/server` | `mailProviderRegistryToken` | `MailProviderRegistry` | カスタムメール同期および送信プロバイダーアダプターを登録 |
| `@nocobase/app-plugin-mail/server` | `mailCredentialVaultToken` | `MailCredentialVault` | メールアカウントの OAuth およびパスワード認証情報を暗号化保管 |
| `@nocobase/app-plugin-mail/client` | `mailClientToken` | `MailClient` | メールクライアントのデータ取得と状態調停 |
| `@nocobase/app-plugin-mail/client` | `mailExtensionsToken` | `MailExtensions` | メール画面のカスタム操作と関連パネル拡張を登録 |

### エージェント、承認、ナレッジベース

| インポートサブパス | トークン | サービスインターフェース | 用途 |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-agents/server/tokens` | `agentsToken` | `Agents` | エージェント、モデルゲートウェイ、会話、実行、ランナー、配布の統合サービス |
| `@nocobase/app-plugin-agents/server/tokens` | `agentsAccessToken` | `AgentsAccess` | 呼び出し元のエージェント業務操作スコープを判定 |
| `@nocobase/app-plugin-agents/server/tokens` | `skillPolicyToken` | `SkillPolicy` | 保護対象スキルへの管理 API 経由の編集、削除、紐づけを制御 |
| `@nocobase/app-plugin-agents/server/tokens` | `usagePolicyToken` | `UsagePolicy` | 利用状況レポート API で閲覧可能な実行履歴の範囲を制御 |
| `@nocobase/app-plugin-agents/server/tokens` | `mcpServiceToken` | `McpService` | MCP カタログ、ツール呼び出し、接続設定を管理 |
| `@nocobase/app-plugin-agents/server/tokens` | `cliAccessServiceToken` | `CliAccessService` | ブランド CLI のカタログ、配布アーカイブ、アクセス設定を管理 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalDefinitionsServiceToken` | `ApprovalDefinitionsService` | 承認定義バージョン管理、有効化、バージョン解決 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalEngineToken` | `ApprovalEngine` | 承認申請と承認タスクの実行を駆動する中核エンジン |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalViewsToken` | `ApprovalViews` | 承認センターの参照モデル（一覧、件数、詳細、タイムライン、予定経路） |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalDocumentsToken` | `ApprovalDocuments` | 承認申請の作成、保存、提出、取り下げを行う書き込みサービス |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalActionsToken` | `ApprovalActions` | 承認、却下、転送、承認者追加などの承認アクションを実行 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalManagementToken` | `ApprovalManagement` | バージョン、環境メンバー、全体設定、申請者設定の管理 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalPackagesToken` | `ApprovalPackages` | 承認パッケージの起動時インポートとリポジトリ配信追跡 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalFunctionsToken` | `ApprovalFunctions` | 承認カスタムコード関数の登録と呼び出し（`/server` からもインポート可能） |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalExtensionsToken` | `ApprovalExtensionRegistry` | 承認ステップ、承認者解決、ランタイム拡張を登録 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalAccessRegistryToken` | `ApprovalAccessRegistry` | 承認固有のカスタムアクセス制御評価器を登録 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalNoticeExtensionsToken` | `ApprovalNoticeExtensions` | 承認フローに連動するカスタム通知イベントを登録 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLifecycleRuntimeToken` | `ApprovalLifecycles` | 承認申請の基盤となるレコードライフサイクルランタイム |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalsConfigToken` | `ApprovalsConfig` | 起動時に検証済みの承認プラグイン設定を取得 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLocalSyncToken` | `boolean` | サーバー作業ディレクトリを取り込まずローカル同期モードで実行中かを識別 |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLockRunnerToken` | `LockRunner` | 同時実行制御プラグインをバックエンドとする分散ロック実行器 |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeToken` | `Knowledge` | ナレッジスペース、バージョン付き Markdown 文書、提案レビュー、スナップショット出力 |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeIndexingToken` | `KnowledgeIndexing` | 文書チャンク分割、ベクトルインデックスジョブ、検索クエリ管理 |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeIndexingExtensionsToken` | `KnowledgeIndexingRegistry` | カスタムインデックスプロバイダーおよび埋め込みバックエンドを登録 |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeAccessToken` | `KnowledgeAccessResolver` | ナレッジスペースと文書に対する読み書き権限を判定 |
| `@nocobase/app-plugin-knowledge/client/indexing` | `knowledgeIndexingFormsToken` | `IndexingFormRegistry` | クライアントのナレッジインデックスプロバイダー設定フォームを登録 |

## 商用公式プラグインのトークン（Professional および Enterprise）

次の公開トークンは、Professional または Enterprise ライセンス下の商用プラグインからエクスポートされます。

| インポートサブパス | エディション | トークン | サービスインターフェース | 用途 |
| --- | --- | --- | --- | --- |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalProCapabilitiesToken` | `ApprovalProCapabilities` | 承認商用機能とフロントエンドビルド準備状態を通知（`/server` からもインポート可能） |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalDesignerToken` | `ApprovalDesignerService` | オンラインビジュアルデザイナーの下書きと公開を管理 |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalDelegationsToken` | `ApprovalDelegations` | 個人の承認委任ルールを管理 |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalCommandsToken` | `ProDocumentCommands` | 引き継ぎや投票など商用版の申請拡張コマンドを実行 |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalPrintsToken` | `ApprovalPrints` | 承認申請の印刷テンプレートと出力を管理 |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalTestRunsToken` | `PackageTestRuns` | 承認パッケージの自動テスト実行と結果参照 |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalUiCodeToken` | `ApprovalUiCode` | 承認カスタムステップ UI コードのコンパイルと管理 |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalHookOutboxToken` | `HookOutbox` | 外部接続とアウトバウンド Webhook のアウトボックス配信 |
| `@nocobase/app-plugin-audit/server/tokens` | `enterprise` | `auditStoreToken` | `AuditStore` | データベース監査ログの保存、検索、保持期限クリーンアップ |
| `@nocobase/app-plugin-audit/server/tokens` | `enterprise` | `auditExportsToken` | `AuditExports` | 監査ログの非同期 CSV および Excel エクスポートとダウンロード |
| `@nocobase/app-plugin-cluster-readiness/server` | `enterprise` | `distributedStatusToken` | `DistributedStatusRegistry` | 各サブシステムのマルチインスタンス稼働準備プローブを登録 |
| `@nocobase/app-plugin-cluster-readiness/client` | `enterprise` | `distributedStatusSlotsToken` | `DistributedStatusSlots` | Cluster Readiness 画面にカスタム診断 UI スロットを登録 |
| `@nocobase/app-plugin-department-pro/server/route-kit` | `enterprise` | `directSuperiorsToken` | `DirectSuperiors` | 直属上長関係と循環検出を管理（エジェクト済みルート向けに `route-kit` から公開） |
| `@nocobase/app-plugin-department-pro/server/route-kit` | `enterprise` | `changeLogExportsToken` | `ChangeLogExports` | 部署変更履歴のエクスポートジョブを管理（エジェクト済みルート向けに `route-kit` から公開） |
| `@nocobase/app-plugin-deployment/server/tokens` | `enterprise` | `deploymentServiceToken` | `DeploymentService` | アプリパッケージ、実行ノード、インスタンス、デプロイパイプラインを管理 |
| `@nocobase/app-plugin-deployment/server/tokens` | `enterprise` | `deploymentOptionsToken` | `DeploymentOptions` | デプロイプラグインの解決済みランタイムオプションを参照 |
| `@nocobase/app-plugin-deployment/server` | `enterprise` | `daemonConnectionsToken` | `DaemonConnections` | リモート App Daemon ノードとの制御接続を管理 |
| `@nocobase/app-plugin-deployment/server/hosting` | `enterprise` | `mainDeploymentNodesToken` | `MainDeploymentNodes` | メインアプリホスティングで利用可能なデプロイノード一覧を取得 |
| `@nocobase/app-plugin-deployment/server/hosting` | `enterprise` | `mainDeploymentHostToken` | `LocalDeploymentHost \| null` | メインアプリにバインドされたローカルデプロイホストを取得 |
| `@nocobase/app-plugin-deployment/client/settings` | `enterprise` | `hostingPlatformToken` | `HostingPlatform` | マネージドインスタンス画面へプラットフォームアクセスや連携 UI を注入 |
| `@nocobase/app-plugin-identity-provider/server/tokens` | `enterprise` | `identityProviderServiceToken` | `IdentityProviderService` | OpenID Connect アイデンティティプロバイダー中核サービス（`/server` からもインポート可能） |
| `@nocobase/app-plugin-identity-provider/server/tokens` | `enterprise` | `identityApplicationAccessToken` | `IdentityApplicationAccess` | 接続済み OIDC クライアントアプリへのメンバーアクセス権を判定 |
| `@nocobase/app-plugin-multi-app/server` | `enterprise` | `platformAccessServiceToken` | `PlatformAccessService` | 子アプリカタログとメンバーのアクセス許可を管理 |
| `@nocobase/app-plugin-multi-app/server` | `enterprise` | `platformAccessOptionsToken` | `PlatformAccessOptions` | Multi-app のプラットフォームアクセス設定を参照 |
| `@nocobase/app-plugin-multi-portal/server/tokens` | `enterprise` | `portalCenterServiceToken` | `PortalCenterService` | ポータルマニフェスト、ルーティング振り分け、ポータル一覧を管理 |
| `@nocobase/app-plugin-snowflake-worker/server/tokens` | `enterprise` | `snowflakeWorkerStoreToken` | `WorkerStore` | クラスター各インスタンスの Snowflake ワーカー ID リースを読み書き |

## エジェクト済みルート向けの `route-kit` トークン

多くの公式プラグインは `/server/route-kit`（または `/server/route-kit/*`、`/server/picker-kit`）サブパスも公開しており、ルート単位の内部サービストークンを提供しています（例：`authentication` の `authenticatorAdministrationToken`、`notification` の `notificationRuntimeToken`、`scheduler` の `schedulerAdministrationToken`、`mail` の `mailAssemblyInfoToken`、`demo-mode` の `demoWriteGuardToken`、`deployment` の `daemonCredentialsToken`、`department-pro` の `directSuperiorsToken` と `changeLogExportsToken`）。

これらのサブパスは `pnpm nocobase plugin eject` でアプリ側ソースへ取り出したルートファイル専用であり、カスタマイズ後もプラグイン固有のガードや内部サービスを共有し続けるためのものです。通常のアプリコードやサードパーティプラグインでは、上記の `/server`、`/server/tokens`、または `/client` の公開エントリを使用してください。エジェクト境界と互換性ルールは [ソースコードカスタマイズ](../plugins/delivery/source-customization.md) を参照してください。

## 関連ドキュメント

- 依存性注入コンテナの状態機械、トークン識別規約、テストダブル登録：[依存性注入コンテナ](../framework/dependency-injection.md)
- アプリのサーバー側およびクライアント側でのサービス登録と解決：[サーバー › サービスとコンテナ](../app/server/services-and-container.md)、[クライアント › サービスとコンテナ](../app/client/services-and-container.md)
- エジェクト済みルートで `route-kit` トークンを再利用する際の互換性規約：[ソースコードカスタマイズ](../plugins/delivery/source-customization.md)
