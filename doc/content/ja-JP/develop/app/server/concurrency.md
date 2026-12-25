---
title: 並行制御ロック
metaDescription: "NocoBase 3 サーバーで @nocobase/concurrency、@nocobase/app-plugin-concurrency、Enterprise 版 Redis ロックを使って排他制御と同期実行器を実装し、ready ライフサイクル制約・TTL 更新仕様・シャットダウン順序を把握します。"
---

`@nocobase/concurrency` は同一のリソース名に対するクリティカルセクションを直列化するための統一的な排他制御抽象（`Lock` と `SynchronousExecutor`）を提供し、二重引き落としやリレー処理の重複実行、外部リソース競合を防ぎます。

## 適用場面と境界

並行制御ロックは次の 3 層で構成されます。

| パッケージ | エディションとポリシー | 責務 |
| --- | --- | --- |
| `@nocobase/concurrency` | コミュニティ基盤ライブラリ | `ConcurrentManager`・`Lock`・`Lease`・`SynchronousExecutor` と標準エラー型を定義 |
| `@nocobase/app-plugin-concurrency` | コミュニティ版（`pluginPolicy: "preinstall-and-enable"`、既定テンプレートで先頭登録） | `concurrencyServiceToken`、内蔵プロセス内 `mutex` バックエンド、設定検証、ライフサイクル管理 |
| `@nocobase/app-plugin-concurrency-redis` | **Enterprise 版**（`edition: "enterprise"`、`pluginPolicy: "preinstall-only"`） | `redis-semaphore` と専用 `ioredis` によるプロセス間スタンドアロン Redis バックエンド（`adapter: 'redis'`） |

導入時は次の 2 つの境界に留意してください。

- **データベーストランザクションの代替ではない**：並行制御ロックはアプリ層のクリティカルセクション調停（例：`message-broker:outbox` リレー、外部決済 API の冪等呼び出し、加盟店単位の精算処理）に使用します。データ整合性自体は DB トランザクション・一意制約・楽観ロックで担保してください。
- **フェンシングトークン方式ではない**：Enterprise 版 Redis ロックはリースを自動更新しますが、長時間 GC 停止やネットワーク分断でリースを喪失した場合でも下流ストレージが古い保持者の書き込みを自動拒否するわけではありません。書き込み経路は冪等性やバージョン検証を併用してください。

## 組み込みと設定

### 既定テンプレート設定と CONCURRENCY_DEFAULT

既定アプリテンプレートでは `server/plugins.ts` の先頭に `@nocobase/app-plugin-concurrency/server` が登録され、`server/config/concurrency.ts` で `@nocobase/app-plugin-concurrency/config` の `defineConcurrencyConfig()` によるスキーマと適用ルールが定義されています。

```ts
import { defineConcurrencyConfig } from '@nocobase/app-plugin-concurrency/config';

export default defineConcurrencyConfig({
  fields: {
    default: { references: 'concurrency.backends' },
    'backends.*.ttl': { type: 'number' },
  },
  variants: {
    'backends.*': { by: 'adapter', fields: { mutex: ['namespace', 'ttl'] } },
  },
  secret: ['backends.*.connection.password', 'backends.*.connection.url'],
  writable: ['default'],
  apply: { '*': 'restart', default: 'live' },
});
```

追加設定がない場合、既定では次の構成で起動します。

```yaml
concurrency:
  default: memory
  backends:
    memory:
      adapter: mutex
```

環境変数 **`CONCURRENCY_DEFAULT`** を指定すると、既定バックエンド名を宣言済みバックエンド（例：`redis`）へ切り替えられます。

### 既定バックエンドのオンライン切替と厳密検証

並行制御設定の検証は厳格で、不正な項目は起動時または設定保存時に即座に拒否されます。

- **厳格なルートキー**：`concurrency` ルートには `default` と `backends` のみ記述できます。
- **バックエンド名規則**：各バックエンド名は `/^[A-Za-z][A-Za-z0-9_-]*$/u` に一致する必要があり、予約語 `'default'` は選択キー名として使用できません。
- **`ttl` の範囲**：`1`〜`2147483647` の正の整数（ミリ秒）。
- **`mutex` 固有の制約**：`adapter: 'mutex'` に `connection` は指定できません。有効化された複数の `mutex` バックエンドが同一の `namespace` を共有することも禁止です。
- **オンライン切替の境界（`apply: { '*': 'restart', default: 'live' }`）**：`concurrency.default` は起動時の `backends` スナップショットに既に宣言されているバックエンドへのみ動的切替できます。取得済みの旧マネージャーは元のドメインに留まり、切替後の `getManager()` 呼び出しから新既定値が使われます。各バックエンドの接続情報や `ttl` の変更には再起動が必要です。

## ロックと同期実行器の取得

### ready または実行時にマネージャーを取得

**重要なライフサイクル制約**：`ConcurrencyServiceProvider` は **`start()`** フェーズで既定バックエンドを初期化します。そのため `register()` や `boot()` 内で `concurrency.getManager()` を呼ぶと `ConcurrentAcquireError('Concurrency service is not started.')` が送出されます。

`ConcurrentManager` は必ず **`ready()`** フック、HTTP ルートハンドラー、またはバックグラウンドジョブ実行時に取得してください。

```ts
import type { ServiceProvider } from '@nocobase/service-provider';
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';
import type { ConcurrentManager } from '@nocobase/concurrency';

export class OrderSettlementProvider implements ServiceProvider {
  private manager!: ConcurrentManager;

  public async ready(container: { resolve: <T>(token: symbol) => T }): Promise<void> {
    const concurrency = container.resolve(concurrencyServiceToken);
    // 引数省略で既定バックエンドを取得。未定義の名前は ConcurrentConfigurationError
    this.manager = await concurrency.getManager();
  }
}
```

`getManager(name)` は厳格ルックアップであり、`concurrency.backends` に存在しない名前を渡すと既定バックエンドへフォールバックせず `ConcurrentConfigurationError` を送出します。

### SynchronousExecutor による自動解放

大半のクリティカルセクションでは、取得と解放の対を保証する `manager.createSynchronous(name, options)` の利用を推奨します。

```ts
const executor = await this.manager.createSynchronous(
  `orders:reconcile:${merchantId}`,
  { ttl: 15_000 },
);

// ロック取得まで待機し、コールバック完了後に自動解放
const summary = await executor.run(async () => {
  return reconcileMerchantOrders(merchantId);
});

// 最大 500ms 待機し、取得できなければ { acquired: false } を返す
const result = await executor.tryRun(
  async () => syncMerchantSettlement(merchantId),
  500,
);
if (!result.acquired) {
  return { skipped: true };
}
return { skipped: false, value: result.value };
```

`run()` と `tryRun()` では、業務処理完了後の `lease.release()` が失敗してもエラーログを記録するだけで、`runner` の戻り値や業務例外は上書きしません。

### Lock による手動リース管理

複数ステップにまたがってロックを保持したい場合や条件付きで早期解放したい場合は、`manager.createLock(name, options)` で `Lease` を手動管理し、必ず `try / finally` で `lease.release()` を呼びます。

```ts
const lock = await this.manager.createLock('orders:outbox:relay', {
  ttl: 10_000,
});

const lease = await lock.tryLock(0);
if (!lease) {
  return; // 別インスタンスがこの周期のリレーを実行中
}

try {
  await relayPendingOutboxBatch();
} finally {
  await lease.release();
}
```

同一バックエンドの名前空間内で同じ `name` を指定すれば、`createLock` と `createSynchronous` の間でも、`ttl` が異なっていても、同一のロックを競合します。

## 待機タイムアウト、キャンセル信号、TTL 仕様

### lock、tryLock と AbortSignal の境界

- **`tryLock(0)` または `timeoutMs` 省略**：ノンブロッキングで 1 回だけ試行し、取得できなければ即座に `undefined`（`tryRun` では `{ acquired: false }`）を返します。
- **正の `timeoutMs`（`1..2147483647`）**：指定時間までロック解放を待機し、タイムアウトすると `undefined` または `{ acquired: false }` を返します。
- **障害をロック競合と混同しない**：ネットワーク断や Redis エラー時は `undefined` ではなく `ConcurrentAcquireError` が送出されます。
- **`AbortSignal` は待機中のみ有効**：`{ signal }` による中断は未取得の待機キューのみを `ConcurrentAbortError` でキャンセルします（中断直前にネイティブ層がロックを付与した場合は自動解放されます）。取得済みの `Lease` や実行中 `runner` は強制停止されないため、業務処理側で `signal.aborted` を確認してください。

### TTL 自動更新仕様とエラー型

`options.ttl` は実行タイムアウトではなく、**自動更新されるリースの有効期間（ミリ秒）** です。

- **ローカル `mutex` バックエンド**：`ttl` が正の整数であることを検証した後は **無視** され、`release()` までプロセス内で保持されます。
- **Enterprise 版 `redis` バックエンド**：`ttl` を `redis-semaphore` の `lockTimeout`（既定 `10000` ms）に対応付け、`Lock` と `SynchronousExecutor` の保持中に自動更新します。ネットワーク障害等で更新に失敗すると `onLockLost` が警告ログを出力します。

`@nocobase/concurrency` からエクスポートされる標準エラー型は次のとおりです。

| エラー型 | 主な発生条件 |
| --- | --- |
| `ConcurrentConfigurationError` | 設定構文エラー、`getManager(name)` の名称未登録、不正な Redis 接続項目 |
| `ConcurrentAcquireError` | サービス未起動・終了済み、Redis 通信障害などによる取得失敗 |
| `ConcurrentAbortError` | ロック待機中に `AbortSignal` が発火 |
| `ConcurrentReleaseError` | 手動 `lease.release()` 実行時のバックエンド障害 |
| `ConcurrentCloseError` | バックエンドのシャットダウン・資源解放時のエラー |

## ローカル mutex と Enterprise 版 Redis バックエンド

### 単一プロセス mutex の制約とリソース名のカーディナリティ管理

内蔵の `mutex` バックエンドは `async-mutex` に基づき、**単一の Node.js プロセス内のみ** で排他制御します。`develop` / `development` 以外の環境で初期化すると本番警告ログが出力されます。

**高カーディナリティによるメモリリーク注意**：`mutex` バックエンドは一度使用したリソース `name` ごとの `Mutex` インスタンスを内部 `Map` に保持し、`shutdown()` まで解放しません。リクエスト UUID やタイムスタンプ、無限に増える注文番号（例：`order:request:${uuid}`）をそのままリソース名にせず、加盟店 ID・キュースロット・固定ハッシュシャードなど有界で安定したキーを使用してください。

### Enterprise 版スタンドアロン Redis 設定と物理キー形式

複数インスタンス間で排他制御するには、Enterprise 版プラグイン `@nocobase/app-plugin-concurrency-redis` を有効化し、`server/plugins.ts` で `@nocobase/app-plugin-concurrency/server` の **後ろ** に登録します。

```ts
// server/plugins.ts
import concurrencyPlugin from '@nocobase/app-plugin-concurrency/server';
import concurrencyRedisPlugin from '@nocobase/app-plugin-concurrency-redis/server';

export default [
  concurrencyPlugin,
  // ...他のプラグイン
  concurrencyRedisPlugin,
];
```

`config/config.yaml` に Redis バックエンドを定義します。

```yaml
concurrency:
  default: redis
  backends:
    memory:
      adapter: mutex
    redis:
      adapter: redis
      namespace: orders-prod
      ttl: 10000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
        username: default
        password: ${REDIS_PASSWORD}
        connectTimeout: 1000
        commandTimeout: 1000
        tls:
          servername: redis.internal.example.com
```

Enterprise 版 Redis アダプターの接続項目は **厳格なホワイトリスト検証** を行い、未知のフィールドがあると `ConcurrentConfigurationError` を送出します。

- 各 Redis バックエンドはスタンドアロン `ioredis` 接続を 1 本専有します。**Redis Cluster・Sentinel・`url` 接続文字列は非対応** です。
- 許可フィールドは `host`（既定 `127.0.0.1`）、`port`（既定 `6379`）、`db`（既定 `0`）、`username`、`password`、`connectTimeout`（既定 `1000` ms）、`commandTimeout`（既定 `1000` ms）、`tls`（`true` または `{ servername?, ca?, cert?, key? }`。`cert` と `key` は必ず組で指定し、`rejectUnauthorized: true` が固定適用されます）のみです。
- 物理キー形式は `nb-concurrency:v2:<base64url(JSON.stringify([namespace, name]))>` です。同一 Redis を共有するアプリ間では必ず別の `namespace` を設定してください。

## シャットダウン順序、カスタムバックエンド、検証テスト

**グレースフルシャットダウンの順序**：`ConcurrencyService` は `shutdown()` 時に確定済みリースをすべて即座に解放（`leases.releaseAll()`）して Redis 接続を切断し、**実行中の `runner()` 完了を待機しません**。ロックに依存するバックグラウンドジョブ・アウトボックスリレー・キューコンシューマーは、並行制御サービスより先に停止してください。

独自の分散ロックアダプターを実装する場合は、`@nocobase/app-plugin-concurrency/server` が提供する `ConcurrencyImplementation`、`ManagedLeaseRegistry`、`startAcquire`、`createSynchronousExecutor`、`encodeResourceKey` を利用できます。

単体テストでは、同一リソース名の直列化、`tryRun(fn, 0)` の即時スキップ、`AbortSignal` による待機キャンセルを直接検証します。

```ts
import { describe, expect, it } from 'vitest';
import { ConcurrentAbortError } from '@nocobase/concurrency';
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';

describe('order settlement concurrency lock', () => {
  it('serializes critical sections and aborts queued waiters', async () => {
    const concurrency = app.container.resolve(concurrencyServiceToken);
    const manager = await concurrency.getManager();
    const executor = await manager.createSynchronous('orders:settlement:m-1');

    let releaseFirst!: () => void;
    const enteredFirst = new Promise<void>((resolve) => {
      void executor.run(async () => {
        resolve();
        await new Promise<void>((done) => {
          releaseFirst = done;
        });
      });
    });

    await enteredFirst;

    // ノンブロッキング試行は即座に { acquired: false } を返す
    const skipped = await executor.tryRun(() => 'never', 0);
    expect(skipped).toEqual({ acquired: false });

    // 待機中の呼び出しは AbortSignal で中断できる
    const ac = new AbortController();
    const waiting = executor.run(() => 'aborted', { signal: ac.signal });
    ac.abort();
    await expect(waiting).rejects.toBeInstanceOf(ConcurrentAbortError);

    releaseFirst();
  });
});
```
