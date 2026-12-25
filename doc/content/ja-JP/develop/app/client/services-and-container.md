---
title: サービスとコンテナ
metaDescription: "NocoBase 3 クライアントでのサービスコンテナ Token 登録・ServiceProvider 実装・共有状態購読・app.config.get と app.config.public.get の境界、5 段階起動ライフサイクルと 3 層 React Providers 制約を解説します。"
---

クライアントサービスは、React コンポーネントツリーに依存せずに複数ページ間で業務操作や共有状態、アプリ単位の長期リソースを管理する仕組みです。`ServiceProvider` が `ClientApplication` の DI コンテナへサービスを登録し、画面側は React Hook 経由で取得します。

コンテナ設計と起動モデルのフレームワーク仕様は [依存性注入とサービスコンテナ](../../framework/dependency-injection.md) および [起動とライフサイクル](../../framework/startup-lifecycle.md) を参照してください。

## 適用場面と組み込みサービストークン

次のいずれかに当てはまる場合は、個別のコンポーネント状態や React Context ではなくクライアントサービスとして切り出します。

- 複数ページで同一の状態・キャッシュ・購読源（リアルタイム接続状態、認可スナップショット、グローバル Toast など）を共有したい。
- 起動時に `apiClientToken`・`realtimeClientToken` やプラグインサービスを注入し、起動ロールバックやテスト終了時にまとめて解放したい。
- 画面コンポーネントだけでなく、他プラグインの `ServiceProvider` からも参照したい。

起動時に自動登録される主な組み込みトークンは次のとおりです。

| サービストークン | 提供元パッケージ | 登録プロバイダー | 責務 |
| --- | --- | --- | --- |
| `apiClientToken` | `@nocobase/app-client` | `CoreClientServiceProvider` | HTTP・Repository クライアントシングルトン（`Accept-Language` を自動付与） |
| `realtimeClientToken` | `@nocobase/app-client` | `CoreClientServiceProvider` | 遅延接続の WebSocket リアルタイムクライアント（`shutdown()` で自動終了） |
| `toasterToken` | `@nocobase/app-client` | 既定テンプレート `DefaultClientServiceProvider` | グローバル Toast サービス（`show` / `close`） |
| `authenticationClientToken` | `@nocobase/app-plugin-authentication/client` | 認証クライアントプラグイン | Better Auth ブラウザークライアントシングルトン |
| `authorizationClientToken` | `@nocobase/app-plugin-authorization/client` | 認可クライアントプラグイン | 権限スナップショットとリアルタイム無効化クライアント |

## クライアントサービスの作成と登録

### Token 定義と ServiceProvider 実装

`@nocobase/service-provider` の `createServiceToken<T>(name)` で凍結オブジェクトの固有トークンを作成します（同じ名前で 2 回呼んでも別トークンになるため、1 箇所からエクスポートして再利用します）。

`ClientApplication` ではプロバイダーコンストラクターの第 2 引数として `context`（`{ packageName, source, options }`）を受け取り、プラグインオプションを参照できます。

```ts
// client/services/order-draft-service.ts
import type { ApiClient } from '@nocobase/app-client';
import { createServiceToken } from '@nocobase/service-provider';

export interface OrderDraftSnapshot {
  readonly count: number;
  readonly syncing: boolean;
}

export class OrderDraftService {
  private snapshot: OrderDraftSnapshot = { count: 0, syncing: false };
  private readonly listeners = new Set<() => void>();

  public constructor(private readonly api: ApiClient) {}

  public getSnapshot = (): OrderDraftSnapshot => this.snapshot;

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public async refreshCount(signal?: AbortSignal): Promise<void> {
    this.update({ ...this.snapshot, syncing: true });
    try {
      const count = await this.api.repository('orders').count({
        filter: { status: 'draft' },
        signal,
      });
      this.update({ count, syncing: false });
    } catch (error) {
      this.update({ ...this.snapshot, syncing: false });
      throw error;
    }
  }

  public dispose(): void {
    this.listeners.clear();
  }

  private update(next: OrderDraftSnapshot): void {
    this.snapshot = next;
    for (const listener of this.listeners) listener();
  }
}

export const orderDraftServiceToken =
  createServiceToken<OrderDraftService>('app/order-draft-service');
```

`client/service-provider.ts`（または `client/runtime.ts` に追加したプロバイダー）でコンテナへ登録します。

```ts
// client/service-provider.ts
import {
  apiClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import type { ClientServiceProviderContext } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from './services/order-draft-service.js';

export class OrdersClientServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name = 'app/orders-client';

  public constructor(
    app: ClientApplication,
    private readonly context?: ClientServiceProviderContext,
  ) {
    super(app);
  }

  public override register(): void {
    this.app.container.singleton(orderDraftServiceToken, (resolver) => {
      return new OrderDraftService(resolver.resolve(apiClientToken));
    });
  }

  public override shutdown(): void {
    // 終了時に未生成シングルトンを誤って初期化しないよう必ず resolveIfCreated を使用
    this.app.container.resolveIfCreated(orderDraftServiceToken)?.dispose();
  }
}
```

### singleton、instance とコンテナ制約

クライアントコンテナには次の厳格な制約があります。

- **`singleton(token, factory)`**：初回の `resolve(token)` 時に遅延生成し、生成済みインスタンスとファクトリー失敗状態（`state: 'failed'`）の双方をキャッシュします。循環依存（`A -> B -> A`）も自動検知します。
- **`instance(token, value)`**：既存インスタンスを即時登録します（既定テンプレートの `toasterToken` で使用）。
- **重複の拒否**：同一 `ServiceToken` の重複登録や同名 `ServiceProvider` の重複登録は起動時にエラーとなります。
- **読み取り専用 `app.services`**：解決のみを行う側へは `ServiceResolver`（`has`・`resolve`・`resolveIfCreated`）を渡します。

## コンポーネントとテストでの利用

### useService、useClientApplication、状態購読

`@nocobase/app-client` は次のコンテナ Hook を提供します。

- `useService(token)`：現在の `ClientApplication` からサービスを解決（`AppClientRoot` / `AppClientProviders` 外で呼ぶと例外送出）。
- `useClientApplication()`：現在の `ClientApplication`（`app.config`・`app.runtime`・`app.services`）を取得。
- `useApiClient()`：`apiClientToken` 解決のショートカット。
- `useToaster()`：`toasterToken` を解決（未登録時やアプリ外でも例外を投げずコンソール出力へフォールバック）。

複数コンポーネントがサービス内部状態を購読する場合は、React の `useSyncExternalStore` を使用します。

```tsx
import { useEffect, useSyncExternalStore } from 'react';
import { useService } from '@nocobase/app-client';
import { orderDraftServiceToken } from '../services/order-draft-service.js';

export function DraftOrdersBadge() {
  const drafts = useService(orderDraftServiceToken);
  const { count } = useSyncExternalStore(drafts.subscribe, drafts.getSnapshot);

  useEffect(() => {
    const controller = new AbortController();
    void drafts.refreshCount(controller.signal).catch(() => {});
    return () => controller.abort();
  }, [drafts]);

  return <span>{count}</span>;
}
```

### リクエストキャンセルと AppClientProviders 単体テスト

- **アンマウント時のキャンセル**：非同期メソッドには任意の `AbortSignal` を渡し、`useEffect` のクリーンアップで旧リクエストを中断します。ユーザー操作の書き込みフォームでは [API リクエスト](api-requests.md) の `useSubmission` と組み合わせて冪等キーと重複送信防止を担保してください。
- **単体テストでのマウント**：ブラウザー本体は `<AppClientRoot app={app} />`（`<BrowserRouter basename>` を内包）を使います。Vitest / Testing Library のテストでは `<MemoryRouter>` の内側に `<AppClientProviders app={app}>` を配置し、`afterEach` で `await app.shutdown()` を呼びます。

## クライアント設定とサーバー公開設定

### app.config.get と app.config.public.get の境界

ブラウザーは `<script id="nocobase-runtime-config">` から厳密に分離された 2 つの設定空間を読み込みます。

| API | データ元 | 主なキー |
| --- | --- | --- |
| `app.config.get(path, defaultValue?)` | クライアント既定値（`client/config/index.ts` の `defineAppConfig` + `defaultAppConfigs`）にサーバー側 `client` セクションを上書き合成 | `api.baseURL`・`api.realtimeURL`・`app.title`・`app.logo`・`layout.sidebarVariant` |
| `app.config.public.get(path, defaultValue?)` | サーバーの `defineAppConfig({ public: [...] })` で明示公開された読み取り専用設定 | `i18n.defaultLocale`・`app.displayName`・`app.version`・`auth.emailAndPassword.enabled` |

**重要な注意点**：

1. **サーバー公開キーに `config.get()` を使わない**：サーバー公開パスへ `app.config.get(path)` を呼ぶと、**開発環境では即座に Error を送出** し（`config.public.get(...)` を使うよう指示）、本番環境では `undefined` または既定値になります。
2. **任意の公開キーは `has()` で事前確認**：未公開パスに対する `config.public.get(path)` は開発環境で警告を出すため、省略可能なキーは先に `app.config.public.has(path)` で確認します。

### PublicAppConfig 型宣言の拡張

サーバーから独自の公開設定を追加した場合は、モジュール拡張で型定義を補完します。

```ts
declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    'orders.maxBatchSize'?: number;
  }
}

const maxBatch = app.config.public.has('orders.maxBatchSize')
  ? app.config.public.get('orders.maxBatchSize', 50)
  : 50;
```

## 起動ライフサイクルと React Providers 階層

### 5 段階の起動順と終了タイミング

ブラウザーエントリー（`client/index.tsx`）は `resolveAppRuntime(appRuntime)` -> `createApp(runtime)` -> `await app.start()` -> `root.render(<AppClientRoot app={app} />)` の順で起動し、失敗時は `<AppStartupError>` を表示してクリーンアップします。

プロバイダーは `CoreClientServiceProvider`（先頭） -> アプリの `client/service-provider.ts` -> `client/plugins.ts` の順に登録され、`app.start()` は次の順で実行されます。

1. `register()`（トークンの同期登録）
2. `await boot()`（非同期初期化とプラグイン間接続）
3. `renderConfig` の凍結（`createRenderConfig(this)`）と `await runtime.validate?.(this)`
4. `await start()`（`CoreClientServiceProvider` によるドキュメント言語同期などの起動処理）
5. `await ready()`（準備完了フック。ここで状態が `'started'` に遷移し、以前からの `app.renderConfig` 参照は例外になる）

途中で失敗すると `'failed'` に遷移し、初期化済みプロバイダーの `shutdown()` を逆順で実行します（`'new'` / `'shutdown'` はスキップし、複数エラーは `AggregateError` に集約）。なお **ブラウザーのタブを閉じても `app.shutdown()` は呼ばれません**。`shutdown()` は起動失敗ロールバック・テスト終了・組み込みアンマウント時に実行されます。

### 3 層の React Providers と QueryClient の配置制約

`<AppClientProviders>` は外側から内側へ次の固定順でラップします。

1. `<ClientApplicationContext.Provider>` と `<NavigationGuardProvider>`
2. テンプレート固定の外側プロバイダー（`AppI18nProvider`・`AppSidebarPreferenceProvider`）
3. レイヤー順に並べた `reactProviders`：
   - **`'root'` 層**：アプリの `client/react-providers.ts` 専用（例：`theme`）
   - **`'application'` 層**：アプリの `client/react-providers.ts` 専用（既定層、例：`toaster`）
   - **`'extension'` 層**：クライアントプラグイン専用（例：`authentication` -> `authorization`）
4. **`<RoutesQueryClientProvider>`（最内層）** が `<AppRouter>` を包む

`reactProviders` には次の 3 つの厳格ルールがあります。

- **レイヤー所有の厳格化**：アプリ側で `layer: 'extension'`、またはプラグイン側で `layer: 'root' | 'application'` を宣言すると起動時にエラーになります。
- **同一レイヤー内のトポロジカル順序**：`before` / `after` にはパッケージ修飾 ID（`<packageName>:<name>`）を使い、別レイヤー参照や循環依存は拒否されます。
- **QueryClient は最内層**：`<RoutesQueryClientProvider>` はすべての `reactProviders` の内側に配置されるため、**React Provider 内からルートの TanStack Query キャッシュへ直接アクセスできません**。ルート横断の状態共有はクライアントサービスまたはルート配下のコンポーネントで行ってください。
