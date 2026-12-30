---
title: 認証
metaDescription: "NocoBase 3 サーバー側での 4 段階ルート認証ガード、宣言的ホットリロード対応の auth.authenticators（組み込みの二要素認証、パスキープラグイン、プロフェッショナル版の Feishu/DingTalk/WeCom プラグインを含む）、API キーとサービスアカウント、ユーザー管理とユーザースコープ選択、LDAP、検証コード、Enterprise プラットフォーム SSO 拡張の統合方法を解説します。"
---

NocoBase 3 のデフォルトテンプレートでは、本人認証、API キー、メンバー管理をプリインストール有効化された 3 つのコアプラグインに分割し、「リクエスト元は誰か」および「どの認証情報でアクセスしているか」を担います。ログイン後のページ入場、操作、行レベルのデータ境界は [認可](authorization.md) が担当します。

> [!TIP]
> 管理画面から認証方式の設定やメンバー管理を行う手順は [認証](../../../manual/foundation/authentication.md) と [ユーザー](../../../manual/foundation/users.md) を参照してください。フロントエンドでのセッション取得、ログインアクション Hook の呼び出し、ページルートガードの設定については [認証と認可](../client/auth.md) をご覧ください。

## コアプラグインと責務境界

| プリインストールプラグイン | プラグインの責務 | アプリの責務 |
| --- | --- | --- |
| `@nocobase/app-plugin-authentication` | Better Auth ランタイム、`user`、`session`、`account`、`verification`、`deviceCode`、`twoFactor` のマイグレーション、`/api/auth/*` と `/api/authentication/*`、イジェクト可能な `/settings/authentication` と `/me/security`、クライアントのセッションおよびログイン Hook | `server/config/auth.ts`、`client/config/auth.ts`、ゲストページ（`/login`、`/register`、`/forgot-password`、`/reset-password`、`/device`）、`secrets.keys`、追加 Better Auth プラグイン用マイグレーション |
| `@nocobase/app-plugin-api-keys` | `apikey` テーブルのマイグレーション、個人およびシステム API キー API、`/settings/api-keys` と個人キーパネル、`requireSignInSession()`、キー用サービストークン | `server/config/api-keys.ts`、必要に応じた有効期限や未使用停止ポリシーの調整、ユーザー物理削除時の関連キー削除 |
| `@nocobase/app-plugin-users` | `/api/users/*`、`/api/users/invitations/*`、`/api/users/me/preferences/*`、`/api/users/scopes/*`、イジェクト可能な `/settings/users` と `/invite/:token`、既定の `app` ロールスコープ | `server/config/users.ts`、カスタム `UserRoleScope`（削除時クリーンアップを含む）、`userId` で紐づく業務プロフィールテーブル、サンプルデモアカウント |

## ルート保護とセッション取得

### 4 段階の認証ガード

`/api` 配下にルートをマウントしただけでは自動的に認証されず、フロントエンドのルートガードも画面遷移体験のためのものに過ぎません。保護すべきサーバー API ごとに、該当段階の認証ミドルウェアを明示的にマウントする必要があります。

| ガード構成 | 許可される認証情報 | 拒否ステータスコードと適した用途 |
| --- | --- | --- |
| `auth.required({ scopedKeys: true })` | ブラウザ Cookie、CLI Bearer、認可済みのスコープ付き / システム API キー、Agent `runToken` | 通常の業務 API。`scopedKeys` を許可していない場合は `403 SCOPED_KEY_FORBIDDEN` |
| `auth.required()` | ブラウザ Cookie、CLI Bearer、無制限の個人キー（`allowSameAsMe` 有効時のみ） | すべてのスコープ付きキー、すべてのサービスアカウントキー、Agent `runToken` を拒否（`403 SCOPED_KEY_FORBIDDEN`） |
| `auth.required()` + `requireSignInSession()`（`@nocobase/app-plugin-api-keys/server`） | ブラウザ Cookie、CLI Bearer | 無制限の個人キーを含むあらゆる API キーを拒否（`403 API_KEY_SESSION_FORBIDDEN`）。個人設定やセキュリティ設定 API に適します |
| `auth.required()` + `requireBrowserSession(auth)`（`@nocobase/app-plugin-authentication/server/route-kit`） | ブラウザ Cookie セッションのみ | API キー、Bearer トークン、発行済み認証情報を拒否（`403 AUTHENTICATION_BROWSER_SESSION_REQUIRED`）。ブラウザ対話プロトコルのステップに適します |

`auth.required({ scopedKeys: true })` を通じてスコープ付きキーや CLI へ API を開放する場合は、`authz.guard(...)` と組み合わせ、さらに `describeRoute()` で `security: credentialRouteSecurity` と `cliRoute({ action })` を宣言します（認証方式の宣言が欠けていると `403 CREDENTIAL_NOT_ACCEPTED` が返ります）。

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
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
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { actionAccess } from '@nocobase/authorization/core';
import { Hono } from 'hono';
import { z } from 'zod';

const ORDERS_VIEW = actionAccess('orders', 'view');

const OrderSummarySchema = z.object({
  id: z.string(),
  viewerId: z.string(),
});

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const router = new Hono<AuthEnv & AuthorizationEnv>();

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
        200: listResponse(OrderSummarySchema),
        ...apiErrorResponses,
      },
    }),
    async (c) => {
      const { user } = c.get('auth')!;
      return c.json({
        data: [{ id: 'ord_001', viewerId: user.id }],
        meta: { page: 1, pageSize: 20, total: 1 },
      });
    },
  );

  return router;
});
```

### 実行時のセキュリティ境界とサーバーの信頼済み操作

認証に関わるルートやバックグラウンドジョブを書く際は、次の 2 つの実行時ルールに注意してください。

- **Cookie 書き込み時の CSRF 検証**：`auth.required()` と `auth.optional()` は、Cookie を伴うすべての非安全メソッドリクエストで `Origin` を強制検証します（`skip` 判定より前に実行されます）。オリジンが一致しない場合は `403 INVALID_CSRF_ORIGIN` を返します。
- **リアルタイム状態検証と動的アクション検証**：`Auth.getSession()` は常に Cookie キャッシュをバイパスして `disabledAt` / `deletedAt` をリアルタイムに確認します。アカウントを無効化すると、HTTP セッション、API キー、リアルタイム接続がすべて即座に失効します。動的なアクションに対して発行済み認証情報を検査する場合は、`credentialHolds(auth, action)` を呼び出します。

`@nocobase/app-plugin-authentication/server` は次の信頼済みサーバー入口もエクスポートしています。

- `userAdministrationServiceToken`：低レベルなアカウントライフサイクル操作（`create`、`disable`、`enable`、`resetPassword`、`revokeSessions`、`remove`、`findPeopleByIds`）。
- `beforeUserRemovalToken`：低レベルなアカウント削除の直前に、同一データベーストランザクション内で実行するクリーンアップフックを登録します。
- `signInMethodsToken`：プラグインから認証設定ページへ追加のログイン方式行を登録したり、既定エントリを非表示にしたりします。
- `Auth.withTransaction(tx, work)`、`Auth.pluginApi(pluginId)`、`Auth.signInUser(...)`：呼び出し側のトランザクション内で型付きアカウント操作や信頼済みサインインを実行します。

フロントエンドでのセッション状態取得、ユーザー登録・パスワード再設定可否の判定、ヘッドレスのログインアクション Hook の呼び出しは、すべて `@nocobase/app-plugin-authentication/client` と `@nocobase/app-plugin-authentication/client/actions` に集約されています。使い方とよくある注意点は [認証と認可](../client/auth.md) を参照してください。

## 認証方式とセキュリティ境界の設定

### 宣言的 auth.authenticators とライブホットリロード

デフォルトテンプレートの `server/config/auth.ts` は `defineAuthConfig()` を使用し、純粋なデータとして `defaults.authenticators` を宣言します。一方 `client/config/auth.ts` は空オブジェクトを返す `defineAppConfig((_runtime) => ({}))` のまま維持します。各認証器のクライアント機能はプラグインが自動登録するため、`plugins` 配列を手動で保守する必要はありません。

```ts
// server/config/auth.ts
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
      'two-factor': {
        type: 'two-factor',
        enabled: false,
        issuer: 'NocoBase',
        trustDeviceDays: 30,
      },
      'api-key': { type: 'api-key', enabled: true },
      device: {
        type: 'device-authorization',
        enabled: true,
        verificationUri: '/device',
        expiresIn: '10m',
        interval: '5s',
        clientIds: ['nocobase-cli'], // デフォルトテンプレートでは package.json の nocobase.cli.auth.clientId も併せてマージされる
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

宣言的認証器の主な挙動は次のとおりです。

- **組み込み種別とライブ反映**：組み込みで `username`、`two-factor`（TOTP 二要素認証、`twoFactor` テーブルマイグレーション同梱、既定は無効、管理者は **システム設定 › 認証** から有効化可能）、`device-authorization`（CLI が `/device` 経由でログインするための方式、既定で有効かつマイグレーション同梱）、`bearer`、`social`（`github`、`google`、`microsoft`、`apple`、`gitlab`、`discord`、`slack`、`wechat`、`line`）、`oidc`、および `@nocobase/app-plugin-api-keys` が登録する `api-key` をサポートします。`config.yml`、環境変数、または **システム設定 › 認証** の 2 ペイン画面（**Authenticators** / **Sessions & security**）で `auth.authenticators.*` を変更したり、`auth.emailAndPassword.enabled` を切り替えたりすると、`Auth.reconfigure()` により再起動なしで即座に反映されます。単独でログインできる最後の方式を無効化または削除しようとすると、`400 AUTHENTICATION_LAST_SIGN_IN_METHOD` で拒否されます。
- **優先順位と障害分離**：コード側の `auth.plugins` と `auth.socialProviders` は同じ ID を持つ宣言的エントリより常に優先されます。単一の宣言的認証器に設定エラーがあっても、破損したエントリだけが分離スキップされ、メール・パスワードログインは影響を受けません。
- **管理対象アカウントの紐付け原則**：管理対象のソーシャル認証器や OIDC 認証器は、ログイン時にメールアドレスの一致だけで既存アカウントを自動統合しません。ログイン済みユーザーが `/me/security` から明示的に連携した場合のみ紐付けが行われます。

### 主要なデプロイ設定とマルチインスタンスセッションキャッシュ

| 設定パス / 環境変数 | 役割と注意点 |
| --- | --- |
| `secrets.keys` / `SECRETS_KEYS` | 永続化すべき鍵リング。Better Auth のバージョン付き署名鍵はここから派生します（`auth.secret` は旧設定向けのフォールバックのみ）。本番環境では再起動後に全員のセッションが失効しないよう必ず永続化してください |
| `app.publicOrigin` / `APP_PUBLIC_ORIGIN` | 外部公開の完全なオリジン（プロトコルとポートを含み、**ベースパスは含めない**）。パスワード再設定リンク、OAuth コールバック、Origin 検証に使用されます |
| `auth.emailAndPassword.enabled` / `disableSignUp` | メール・パスワードログインの有効化と自己登録の無効化を制御します（招待制アプリでは `disableSignUp` を `true` に設定します） |
| `auth.passwordReset.enabled` / `mailer` / `template` | 自動パスワード再設定の有効化、アプリ共有メーラー名の指定（`mailers` セクションを参照）、テンプレート指定を行います。独自の送信コールバックは `auth.emailAndPassword.sendResetPassword` に設定します |
| `users.initialAdmin` | 初回 Seed 実行前に設定する初期管理者アカウント。本番環境では必ず明示的に設定し、プレースホルダーパスワードを使わないでください |

マルチインスタンス構成では、[キャッシュ](cache.md) に共有ドライバー（Enterprise の Redis など、`caching.describe().sharing === 'shared'`）が設定されていれば、`AuthenticationProvider` が自動的に Better Auth へ `secondaryStorage` を接続します。Cookie プレフィックスもアプリ名、ベースパス、ポートごとに自動分離されます。Better Auth の `openAPI()` プラグインは未認証で `/api/auth/reference` を公開してしまうため、サーバー側には絶対に導入しないでください。

### カスタム認証器、パスキー、ネイティブ Better Auth プラグインの拡張

- **推奨：カスタム宣言的認証器タイプを登録する**：プラグイン側で `defineAuthenticatorVariant()`（`@nocobase/app-plugin-authentication/server`）により設定バリアントを宣言し、サーバー側 `boot()` で `authenticatorTypesToken.register(...)` を使ってビルダーを登録、クライアント側で `clientAuthenticatorTypesToken` により対応アダプターを登録することで、ライブホットリロードと認証設定ページへ統合できます。
- **パスキープラグイン**（`@nocobase/app-plugin-auth-passkey`）：既定テンプレートにプリインストールされていますが、登録はされていません（`pluginPolicy: "preinstall-only"`）。`pnpm nocobase plugin register auth-passkey` を実行すると `server/plugins.ts` と `client/plugins.ts` に追加されます。再起動して `202612290002_create_passkey` マイグレーションの実行を確認したら、**システム設定 › 認証** の `+` から `type: 'passkey'` の認証器を追加するか、`config.yml` の `auth.authenticators.passkey` で `rpName`、`rpID`、`origin` を設定します。画面と API で変更できるのは `rpName` だけで、`rpID` と `origin` はデプロイ設定でのみ指定できます。パスキーは「単独でログインできる最後の方式」には数えられず、ログイン時に 2FA を要求せず、API キーからはアクセスできません。アプリ側で `passkey()` を呼び出したり、マイグレーションを自作したりする必要はありません。
- **未組み込みのネイティブ Better Auth プラグインを導入する**：宣言的プラグインとしてまだ提供されていない公式 Better Auth 拡張が必要な場合に限り、`server/config/auth.ts` の `auth.plugins` と `client/config/auth.ts` にペアで設定し、`database/main/migrations/` に必要なテーブルやカラムのマイグレーションを手動で記述します。プラグイン同梱のマイグレーションを変更したり、Better Auth に自動でテーブルを変更させたりしないでください（二要素認証は `type: 'two-factor'` として組み込み済みで、パスキーは `@nocobase/app-plugin-auth-passkey` が提供します）。

## API キーとサービスアカウント

### 個人キーとサービスアカウント

`@nocobase/app-plugin-api-keys` は 2 種類のキーと 2 種類のアカウントを区別します。

- **個人スコープ付きキー**：自然人ユーザーが `/me/security` または API キー管理画面から発行し、リクエスト時に `x-api-key` ヘッダーで送信します。実効権限は本人の現在ロールとキーで選択されたスコープの積集合で制限されます。
- **システム API キーとサービスアカウント（`user.kind === 'service'`）**：サーバー間連携や自動化スクリプト向けで、`isServiceAccount(user)` で判別します。サービスアカウントは対話ログインできず（ログイン試行は `403 SERVICE_ACCOUNT_NO_LOGIN`）、パスワードや OAuth 連携を持たず、システム API キーのみでアクセスし、全レコードまたは明示オブジェクト一覧のデータ範囲のみをサポートします。

### ポリシー設定、セキュリティ上の注意、クリーンアップ

デフォルトテンプレートの `server/config/api-keys.ts` は `defineApiKeysConfig()`（`@nocobase/app-plugin-api-keys/config`）を呼び出します。オンラインホットリロードに対応したルール項目は次のとおりです。

| 設定項目 | 既定値 | 説明 |
| --- | --- | --- |
| `apiKeys.allowSameAsMe` | `false` | 「本人と同じ権限」の無制限個人キー発行を許可するかどうか（本番環境では `false` 維持を推奨） |
| `apiKeys.personalMaxDays` | `0`（無制限） | 個人キーの最長有効期間（`1..365` 日。設定上の `0` または `null` はいずれも無制限を意味し、API と UI では `null` として表示されます） |
| `apiKeys.personalDefaultDays` | `90` | 個人キー作成時の既定有効期間（`personalMaxDays` を超えないこと） |
| `apiKeys.idleDisableDays` | `0`（無効） | 長期未使用により自動無効化するまでの日数（`8..365` 日。`0` または `null` で無効） |

`systemApiKeyRoutes`、`keyAdministrationRoutes`、`inboxChannel` などのスイッチ変更には再起動が必要です。

> [!WARNING]
> **`allowSameAsMe: true` を安易に有効にしないでください**：API キーは `x-api-key` を使い、CLI の `/device` セッションは `Authorization: Bearer` を使います。無制限の個人キーを有効にすると、そのキーから `GET /api/auth/list-sessions` を呼び出して生のセッショントークンを読み取り、`Authorization: Bearer` によって完全なログインセッションへ昇格できてしまいます。

サーバー側では `@nocobase/app-plugin-api-keys/server` から `scopedApiKeysToken`、`systemApiKeysToken`、`memberApiKeysToken`、`idleApiKeysToken` を解決できます。ユーザーを無効化すると、リアルタイム状態検証によりその API キーも即座に失効します。低レベルの `userAdministrationService.remove()` でユーザーを物理削除する場合は、`beforeUserRemovalToken` 内で `removeUserApiKeys(connection, userId, configIds)` を呼び出してキーレコードも併せて削除してください。

## ユーザー管理、招待、ユーザースコープ

### アカウント管理、招待、境界制約

`@nocobase/app-plugin-users` は `server/plugins.ts` と `client/plugins.ts` で Authentication、Authorization、API Keys の後に登録され、イジェクト可能な `/settings/users`、`/settings/users/create`、`/settings/users/:userId/edit`、および公開招待ページ `/invite/:token` を備えています。

| 機能 | HTTP API とアクセス要件 | サーバー入口 |
| --- | --- | --- |
| アカウント一覧と管理 | `/api/users/*`（認証と該当 `users` リソース権限が必要、書き込み操作は `Idempotency-Key` **必須**） | `userManagementServiceToken`（`@nocobase/app-plugin-users/server/tokens`） |
| プロフィールとロールの原子保存 | `PATCH /api/users/:userId`（`Idempotency-Key` 必須） | 同一トランザクション内でプロフィールと複数スコープのロールを更新 |
| 招待の作成、再送、取消 | `POST /api/users/invitations`、`POST /api/users/invitations/:invitationId/resend`、`DELETE /api/users/invitations/:invitationId` | `UserManagementService.invite(...)`、`defineUsersConfig()`（`invitations.mailer`） |
| 招待の照会と受諾 | `POST /api/users/invitations/lookup`（公開）、`POST /api/users/invitations/accept`（`auth.optional()`） | 新規・既存ユーザーが招待トークンで参加しロールを割り当て |
| カスタムロールスコープ | `GET /api/users/options`、`PUT /api/users/:userId/roleScopes/:scope` | `userRoleScopeRegistryToken`（`assertCanAdminister`、`assertCanDelete`、`onDelete`） |
| アカウント状態イベント | コミット後のベストエフォート通知 | `userAccountEventsToken.subscribe(listener)`、イベント種別は `'disabled' \| 'enabled' \| 'deleted'` |
| 個人設定 | `/api/users/me/preferences/*`（`auth.required()` + `requireSignInSession()`、`users` 権限不要） | `userPreferencesServiceToken`、`resolveUserLocale(...)` |

運用上の 3 つの重要な境界は次のとおりです。

- **`Idempotency-Key` 必須**：デフォルトテンプレートで `repositoryIdempotencyToken` が有効になっている場合、標準的なユーザー書き込み API（作成、編集、削除、無効化、有効化、ロール置換、パスワード再設定、セッション失効）で `Idempotency-Key` が欠けていると、即座に `400 OPERATION_KEY_REQUIRED` が返ります。招待 API と個人設定 API ではこのヘッダーは不要です。
- **アカウント削除の前提条件**：組み込み既定の `app` ロールスコープは `assertCanDelete` のみを実装しており、業務テーブルを掃除する `onDelete` は未実装です。そのため、アプリのロールスコープで両方を実装するまで `DELETE /api/users/:userId?confirm=true` を直接呼ぶと `400 USER_DELETION_NOT_CONFIGURED` が返ります。管理側からの削除後も業務上の外部キー整合性を保つために無効化済みの履歴アカウントが残り、元のメールアドレスとユーザー名は再利用できません。
- **招待の再送とリンク返却**：招待メールはアプリ共有の `mailers` を優先利用します。`resend` を呼んだ際、共有可能な `inviteUrl` が返るのは `invitation.data` が空かつ元の招待者本人である場合のみです。

> [!IMPORTANT]
> **認証プラグイン同梱テーブルの構造を直接変更しないでください**：業務側でメンバーの拡張項目（社員番号、役職、承認設定など）を追加したい場合は、必ず独立した業務テーブルを作成して `userId` で紐付けてください。メンバー管理画面や API の挙動をカスタマイズする場合は、[ソースコードカスタマイズ](../../plugins/delivery/source-customization.md) により該当ユニットをイジェクトしてください。

### サンプルデータでのデモアカウント初期化

デモアカウントと直接ロール割り当ては、サーバー Provider の `boot()` で `sampleDataToken` に登録します（通常の Seed は制限付きデータベースコンテキストで実行されるため、完全な業務サービスを呼び出せません）。

```ts
// server/providers/demo-users.ts
import type { Application } from '@nocobase/app-server/application';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import { ServiceProvider } from '@nocobase/service-provider';

export class DemoUsersProvider extends ServiceProvider<Application> {
  readonly name = 'demo-users';

  boot(): void {
    const container = this.app.container;

    container.resolve(sampleDataToken).register({
      name: 'sales/demo-users',
      packageName: 'my-app', // アプリの package.json に記載されたパッケージ名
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
  }
}
```

### ユーザースコープ選択と個人設定

承認者、通知宛先、コラボレーターなどのルールを業務で設定したい場合は、標準 JSON 配列 `[{ type, params }]` をそのまま保存し、ユーザースコープ機能を再利用します。

- **サーバー側の解決と拡張**：`@nocobase/app-plugin-users/server/tokens` から `userScopeServiceToken` を解決し、`resolve()`、`validate()`、`explain()` を呼び出して有効メンバー ID を算出します。組織系プラグインでは `register()` で条件タイプを拡張できます（組み込みは `users` と `role`）。

```ts
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server/tokens';

// サーバー側の Service やルートハンドラーでユーザースコープを解決する
const userIds = await container
  .resolve(userScopeServiceToken)
  .resolve(record.approvers, {
    connection: transaction,
    subjectId: requesterId,
  });
```

- **個人設定とフロントエンド連携**：バックグラウンドジョブから通知やメールを送信する際は、`@nocobase/app-plugin-users/server` の `resolveUserLocale(...)` で受信者の優先言語を取得します。フロントエンドでは `@nocobase/app-plugin-users/client` の `<UserScopePicker />` と `@nocobase/app-plugin-users/client/preferences` の `useUserPreference(key, { defaultValue })` を利用できます。

## オプションおよび Enterprise 認証拡張

### プロフェッショナル版の業務プラットフォーム認証と通知（Feishu / DingTalk / WeCom）

プロフェッショナル版とエンタープライズ版のアプリテンプレートには、`@nocobase/app-plugin-feishu`（`type: 'feishu'`）、`@nocobase/app-plugin-dingtalk`（`type: 'dingtalk'`）、`@nocobase/app-plugin-wecom`（`type: 'wecom'`）がプリインストールされています。いずれも `edition: "pro"` かつ `pluginPolicy: "preinstall-only"` で、テーブルは作成しません。登録するまでは、`@nocobase/im-platform` が認証設定ページの `+` メニューに有効化コマンドを表示します。

- **登録と設定**：`pnpm nocobase plugin register feishu`、`dingtalk`、`wecom` のいずれかを実行し（サーバーとクライアントのエントリが自動で登録されます）、再起動します。その後、**システム設定 › 認証** でオンライン設定すると即座に反映されます。`config.yml` の `auth.authenticators.<name>` で宣言し、`defineAuthConfig({ env: ... })` で環境変数からシークレット（`appSecret` / `clientSecret` / `secret`）を渡すこともできます。
- **複数アプリとクライアント内の自動ログイン**：いずれも同じプラットフォームに複数の認証器を設定できますが（`multiple: true`）、クライアント内での自動ログインを有効にできるのはプラットフォームごとに 1 つだけです（Feishu と WeCom は `inApp.enabled: true`、DingTalk は `inApp.mode: 'oauth' | 'microapp'`）。DingTalk で `signUp: 'create'` または `inApp.mode: 'microapp'` を使う場合は `corpId` が必須です。
- **対応する通知チャネル**：各プラグインは同じタイプの通知チャネルも登録します（`notification.channels.<name>` の `type` は `feishu` / `dingtalk` / `wecom`、`authenticator` フィールドで認証器名を指定）。チャネルは認証器の認証情報をそのまま利用し、参照されている間はその認証器を削除できません。

### LDAP と Active Directory

OpenLDAP や Active Directory を接続する場合は、`@nocobase/app-plugin-auth-ldap` を登録し、`server/config/ldap.ts` に `defineLdapConfig()` を追加した上で、`server/config/auth.ts` の `defaults` を関数形式に変更して `ldap(runtime)` を組み込みます。

```ts
// server/config/auth.ts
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

- クライアント側では `client/plugins.ts` に `authentication({ signInMethods: ['ldap'] })` を渡し、`useLdapSignInMethod()` と `useLdapLogin()` をログインページへ組み込みます。
- 既定では平文の `ldap://` を拒否します（明示的に `allowInsecureTransport: true` を設定しない限り `ldaps://` または StartTLS を使用してください）。`authLdapServiceToken`（`testConnection`、`onBeforeSignIn`、`onSignIn`）を提供し、ログイン時にディレクトリグループ DN を権限セットへマッピングできます。

### 検証コードと機密操作のステップアップ検証

SMS 検証コード、電話番号の紐付け（`userPhones`）、機密操作の二次確認（step-up）が必要な場合は、認証、API キー、通知の各プラグインの後に `@nocobase/app-plugin-verification` を登録します。

- `defineVerificationConfig(...)` で SMS チャネルとレート制限を設定します（マルチインスタンス構成では共有 [キャッシュ](cache.md) でカウントを共有する必要があります）。
- `verificationServiceToken` を解決して業務シーンの登録（`registerScene`）、検証コードの照合（`verify`）、または `registerStepUpPurpose` と `consumeStepUp` による `X-Verification-Token` ヘッダー消費を行います。
- プラグインは 4 つの API とクライアント Hook を提供しますが、完成済み画面や SMS ログイン・パスワード再設定ルートは同梱しません。検証コードは必ず `sendTransient()` で送信され、データベースには一切永続化されません。

### Enterprise プラットフォーム SSO とアイデンティティプロバイダー

Enterprise のマルチアプリ構成では、メインアプリで `@nocobase/app-plugin-identity-provider`（`defineSsoConfig`、`identityAuthPlugins`）を内部 OIDC アイデンティティプロバイダーとして有効にし、子アプリで `@nocobase/app-plugin-platform-sso`（`platformAuthOptions`、`signInMethodsToken.hideProvider`）を有効にすることで、プラットフォームのシングルサインオンをスムーズに引き継げます。この仕組みはプラットフォーム内の親子アプリ統合ログイン向けであり、外部 IdP 接続用の汎用 `oidc` 宣言的認証器とは互いに独立しています。

## 関連ドキュメント

- ページと操作権限、4 層データルール、ルート認可ガード：[認可](authorization.md)
- カスタム API ルート、入力検証、べき等書き込み、OpenAPI 契約：[ルート](routes.md)
- フロントエンドのセッションフック、ログインアクション、ルートガード：[認証と認可](../client/auth.md)
- 認証やユーザー管理の画面と API をソースコードカスタマイズする：[ソースコードカスタマイズ](../../plugins/delivery/source-customization.md)
- 管理画面でのログイン方式、API キー、メンバーアカウント管理：[マニュアル › 認証](../../../manual/foundation/authentication.md)、[マニュアル › ユーザー](../../../manual/foundation/users.md)
