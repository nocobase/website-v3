---
title: キャッシュ
metaDescription: "NocoBase 3 サーバーで @nocobase/caching と cachingToken を使うための実践ガイドです。すぐ使えるメモリキャッシュ、Cache の wrap と take、Counter の固定ウィンドウカウント、BloomFilter 判定、config.yml の調整と Enterprise 版 Redis 共有キャッシュ構成まで解説します。"
---

高コストなクエリ結果のキャッシュ、使い捨て状態トークンの交換、固定時間ウィンドウのレート制限、あるいは極小メモリで大量要素の既出有無を事前判定したい場合、NocoBase 3 組み込みのキャッシュサービス（`@nocobase/caching` と `@nocobase/app-server/caching`）を利用できます。

既定テンプレートでは `server/app.ts` に `CachingProvider`（シングルトン `cachingToken` を提供）が登録済みであり、`server/config/caching.ts` には単一プロセス向けの `memory` プロバイダーが初期設定されています。**開発段階では設定不要で、`cachingToken` を解決してすぐに利用できます**。マルチインスタンス構成へ移行する際も、設定を共有プロバイダーへ切り替えるだけで業務コードの変更は不要です。

> [!TIP]
> 結果のキャッシュではなく複数インスタンス間でクリティカルセクションを直列化したい場合は [並行制御ロック](concurrency.md) を参照してください。業務テーブルへの書き込みコミット後にキャッシュを無効化する場合は [データ変更イベント](../database/events.md) または [トランザクション](../database/transactions.md) を、マルチインスタンス環境での認証状態共有の調査は [認証](authentication.md) と [デプロイ](../deployment.md) を参照してください。

## 適切なキャッシュプリミティブを選ぶ

`@nocobase/caching` は名前空間で分離された 3 種類のプリミティブを提供します。業務の用途に合わせて使い分けてください。

| プリミティブ | 取得方法 | 代表的な用途 | TTL の動作 |
| --- | --- | --- | --- |
| `Cache` | `caching.getCache(...)` | クエリ結果キャッシュ、高頻度参照設定、ワンタイムトークン交換（`take`） | 名前空間およびプロバイダーの `defaultTtl` を継承し、書き込み単位で上書き可能 |
| `Counter` | `caching.getCounter(...)` | 固定時間ウィンドウのレート制限、リトライ回数管理、短期クォータ集計 | `defaultTtl` を **継承しない**。キー初回作成時の固定ウィンドウ TTL のみ対応 |
| `BloomFilter` | `caching.getBloomFilter(...)` | 大容量の重複事前判定（取得済みクーポン、処理済み ID、ブロックリスト事前選別） | **自動 TTL なし**。業務サイクル終了後に明示的な `delete(key)` が必要 |

## クイックスタート：クエリキャッシュとワンタイム消費

大半のケースでは `Cache` をそのまま使用します。`get`、`getMany`、`has`、`set`、`setMany`、`delete`、`deleteMany`、`take`、`wrap` などのメソッドを備えています。

### 方法 1：自動ロードと明示的な無効化（`wrap` + `delete`）

`cachingToken` を解決し、モジュール単位で名前空間キャッシュを取得します。読み込みには `wrap()` を優先して使用してください。キャッシュミス時に自動でロード処理を実行して結果を書き込みつつ、同一プロセス内で同じキーに対する同時ロードを統合します。元データの更新後は `delete()` で明示的に無効化します。

```ts
// 業務サービスまたはルートハンドラー内で使用
import { cachingToken } from '@nocobase/app-server/caching';

const caching = app.container.resolve(cachingToken);
const pricingCache = caching.getCache({
  namespace: 'orders:pricing',
  defaultTtl: '1m',
});

// キャッシュミス時にロードを実行し、名前空間の既定 TTL（1 分）を適用。第 3 引数で単発のミリ秒 TTL も上書き可能
const tier = await pricingCache.wrap(`customer:${customerId}`, () =>
  loadCustomerTier(customerId),
);

// 顧客ランク更新後にキャッシュを明示的に無効化
await pricingCache.delete(`customer:${customerId}`);
```

### 方法 2：原子的なワンタイム消費（`take`）

OAuth のコールバック状態、ワンタイム認可コード、短命な資格情報の交換などでは、`take()` を使ってエントリを原子的に読み取りつつ削除します。これにより、同じトークンが一度しか消費されないことを保証できます。

```ts
const tokenCache = caching.getCache({
  namespace: 'orders:tokens',
  defaultTtl: '5m',
});

await tokenCache.set(tokenKey, { orderId });
// 読み取りと同時に原子的に削除。未存在または消費済みの場合は undefined を返す
const payload = await tokenCache.take<{ orderId: string }>(tokenKey);
```

- **モジュールごとに名前空間を分ける**：`<モジュール>:<用途>`（例：`orders:pricing`）の形式を推奨します。空白文字列は指定できません。また、複数箇所から異なる `defaultTtl` を渡してしまうのを防ぐため、同一名前空間の `getCache()` 呼び出しは単一のサービスまたはファクトリーに集約してください（[サービスとコンテナ](services-and-container.md) を参照）。
- **プリミティブを取得するタイミング**：`cachingToken` 自体は起動の早い段階で登録されますが、Enterprise 版 Redis などの外部ドライバーはプラグインの `register()` フェーズで組み込まれます。外部ドライバー登録前にルックアップが走らないよう、`Cache`、`Counter`、`BloomFilter` の取得は `boot()`、コンテナのシングルトンファクトリー、またはリクエスト処理時に行ってください。

## 応用と注意点

### 固定時間ウィンドウカウント（`Counter`）

`Counter` は `get(key)`（キーが存在しない場合は `0` を返す）、`increment(key, amount = 1, ttl?)`、`reset(key)` を提供し、レート制限や短期クォータの集計に適しています。

```ts
const exportCounter = caching.getCounter({
  namespace: 'orders:export-limit',
});

// キー初回作成時に 60 秒ウィンドウを設定。ウィンドウ内の以降の加算では有効期限をリセットしない
const count = await exportCounter.increment(`user:${userId}`, 1, 60_000);
if (count > 10) {
  throw new Error('Too many export requests in this minute');
}
```

- **初回作成時のみの固定ウィンドウ TTL**：`increment()` の `ttl` はキーが最初に作成されるときだけ適用され、以降の加算で期限は延長されません。`Counter` はプロバイダーの `defaultTtl` を継承しないため、`ttl` を省略すると無期限になります。
- **台帳用途には使わない**：`amount` には任意の有限な正負の数値や小数を指定できますが、DB トランザクションや会計精度の保証はないため、金融や会計処理の記帳には使用しないでください。

### 大容量の重複事前判定（`BloomFilter`）

`BloomFilter` はごく少ないメモリで要素が既出である可能性を判定します（わずかな偽陽性を許容する一方、偽陰性は発生しません）。

```ts
const couponBloom = caching.getBloomFilter({
  namespace: 'orders:coupons',
});

// キャンペーン初期化時に容量と誤差率を事前確保（同一パラメーターの再呼び出しは冪等であり、リクエストごとの呼び出しは不要）
await couponBloom.reserve(campaignId, {
  capacity: 100_000,
  errorRate: 0.001,
});

// false は確実に未出であることを示す。true は既出の可能性があるためデータベースで最終確認する
const maybeUsed = await couponBloom.has(campaignId, couponCode);
if (!maybeUsed) {
  await couponBloom.add(campaignId, couponCode);
}
```

- **事前確保して使い、使い終えたら削除する**：`reserve()` せずに読み書きした場合や、異なるパラメーターで同一キーを再 `reserve()` した場合はエラーが送出されます。`BloomFilter` は自動期限切れにならないため、キャンペーン終了後は明示的に `delete(campaignId)` を呼んで領域を解放してください。
- **マルチインスタンスでもそのまま利用可能**：Enterprise 版 Redis ドライバーは標準の Redis >= 6.2 上で動作し、RedisBloom モジュールの追加導入は不要です。ただし `capacity` を超過した場合や Redis 側でキーの追い出し（eviction）が発生した場合は、誤差率が上昇し「偽陰性なし」の前提が崩れます。

### 開発時に把握しておくべき 4 つの境界

1. **`wrap()` の同時ロード統合は単一プロセス内のみ**：同一の `Cache` インスタンスで同じ未キャッシュキーへ同時アクセスがあった場合、`loader` は 1 回だけ実行されます。ただしマルチインスタンス構成では、別インスタンスがそれぞれ 1 回ずつロードを実行する可能性があります。インスタンス横断で厳密に直列化したい場合は [並行制御ロック](concurrency.md) を併用してください。
2. **`undefined` はキャッシュされず、`null` やその他の falsy 値はキャッシュされる**：`wrap()` の `loader` が `undefined` を返すとストレージへ書き込まれません（Enterprise 版 Redis では `cache.set(key, undefined)` を直接呼ぶとエラーになります）。一方、`null`、`false`、`0`、`''` は通常どおりキャッシュされます。キャッシュ貫通を防ぐには明示的に `null` を返してキャッシュしてください。
3. **TTL の優先順位と単位制約**：適用優先順位は「単発操作の `ttl` > 名前空間の `defaultTtl` > プロバイダー設定の `defaultTtl` > 無期限」です（`memory` ドライバーで `maxTtl` を設定している場合は、最終的な TTL が `maxTtl` で上限クリップされます）。設定項目と `getCache({ defaultTtl })` は正のミリ秒数値または小文字の期間文字列（例：`'500ms'`、`'30s'`、`'5m'`、`'1h'`、`'1d'`）を受け付けます。実行時メソッドの `ttl` 引数は正の有限ミリ秒数値のみ許可されます（`0`、負数、`NaN`、`Infinity` はすべてエラー）。
4. **複数プロバイダーは明示選択し、暗黙フォールバックはしない**：`getCache`、`getCounter`、`getBloomFilter` の `provider` オプションで既定以外のプロバイダーを指定できます（例：ローカルのホットデータは `provider: 'memory'`、クラスター共有状態は既定の `redis` を使う）。未設定のプロバイダー名や未登録ドライバーを指定した場合は即座にエラーとなり、メモリへ暗黙的にフォールバックすることはありません。

## 本番設定と Enterprise 版 Redis 共有キャッシュ

### ローカルメモリのチューニング（config.yml）

既定テンプレートの `server/config/caching.ts` には `memory` プロバイダー（既定値：`default: 'memory'`、`defaultTtl: '5m'`、`maxSize: 2_000`、`useClone: true`）が事前設定されており、組み込みの `CACHING_*` 環境変数マッピングはありません。調整が必要な場合は、デプロイルートの `config.yml` で上書きします。

```yaml
# config.yml（アプリルートに配置）
caching:
  default: memory
  providers:
    memory:
      driver: memory
      defaultTtl: 10m
      maxTtl: 1h
      maxSize: 5000
      checkInterval: 1m
      useClone: true
```

| 設定項目 | テンプレート既定値 | 説明 |
| --- | --- | --- |
| `defaultTtl` | `'5m'` | プロバイダー単位の `Cache` 既定 TTL（正のミリ秒数値または期間文字列） |
| `maxTtl` | なし | `Cache` に許可する最大 TTL の上限（正のミリ秒数値または期間文字列） |
| `maxSize` | `2000` | 各 `Cache` または `Counter` 名前空間ごとに独立した LRU エントリ上限（正の整数） |
| `checkInterval` | なし | 期限切れの `Cache` エントリをバックグラウンドで定期削除する間隔（正のミリ秒数値または期間文字列） |
| `useClone` | `true` | `Cache` の読み書き時に値をディープコピーし、呼び出し側のオブジェクト変更によるキャッシュ汚染を防止 |

### マルチインスタンス構成：Enterprise 版 Redis プロバイダーへの切り替え

> [!NOTE]
> Redis キャッシュプロバイダーは Enterprise 版プラグイン `@nocobase/app-plugin-caching-redis` によって提供され、通常のスタンドアロン Redis >= 6.2 が必要です。Community 版および Professional 版テンプレートには含まれません。Enterprise 版テンプレートではプリインストール済みですが既定では未有効化のため、利用前にすべてのインスタンスの `server/plugins.ts` で `@nocobase/app-plugin-caching-redis/server` を明示的に登録してください。

手順 1：`server/plugins.ts` にプラグインを登録します。先頭に配置することを推奨します（少なくとも認証および共有キャッシュに依存する他プラグインより前に置いてください。既定テンプレートでは `server/app.ts` でコアの `CachingProvider` がプラグインより先に登録されるため、`boot()` で先に接続が確立され、`shutdown()` で逆順にドレインしてから切断されます）。

```ts
// server/plugins.ts
import cachingRedis from '@nocobase/app-plugin-caching-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';
// ... 他のプラグインのインポート

const serverPlugins: AppServerPlugins = defineServerPlugins([
  cachingRedis,
  // ... 他のプラグイン
]);

export default serverPlugins;
```

手順 2：デプロイルートの `config.yml` に `driver: redis` を設定し、`default` をそのプロバイダーへ切り替えます。

```yaml
# config.yml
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
```

> [!WARNING]
> `config.yml` で `${VAR}` プレースホルダーは使用しないでください。YAML 設定は環境変数を自動展開せず、キャッシュプラグインにも `REDIS_PASSWORD` の暗黙マッピングは組み込まれていません（詳細は [設定](configuration.md) を参照してください）。環境変数からパスワードを注入したい場合は、アプリの `server/config/caching.ts` に `secret: true` を付けた `env` マッピングを明示的に追加してください。

```ts
// server/config/caching.ts（既定テンプレート設定に env マッピングを追加）
import { defineAppConfig, envString } from '@nocobase/app-server/config';
import type { CachingConfig } from '@nocobase/caching';

export default defineAppConfig<CachingConfig>({
  env: {
    REDIS_PASSWORD: envString('providers.redis.connection.password', {
      secret: true,
    }),
  },
  // ... テンプレート元の fields、secret、defaults を維持
});
```

パス内の `redis` は `config.yml` のプロバイダー名と一致させる必要があり、`REDIS_PASSWORD` はそのプロバイダーが宣言されている環境でのみ設定してください（未宣言環境で設定すると `driver` の欠けた不正エントリがマージされ起動がブロックされます）。Redis ACL を有効化している場合は、`connection` に `username` も追加します。

本番環境で Redis キャッシュを使う際の 5 つの重要制約は次のとおりです。

1. **厳格なホワイトリストと接続境界**：`driver: 'redis'`、空でない `keyPrefix`、`connection.host` が必須です。`connection` で許可されるのは `host`、`port`（既定 `6379`）、`db`（既定 `0`）、`username`、`password` のみで、`connection.url`、TLS、Redis Cluster、Sentinel、および `memory` 専用フィールドは非対応です。プラグインは `boot()` 時に（`default` が `memory` のままでも）`caching.providers` 内の **すべて** の `driver: 'redis'` プロバイダーを検証して能動的に接続します。
2. **厳密なプレーン JSON 値検証**：`Cache` に書き込める値は `null`、真偽値、文字列、有限数値（`-0` を除く）、密配列、プレーンオブジェクトのみです。`Date`、`Buffer`、`Map` / `Set`、カスタムクラスインスタンス、`undefined` プロパティ値、関数プロパティ、アクセサー、循環参照はすべて即座にエラーとなります。日時やドメインオブジェクトは、キャッシュ前にプレーン JSON へ変換してください（例：日時を ISO 文字列へ変換）。
3. **サイズとバッチ処理のハード上限**：既定の `limits` 自体が上限値です（単一値 `1 MiB`、物理キー `4 KiB`、バッチ操作 `1000` 件かつ `8 MiB`、ブルームビットマップ `8 MiB` かつハッシュ関数 `32` 個）。設定の `limits` は引き下げのみ可能で、引き上げはできません。`setMany` はトランザクションではないため、途中で失敗しても書き込み済みのエントリはロールバックされません。
4. **フェイルファスト、自動再接続なし**：オフラインキュー、コマンド再試行、自動再接続は無効化されています。障害時は資格情報やキー値を漏らさないサニタイズ済みエラーを送出し、基盤の TCP 接続が完全に切断された場合はアプリインスタンスの再起動で復旧します。結果が不明な `take()` や `increment()` を無条件にリトライしないでください。
5. **環境分離と運用診断**：環境ごとに独立した `keyPrefix` を設定してください（同一環境内の全インスタンスでは同じ値を使いますが、接頭辞は権限分離の仕組みではありません）。認証状態やレート制限カウンターを保持する Redis では `maxmemory-policy noeviction` を設定し、`FLUSHDB` / `FLUSHALL` は絶対に実行しないでください。`caching.describe()` を呼ぶと資格情報を含まない共有状態サマリーを安全に取得できます（[認証](authentication.md) などのモジュールはこれを使って `sharing === 'shared'` を判定します）。

### カスタムドライバーと単体テストの分離

- **カスタムキャッシュドライバーの拡張**：独自の `ServiceProvider.register()` 内で `app.container.resolve(cachingToken).registerDriver({ name, sharing, createProvider })` を呼び出すと、インスタンス単位のドライバーを登録できます。`createProvider` は同期関数である必要があり、`sharing: 'local' | 'shared'` を明示的に宣言してください（未指定の場合 `caching.describe()` は `'unknown'` を返します）。
- **単体テストの分離**：Vitest の単体テストでは、`@nocobase/caching` の `createCaching()` で独立したインメモリインスタンスを作成してテスト対象サービスへ渡し、`afterEach` で後片付けします。

```ts
import { afterEach, expect, it } from 'vitest';
import { createCaching, type Caching } from '@nocobase/caching';

let caching: Caching | undefined;

afterEach(async () => {
  await caching?.dispose();
  caching = undefined;
});

it('uses an isolated in-memory cache', async () => {
  caching = createCaching();
  const cache = caching.getCache({ namespace: 'orders:test' });
  await cache.set('customer:1', { tier: 'gold' });
  expect(await cache.get('customer:1')).toEqual({ tier: 'gold' });
});
```

## 関連ドキュメント

- [並行制御ロック](concurrency.md)：インスタンス横断のクリティカルセクション排他制御と同期実行器
- [設定](configuration.md)：`server/config/` の宣言、環境変数の明示的マッピング、機密情報のマスク処理
- [認証](authentication.md)：マルチインスタンス認証状態の共有と `caching.describe()` の連携
- [データ変更イベント](../database/events.md)：DB トランザクションコミット後の的確なキャッシュ無効化
- [デプロイ](../deployment.md)：本番シングルノード構成と Enterprise 版マルチインスタンスステートレスクラスター構成
- [クラスター構成概要](../../../manual/operations/cluster/overview.md)：Enterprise 版マルチインスタンスクラスターの準備チェックと共有インフラ
- [サービストークン一覧](../../reference/service-tokens.md)：コアおよびプラグインの `ServiceToken` インポートパス一覧
- [テスト](../testing.md)：アプリテストの階層構造、Vitest 分離環境、統合検証
