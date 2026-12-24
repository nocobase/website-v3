---
title: 認証
metaDescription: NocoBase 3 アプリで Better Auth 認証、セッション保護、ユーザー管理、招待、ユーザースコープ、設定、LDAP、ワンタイム確認コードを組み込む方法を解説します。
---

NocoBase 3 では、認証とメンバー管理を 2 つの事前導入済みコアプラグインに分離しています。

- **`@nocobase/app-plugin-authentication`**：Better Auth を統合し、サインイン方式、セッションと Cookie、パスワード再設定、SSO/OIDC 拡張、サーバー認証ミドルウェアを提供します。「誰が呼び出しているか」を確定し、操作の可否は[権限とデータアクセスルール](authorization.md)が判定します。
- **`@nocobase/app-plugin-users`**：メンバー一覧 API、イジェクト可能なユーザー管理ページ、招待、ロールスコープの調整、再利用可能なユーザースコープピッカー、個人設定ストレージを提供します。

管理画面での設定手順（**システム設定 › アカウントと権限 › 認証**、**ユーザー**）は、[認証](../../../manual/foundation/authentication.md)と[ユーザー管理](../../../manual/foundation/users.md)を参照してください。

## 責務の境界

| 領域 | プラグインの責務 | アプリケーションの責務 |
| --- | --- | --- |
| 認証 | `user`、`session`、`account`、`verification` テーブルとマイグレーション、`/api/auth/*`、`/api/authentication/*`、イジェクト可能な `/settings/authentication` と `/me/security`、ヘッドレスフック | `server/config/auth.ts`、`client/config/auth.ts`、`client/pages/auth/` 配下のゲストルート（`/login`、`/register`、`/forgot-password`、`/reset-password`）、シークレット、追加 Better Auth プラグイン用マイグレーション |
| ユーザー管理 | `/api/users/*`、`/api/users/invitations/*`、`/api/users/me/preferences/*`、`/api/users/scopes/*`、イジェクト可能な `/settings/users` ページと `/invite/:token`、既定の `app` ロールスコープ | ロール定義と付与、独自 `UserRoleScope`、`userId` に紐づく拡張プロフィールテーブル、イジェクトしたページやルートの上書き |

## 認証の組み込み

### サーバーとクライアントの設定

デフォルトテンプレートではクライアントとサーバーの双方に `@nocobase/app-plugin-authentication` が登録されており、`server/config/auth.ts`（`defineAuthConfig`）と `client/config/auth.ts` で認証拡張を構成します。編集時は既存の `plugins` 配列を置き換えず、要素を追加して保持してください。

| ファイルまたは設定項目 | 用途 |
| --- | --- |
| `server/config/auth.ts` | `defineAuthConfig` でサインイン方式と Better Auth プラグインを構成する |
| `client/config/auth.ts` | 対応する Better Auth クライアントプラグインを登録する |
| `auth.emailAndPassword.enabled` | メールアドレスとパスワードによるサインインを有効にする |
| `auth.emailAndPassword.disableSignUp` | 招待制アプリ向けに自己登録を無効にする |
| `auth.passwordReset` | パスワード再設定（`enabled`、公開 URL、メーラーまたは `sendResetPassword`）を設定する |
| `secrets.keys` / `SECRETS_KEYS` | 認証署名やセッション鍵を導出する永続キーリング |
| `users.initialAdmin` | 初回シード実行前に初期管理者を構成する（本番環境ではプレースホルダー以外のパスワード指定が必須） |

公式 Better Auth プラグイン（`deviceAuthorization()` と `bearer()`、`twoFactor()`、`passkey()` など）を有効化する場合は、必要なテーブルやカラムをアプリの `database/main/migrations/` にマイグレーションとして追加します。プラグイン自身のマイグレーションを編集したり、Better Auth にテーブル変更を任せたりしないでください。

### ルートの保護とセッション参照

サーバー側では `@nocobase/app-plugin-authentication/server` から `authenticationToken` を解決し、認可ガードと入力検証の前に `auth.required()`（または `auth.optional()`）を適用します。

```ts
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';

const auth = container.resolve(authenticationToken);

router.get('/api/projects', auth.required(), async (c) => {
  const { user } = c.get('auth')!;
  return c.json({ actorId: user.id });
});
```

`/api` 配下にルートを配置しても自動的には認証されません。ブラウザ側のルートガード（`auth: 'required'`、`'guest'`、`'optional'`）は画面遷移の制御にとどまるため、保護対象 API は必ずサーバー側で `auth.required()` と業務権限を検証します。

クライアント側では `@nocobase/app-plugin-authentication/client` のフックを利用します。

- `useAuthentication()` は `{ client, session, isPending, refresh }` を返し、`useAuthenticationClient()` は Better Auth クライアントを返します。
- `useSignUpAvailable()` と `usePasswordResetCapability()` で登録や再設定 UI の表示有無を判定します。
- `@nocobase/app-plugin-authentication/client/actions` は `usePasswordLogin`、`usePasswordRegistration`、`usePasswordResetRequest`、`usePasswordReset` を提供し、エラーコードと多言語メッセージを統一的に扱えます。
- `client/plugins.ts` で `authentication({ signInButtons: ['github'], signInMethods: ['ldap'] })` を指定すると、**システム設定 › 認証** にログイン画面の表示状況が正しく反映されます。

`@nocobase/app-plugin-authentication/server` は次の信頼済みサーバー向けトークンも公開しています。

- `userAdministrationServiceToken`：低レベルのアカウント操作（`create`、`disable`、`enable`、`resetPassword`、`revokeSessions`、`remove`、`findPeopleByIds`）。
- `beforeUserRemovalToken`：アカウント削除前に同一トランザクションで走るクリーンアップフックの登録。
- `signInMethodsToken`：他プラグインが認証設定画面へ独自のサインイン方式行を登録するためのレジストリ。
- `Auth.withTransaction(tx, work)` と `Auth.pluginApi(pluginId)`：呼び出し元トランザクションに紐づけたユーザーとアカウントの型安全な操作。

## ユーザー管理の組み込み

`client/plugins.ts` と `server/plugins.ts` で Authentication と Authorization のあとに `@nocobase/app-plugin-users` を登録し、マイグレーションを適用します。プラグインは `/settings/users`（`USERS_ROUTE_ID`）、`/settings/users/create`、`/settings/users/:userId/edit` の各イジェクト可能ページと、公開の `/invite/:token` ページを提供します。

### アカウント管理、招待、個人設定

| 機能 | クライアントと HTTP API | サーバー契約 |
| --- | --- | --- |
| ディレクトリとアカウント管理 | `UsersClient`（`@nocobase/app-plugin-users/client`）、`/api/users/*` | `userManagementServiceToken`（`@nocobase/app-plugin-users/server/tokens`） |
| プロフィールとロールの一括保存 | `UsersClient.update(userId, { name?, email?, roleScopes? }, idempotencyKey)` / `PATCH /api/users/:userId` | 単一トランザクションでプロフィール更新とロールスコープ置換を実行 |
| メンバー招待 | `POST /api/users/invitations`、`POST .../resend`、`DELETE .../revoke`、`/invite/:token` | `UserManagementService.invite(...)`、`defineUsersConfig()`（`invitations.mailer`） |
| 独自ロールスコープ | `GET /api/users/options`、`PUT /api/users/:userId/roleScopes/:scope` | `userRoleScopeRegistryToken`（`assertCanAdminister`、`assertCanDelete`、`onDelete` を持つ `UserRoleScope`） |
| アカウント状態イベント | コミット後のベストエフォート購読 | `userAccountEventsToken.subscribe(listener)`（`disable`、`enable`、`delete`） |
| 個人設定 | `useUserPreference(key, { defaultValue })`（`/client/preferences`）、`/api/users/me/preferences` | `userPreferencesServiceToken`、バックグラウンドジョブ用の `resolveUserLocale(...)` |

すべての `/api/users` API は認証と `users` リソース上の権限（`view`、`invite`、`create`、`edit`、`disable`、`enable`、`assignRole`、`resetPassword`、`revokeSessions`、`delete`）を必要とします。アカウント作成には `create` と `assignRole` の両方が必要です。更新系リクエストは `Idempotency-Key` ヘッダー（`<13桁UNIXミリ秒>.<UUID v4>`）を受け付けます。

アカウント削除（`DELETE /api/users/:userId?confirm=true`）を有効にするには、`assertCanDelete` と `onDelete` を備えたロールスコープが必要です。削除後も履歴帰属のため無効化された ID が保持され、メールアドレスとユーザー名は予約状態のまま残ります。招待メールはアプリ設定の `mailers`（または通知履歴に資格情報を残さない従来の `sendTransient()`）を使い、権限のある招待者にはメール送信の成否にかかわらず共有可能な `inviteUrl` を返します。

### オプトインのデモアカウント投入

サンプルユーザーと直接ロール割り当ては、通常シードではなくサーバー ServiceProvider の `boot()` 内で `sampleDataToken` に登録し、`userManagementServiceToken` 経由で作成します。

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

### ユーザースコープで対象者を選択する

承認者、通知先、担当者などを設定する機能では、独自ピッカーを作らずに JSON 配列 `[{ type, params }]` としてユーザースコープを保存します。

- **クライアント**：`@nocobase/app-plugin-users/client` の `<UserScopePicker value={scope} onChange={setScope} />` を使います。既定では `users`（特定ユーザー）と `role`（単一または複数ロール）を提供し、`userScopeTypesToken` で条件タイプを追加できます。
- **サーバー**：実行時に `userScopeServiceToken` で有効なユーザー ID 一覧を解決します。

```ts
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server';

const userIds = await container
  .resolve(userScopeServiceToken)
  .resolve(record.approvers, { connection: transaction, subjectId: requesterId });
```

部門などの組織データを持つプラグインは、サーバーの `userScopeServiceToken.register(...)` とクライアントの `userScopeTypesToken.add(...)` に同じキーで条件タイプを登録します。

## 関連する認証拡張プラグイン

### LDAP と Active Directory（`@nocobase/app-plugin-auth-ldap`）

企業ディレクトリ（Active Directory や OpenLDAP）でのサインインには、`@nocobase/app-plugin-auth-ldap` を登録し、`server/config/index.ts` に `defineLdapConfig()`、`server/config/auth.ts` の `auth.plugins` に `ldap(runtime)` を追加します。

- `authLdapServiceToken` を通じて `testConnection(username?)`、`onBeforeSignIn(check)`、`onSignIn(listener)` を利用できます。
- サインイン時にディレクトリグループの DN を権限セットへマッピングします（定期的な全件同期は行いません）。
- クライアントの `useLdapSignInMethod()` と `useLdapLogin()` で `client/pages/auth/login.tsx` にタブを追加でき、`/settings/authentication/ldap` で読み取り専用の診断と接続テストを行えます。

### ワンタイム確認コードとステップアップ認証（`@nocobase/app-plugin-verification`）

SMS 確認コード、確認済み電話番号の紐づけ（`userPhones`）、重要操作のステップアップ確認には、認証と通知プロバイダーのあとに `@nocobase/app-plugin-verification` を導入して登録します。

- `server/config/` で `defineVerificationConfig(...)` を宣言し、SMS チャネルとレート制限を構成します（複数インスタンスでは Redis 共有キャッシュを使用）。
- `verificationServiceToken` から `registerScene`、`verify`、`registerStepUpPurpose`、`consumeStepUp`（`X-Verification-Token` ヘッダー消費）を呼び出します。
- 確認コードは必ず `sendTransient()` で送信され、通知履歴スナップショットには保存されません。

## シナリオと Coding Agent プロンプト

### 例：招待制ワークスペースとロール連動のメンバー管理

```text
@nocobase/app-plugin-authentication と @nocobase/app-plugin-users を使い、このアプリを
招待制にしてください。既存の Better Auth 拡張とシークレット設定を保持したまま、サーバー側で
自己登録を無効化し、client/pages/auth/ の登録導線も整合させてください。
UsersClient を使ってメンバー招待と割り当て可能ロール選択を実装し、メール送信不可時に共有できる
inviteUrl を含めて宛先ごとの結果を表示してください。
直接の自己登録が拒否されること、新規と既存ユーザーの招待承諾、一般メンバーによる /api/users の
403 拒否、アカウント無効化時の即時セッション失効を検証してください。
```

**完了条件**：サーバー側で自己登録リクエストが拒否され、招待されたメンバーが想定ロールで参加でき、一般メンバーによる管理 API 呼び出しが `403` になること。

## 開発上の制約と検証

- **クライアントとサーバーの認証拡張を対で更新する**：再起動や複数インスタンス展開に備え、`SECRETS_KEYS` と信頼済みオリジンを維持してください。
- **認証テーブルへ直接書き込まない**：アプリ固有のユーザー属性は `userId` で紐づく別テーブルに保存し、管理画面で扱う場合は `usersListUsers`、`usersGetUser`、`usersCreateUser`、`usersUpdateUser` をイジェクトして拡張します（[プラグインのイジェクトと上書き](../../plugins/delivery/source-customization.md)を参照）。
- **ステータスコードと失効動作を検証する**：未認証アクセスは `401 AUTHENTICATION_REQUIRED`、権限不足は `403` を返します。無効化直後に HTTP セッション、API キー、リアルタイム接続がすべて拒否されることを確認してください。
- **招待の作成とメール配送を区別する**：再試行前に宛先ごとの結果を確認し、招待の再発行で古いリンクが無効になることを検証します。システム招待メールは[メールとメールボックス同期](notifications.md)の個人メールボックスを必要としません。

関連ガイド：[権限とデータアクセスルール](authorization.md)、[API キー](authentication.md)、[プラグイン管理](../../plugins/delivery/build-and-publish.md)、[アプリの開発を続ける](../../../getting-started/develop-your-first-app.md#改善して開発を続ける)、[テストと検証](../testing.md)。
