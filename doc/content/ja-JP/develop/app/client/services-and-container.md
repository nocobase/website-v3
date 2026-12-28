---
title: サービスとコンテナ
metaDescription: "NocoBase 3 クライアント側のビジネスサービスと依存性注入を段階的に習得します。4 つの基本概念、4 ステップでの最初のクライアントサービス実装、主要な組み込みトークンと Hooks、クライアント登録順序とライフサイクルの注意点、非 React 再利用およびコンポーネントテストを解説します。"
---

ページをまたぐ共有状態やポーリング、リアルタイム購読を React コンポーネント内に直接書くと、複数ビュー間の同期がすぐに破綻します。一方でモジュールレベルのグローバル変数に置くと、実行時に組み立てられる `ApiClient` や設定、プラグインサービスを参照できず、テスト間の汚染や起動ロールバック時の確実な解放も行えません。

すべてのフロントエンドロジックをサービスコンテナに入れる必要はありません。

- **純粋なユーティリティ関数**（フォーマット処理や純粋バリデーションなど）は、通常の TypeScript の `export` で直接インポートすれば十分です。
- **サーバーデータの取得とキャッシュ**は、まず TanStack Query を利用してください（[API リクエスト](api-requests.md) を参照）。
- **React ツリー内の UI コンテキストやグローバルラッパー**（テーマや Toast ホストなど）は `client/react-providers.ts` で管理します（[フロントエンドコンポーネント › グローバル React Provider](components.md#グローバル-react-provider) を参照）。

`apiClientToken` や `realtimeClientToken`、プラグインサービスへの依存が必要な処理、複数ページで共有する可変状態と操作、起動から終了までの長寿命リソースを扱う場合は、`@nocobase/service-provider` が管理するクライアントサービスとして切り出します。各 `ClientApplication` は React コンポーネントツリーの外側に独立した遅延シングルトンコンテナ `ServiceContainer` を保持し、コンポーネントは React Hooks 経由で必要なときに解決します。

> [!TIP]
> 本ページはクライアントアプリ開発の実践に焦点を当てています。コンテナの 4 状態ステートマシン、パッケージ間でのトークン同一性分離、3 ランタイム全体の起動順序については [依存性注入コンテナ](../../framework/dependency-injection.md) および [起動ライフサイクル](../../framework/startup-lifecycle.md) を参照してください。

## 4 つの基本概念

コードを書く前に、クライアント側における 4 つの役割を整理しておきます。

| 概念 | 役割 | 代表的な書き方 |
| --- | --- | --- |
| **Service（クライアントサービス）** | 複数ビューにまたがる操作、外部状態、長寿命リソースをまとめる通常の TypeScript クラス | `class OrderDraftService { ... }` |
| **ServiceToken（サービストークン）** | オブジェクト参照で一致判定し、完全な型情報を保持する強い型付きキー | `createServiceToken<OrderDraftService>('app/order-draft-service')` |
| **ServiceContainer（サービスコンテナ）** | アプリ単位のシングルトン登録と依存解決を担うコンテナ（読み取り専用ビューは `app.services`） | `container.singleton(...)` / `app.services.resolve(...)` |
| **ServiceProvider（サービスプロバイダー）** | React ツリーの外側でコンテナへサービスを登録し、起動と終了のライフサイクルに接続するクラス | `class OrdersClientProvider extends ServiceProvider<ClientApplication>` |

全体の手順は 4 ステップだけです。**Service と Token を定義する → Provider の `register()` でコンテナに登録する → `client/service-provider.ts` の一覧へ追加する → コンポーネントで `useService(token)` を使って呼び出し・購読する**。

## クイックスタート：最初のクライアントサービスを追加して呼び出す

複数ページで下書き注文数を共有し、コンポーネントのマウント時に取得してアンマウント時に進行中リクエストをキャンセルする最小構成の例を示します。

### ステップ 1：サービスクラスとトークンを作成する

`client/services/order-draft-service.ts` を作成し、コンストラクタで依存（`ApiClient` など）を受け取り、同じモジュールから `ServiceToken` をエクスポートします。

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

  constructor(private readonly api: ApiClient) {}

  getSnapshot = (): OrderDraftSnapshot => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  async refreshCount(signal?: AbortSignal): Promise<void> {
    this.update({ ...this.snapshot, syncing: true });
    try {
      const response = await this.api.request<{ data: { count: number } }>({
        path: '/orders/draft-summary',
        signal,
      });
      this.update({ count: response.data.count, syncing: false });
    } catch (error) {
      this.update({ ...this.snapshot, syncing: false });
      throw error;
    }
  }

  dispose(): void {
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

### ステップ 2：ServiceProvider を作成してコンテナに登録する

`client/providers/orders.ts` を作成し、同期メソッド `register()` で `OrderDraftService` を遅延シングルトンとして登録します（ファクトリ引数 `resolver` は読み取り専用ビューであり、他の組み込みトークンや業務トークンを解決できます）。所有リソースは `shutdown()` で解放します。

```ts
// client/providers/orders.ts
import {
  apiClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from '../services/order-draft-service.js';

export default class OrdersClientProvider extends ServiceProvider<ClientApplication> {
  readonly name = 'app/orders-client';

  override register(): void {
    this.app.container.singleton(
      orderDraftServiceToken,
      (resolver) => new OrderDraftService(resolver.resolve(apiClientToken)),
    );
  }

  override shutdown(): void {
    // 終了時に未生成の遅延シングルトンを誤って生成しないよう resolveIfCreated を使う
    this.app.container.resolveIfCreated(orderDraftServiceToken)?.dispose();
  }
}
```

各 Provider の `name` はアプリ内で一意である必要があり、重複すると登録時に例外が発生します。サービス間で相互依存する場合はファクトリ内で `resolver.resolve(otherToken)` を呼び出してください。独立プラグイン内でクライアント Provider を書く場合は、コンストラクタ第 2 引数 `context` からプラグイン設定を受け取れます（[クライアント拡張](../../plugins/extensions/client.md) を参照）。

### ステップ 3：アプリの Provider 一覧に追加する

デフォルトテンプレートの `client/service-provider.ts` のデフォルトエクスポート配列に `OrdersClientProvider` を追記します（`client/runtime.ts` がそのまま読み込むため `runtime.ts` の変更は不要です）。

```ts
// client/service-provider.ts
import { ClientApplication, toasterToken } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { createToaster } from './lib/toaster.js';
import OrdersClientProvider from './providers/orders.js';

export class DefaultClientServiceProvider extends ServiceProvider<ClientApplication> {
  readonly name = '@nocobase/app-template-default/client';
  // ... テンプレート既存の register / boot / shutdown 実装をそのまま残す
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  DefaultClientServiceProvider,
  OrdersClientProvider,
];

export default serviceProviders;
```

> [!IMPORTANT]
> カスタム Provider を追加する際、テンプレート標準の `DefaultClientServiceProvider` は必ず残してください。これはアプリ全体で使う `toasterToken`（`useToaster()` の実体）の登録と起動時の `document.title` 同期を担っており、削除するとグローバル Toast が表示されなくなります。

### ステップ 4：コンポーネントで解決して状態を購読する

ページや共有コンポーネントで `useService(orderDraftServiceToken)` を呼び出してシングルトンを取得し、React の `useSyncExternalStore` で状態更新を購読します。

```tsx
// client/components/draft-orders-badge.tsx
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

`useService()` はコンテナ内のサービス参照を同期的に返すだけであり、内部フィールドの変更監視や再レンダリングは行いません。UI に反映する可変状態は必ず `useSyncExternalStore` で橋渡ししてください。

## 主な組み込みサービストークンとライフサイクルの注意点

### よく使うクライアント組み込みトークンとアクセス用 Hooks

クライアントの `ServiceProvider` ファクトリや業務サービス、コンポーネントで頻出する組み込みトークンは以下のとおりです（一覧は [サービストークン一覧](../../reference/service-tokens.md) を参照）。

| トークン | インポート元 | 用途とショートカット Hook |
| --- | --- | --- |
| `apiClientToken` | `@nocobase/app-client` | HTTP、ストリーミング、リモート Repository クライアント。`Accept-Language` を自動付与（コンポーネントでは `useApiClient()`） |
| `realtimeClientToken` | `@nocobase/app-client` | 遅延接続の WebSocket リアルタイムクライアント。終了時に自動切断（画面更新は [リアルタイム購読](realtime.md) の Hooks を優先） |
| `toasterToken` | `@nocobase/app-client` | グローバル Toast 通知サービス（コンポーネントは `useToaster()`、非 React コードは `resolveToaster(app.services)`） |
| `authenticationClientToken` | `@nocobase/app-plugin-authentication/client` | Better Auth ブラウザクライアントのシングルトン（コンポーネントでは `useAuthentication()` を優先） |
| `authorizationClientToken` | `@nocobase/app-plugin-authorization/client` | フロントエンド権限スナップショットとアクセス判定クライアント（コンポーネントでは `useCan()` を優先） |

`@nocobase/app-client` は次のコンテナアクセス用ヘルパーを提供しています。

- **`useService(token)`**：現在の `ClientApplication` からサービスを解決します。`<AppClientRoot>` / `<AppClientProviders>` の外で呼ぶと例外が発生します。
- **`useClientApplication()`**：現在の `ClientApplication` インスタンスを返し、読み取り専用の `app.services`、`app.runtime`、2 系統の `app.config` へアクセスできます（`app.config.get()` と `app.config.public.get()` の分離ルールは [クライアント › 設定](configuration.md) を参照）。
- **`useApiClient()`**：`useService(apiClientToken)` のショートカットです。
- **`useToaster()` と `resolveToaster(app.services)`**：それぞれ React コンポーネントと非 React サービスコード向けです。`toasterToken` が未登録、またはアプリツリー外から呼ばれた場合も例外を投げずコンソール出力へ安全にフォールバックします。

### クライアントライフサイクルと登録順序の落とし穴

`ClientApplication.start()` はフェーズバリアに従って `register()` → `boot()` → *(renderConfig の凍結と `runtime.validate` 実行)* → `start()` → `ready()` の順に実行し、`'started'` に入ってから React に `<AppClientRoot app={app} />` の描画を引き渡します（完全なステートマシンと失敗ロールバックは [起動ライフサイクル](../../framework/startup-lifecycle.md) と [依存性注入コンテナ](../../framework/dependency-injection.md) を参照）。実務では次の 4 点に注意してください。

- **アプリ Provider はプラグインより先に登録される（サーバーと逆順）**：クライアントの登録順は「コアフレームワーク → アプリの `client/service-provider.ts` → プラグインの `client/plugins.ts`」です（そのためテンプレートの `toasterToken` がプラグインより先に利用可能になります）。すべての `register()` が完了してから `boot()` へ進むため、アプリサービスの遅延 `singleton()` ファクトリ内からプラグイントークンを解決すること自体は安全です。ただし **アプリ Provider の `boot()` はプラグインの `boot()` より先に実行される** ため、プラグインの `boot()` で初期化される購読や状態に依存する処理は `start()` や `ready()`、または初回呼び出し時へ遅延させてください。
- **`register()` は厳密に同期実行とし、トークンはオブジェクト参照で再利用する**：`register()` では `singleton()` / `instance()` の登録のみ行い、ネットワーク通信や非同期処理を行わないでください。トークンは単一モジュールからエクスポートして共有します（同じ名前で `createServiceToken()` を 2 回呼んでも別オブジェクトになります）。重複登録や循環依存は即座に例外となり、ファクトリの初回例外は失敗状態としてキャッシュされます。
- **ブラウザタブを閉じても `shutdown()` は呼ばれない**：`shutdown()` が登録の逆順で実行されるのは、起動失敗時のロールバック、単体テストの後処理、埋め込みアプリのマウント解除時のみです。`shutdown()` は冪等に書き、`resolveIfCreated()` で不要な遅延生成を避け、自身が所有するリソースのみ解放してください（`realtimeClientToken` など共有フレームワークサービスを閉じないでください）。
- **アカウント切替時にコンテナのシングルトンは自動リセットされない**：認証セッション変更時に再マウントされてクリアされるルート配下の TanStack Query キャッシュとは異なり、コンテナ内のサービスインスタンスはページ存続中ずっと維持されます。ユーザー固有データや購読状態をキャッシュするサービスは、サインアウトやセッション切替時に明示的にリセットし、別アカウントへのデータ混入を防いでください。

## 本番運用の実践とテスト

### サービス層とコンポーネント層の責務境界

**複数ビューで共有する状態と再利用可能な操作**はクライアントサービスに置き、**描画とインタラクションのライフサイクル**はコンポーネント側に残します。

| 層 | 担当すること | 担当しないこと |
| --- | --- | --- |
| **コンポーネント層（ページ、UI コンポーネント）** | UI 描画、イベント処理、`AbortController` の生成と中断、`useSubmission` や `useToaster` による送信制御と通知 | 複数ページへの状態同期ロジックの複製、モジュールスコープでの共有シングルトンや接続の保持 |
| **クライアントサービス** | ページ横断の状態と操作の調整、`ApiClient` / `RealtimeClient` 呼び出しの集約、購読管理とリソース解放 | 単一コンポーネント固有のフォーム下書き保持、直接的な DOM 操作、特定レイアウトへの結合 |

### 状態購読、リクエスト中断、非 React 環境での再利用

- **`useSyncExternalStore` のスナップショット参照を安定させる**：状態が変わっていないとき `getSnapshot()` は同一オブジェクト参照を返し、更新時のみ新しいスナップショットへ差し替えます（`this.snapshot = next` など）。毎回新しいオブジェクトリテラル（`() => ({ count: this.count })`）を返すと React の無限再レンダリングを引き起こします。
- **非同期読み取りメソッドには任意の `AbortSignal` を受け取る**：コンポーネントの `useEffect` クリーンアップや再実行時に古いリクエストを中断できるようにします。ユーザー操作によるフォーム送信は [API リクエスト](api-requests.md) の `useSubmission` と組み合わせ、冪等キーとタイムアウトを管理してください。
- **非 React コードからコンテナサービスと Toast を再利用する**：別のクライアントサービスや `ServiceProvider` フック内では、読み取り専用の `app.services` またはコンストラクタ注入で依存を取得します。実行結果を通知する場合は `resolveToaster(app.services)` と `errorToastOptions(error)` を使い、サーバーの `requestId` を保持します。

```ts
import { errorToastOptions, resolveToaster } from '@nocobase/app-client';

const toaster = resolveToaster(this.app.services);

try {
  await orderDrafts.refreshCount();
} catch (error) {
  toaster.show({
    type: 'error',
    title: '下書き注文数の更新に失敗しました',
    ...errorToastOptions(error),
  });
}
```

### 単体テストとコンポーネントテストでのサービス注入

コンテナは同一トークンの重複バインドを拒否するため、テストダブルは組み立て段階で 3 層に分けて注入します（テスト全体の構成は [テスト](../testing.md) を参照）。

- **サービスの純粋な単体テスト**：コンテナを起動せず、`new OrderDraftService(fakeApi)` のように最小限のフェイクをコンストラクタへ直接渡して状態遷移、中断、エラー処理を検証します。
- **コンポーネントとコンテナの統合テスト（推奨）**：`@nocobase/app-testing/client` の `renderWithApp()` と `answerApi()` を使用します。テスト用 `ClientApplication`、`<MemoryRouter>`、`<AppClientProviders>`、`TestToaster`（`view.toasts()` で検証可能）を自動構成し、テスト終了時に `app.shutdown()` も自動実行します。`services` コールバックで起動時にサービスやテストダブルを登録できます。

```tsx
// tests/client/draft-orders-badge.test.tsx
import { apiClientToken } from '@nocobase/app-client';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DraftOrdersBadge } from '../../client/components/draft-orders-badge.js';
import {
  OrderDraftService,
  orderDraftServiceToken,
} from '../../client/services/order-draft-service.js';

describe('DraftOrdersBadge', () => {
  it('renders draft order count from client service', async () => {
    await renderWithApp(<DraftOrdersBadge />, {
      services: (app) => {
        app.container.singleton(
          orderDraftServiceToken,
          (resolver) =>
            new OrderDraftService(resolver.resolve(apiClientToken)),
        );
      },
      fetch: answerApi((call) => {
        if (call.method === 'GET' && call.path === 'orders/draft-summary') {
          return { data: { count: 3 } };
        }
        throw new Error(`Unexpected request: ${call.method} ${call.path}`);
      }),
    });

    expect(await screen.findByText('3')).toBeVisible();
  });
});
```

- **カスタムランタイム組み立てテスト**：完全な `client/runtime.ts` や独自の `createRenderConfig` を検証する場合のみ、`resolveAppRuntime()` → `createApp()` → `await app.start()` を手動実行し、外側を `<MemoryRouter>`、内側を `<AppClientProviders app={app}>` で囲み（ブラウザ用の `<AppClientRoot>` は `<BrowserRouter>` を内蔵）、後処理で `await app.shutdown()` を呼び出します。

## 関連ドキュメント

- コンテナの状態機械、トークン同一性、テストダブル：[依存性注入コンテナ](../../framework/dependency-injection.md)
- `ServiceProvider` フェーズバリアと 3 ランタイムの起動順序：[起動ライフサイクル](../../framework/startup-lifecycle.md)
- フレームワークおよび公式プラグインの全トークン索引：[サービストークン一覧](../../reference/service-tokens.md)
- サーバー側サービス登録とマルチエントリー再利用：[サーバー › サービスとコンテナ](../server/services-and-container.md)
- グローバル React Context ラッパーとレイヤー制約：[フロントエンドコンポーネント › グローバル React Provider](components.md#グローバル-react-provider)、[プラグインのアセンブリ仕組み](../../framework/plugin-assembly.md)
- クライアント 2 系統設定、API リクエスト、フロントエンドテスト：[クライアント › 設定](configuration.md)、[API リクエスト](api-requests.md)、[テスト](../testing.md)
