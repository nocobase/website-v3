---
title: 依存性注入コンテナ
metaDescription: "@nocobase/service-provider のコンテナ状態機械、ServiceToken のオブジェクト同一性と peerDependencies パッケージ境界、ServiceProviderRegistry のフェーズバリア、クライアントおよびサーバー統合とテストダブルのパターンを解説します。"
---

`@nocobase/service-provider` は、NocoBase 3 のサーバー（`Application.container`）とクライアント（`ClientApplication.container` / `services`）で共通に利用されるサービスコンテナ、トークン規約、および `ServiceProvider` ライフサイクルモデルを提供します。サービスの呼び出し規約と生成方法を分離することで、組み立て時やテスト時の実装差し替えと確実なリソース解放を可能にします。

サーバーとブラウザーはそれぞれ独立したコンテナ、インスタンス、ライフサイクルを持ち、型やトークンモジュールを共有してもネットワーク越しにメモリオブジェクトを共有することはありません。単一箇所からしか呼ばれない純粋関数はコンテナへ登録する必要がなく、複数入口からの共有、実装差し替え、または起動と終了を伴うリソース管理が必要な場合に `ServiceContainer` と `ServiceProvider` を利用します。起動順序の全体像は[起動ライフサイクル](startup-lifecycle.md)、組み込みトークン一覧は[サービストークンリファレンス](../reference/service-tokens.md)を参照してください。

## ServiceContainer の状態機械と API

`ServiceContainer` は読み取り専用解決インターフェース `ServiceResolver`（`has`、`resolve`、`resolveIfCreated`）を実装し、さらに `instance` と `singleton` の 2 つのバインド API を備えています。

### コア API と単体実行例

| メソッド | 挙動と制約 |
| --- | --- |
| `instance(token, value)` | 生成済みの値を直接 `created` 状態で登録します。同一トークンへの重複登録は例外になります |
| `singleton(token, factory)` | 同期遅延ファクトリを `pending` 状態で登録し、初回の `resolve()` で生成してコンテナ寿命中キャッシュします |
| `has(token)` | ファクトリを起動せずに、トークンが登録済みかどうかを判定します |
| `resolve(token)` | サービスインスタンスを取得します。未登録、循環依存、または過去のファクトリ失敗時は即座に例外を投げます |
| `resolveIfCreated(token)` | バインディングが `created` 状態の場合のみインスタンスを返し、それ以外は `undefined` を返します（新規生成も例外再送出も行いません） |

次の単体実行例は、遅延シングルトン、依存解決、および `resolveIfCreated()` の動作を示します。

```ts
import {
  ServiceContainer,
  createServiceToken,
} from '@nocobase/service-provider';

interface Clock {
  now(): number;
}
interface AuditFormatter {
  format(message: string): string;
}

const clockToken = createServiceToken<Clock>('example.clock');
const formatterToken = createServiceToken<AuditFormatter>('example.formatter');

const container = new ServiceContainer();
container.instance(clockToken, { now: () => Date.now() });
container.singleton(formatterToken, (resolver) => {
  const clock = resolver.resolve(clockToken);
  return { format: (message) => `[${clock.now()}] ${message.trim()}` };
});

container.resolveIfCreated(formatterToken); // undefined（未生成）
const formatter = container.resolve(formatterToken);
formatter.format('  ready  ');
```

アプリやプラグインのコードでは常にホスト側の `app.container` を使用し、ページ、リクエスト、プラグインごとに独自のグローバルコンテナを新設しないでください。

### 4 つのバインディング状態とエラー保証

コンテナ内の各バインディングは `pending`、`creating`、`created`、`failed` の 4 状態で管理されます。

```text
instance(token, value) ─────────────────────────▶ created
singleton(token, fn) ─▶ pending ─▶ creating ────▶ created
                                      │
                                      └─────────▶ failed（エラーを永続キャッシュ）
```

この状態機械は次の 4 つの厳密な保証を提供します。

- **重複登録の拒否**：同じトークンへ `instance()` または `singleton()` を 2 回呼ぶと `Service "<name>" is already registered.` が投げられ、後勝ちの暗黙上書きを防ぎます。
- **循環依存の検出**：ファクトリ実行中は対象トークンが `creating` 状態となり解決スタック `resolving` に積まれます。スタック上のトークンを再入解決すると、即座に `Circular service dependency detected: A -> B -> A.` を送出します。
- **失敗状態の永続キャッシュ**：ファクトリが例外を投げると状態は `failed` になり `error` が保持されます。以降の `resolve()` はファクトリを再実行せず同じエラーを即座に再送出するため、`resolve()` を暗黙のリトライループとして使わず、再接続などの回復処理はサービス内部で明示実装してください。
- **ファクトリは同期処理限定**：`ServiceFactory<T>` は同期関数として設計されています。`Promise` をサービス実体として返したりファクトリ内で DB やネットワーク I/O を行ったりせず、非同期の初期化は `ServiceProvider.boot()` または `start()` に配置してください。

## ServiceToken の同一性とパッケージ境界

`ServiceToken<T>` は TypeScript の型情報とコンテナ実行時の検索キーを兼ねており、そのオブジェクト同一性の理解はプラグイン間連携の要となります。

### 参照等価性と公開エクスポート規約

`createServiceToken<T>(name)` は空白のみの名前を拒否し、`Object.freeze({ name })` を返します。`ServiceContainer` は内部で `Map<ServiceToken<unknown>, ServiceBinding>` を保持しており、検索キーは文字列の `name` ではなく**オブジェクトの参照等価性**です。

- `createServiceToken('orders.service')` を 2 回呼び出すと異なる凍結オブジェクトが 2 つ生成され、コンテナ上では別キーとして扱われます。
- `name` 文字列は未登録エラーや循環依存トレースの診断表示にのみ使用されます。

モジュール間やプラグイン間でサービスを共有する場合は、専用の契約モジュール（`server/tokens.ts` や `client/tokens.ts` など）にインターフェースとトークンを定義し、公開サブパス入口（`server/index.ts` や `client/index.ts`）から再エクスポートしてください。

```ts
// server/tokens.ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface NoticeFormatter {
  format(text: string): string;
}

export const noticeFormatterToken: ServiceToken<NoticeFormatter> =
  createServiceToken<NoticeFormatter>('@example/notice/formatter');

// server/index.ts
export { noticeFormatterToken } from './tokens.js';
export type { NoticeFormatter } from './tokens.js';
```

利用側は必ず提供元パッケージの公開サブパスから元のトークンをインポートし、同じ文字列で再生成したり内部ファイルへ直接ディープインポートしたりしないでください。

### peerDependencies による重複コピー分裂の防止

ソースコードが同一であっても、依存インストールやバンドルによって実行時にモジュールの実体が 2 つ生成されると、トークンの同一性が分裂します。

1. 提供側がコピー A を読み込み、`createServiceToken()` で得た `tokenA` を使って `app.container` へ登録する。
2. 利用側がコピー B を読み込み、`createServiceToken()` で別の参照 `tokenB` を生成する。
3. `tokenA.name === tokenB.name` であっても `tokenA !== tokenB` のため、利用側が `app.container.resolve(tokenB)` を呼ぶと `Service "..." is not registered.` で失敗する。

この分裂を防ぐため、プラグインは `@nocobase/service-provider` およびトークンを参照する提供元プラグインを必ず `peerDependencies` へ宣言してホストアプリの単一実体へ揃え、ビルド時にもランタイムサブパスを外部依存（external）としてバンドル内へ取り込まないようにします。パッケージ境界と公開規約は[プロジェクト規約](../reference/project-conventions.md)および[サーバー拡張](../plugins/extensions/server.md)を参照してください。

## ServiceProvider と ServiceProviderRegistry のライフサイクルモデル

`ServiceProvider<TApplication>` はサービス登録とリソースのライフサイクルフックをひとまとめにし、`ServiceProviderRegistry` が全体のフェーズバリアに沿って実行します。

### 登録制約とフェーズバリア

`ServiceProvider` のサブクラスは一意な `readonly name: string` を宣言し、同期の `register()` と非同期の `boot()`、`start()`、`ready()`、`shutdown()`（基底クラスでは空実装）を必要に応じオーバーライドします。

`ServiceProviderRegistry` は次の不変条件と実行順序を保証します。

- **登録前のみ追加可能**：`add(provider)` はレジストリが `new` フェーズ（`registerAll()` 実行前）にある間だけ許可され、起動開始後の動的追加はできません。
- **プロバイダー名の一意性**：既存の `provider.name` と重複するプロバイダーを追加すると `Service provider "<name>" is already registered.` が即座に発生します。
- **全プロバイダー単位のフェーズバリア**：`registerAll()` → `bootAll(options?)` → `startAll()` → `readyAll()` → 逆順 `shutdown()` の順に、すべてのプロバイダーがフェーズ N を終えてからフェーズ N+1 へ進みます。
- **任意の優先 boot フック**：`bootAll({ first, afterFirst })` を指定すると、対象名のプロバイダーを先に `boot()` して `afterFirst` を実行した後に、残りの `registered` 状態プロバイダーを順次 `boot()` します。サーバーの `Application` はこの仕組みで `@nocobase/app-server/database` を最初に起動し、`attachConfigStore()` と `registerLocales()` を挟んでから業務プロバイダーを起動します。詳細は[起動ライフサイクル](startup-lifecycle.md)を参照してください。

### 各フックの責務と resolveIfCreated() による安全な解放

| フック | 同期または非同期 | 推奨される処理 |
| --- | --- | --- |
| `register()` | 同期 | `instance()` や `singleton()` によるサービス登録。ネットワーク I/O、DB アクセス、書き込み可能設定の早期読み取りは行わない |
| `boot()` | 非同期 | 依存解決、有効設定の読み込み、接続確認、イベントやキューハンドラーの登録 |
| `start()` | 非同期 | 自身が所有する購読、タイマー、コンシューマー、バックグラウンドループの開始 |
| `ready()` | 非同期 | 全プロバイダー起動後のアプリ内部向け準備処理 |
| `shutdown()` | 非同期 | 自身が所有するリソースの逆順停止と解放完了待機 |

`shutdown()` では、起動途中で失敗した際に未生成の遅延シングルトンを解放目的で新規生成してしまわないよう、必ず `resolveIfCreated()` で取得してください。

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  ServiceProvider,
  createServiceToken,
} from '@nocobase/service-provider';

interface MetricsFlusher {
  start(): Promise<void>;
  close(): Promise<void>;
}

export const metricsFlusherToken =
  createServiceToken<MetricsFlusher>('app.metrics-flusher');

export class MetricsProvider extends ServiceProvider<Application> {
  public readonly name = 'app.metrics';

  public override register(): void {
    this.app.container.singleton(metricsFlusherToken, () => createFlusher());
  }

  public override async start(): Promise<void> {
    await this.app.container.resolve(metricsFlusherToken).start();
  }

  public override async shutdown(): Promise<void> {
    await this.app.container.resolveIfCreated(metricsFlusherToken)?.close();
  }
}
```

外部リソースを管理しないプロバイダーに空の `boot()`、`start()`、`shutdown()` を書く必要はありません。また、コンテナから取得した `DatabaseManager` やロガーなどの共有ホストサービスを `shutdown()` で閉じてはいけません。

## クライアントとサーバーにおけるコンテナ統合パターン

両端は同じコンテナ実装を共有しますが、ブラウザーの React 描画モデルと Node.js の並行リクエストモデルそれぞれに適した統合境界を守る必要があります。

### クライアントコンテナ、useService()、および React Provider の境界

クライアント側では、`@nocobase/app-client` の `useService(token)` が `ClientApplication.services` から同期的にサービスを解決します。

```ts
export function useService<T>(token: ServiceToken<T>): T {
  return useClientApplication().services.resolve(token);
}
```

`useService()` はサービス参照を返すだけで、内部状態の変化を購読したり React を再描画したりはしません。画面描画へ反映させたい状態を持つクライアントサービスは、`useSyncExternalStore` で購読インターフェースを橋渡しします。

```ts
import type { ClientApplication } from '@nocobase/app-client';
import { useService } from '@nocobase/app-client';
import {
  ServiceProvider,
  createServiceToken,
} from '@nocobase/service-provider';
import { useSyncExternalStore } from 'react';

export class CompactPreferenceService {
  private compact = false;
  private readonly listeners = new Set<() => void>();

  public getSnapshot = (): boolean => this.compact;

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public setCompact(value: boolean): void {
    if (value === this.compact) return;
    this.compact = value;
    for (const listener of this.listeners) listener();
  }
}

export const compactPreferenceToken =
  createServiceToken<CompactPreferenceService>('orders.compact-preference');

export class CompactPreferenceProvider extends ServiceProvider<ClientApplication> {
  public readonly name = 'orders.compact-preference';

  public override register(): void {
    this.app.container.singleton(
      compactPreferenceToken,
      () => new CompactPreferenceService(),
    );
  }
}

export function useCompactPreference() {
  const service = useService(compactPreferenceToken);
  const compact = useSyncExternalStore(service.subscribe, service.getSnapshot);
  return { compact, setCompact: (next: boolean) => service.setCompact(next) };
}
```

値が変化していないときは `getSnapshot()` が同一参照を返すように保ち、不要な再描画ループを防ぎます。

また、クライアントにおける 2 種類のプロバイダーの責務を明確に区別してください。

- **ServiceProvider**：React ツリーの外側で動作し、`ClientApplication.container` へアプリ全体で使うサービスを登録してライフサイクルを管理します。
- **React Provider**：`children` を受け取る React コンポーネントで、`AppClientProviders` 内部にマウントされてコンポーネントツリーへコンテキスト（テーマ、フォーム状態、画面スコープの状態など）を提供します。React Provider の順序と組み立ては[プラグイン組み立ての仕組み](plugin-assembly.md)と[クライアント拡張](../plugins/extensions/client.md)を、アプリ側サービス登録は[クライアントサービスとコンテナ](../app/client/services-and-container.md)を参照してください。

### サーバーコンテナ、リクエスト状態の分離、およびマルチエントリポイント再利用

サーバー側の業務クラスは `DatabaseManager` などの依存をコンストラクタ注入で受け取り、`ServiceProvider.register()` でフレームワークトークンを解決して組み立てることで、`Application` や特定の HTTP フレームワークとの密結合を避けます。

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  databaseManagerToken,
  type DatabaseManager,
  type RepositoryPolicy,
} from '@nocobase/db';
import {
  ServiceProvider,
  createServiceToken,
} from '@nocobase/service-provider';

export class OrdersService {
  public constructor(private readonly database: DatabaseManager) {}

  public async list(policy: RepositoryPolicy) {
    return this.database.repository('orders').withPolicy(policy).findMany({
      select: (s) => s.fields('id', 'title'),
      sort: (s) => [s.field('id').asc()],
      limit: 20,
    });
  }
}

export const ordersServiceToken =
  createServiceToken<OrdersService>('app.orders-service');

export class OrdersServiceProvider extends ServiceProvider<Application> {
  public readonly name = 'app.orders';

  public override register(): void {
    this.app.container.singleton(
      ordersServiceToken,
      (resolver) => new OrdersService(resolver.resolve(databaseManagerToken)),
    );
  }
}
```

サーバーのシングルトン運用では、次の 2 つの分離原則を徹底してください。

- **リクエスト固有の状態をシングルトンに保持しない**：コンテナのシングルトンはプロセス全体で生存し、並行リクエストから同時参照されます。現在のログインユーザー、トランザクション接続、`RepositoryPolicy`、リクエスト単位の `AbortSignal` をインスタンスフィールドへ保存せず、すべてメソッド引数で明示的に渡してください。トランザクションとポリシーの扱いは [Repository とデータアクセス](../app/database/repositories.md)を参照してください。
- **複数入口から実行主体を明示する**：同じコンテナサービスが HTTP ルート、CLI コマンド、バックグラウンドジョブから再利用されます。CLI やジョブにはブラウザーセッションが存在しないため、サービス再利用を理由に暗黙の管理者権限を仮定せず、各入口が明示的なシステム実行主体と `RepositoryPolicy` を組み立てて渡してください。アプリ側でのサーバーサービス登録は[サーバーサービスとコンテナ](../app/server/services-and-container.md)を参照してください。

## コンテナを使ったテストとテストダブルの差し替え

`ServiceContainer` は既存トークンへの重複登録を拒否する設計のため、起動済みコンテナのバインディングを後から書き換えるのではなく、コンテナやテストアプリの**組み立て段階**でテストダブルを差し替えます。検証対象に応じて次の 3 段階を使い分けます。

1. **クラス単体テスト**（コンテナ不使用）：`new OrdersService(fakeDatabase)` のようにコンストラクタへ直接フェイクを渡し、コンテナや起動コストなしで業務ルールを検証します。
2. **独立コンテナとプロバイダーのテスト**：新しい `new ServiceContainer()` を生成して `container.instance(depToken, fakeDep)` で依存のテストダブルを登録し、`provider.register()` 実行後に遅延生成（初回 `resolve` 前の `resolveIfCreated()` が `undefined` であること）、シングルトン同一性、および `shutdown()` の解放を検証します。

```ts
import { ServiceContainer } from '@nocobase/service-provider';
import { databaseManagerToken, type DatabaseManager } from '@nocobase/db';
import { describe, expect, it, vi } from 'vitest';
import { OrdersServiceProvider, ordersServiceToken } from './orders-provider.js';

describe('OrdersServiceProvider', () => {
  it('binds a lazy singleton backed by the injected database', () => {
    const container = new ServiceContainer();
    const fakeDatabase = { repository: vi.fn() } as unknown as DatabaseManager;
    container.instance(databaseManagerToken, fakeDatabase);

    new OrdersServiceProvider({ container } as never).register();

    expect(container.resolveIfCreated(ordersServiceToken)).toBeUndefined();
    const first = container.resolve(ordersServiceToken);
    const second = container.resolve(ordersServiceToken);
    expect(second).toBe(first);
  });
});
```

3. **アプリ組み立て結合テスト**：サーバー側の結合テスト組み立てや、クライアント側の `renderWithApp()`（インプロセス `fetch` 注入を含む）を用いて、実際のプラグイン登録、公開トークンエクスポート、および peerDependencies 重複排除まで一貫して検証します。

テストヘルパーの詳細は[テストと検証](../plugins/delivery/testing.md)、組み込みトークン一覧は[サービストークンリファレンス](../reference/service-tokens.md)、アプリ側の両端ガイドは[サーバーサービスとコンテナ](../app/server/services-and-container.md)および[クライアントサービスとコンテナ](../app/client/services-and-container.md)を参照してください。

## 関連ドキュメント

- 3 ランタイムの起動順序、失敗ロールバック、グレースフルシャットダウン：[起動ライフサイクル](startup-lifecycle.md)
- プラグイン宣言と React Provider の並び順：[プラグイン組み立ての仕組み](plugin-assembly.md)
- 組み込みサービストークン一覧：[サービストークンリファレンス](../reference/service-tokens.md)
- アプリ側のサーバーサービス登録：[サーバーサービスとコンテナ](../app/server/services-and-container.md)
- アプリ側のクライアントサービス登録：[クライアントサービスとコンテナ](../app/client/services-and-container.md)
- プラグインのサーバーサービスとトークン公開：[サーバー拡張](../plugins/extensions/server.md)
- プラグインのクライアントサービスと React Provider：[クライアント拡張](../plugins/extensions/client.md)
- サーバーおよびクライアントの結合テスト手法：[テストと検証](../plugins/delivery/testing.md)
