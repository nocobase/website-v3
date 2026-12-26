---
title: キャッシュ
metaDescription: "NocoBase 3 サーバーで @nocobase/caching、cachingToken、Enterprise 版 @nocobase/app-plugin-caching-redis を用いて Cache・Counter・BloomFilter を利用し、wrap 同時統合・初回 TTL・厳密 JSON 符号化・フェイルファスト仕様を解説します。"
---

`@nocobase/caching` は、名前空間で分離された 3 種類のキャッシュプリミティブ（`Cache`、`Counter`、`BloomFilter`）を統一インターフェースで提供します。アプリコードを変更せずに、設定だけで単一プロセス向けとクラスタ向けバックエンドを切り替えられます。

## 主要機能とエディション分担

| パッケージ | エディションとポリシー | 責務 |
| --- | --- | --- |
| `@nocobase/caching` | コミュニティ基盤ライブラリ | `Caching` マネージャー、内蔵 `memory` ドライバー（`sharing: 'local'`）、`Cache`・`Counter`・`BloomFilter` インターフェース、期間パース |
| `@nocobase/app-server/caching` | コミュニティ版（`server/app.ts` で `CachingProvider` を登録） | `caching` 設定からシングルトン `cachingToken` を登録し、`shutdown()` で `dispose()` を実行 |
| `@nocobase/app-plugin-caching-redis` | **Enterprise 版**（`edition: "enterprise"`、`pluginPolicy: "preinstall-only"`） | 共有ドライバー `driver: 'redis'`（`sharing: 'shared'`）、容量上限、Lua 原子的カウンター、純 Lua ブルームフィルターを提供 |

## 組み込みと設定

### 既定メモリプロバイダーと TTL 記法

既定テンプレートでは `server/config/caching.ts` に内蔵 `memory` プロバイダーが定義されています。

```ts
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import type { CachingConfig } from '@nocobase/caching';

const caching: AppConfigFactory<CachingConfig> = defineAppConfig({
  fields: {
    default: { references: 'caching.providers' },
    'providers.*.maxSize': { type: 'number' },
    'providers.*.useClone': { type: 'boolean' },
  },
  secret: ['providers.*.connection.password', 'providers.*.connection.url'],
  defaults: {
    default: 'memory',
    providers: {
      memory: {
        driver: 'memory',
        defaultTtl: '5m',
        maxSize: 2_000,
        useClone: true,
      },
    },
  },
});

export default caching;
```

- **メモリドライバー設定項目**：`defaultTtl`、`maxTtl`、`maxSize`（各 `Cache` / `Counter` 名前空間ごとの上限、既定 `2000`）、`checkInterval`、`useClone`（既定 `true`。読み書き時にクローンして意図しない共有破壊を防止）。
- **期間記法**：設定ファイルの `defaultTtl`・`maxTtl`・`checkInterval` は正のミリ秒数値または単位付き文字列（`ms`・`s`・`m`・`h`・`d`、例：`'500ms'`、`'30s'`、`'5m'`、`'1h'`、`'1d'`）を受け付けます。一方、`set()`・`wrap()`・`increment()` に渡す実行時 `ttl` 引数は **ミリ秒数値** です。

### 実行時オプション制約と診断サマリー

`@nocobase/app-server/caching` から `cachingToken` を解決し、名前空間ごとにインスタンスを取得します。

```ts
import { cachingToken } from '@nocobase/app-server/caching';

const caching = container.resolve(cachingToken);
const productCache = caching.getCache({
  namespace: 'catalog:products',
  defaultTtl: 60_000,
});
```

利用時の注意点は次のとおりです。

- **実行時オプションの矛盾検証**：`getCache`・`getCounter`・`getBloomFilter` に渡した追加オプションが静的設定や初期化済みプロバイダーと矛盾するとエラーになります。
- **名前空間 `defaultTtl` のドライバー差**：`memory` ドライバーは同一名前空間を異なる `defaultTtl` で再取得するとエラーを投げますが、Enterprise 版 `redis` ドライバーは最初に作成した `RedisCache` をそのまま再利用します。各名前空間の生成は単一ファクトリーにまとめてください。
- **安全な診断**：`caching.describe()` はプロバイダー名、ドライバー種別、`sharing`（`'local' | 'shared'`）、登録状態、非既定名前空間（最大 20 件）を返し、資格情報や接続設定は露出しません。

## Cache、Counter、BloomFilter の利用

### Cache の基本操作、take、wrap の同時統合

`Cache` は `get`、`getMany`、`has`、`set`、`setMany`、`delete`、`deleteMany`、`take`、`wrap` を備えています。

```ts
const pricingCache = caching.getCache({
  namespace: 'orders:pricing',
  defaultTtl: 30_000,
});

// キャッシュミス時に取得・保存しつつ、同一プロセス内の同時読み込みを統合
const quote = await pricingCache.wrap(
  `customer:${customerId}`,
  () => pricingService.loadTier(customerId),
  60_000,
);

// 原子的読み出し＋削除（ワンタイムトークン等に適する）
const oneTimePayload = await pricingCache.take<{ orderId: string }>(tokenKey);
```

`wrap()` の 2 つの重要仕様：

1. **同一プロセス内のみ統合**：同一 Node.js プロセス内の同時ミスは 1 回の `loader` 呼び出しに統合されますが、クラスタの別インスタンス間では重複排除されません。クラスタ全体で直列化したい場合は [並行制御ロック](concurrency.md) を併用してください。
2. **`undefined` はキャッシュされない**：`loader` が `undefined` を返すと保存されず、次回も再実行されます。空結果をキャッシュしたい場合は明示的に `null` やセンチネルオブジェクトを返します。

### Counter の原子的加算と初回 TTL 仕様

`Counter` は `get(key)`、`increment(key, amount = 1, ttl?)`、`reset(key)` を提供し、固定時間窓のレート制限やリトライ回数管理に適しています。

```ts
const rateCounter = caching.getCounter({ namespace: 'orders:export-limit' });

// キー初回作成時のみ 60 秒の TTL を適用。以降の加算では期限を延長しない
const current = await rateCounter.increment(`user:${userId}`, 1, 60_000);
if (current > 10) {
  throw new Error('Too many export requests in this minute');
}
```

**初回作成時のみ TTL 適用**：`increment()` の `ttl` は **キーが新規作成される最初の 1 回だけ適用** されます（`memory` と Redis Lua スクリプトで共通）。固定ウィンドウのカウンタとして機能します。

### BloomFilter の事前確保と重複判定

`BloomFilter` は省メモリな確率的存在判定（わずかな偽陽性を許容し偽陰性なし）を提供します。

```ts
const seenCoupons = caching.getBloomFilter({ namespace: 'orders:coupons' });

// add / has を呼ぶ前に必ず reserve() で容量と誤差率を予約する
await seenCoupons.reserve('campaign-2026', {
  capacity: 100_000,
  errorRate: 0.001,
});

await seenCoupons.add('campaign-2026', couponCode);
const maybeUsed = await seenCoupons.has('campaign-2026', couponCode);
```

- **`reserve()` が必須**：未予約のまま `add`・`addMany`・`has` を呼ぶとエラーになり、同一キーを異なる `capacity` / `errorRate` で再予約してもエラーになります。
- **TTL・自動削除なし**：不要になったら明示的に `delete(key)` で削除してください。
- **RedisBloom モジュール不要**：Enterprise 版 Redis ドライバーは標準 Redis のビット操作（`SETBIT` / `GETBIT`）と純 Lua の二重 SHA-256 ハッシュで実装されています。

## Enterprise 版 Redis キャッシュプロバイダー

### プラグイン登録、接続検証、容量上限

複数インスタンスでキャッシュを共有するには、Enterprise 版プラグイン `@nocobase/app-plugin-caching-redis`（`edition: "enterprise"`、`pluginPolicy: "preinstall-only"`）を `server/plugins.ts` に登録し、`config/config.yaml` を設定します。

```ts
// server/plugins.ts
import cachingRedisPlugin from '@nocobase/app-plugin-caching-redis/server';

export default [
  // ...他のプラグイン
  cachingRedisPlugin,
];
```

```yaml
caching:
  default: redis
  providers:
    memory:
      driver: memory
      defaultTtl: 5m
    redis:
      driver: redis
      keyPrefix: orders-prod
      defaultTtl: 5m
      connectTimeoutMs: 2000
      commandTimeoutMs: 5000
      shutdownTimeoutMs: 30000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
        username: default
        password: ${REDIS_PASSWORD}
      limits:
        maxValueBytes: 1048576
        maxKeyBytes: 4096
        maxBatchItems: 1000
        maxBatchBytes: 8388608
```

設定は **厳密検証** され、未定義キーは起動エラーとなります。

- **必須項目**：`driver: 'redis'`、空でない `keyPrefix`、`connection.host`。
- **接続フィールドの注意**：`connection` で許可されるのは `host`・`port`（既定 `6379`）・`db`（既定 `0`）・`username`・`password` のみです。既定テンプレートの秘匿パスに含まれていても **`connection.url` は Redis バリデーターで拒否** されます。
- **タイムアウトと保護上限**：`connectTimeoutMs`（既定 `2000`、最大 `300000`）、`commandTimeoutMs`（既定 `5000`、最大 `300000`）、`shutdownTimeoutMs`（既定 `30000`、最大 `300000`）。既定容量上限は `maxValueBytes`（1 MiB）、`maxKeyBytes`（4096）、`maxBatchItems`（1000）、`maxBatchBytes`（8 MiB）、`maxReadBytes`（8 MiB）、`readChunkSize`（8）、`maxBloomBytes`（8 MiB）、`maxBloomHashes`（32）です。
- **起動時の先行接続**：`boot()` で宣言済みの全 `driver: 'redis'` プロバイダーへ接続し、設定不備を早期検知します。

### 厳密 JSON 符号化とフェイルファスト仕様

Enterprise 版 Redis プロバイダーには次の 2 つの厳格な動作仕様があります。

1. **厳密 JSON コーデック**：`undefined`・`-0`・`NaN`・`Infinity`・`Date` やクラスインスタンス・疎配列・深さ `100` を超えるネスト・`maxValueBytes` 超過の値はすべて拒否されます。日時やドメインオブジェクトは明示的にプレーン JSON へ変換してください。
2. **オフラインキューなしのフェイルファスト**：`enableOfflineQueue: false`、`maxRetriesPerRequest: 0`、`retryStrategy: () => null`、`autoResendUnfulfilledCommands: false` で動作し、障害時は変更結果が不明である旨を含むサニタイズ済みエラーを即座に返します。

## カスタムドライバーと検証テスト

独自のキャッシュバックエンドは `caching.registerDriver(driver)` で登録します。`driver.createProvider` は **同期関数** でなければならず（`async` 関数は拒否）、診断やクラスタ検査向けに `sharing: 'local' | 'shared'` を設定してください。

単体テストではインメモリの `Caching` インスタンスや `cachingToken` を使い、`wrap()` の同時統合や `undefined` 非キャッシュを検証します。

```ts
import { describe, expect, it, vi } from 'vitest';
import { Caching } from '@nocobase/caching';

describe('pricing cache semantics', () => {
  it('coalesces concurrent wrap calls and skips caching undefined', async () => {
    const caching = new Caching({
      default: 'memory',
      providers: { memory: { driver: 'memory', defaultTtl: '1m' } },
    });
    const cache = caching.getCache({ namespace: 'orders:test' });

    const loader = vi.fn(async () => ({ tier: 'gold' }));
    const [a, b] = await Promise.all([
      cache.wrap('c-1', loader),
      cache.wrap('c-1', loader),
    ]);
    expect(a).toEqual({ tier: 'gold' });
    expect(b).toEqual({ tier: 'gold' });
    expect(loader).toHaveBeenCalledTimes(1);

    const missLoader = vi.fn(async () => undefined);
    await cache.wrap('c-missing', missLoader);
    await cache.wrap('c-missing', missLoader);
    expect(missLoader).toHaveBeenCalledTimes(2);

    await caching.dispose();
  });
});
```
