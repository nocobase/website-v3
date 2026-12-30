---
title: 認証と認可
metaDescription: "NocoBase 3 クライアントでのセッション状態・認証機能フラグ・ヘッドレス認証 Hook、pageAccess と actionAccess によるルートガード、useCan でのボタン制御、ロールおよび API キーエディタの拡張を解説します。"
---

クライアントの認証と認可は `@nocobase/app-plugin-authentication/client` と `@nocobase/app-plugin-authorization/client` が担います。フロントエンドのガードやボタン非表示は UI 体験とメニュー整理のためのものであり、すべてのデータ読み書きはサーバー側で独立して検証する必要があります（[サーバー認証](../server/authentication.md)・[サーバー認可](../server/authorization.md)）。

## セッション状態、機能フラグ、ヘッドレス認証 Hook

### useAuthentication、signedOut、セッション識別子

`@nocobase/app-plugin-authentication/client` からセッション関連 Hook を呼び出します。

```tsx
import {
  useAuthentication,
  useAuthenticationClient,
  useSessionIdentity,
} from '@nocobase/app-plugin-authentication/client';

export function AccountMenuFooter() {
  const { session, isPending, refresh, signedOut } = useAuthentication();
  const authClient = useAuthenticationClient();
  // "${userId}:${sessionId}" 文字列または null（オブジェクトではない）
  const sessionKey = useSessionIdentity();

  const handleSignOut = async () => {
    await authClient.signOut();
    // サインアウト確定後は refresh() ではなく必ず signedOut() を呼ぶ
    signedOut();
  };

  if (isPending || !session) return null;
  return (
    <button type="button" data-session={sessionKey ?? ''} onClick={handleSignOut}>
      Sign out ({session.user.name})
    </button>
  );
}
```

利用時は次の 3 点に注意してください。

1. **`signedOut()` と `refresh()` の違い**：`refresh()` が `session` をクリアするのは `401` または `data: null` の場合のみです。`5xx`・`429`・ネットワーク障害時は **既存の `session` を保持したまま** `SessionReadError` を送出します。サインアウト確定後は必ず `signedOut()` を呼びます。
2. **`useSessionIdentity()` の戻り値は複合文字列**：`${session.user.id}:${session.session.id}` または `null` を返します（キャッシュキーや React `key` 用）。
3. **`adoptSession(token)`**：`pendingSessionToken` と組み合わせて段階的サインインやデバイス承認時のセッション引き継ぎを行います。

### サインアップ可否、パスワード再設定機能、アクション Hook

アクション Hook は `@nocobase/app-plugin-authentication/client` と `@nocobase/app-plugin-authentication/client/actions` の双方からエクスポートされます。

```tsx
import {
  usePasswordResetCapability,
  usePasswordSignInAvailable,
  useSignUpAvailable,
} from '@nocobase/app-plugin-authentication/client';
import {
  useAuthenticationErrorResolver,
  usePasswordLogin,
} from '@nocobase/app-plugin-authentication/client/actions';

const passwordSignInAvailable = usePasswordSignInAvailable(); // boolean（オンラインの切り替えに追従）
const signUpAvailable = useSignUpAvailable(); // config.public 由来の boolean
const resetCapability = usePasswordResetCapability(); // クエリオブジェクト（boolean ではない）
const canResetPassword = resetCapability.data?.passwordResetAvailable === true;

const login = usePasswordLogin(); // '@' を含めば signIn.email、それ以外は signIn.username
const resolveAuthError = useAuthenticationErrorResolver();
```

- **`usePasswordResetCapability()` を真偽値として直接判定しない**：`GET authentication/capabilities`（`ApiClient` ごとに WeakMap で 60 秒キャッシュ）のクエリオブジェクト `{ data?: { passwordResetAvailable: boolean }, isPending, isError, refetch }` を返すため、必ず `resetCapability.data?.passwordResetAvailable === true` で判定します。
- パスワードログインがオンラインで無効化されると `usePasswordSignInAvailable()` は `false` を返すため、独自のログイン画面ではそれに合わせてパスワードフォームを非表示にします。組み込みの二要素認証チャレンジの状態は `useTwoFactorChallenge()` で取得できます。他に `usePasswordRegistration()`、`usePasswordResetRequest()`、`usePasswordReset()` を備えます。

### 動的ログイン方式、認証器登録、プラグイン拡張

既定ログイン画面（`client/pages/auth/login.tsx`）は `useAuthenticatorSignInMethods()` と `useAuthenticatorSignInButtons()` でサーバー側の有効認証器（`GET authentication/signIn`）を自動取得し、OAuth コールバック `?error=...` のトースト通知やアプリ内自動 SSO（`inApp.match()` / `inApp.signIn()`）も処理します。

- **`authentication({ signInButtons, signInMethods })` の使いどころ**：動的ログイン Hook を使う場合は **省略したまま** にしておけば、システム設定で有効化した認証器が自動反映されます。固定リストをハードコードした独自ログイン画面でのみ指定します。
- **カスタム認証器、プレースホルダー、Better Auth クライアントプラグインの拡張**：プラグインの `boot()` で `clientAuthenticatorTypesToken` に認証器型（`clientPlugin`・`signInForm`・`onSignInClick`・`inApp`・`accountSecurityPanel`・`settingsForm`）を登録し、`AuthClientPluginRegistry` をモジュール拡張します。パスキーやプロフェッショナル版の業務プラットフォーム用プラグインのように、プリインストール済みでも既定では登録されていない認証器プラグインについては、`authenticatorPlaceholdersToken` を使って **システム設定 › 認証** の `+` メニューにコピー可能な 1 行の有効化コマンドを表示できます。サーバープラグインを登録すると、完全なフォームに切り替わります。

```ts
declare module '@nocobase/app-plugin-authentication/client' {
  interface AuthClientPluginRegistry {
    customSso: ReturnType<typeof customSsoClientPlugin>;
  }
}
```

アカウントとセキュリティ画面の `<AuthenticatorSecurityPanels />` が認証器パネルを集約し、`AuthenticationGuard`・`RequiredAuthentication`・`GuestAuthentication` が `/login?redirect=<encodedPath>` の往復遷移を管理します。

## フロントエンドのルートガードとページ権限

### 6 種類のルート宣言と予約パス

`pageAccess` と `actionAccess` は **`@nocobase/app-client/plugins`** からエクスポートされます（`@nocobase/app-client` ルートではありません）。ポータル向け `definePortalRoutes` はエンタープライズ版プラグイン **`@nocobase/app-plugin-multi-portal/client/routes`** のエクスポートです。

| ルート種別 | ヘルパー | `auth` | 推奨 `authz` |
| --- | --- | --- | --- |
| ゲスト画面（ログイン・登録・再設定） | `defineAppRoutes` | `'guest'`（予約パス必須） | 省略（既定 `'skip'`） |
| 公開・半公開画面（例：`/device`） | `defineAppRoutes` | `'optional'` | 省略（既定 `'skip'`） |
| メイン業務画面 | `defineAppRoutes` | `'required'` | `pageAccess('orders')` |
| システム設定画面 | `defineSystemSettingsRoutes` | `'required'` | `pageAccess('settings.orders')` |
| 個人設定画面（`/me/*`） | `definePersonalSettingsRoutes` | `'required'` | 省略（既定 `'skip'`） |
| ポータル画面（エンタープライズ版） | `definePortalRoutes` | `'required'` 固定（ポータルルートが自動付与、各ページでは指定不可） | ポータル権限規則（`pageAccess('<key>')` / `actionAccess(...)` / `'skip'`） |

起動時検証により、予約パス `/login`・`/register`・`/forgot-password`・`/reset-password` は `auth: 'guest'` 必須、子ルートでの `auth` 変更禁止、廃止された `access` プロパティ指定時のエラー送出が強制されます。

### アクション子ルート、配列 OR、既定フォールバック

- 新規作成ダイアログなどのアクション子ルートには `actionAccess('orders', 'create')` を指定し、複数条件のいずれかで許可する場合は非空配列 `[actionAccess('orders', 'update'), actionAccess('orders', 'approve')]`（OR 判定）を使います。
- 子ルートで `authz` を省略すると直近の親から継承します。トップレベルの `auth: 'required'` ルートで省略した場合、`defineAppRoutes` と `defineSystemSettingsRoutes` は `'unrestricted'`（開発警告あり）、`definePersonalSettingsRoutes` は **`'skip'`** になります。

### セッション切替時のキャッシュ初期化とリアルタイム権限失効

- **自動順序とクエリキャッシュ初期化**：`AuthorizationProvider` は `after: ['@nocobase/app-plugin-authentication:authentication']` を宣言しています。`sessionKey` が変化すると `authz.resetSession()` を呼び、`<Fragment key={sessionKey}>` を再マウントして最内層 `RoutesQueryClientProvider` の TanStack Query キャッシュを丸ごと初期化します。
- **リアルタイム権限失効と下書き保護**：`AuthorizationServiceProvider` は [リアルタイム購読](realtime.md) 経由で `authorization:permissions-changed` と `authorization:permissions-changed:global` を購読します。再検証中は `ClientRoute` が React 19 `<Activity mode="hidden">` で画面を一時隠蔽するため、権限維持時は下書きが失われず、剥奪確定時のみ拒否画面へ切り替わります。

## ボタン表示制御と行レベルの操作可否

### useCan、useRolePermission、認可クライアントの利用

`@nocobase/app-plugin-authorization/client` の Hook で操作ボタンを制御します。

```tsx
import { actionAccess } from '@nocobase/app-client/plugins';
import {
  useAuthorizationClient,
  useCan,
  useRolePermission,
} from '@nocobase/app-plugin-authorization/client';

export function OrderToolbar({ orderId }: { orderId: string }) {
  // Fail-Closed：読み込み中・エラー時は can === false。{ enabled } と retry() に対応
  const { can: canApprove, isPending } = useCan(
    actionAccess('orders', 'approve'),
    { enabled: Boolean(orderId) },
  );
  const { can: canEditRoles } = useRolePermission('edit');
  const authzClient = useAuthorizationClient();

  if (isPending) return null;
  return (
    <div>
      {canApprove && <button type="button">Approve</button>}
      {canEditRoles && (
        <button type="button" onClick={() => void authzClient.invalidate()}>
          Refresh permissions
        </button>
      )}
    </div>
  );
}
```

- `useCan(check, { enabled? })` は `JSON.stringify` で条件を比較し、常に Fail-Closed で `{ can, isPending, error, retry }` を返します。
- `useAuthorizationRevision()` で権限リビジョン変更を検知でき、非 React サービスからは `authorizationClientToken`（`can`・`snapshot`・`revision`・`invalidate`・`onInvalidated`）を利用できます。

### サーバー算出の行レベル操作可否との組み合わせ

`useCan()` が判定するのは粗粒度のページ／アクション権限のみであり、レコード所有者・共有ルール・ステートマシン状態は判定しません。行ごとの操作可否は必ずサーバー応答のフラグ（`record.permissions?.canEdit` や `availableTransitions` など）と `useCan()` の論理積で制御してください。

## ロール・API キーエディタの拡張

### ページタイトル対応表とメニュー順の反映

- **`pageTitles` の形式と対象**：`client/plugins.ts` の `authorization({ pageTitles })`（既定テンプレート `client/pages/settings/page-permission-titles.ts`）は `Readonly<Record<string, string>>` 型で、**アプリ自身ルートの `name`**（`route.source === 'application'` のみ対象）から **アプリ翻訳キー** へのマップです（`{ en-US, zh-CN }` オブジェクトではなく、他プラグインのオプションでもありません）。
- **メニュー順と `loadSettingsMenuSlots()` の遅延読み込み**：`client/pages/settings/permission-catalog.ts` がサイドバーと同じ順序を供給します。カスタムエディタから設定メニュースロットを参照する場合、`useSettingsMenuSlots` は直接エクスポートされていないため、`@nocobase/app-plugin-authorization/client/settings` の **`loadSettingsMenuSlots()`** で遅延読み込みしてください。
- 既定テンプレートの `client/pages/settings/permission-workspace.ts` は `@deprecated` です（ロールエディタはサーバー側 `authz.resources.define` 駆動に移行済み）。

### ロールタブ、データルール、チェック対象の拡張

`authorizationSettingsToken`（`@nocobase/app-plugin-authorization/client/settings`）は次の 4 レジストリを提供します。

| レジストリ | 用途 |
| --- | --- |
| `pageTabs` | 権限設定トップタブ（既定：`roles`・`dataRules`・`permissionCheck`） |
| `ruleTabs` | データルールタブ（既定アクセス・制限ルール・共有ルール等） |
| `roleTabs` | ロールおよび API キー権限エディタ内の拡張タブ |
| `checkSubjects` | 権限チェックの対象選択ピッカー（ユーザー・システムキー・個人キー等） |

**`roleTabs` を `'apiKey'` に対応させる必須条件**：`targets: ['role', 'apiKey']` でタブを登録する場合、**空でない `resourceTypes` または `surfaces`**（必要に応じて `ownsResource`）の指定が必須です。未指定だと `tabsFor(tabs, 'apiKey')` により API キーエディタから暗黙除外されます。タブコンポーネントには `AuthorizationRoleTabProps`（`value`・`onChange`・`ceiling`・`lapsed`・`unrestricted`・`onSummary`・`onRisky`）が渡されます。

### クライアント API キープラグインの組み込み

既定で有効な `@nocobase/app-plugin-api-keys/client` は `ApiKeysServiceProvider` によって以下を自動統合します。

- `clientAuthenticatorTypesToken` に `'api-key'`（`apiKeyClient()`）を登録し、`authClient.apiKey.*` を有効化。
- `authorizationSettingsToken.checkSubjects` に `'systemKey'` と `'personalKey'` を追加し、権限チェック画面で API キーを直接検証可能に。
- 個人設定 `/me/api-keys` とシステム設定 `/settings/api-keys`（`pageAccess('settings.apiKeys')`、作成子ルートは `actionAccess('apiKeys', 'manage')`）をマウントし、`API_KEY_ROUTES` と有効期限ヘルパーをエクスポート。

## 関連ドキュメント

- サーバー側の認証ガード、宣言的認証器、API キー、ユーザー管理：[認証](../server/authentication.md)
- サーバー側の権限リソース定義、ルートガード、4 層データルール：[認可](../server/authorization.md)
- フロントエンドルートや設定メニューへの `auth` と `authz` の設定：[ページとメニュー](pages-and-menus.md)
- API リクエストと一覧状態機械での `401` / `403` エラー処理：[API リクエスト](api-requests.md)
