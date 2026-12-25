---
title: 認証
metaDescription: "NocoBase 3 サーバー側での宣言的ホットリロード auth.authenticators、4 段階ルート認証ガード、API キーとサービスアカウント、ユーザー管理・招待・ユーザースコープ、LDAP・検証コード・Enterprise SSO の統合。"
---

NocoBase 3 のデフォルトテンプレートは、認証・API キー・メンバー管理を 3 つのプリインストール有効プラグインに分離し、「呼び出し元は誰か」「どの資格情報でアクセスしたか」を担います。認証後の画面・データアクセス境界は [認可](authorization.md) が制御します。

管理画面での運用手順は [認証](../../../manual/foundation/authentication.md) と [ユーザー管理](../../../manual/foundation/users.md) を参照してください。

## コアプラグインと責務境界

| プリインストールプラグイン | プラグインの責務 | アプリの責務 |
| --- | --- | --- |
| `@nocobase/app-plugin-authentication` | Better Auth ランタイム、`user`/`session`/`account`/`verification`/`deviceCode` マイグレーション、`/api/auth/*`・`/api/authentication/*`、イジェクト可能 `/settings/authentication`・`/me/security`、クライアント Hook | `server/config/auth.ts`、`client/config/auth.ts`、ゲスト画面（`/login`・`/register`・`/forgot-password`・`/reset-password`・`/device`）、`secrets.keys`、追加 Better Auth プラグインのマイグレーション |
| `@nocobase/app-plugin-api-keys` | `apikey` テーブルマイグレーション、個人・システム API キー API、`/settings/api-keys` と個人キー管理パネル、`requireSignInSession()` とサービストークン | `server/config/api-keys.ts`、有効期限・無操作停止ポリシー調整、ユーザー削除時のキー削除 |
| `@nocobase/app-plugin-users` | `/api/users/*`・`/api/users/invitations/*`・`/api/users/me/preferences/*`・`/api/users/scopes/*`、イジェクト可能 `/settings/users`・`/invite/:token`、既定 `app` ロールスコープ | `server/config/users.ts`、カスタム `UserRoleScope`（`onDelete` 含む）、`userId` 参照の拡張プロフィールテーブル、デモアカウント投入 |

## 認証設定とホットリロード認証器

### 宣言的 auth.authenticators と組み込み方式

デフォルトテンプレートの `server/config/auth.ts` は `defineAuthConfig()` で純粋なデータとして `defaults.authenticators` を宣言し、`client/config/auth.ts` は空の `defineAppConfig(() => ({}))` のままです（クライアント側認証器はプラグインが自動登録するため、既存の `plugins` 配列は存在しません）。

```ts
import type { AppConfigFactory } from '@nocobase/app-server/config';
import {
  defineAuthConfig,
  type AuthConfig,
} from '@nocobase/app-plugin-authentication/server';

const auth: AppConfigFactory<AuthConfig> = defineAuthConfig({
  fields: {
    'passwordReset.mailer': {
      type: 'string',
      references: 'mailers',
      description: 'Name of an application mailer.',
    },
  },
  defaults: {
    authenticators: {
      username: { type: 'username', enabled: true, displayUsername: false },
      'api-key': { type: 'api-key', enabled: true },
      device: {
        type: 'device-authorization',
        enabled: true,
        verificationUri: '/device',
        expiresIn: '10m',
        interval: '5s',
        clientIds: ['nocobase-cli'],
      },
      bearer: { type: 'bearer', enabled: true },
    },
    emailAndPassword: { enabled: true, autoSignIn: true },
    session: { storeSessionInDatabase: true },
    account: { encryptOAuthTokens: true },
  },
});

export default auth;
```

宣言的認証器の主要挙動：

- **組み込み種別とライブ反映**：`username`、`device-authorization`（CLI の `/device` ログイン用、既定で有効・マイグレーション済み）、`bearer`、`social`（`github`・`google`・`microsoft`・`apple`・`gitlab`・`discord`・`slack`・`wechat`・`line`）、`oidc`、および `@nocobase/app-plugin-api-keys` 登録の `api-key` をサポートします。`config.yml`・環境変数・**システム設定 › 認証** からの変更は `Auth.reconfigure()` により再起動なしで反映されます。
- **優先順位と障害分離**：コード定義の `auth.plugins`／`auth.socialProviders` は同 ID の宣言的設定より優先されます。個別の認証器設定が破損しても分離スキップされ、パスワードログインは影響を受けません。
- **明示的アカウント連携**：管理対象のソーシャル／OIDC 認証器はサインイン時にメールアドレス一致だけで自動統合しません。ログイン済みユーザーが `/me/security` から明示的に連携した場合のみ紐付けます。

### 鍵管理、パスワード再設定とマルチインスタンスセッションキャッシュ

| 設定パス / 環境変数 | 役割と注意点 |
| --- | --- |
| `secrets.keys` / `SECRETS_KEYS` | 永続鍵リング。Better Auth のバージョン付き署名鍵はここから派生（`auth.secret` は旧互換フォールバック）。本番では必ず永続化 |
| `app.publicOrigin` / `APP_PUBLIC_ORIGIN` | 公開オリジン（`スキーム://ホスト[:ポート]`、**ベースパスなし**）。パスワード再設定 URL・OAuth コールバック・Origin 検証に使用 |
| `auth.emailAndPassword.enabled` / `disableSignUp` | メール／パスワードログインの有効化と自己登録の無効化（招待制アプリでは `disableSignUp: true`） |
| `auth.passwordReset.enabled` / `mailer` / `template` | パスワード再設定の有効化と共有メーラー（`mailers` 参照）・テンプレート指定。独自送信コールバックは `auth.emailAndPassword.sendResetPassword` へ設定 |
| `users.initialAdmin` | 初回シード前に設定する初期管理者アカウント。本番ではプレースホルダーパスワードを残さないこと |

マルチインスタンス構成では、[キャッシュ](cache.md) に共有ドライバー（Enterprise Redis 等、`caching.describe().sharing === 'shared'`）が設定されていれば `AuthenticationProvider` が自動で `secondaryStorage` を接続し、アプリ名・ベースパス・ポートから衝突しない Cookie プレフィックスを生成します。未認証の `/api/auth/reference` を露出させるため、Better Auth の `openAPI()` プラグインは絶対に導入しないでください。

### カスタム認証器と Better Auth プラグインの拡張

- **推奨：カスタム宣言的認証器**：`@nocobase/app-plugin-authentication/server` の `defineAuthenticatorVariant()` で設定バリアントを定義し、サーバー `boot()` で `authenticatorTypesToken.register(...)`、クライアントで `clientAuthenticatorTypesToken` を登録すると、ホットリロードと設定画面へ統合されます。
- **ネイティブ Better Auth プラグイン**：`twoFactor()` や `passkey()` を追加する場合は `server/config/auth.ts` の `auth.plugins` と `client/config/auth.ts` を対で設定し、`database/main/migrations/` にテーブル・列マイグレーションを作成します（プラグイン自身のマイグレーション改変や自動 DDL は禁止）。

## ルート保護とセッション取得

### 4 段階認証ガードと CSRF 境界

`/api` 配下へのマウントだけでは認証されず、フロントエンドのルートガードも UI 遷移制御にとどまります。保護対象エンドポイントには用途に応じたサーバーガードを必ず適用します。

| ガード構成 | 許可される資格情報 | 拒否時の挙動と用途 |
| --- | --- | --- |
| `auth.required({ scopedKeys: true })` + `authz.guard(...)` + `describeRoute({ security: credentialRouteSecurity, ...cliRoute({ action }) })` | ブラウザ Cookie、CLI Bearer、スコープ／システム API キー、Agent `runToken` | 標準業務 API。`scopedKeys: true` 不足は `403 SCOPED_KEY_FORBIDDEN`、`describeRoute` 未許可方式は `403 CREDENTIAL_NOT_ACCEPTED` |
| `auth.required()` | ブラウザ Cookie、CLI Bearer、無制限個人キー（`allowSameAsMe` 有効時のみ） | スコープ付きキー・全サービスアカウントキー・Agent `runToken` を拒否（`403 SCOPED_KEY_FORBIDDEN`） |
| `auth.required()` + `requireSignInSession()`（`@nocobase/app-plugin-api-keys/server`） | ブラウザ Cookie、CLI Bearer | 無制限個人キーを含む全 API キーを拒否（`403 API_KEY_SESSION_FORBIDDEN`）。個人設定・セキュリティ操作向け |
| `auth.required()` + `requireBrowserSession(auth)`（`@nocobase/app-plugin-authentication/server/route-kit`） | ブラウザ Cookie セッションのみ | API キー・Bearer・発行済み資格情報を拒否（`403 AUTHENTICATION_BROWSER_SESSION_REQUIRED`）。ブラウザ対話プロトコル向け |

```ts
import {
  authenticationToken,
  credentialRouteSecurity,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import {
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { z } from 'zod';
import { ORDERS_VIEW } from '../../shared/access.js';

const auth = container.resolve(authenticationToken);
const authz = container.resolve(authorizationToken);

router.get(
  '/orders',
  auth.required({ scopedKeys: true }),
  authz.guard(ORDERS_VIEW),
  describeRoute({
    tags: ['Orders'],
    operationId: 'listOrders',
    summary: 'List orders',
    security: credentialRouteSecurity,
    ...cliRoute({ action: 'orders/view' }),
    responses: {
      200: dataResponse(z.array(z.object({ id: z.string() }))),
      ...apiErrorResponses,
    },
  }),
  async (c) => {
    const { user } = c.get('auth')!;
    return c.json({ data: [{ id: user.id }] });
  },
);
```

実行時の重要ポイント：

- **Cookie 書き込み CSRF 検証**：`auth.required()`・`auth.optional()` はともに Cookie 付きの非安全メソッドで `Origin` を強制検証し（`skip` 判定より先に実行）、不一致時は `403 INVALID_CSRF_ORIGIN` を返します。
- **リアルタイム状態検証**：`Auth.getSession()` は常に Cookie キャッシュを無効化して `disabledAt`／`deletedAt` を確認するため、ユーザー無効化直後にセッション・API キー・リアルタイム接続が即座に失効します。動的な資格情報チェックには `credentialHolds(auth, action)` を使います。

### サーバー信頼トークンとトランザクション操作

`@nocobase/app-plugin-authentication/server` は次の信頼済みトークンを公開します。

- `userAdministrationServiceToken`：低レベルアカウント操作（`create`・`disable`・`enable`・`resetPassword`・`revokeSessions`・`remove`・`findPeopleByIds`）。
- `beforeUserRemovalToken`：ユーザー削除前に同一 DB トランザクション内で実行するクリーンアップフック登録。
- `signInMethodsToken`：認証設定ページへのログイン方式追加や既定エントリ非表示。
- `Auth.withTransaction(tx, work)`・`Auth.pluginApi(pluginId)`・`Auth.signInUser(...)`：呼び出し側トランザクション内での型付き操作。

### クライアントセッション状態とログイン Hook

フロントエンドでは `@nocobase/app-plugin-authentication/client` を使用します（ルートガードは [クライアント認証と認可](../client/auth.md)）。

- `useAuthentication()` は `{ client, session, isPending, refresh, signedOut, adoptSession }` を返します。`401` やサインアウト時は `signedOut()` で即座にローカル状態を破棄してください（`refresh()` は `5xx` や通信障害時に既存セッションを維持します）。
- `useSessionIdentity()` は軽量な現在 ID を返し、`useAuthenticatorSignInMethods()`／`useAuthenticatorSignInButtons()` はホットリロード済み認証器を自動反映します（LDAP などの手動コードプラグインのみ `client/plugins.ts` で `authentication({ signInMethods: ['ldap'] })` が必要）。
- `useSignUpAvailable()`・`usePasswordResetCapability()` と `@nocobase/app-plugin-authentication/client/actions` の各種ログイン／再設定 Hook を利用できます。

## API キーとサービスアカウント

### 個人キー、システムキーとサービスアカウント

`@nocobase/app-plugin-api-keys` は 2 種類のキーとアカウント種別を区別します。

- **スコープ付き個人キー**：ユーザーが `/me/security` や API キー設定から発行し `x-api-key` ヘッダーで送信します。有効権限は本人のロールとキーのスコープの積集合です。
- **システム API キーとサービスアカウント（`user.kind === 'service'`）**：サーバー間連携・自動化向けで、`isServiceAccount(user)` で判別できます。対話ログイン不可（`403 SERVICE_ACCOUNT_NO_LOGIN`）、パスワードや OAuth 連携を持たず、システムキーのみで動作し、全件または明示オブジェクト指定スコープのみ対応します。

### ポリシー設定、セキュリティ境界と失効クリーンアップ

`server/config/api-keys.ts` は `defineApiKeysConfig()`（`@nocobase/app-plugin-api-keys/config`）を使用します。ライブ変更可能なルール：

| 設定項目 | 既定値 | 説明 |
| --- | --- | --- |
| `apiKeys.allowSameAsMe` | `false` | 本人と同一権限の無制限個人キー発行を許可するか（本番は `false` 推奨） |
| `apiKeys.personalMaxDays` | `0`（無制限） | 個人キーの最大有効日数（`1..365` 日） |
| `apiKeys.personalDefaultDays` | `90` | 個人キー新規作成時の既定有効日数 |
| `apiKeys.idleDisableDays` | `0`（無効） | 未使用期間による自動無効化日数（`8..365` 日） |

`systemApiKeyRoutes`・`keyAdministrationRoutes`・`inboxChannel` の変更には再起動が必要です。

> [!WARNING]
> **`allowSameAsMe: true` の安易な有効化に注意**：API キーは `x-api-key`、CLI `/device` セッションは `Authorization: Bearer` を使います。無制限個人キーを有効化すると、`GET /api/auth/list-sessions` で生セッショントークンを取得して `Bearer` ログインセッションへ権限昇格できる経路が開きます。

サーバーでは `@nocobase/app-plugin-api-keys/server` から `scopedApiKeysToken`・`systemApiKeysToken`・`memberApiKeysToken`・`idleApiKeysToken` を解決できます。ユーザー無効化でキーは即時ブロックされ、完全削除時は `beforeUserRemovalToken` 内で `removeUserApiKeys(connection, userId, configIds)` を呼び出します。

## ユーザー管理、招待とユーザースコープ

### アカウント管理、招待とイベント購読

`@nocobase/app-plugin-users` は Authentication・Authorization・API Keys の後に登録します。イジェクト可能な `/settings/users` 系画面と公開招待ページ `/invite/:token` を備えます。

| 機能 | HTTP エンドポイントと認証要件 | サーバー入口 |
| --- | --- | --- |
| アカウント一覧・操作 | `/api/users/*`（認証＋`users` 権限、更新系は `Idempotency-Key` **必須**） | `userManagementServiceToken`（`@nocobase/app-plugin-users/server/tokens`） |
| プロフィールとロール一括更新 | `PATCH /api/users/:userId`（`Idempotency-Key` 必須） | 単一トランザクションでプロフィールとロールを更新 |
| 招待作成・再送・取消 | `POST /api/users/invitations`、`POST /api/users/invitations/:invitationId/resend`、`DELETE /api/users/invitations/:invitationId` | `UserManagementService.invite(...)`、`defineUsersConfig()`（`invitations.mailer`） |
| 招待確認・受諾 | `POST /api/users/invitations/lookup`（公開）、`POST /api/users/invitations/accept`（`auth.optional()`） | 新規・既存ユーザーがトークンで参加 |
| カスタムロールスコープ | `GET /api/users/options`、`PUT /api/users/:userId/roleScopes/:scope` | `userRoleScopeRegistryToken`（`assertCanAdminister`・`assertCanDelete`・`onDelete`） |
| アカウント状態イベント | コミット後ベストエフォート通知 | `userAccountEventsToken.subscribe(listener)`（`'disabled' \| 'enabled' \| 'deleted'`） |
| 個人設定 | `/api/users/me/preferences/*`（`auth.required()`＋`requireSignInSession()`、`users` 権限不要） | `userPreferencesServiceToken`、`resolveUserLocale(...)` |

実運用上の 3 つの境界：

- **`Idempotency-Key` 必須**：デフォルトテンプレートで `repositoryIdempotencyToken` が有効な場合、標準のユーザー更新系 API でヘッダーが欠けると `400 OPERATION_KEY_REQUIRED` になります（招待・個人設定 API は不要）。
- **削除には `onDelete` 実装が必要**：既定 `app` ロールスコープは `assertCanDelete` のみ実装し `onDelete` を持たないため、アプリ側スコープで両方実装するまで `DELETE /api/users/:userId?confirm=true` は `400 USER_DELETION_NOT_CONFIGURED` を返します。削除後も参照整合性のため無効化済み履歴レコードが残り、元のメール・ユーザー名は再利用不可です。
- **招待再送**：招待メールは共有 `mailers` を優先使用し、`resend` は `invitation.data` が空かつ元の招待者本人の場合にのみ `inviteUrl` を返します。

### サンプルデータでのデモアカウント初期化

デモアカウントとロール割り当ては Provider の `boot()` で `sampleDataToken` へ登録して `userManagementServiceToken` を呼び出します（通常の Seed は制限付き DB コンテキストのため業務サービスを呼べません）。

```ts
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import { sampleDataToken } from '@nocobase/app-server/sample-data';

container.resolve(sampleDataToken).register({
  name: 'sales/demo',
  packageName: metadata.name,
  async run() {
    const users = container.resolve(userManagementServiceToken);
    await users.create({
      name: 'Alice Chen',
      username: 'alice',
      email: 'alice@example.com',
      password: 'demo12345',
      roleScopes: { app: ['sales-engineer'] },
    });
  },
});
```

### ユーザースコープ選択と個人設定

承認者や通知宛先のルールは標準 JSON 配列 `[{ type, params }]` として保存し、組み込みコンポーネントと解決サービスを再利用します。

- **クライアント**：`@nocobase/app-plugin-users/client` の `<UserScopePicker value={scope} onChange={setScope} />`（既定 `users`・`role`、`userScopeTypesToken.add(...)` で拡張可能）。
- **サーバー**：`userScopeServiceToken`（`@nocobase/app-plugin-users/server`）の `resolve()`・`validate()`・`explain()`・`register()` を使用します。

```ts
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server';

const userIds = await container
  .resolve(userScopeServiceToken)
  .resolve(record.approvers, { connection: transaction, subjectId: requesterId });
```

個人設定はフロントエンドで `@nocobase/app-plugin-users/client/preferences` の `useUserPreference(key, { defaultValue })`、バックグラウンドジョブでは `resolveUserLocale(...)` を使用します。

## オプションの認証拡張

### LDAP と Active Directory

OpenLDAP／Active Directory 連携には `@nocobase/app-plugin-auth-ldap` を登録し、`server/config/ldap.ts` に `defineLdapConfig()` を追加した上で、`server/config/auth.ts` の `defaults` を関数形式にして `ldap(runtime)` を組み込みます。

```ts
import { defineAuthConfig } from '@nocobase/app-plugin-authentication/server';
import { ldap } from '@nocobase/app-plugin-auth-ldap/server';

export default defineAuthConfig({
  defaults: (runtime) => ({
    authenticators: {
      username: { type: 'username', enabled: true, displayUsername: false },
      'api-key': { type: 'api-key', enabled: true },
      bearer: { type: 'bearer', enabled: true },
    },
    plugins: [ldap(runtime)],
  }),
});
```

- クライアントは `client/plugins.ts` で `authentication({ signInMethods: ['ldap'] })` を渡し、`useLdapSignInMethod()`／`useLdapLogin()` をログイン画面へ接続します。
- 平文 `ldap://` は `allowInsecureTransport: true` 明示がない限り拒否されます。`authLdapServiceToken`（`testConnection`・`onBeforeSignIn`・`onSignIn`）とサインイン時のグループ DN→ロール変換を提供します。

### 検証コードと機密操作のステップアップ検証

SMS 検証コード、電話番号紐付け（`userPhones`）、機密操作の二次確認（step-up）には、認証・API キー・通知プロバイダーの後に `@nocobase/app-plugin-verification` を登録します。

- `defineVerificationConfig(...)` で SMS チャネルとレート制限を設定します（マルチインスタンス構成では共有 [キャッシュ](cache.md) を利用）。
- `verificationServiceToken` で `registerScene`・`verify`・`registerStepUpPurpose`・`consumeStepUp`（`X-Verification-Token` ヘッダー消費）を呼び出します。
- 4 つの API とクライアント Hook を提供し、専用 UI や SMS ログイン／パスワード再設定ルートは持ちません。コード送信は必ず非永続の `sendTransient()` を通ります。

### Enterprise 向けプラットフォーム SSO と IdP

Enterprise マルチアプリ構成では、メインアプリに `@nocobase/app-plugin-identity-provider`（`defineSsoConfig`・`identityAuthPlugins`）を内部 OIDC IdP として組み込み、子アプリに `@nocobase/app-plugin-platform-sso`（`platformAuthOptions`・`signInMethodsToken.hideProvider`）を有効化できます。外部 IdP 向けの汎用宣言的 `oidc` 認証器とは独立した仕組みです。

## 検証とテスト

分離テスト DB 上で次を検証します（[テスト](../testing.md)）。

- **4 段階ガードとステータスコード**：未認証 `401 AUTHENTICATION_REQUIRED`、`scopedKeys: true` 未設定ルートへのスコープキー `403 SCOPED_KEY_FORBIDDEN`、`requireSignInSession()` への API キー `403 API_KEY_SESSION_FORBIDDEN`、クロスオリジン Cookie 書き込み `403 INVALID_CSRF_ORIGIN`。
- **アカウント失効**：無効化・削除後に Cookie セッション・API キー・リアルタイム接続が即座に無効になり、`userAccountEventsToken` に `'disabled'`／`'enabled'`／`'deleted'` が届くこと。
- **招待・冪等性・ライブ反映**：`DELETE /api/users/invitations/:invitationId` による取消、ユーザー更新 API での `Idempotency-Key` 欠落 `400 OPERATION_KEY_REQUIRED`、`auth.authenticators` 変更の再起動なし反映を確認します。
- **認証テーブルを直接改変しない**：業務属性は `userId` 参照の別テーブルに分離し、管理 API のカスタマイズは [プラグインのイジェクトとソース上書き](../../plugins/delivery/source-customization.md) を使います。
