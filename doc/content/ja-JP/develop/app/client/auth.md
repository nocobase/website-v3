---
title: 認証と認可
metaDescription: NocoBase 3 クライアントでのセッション取得とヘッドレス認証 Hook、pageAccess・actionAccess によるルート権限宣言、useCan によるボタン制御、ロールエディタ拡張を解説します。
---

クライアント側の認証と認可は `@nocobase/app-plugin-authentication` と `@nocobase/app-plugin-authorization` のクライアントプラグインが提供し、`client/plugins.ts` に「認証 → 認可」の順で登録します。フロントエンドのガードとボタン制御は UI 体験のための仕組みであり、API とデータの保護は必ずサーバー側で独立して実施します。サーバー側は[認証](../server/authentication.md)と[認可](../server/authorization.md)を参照してください。

## セッション状態とヘッドレス認証 Hook

現在のログイン状態と認証機能設定は `@nocobase/app-plugin-authentication/client` から取得します。

```tsx
import {
  useAuthentication,
  useSignUpAvailable,
  usePasswordResetCapability,
} from '@nocobase/app-plugin-authentication/client';

const { session, isPending, refresh } = useAuthentication();
const signUpAvailable = useSignUpAvailable();
const passwordReset = usePasswordResetCapability();
```

| エクスポート | 用途 |
| --- | --- |
| `useAuthentication()` | `{ client, session, isPending, refresh }` を返す |
| `useAuthenticationClient()` | Better Auth クライアントインスタンスを取得する |
| `useSessionIdentity()` | 現在のセッション主体情報を取得する |
| `useSignUpAvailable()` | サーバーでセルフ登録が有効か判定し登録導線を制御する |
| `usePasswordResetCapability()` | パスワード再設定機能の有効状態を取得する |
| `usePasswordLogin` などのアクション Hook | `@nocobase/app-plugin-authentication/client/actions` から提供され、エラーコードと多言語メッセージを自動マッピングする |

ログインや登録画面は `client/pages/auth/` に配置します。外部ログインボタンや追加認証方式をログイン画面へ載せた場合は、`client/plugins.ts` の `authentication({ signInButtons: [...], signInMethods: [...] })` で宣言し、**システム設定 › 認証** に正しく反映させます。

## フロントエンドルートとページ権限

### 6 種類のルート宣言方法

すべてのフロントエンドルートは `auth`（ログイン要件）と `authz`（認可チェック）の 2 フィールドで統一します。`@nocobase/authorization/core` の `pageAccess(pageId)` と `actionAccess(resourceId, action)`（`@nocobase/app-client/plugins` からも再エクスポート）は `shared/access.ts` に定義して共有します。

| ルート種別 | 宣言方法 |
| --- | --- |
| **公開 / ゲストページ**（ログイン、登録など） | `defineAppRoutes` で `auth: 'optional'` または `'guest'`、`authz: 'skip'` |
| **全ログインユーザー共通ページ**（ホーム、受信箱） | `defineAppRoutes` で `auth: 'required'`、明示的に `authz: 'skip'` |
| **業務モジュールの主画面** | `defineAppRoutes` で `auth: 'required'`、モジュール単位の `authz: pageAccess('sales.orders')` |
| **システム設定ページ** | `defineSystemSettingsRoutes` で `authz: pageAccess('settings.users')`（特権診断ページは `'unrestricted'`） |
| **個人設定ページ（`/me/*`）** | `definePersonalSettingsRoutes`（ログイン必須、既定でページ権限チェックをスキップ） |
| **マルチポータルページ** | `definePortalRoutes`（ポータル総スイッチの内側で `pageAccess('<key>')` を宣言） |

業務モジュールやメニュー画面ごとに `pageAccess('<id>')` は 1 つだけ用意し、新規作成・編集画面ごとに細かいページスイッチを乱立させないでください。

### アクション子ルートと配列 OR

詳細子ルートは `authz` を省略することで親ページ権限を継承します。新規作成モーダル・編集画面・承認画面などのアクション子ルートには、サーバーと同じ `actionAccess(...)` をそのまま `authz` に指定します。実行時は「親ページ権限 AND 子アクション権限」が自動で評価されるため、URL 直打ちを防ぎつつロール画面に余計なページ項目を増やしません。

```ts
import { defineAppRoutes } from '@nocobase/app-client/plugins';
import { ORDERS_APPROVE, ORDERS_PAGE } from '../shared/access.js';

export default defineAppRoutes([
  {
    name: 'orders',
    path: '/orders',
    auth: 'required',
    authz: ORDERS_PAGE,
    navigation: { title: 'navigation.orders' },
    componentLoader: () => import('./pages/orders/index.js'),
    children: [
      {
        name: 'orderDetail',
        path: ':id',
        componentLoader: () => import('./pages/orders/detail.js'),
      },
      {
        name: 'orderApprove',
        path: ':id/approve',
        authz: ORDERS_APPROVE,
        componentLoader: () => import('./pages/orders/approve.js'),
      },
    ],
  },
]);
```

複数の条件のうちいずれかを満たせば開けるルートでは、`authz` に配列を渡して **OR** を表します。

```ts
authz: [ORDERS_VIEW, ORDERS_APPROVE]
```

### 継承とフェイルクローズ既定値

- **ネスト継承**：子ルートで `authz` を省略すると直近の祖先ページの `authz` を継承します。独自に指定した場合は親のガードと重畳されます（`'skip'` でも親ガードはバイパスしません）。
- **純粋なナビゲーショングループ**：`componentLoader` を持たないグループノードには `authz` を書かず、配下に閲覧可能な子ページが 1 つもないとき自動で非表示になります。
- **フェイルクローズ既定値**：メインアプリ・システム設定・ポータルの保護トップページで `authz` を書き忘れると `'unrestricted'`（管理者のみ）へフォールバックし開発警告が出ます。必ず明示的に宣言してください。

## ボタン表示と行レベルの操作可否

### useCan と認可クライアント

コンポーネント内では `@nocobase/app-plugin-authorization/client` の `useCan()` に単一識別子または配列（OR）を渡して権限を確認します。

```tsx
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { ORDERS_APPROVE } from '../../shared/access.js';

export function ApproveOrderButton({
  canApproveRow,
  onApprove,
}: {
  canApproveRow: boolean;
  onApprove: () => void;
}) {
  const access = useCan(ORDERS_APPROVE);

  if (access.isPending) return null;
  if (access.error) {
    return <button onClick={() => void access.retry()}>Retry</button>;
  }
  if (!access.can) return null;

  return (
    <button disabled={!canApproveRow} onClick={onApprove}>
      Approve
    </button>
  );
}
```

- **フェイルクローズ**：読み込み中（`isPending`）または取得エラー（`error`）の間は `can` が `false` になり、無権限ボタンが一瞬見えるのを防ぎます。
- **無制限権限の判定**：root など無制限権限の有無を確認する場合は `useCan('unrestricted')` を呼び出します。
- **React 外での利用と再取得**：コンポーネント内は `useAuthorizationClient()`、React 外はコンテナから `authorizationClientToken` を解決して `client.can(...)` を呼びます。権限変更後は `client.invalidate()` でスナップショットを更新し、変更検知には `useAuthorizationRevision()` を使います。アカウント切替時の権限混線を防ぐため、モジュール変数へ権限結果をキャッシュしないでください。

### サーバーが返す行レベル可否との併用

`useCan(ORDERS_APPROVE)` が示すのは「承認機能を持つか」だけであり、特定の注文行が範囲内かつ承認可能状態かまでは判定しません。行ごとの有効／無効は、一覧・詳細 API がサーバー側のポリシーと業務状態から計算して返すフラグ（`canApprove: boolean` など）と組み合わせて制御します。

## ロールエディタのカタログと拡張

### ページタイトルとメニュー順序の連携

ロール編集画面の **ページアクセス** と **システム設定** 一覧はフロントエンドのルートツリーから自動構築されます。

- **ナビゲーションを持たないページ**：モーダルやタイトル未設定の保護ページは、ページ ID を変えずにプラグインの `pageTitles`（デフォルトテンプレートでは `client/pages/settings/page-permission-titles.ts`）へ多言語ラベルを補います。
- **カスタム設定メニュー順序**：`systemSettingsMenu` で設定メニューを並べ替えている場合は、`permissionSettingsMenu(resolveSettingsMenu(...))` を `pageCatalog` の `settingsMenu` へ渡し、エディタの表示順を実メニューと揃えます。独自エディタ側で同じ順序を使う場合は `useSettingsMenuSlots()` を利用します。

### ロール・API キーエディタタブの拡張

独自領域（マルチポータルなど）向けに **ロールと権限** や **API キー** エディタへタブや検査主体ピッカーを追加する場合は、クライアント `ServiceProvider` で `authorizationSettingsToken` を解決します。

- **`roleTabs.add(...)`**：一意な `key`、多言語タイトル、遅延読み込みコンポーネント、担当 `surfaces`（例：`['portal:*']`）、`targets: ['role', 'apiKey']` を登録します。`apiKey` 向け表示ではページ権限を除外し、`sensitive` / `high` 操作を自動選択しないでください。
- **`checkSubjects.add(...)`**：**権限チェック** 画面にチームや部署などの追加主体ピッカーを登録します。

編集内容はホスト側のフォームドラフトに保持し、一括保存時に他タブの権限設定を上書きしないようにします。

## 次のステップ

- [ページとメニュー](pages-and-menus.md)：レイアウトシェル、メニュー編成、子ルートオーバーレイを確認する
- [API リクエスト](api-requests.md)：`useApiClient()` による呼び出しと `401` / `403` エラー処理を確認する
- [認可](../server/authorization.md)：サーバー側のリソース登録、ガード、行レベルデータポリシーを確認する
