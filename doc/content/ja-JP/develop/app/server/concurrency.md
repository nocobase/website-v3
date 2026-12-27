---
title: 並行制御ロック
metaDescription: "NocoBase 3 サーバーで @nocobase/concurrency と concurrencyServiceToken を使うための実践ガイドです。すぐ使える同期実行器、タイムアウトスキップと手動リース、高カーディナリティなリソース名の注意点、config.yml 設定と Enterprise 版 Redis 分散ロック構成を解説します。"
---

複数のリクエストやバックグラウンドジョブが同一の業務リソースを同時に操作する可能性がある場合（例：加盟店の照合精算、外部決済ゲートウェイとの冪等な同期、アウトボックスリレーの実行権確保）、同じリソース名に対するクリティカルセクションを直列化する必要があります。

NocoBase 3 の既定テンプレートでは `server/plugins.ts` に `@nocobase/app-plugin-concurrency/server` がプリインストールかつ有効化されており、`server/config/concurrency.ts` に単一プロセス向けの `mutex` バックエンドが事前設定されています。**開発段階では設定不要で、`concurrencyServiceToken` を解決してすぐに利用できます**。

> [!TIP]
> 並行制御ロックはアプリ層のクリティカルセクション排他制御のみを担い、データベーストランザクションや一意制約の代替にはなりません。また、レート制限やセマフォ機能も提供しません。データベースの原子的整合性と楽観ロックは [トランザクション](../database/transactions.md)、非同期の負荷平準化やインスタンス横断のレート制限は [キュー](queues.md)、DB トランザクションと原子的に連動するイベント配信は [メッセージブローカー](message-broker.md) を参照してください。

## 並行制御ロックを使う場面

| 仕組み | 解決する課題 | 代表的な用途 |
| --- | --- | --- |
| [トランザクション](../database/transactions.md)、一意制約、楽観ロック | 複数テーブルへの DB 書き込みにおける原子性と整合性を保証 | 残高引き落とし、注文ステータス遷移、一意キー競合の防止 |
| **並行制御ロック（本ページ）** | 同一の論理リソース名に対するアプリ層のクリティカルセクションを直列化 | 外部 API との冪等同期、加盟店照合、単一インスタンスの定期リレー実行権確保 |
| [キャッシュ](cache.md) `wrap()` | 同一プロセス内で同じ未キャッシュキーに対する同時ロード計算を統合 | ホットなマスタデータや設定クエリのスタンピード防止 |
| [キュー](queues.md) / [バックグラウンドジョブ](jobs.md) | 非同期の負荷平準化、リトライ、遅延配信、インスタンス横断の全体レート制限 | 一括エクスポート、非同期通知、レート制限付きの外部 API 呼び出し |

## クイックスタート：同期実行器でクリティカルセクションを直列化する

大半のユースケースでは `manager.createSynchronous(name, options?)` を優先して利用してください。フレームワークが自動でロックを取得しコールバック完了後に解放するため、`try / finally` の書き忘れによるロックリークを防げます。

### 方法 1：ロック取得まで待機して自動解放（`run`）

ルートハンドラーや業務サービスメソッド内で `concurrencyServiceToken` を解決し、既定マネージャーを取得してクリティカルセクションを実行します。

```ts
// ルートハンドラーまたは業務サービスメソッド内で使用
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';

const concurrency = app.container.resolve(concurrencyServiceToken);
const manager = await concurrency.getManager();
const executor = await manager.createSynchronous(
  `orders:reconcile:${merchantId}`,
  { ttl: 15_000 },
);

const summary = await executor.run(async () => {
  return reconcileMerchantOrders(merchantId);
});
```

### 方法 2：タイムアウト付きまたはノンブロッキングスキップ（`tryRun`、API 推奨）

`executor.run()` には既定の待機上限がありません。外部からの HTTP リクエストでは、リクエストが無制限に滞留するのを防ぐため、`executor.tryRun(fn, timeoutMs, { signal? })` で待機時間を制御することを推奨します。

```ts
// 最大 500ms 待機し、時間内にロックを取得できなければ実行をスキップ
const result = await executor.tryRun(
  async () => reconcileMerchantOrders(merchantId),
  500,
);

if (!result.acquired) {
  return { skipped: true };
}
return { skipped: false, summary: result.value };
```

- `timeoutMs` を省略するか `0` を渡すと **1 回限りのノンブロッキング試行** になり、すでに他がロックを保持している場合は即座に `{ acquired: false }` を返します（バックグラウンドリレーや定期巡回の実行権確保に適しています）。正の整数（`1..2147483647` ms）を指定すると、その時間内で待機します。

> [!IMPORTANT]
> **ライフサイクル上の呼び出しタイミング**：`ServiceProvider.register()` / `boot()` やルートファクトリーのトップレベルで事前に `resolve(concurrencyServiceToken)` を呼ぶのは安全です。ただし **`concurrency.getManager()` はアプリの `start()` 完了後に呼び出す必要があります**（HTTP ルートハンドラー、バックグラウンドジョブ実行時、または `ServiceProvider.ready()` 内）。それより前に呼び出すと `ConcurrentAcquireError` が送出されます。

## 応用と注意点

### リースの手動管理（`createLock`）

複数の条件分岐をまたいでロックを保持したい場合や、途中状態に応じて早期解放したい場合にのみ `manager.createLock(name, options?)` を使い、必ず `try / finally` 内でリースを解放してください。

```ts
const manager = await concurrency.getManager();
const lock = await manager.createLock('orders:outbox:relay', { ttl: 10_000 });

const lease = await lock.tryLock(0); // ノンブロッキング試行。未取得の場合は undefined を返す
if (!lease) {
  return { skipped: true, processed: 0 };
}

try {
  const processed = await relayBatch();
  return { skipped: false, processed };
} finally {
  await lease.release();
}
```

同一の名前空間内では、`createLock` と `createSynchronous` は同じリソース名 `name` に対して同一のロックを競合します。

### 開発時に把握しておくべき 4 つの境界

1. **無制限な高カーディナリティ文字列をリソース名にしない**：組み込みの単一プロセス `mutex` は、一度使った `name` をアプリ終了までメモリ内の `Map` に保持し続けます。使い捨ての UUID、タイムスタンプ、リクエスト単位の連番などをロック名に埋め込まず（例：`order:req:${uuid}`）、テナント、加盟店、モジュール、固定シャードなど有界で安定したキーを使用してください。
2. **`ttl` は自動更新されるリースの有効期間であり、処理タイムアウトではない**：優先順位は `options.ttl` > バックエンド設定の `ttl` > 既定値 `10000` ms です。ローカルの `mutex` バックエンドは検証後に `ttl` を無視します。Enterprise 版 Redis バックエンドはロック保持中に自動更新を行い、更新失敗時は警告ログを記録しますが、実行中の業務コールバックを強制中断しません。
3. **`AbortSignal` は待機フェーズのみをキャンセルし、障害をロック未取得に見せかけない**：`{ signal }` で待機を中断すると `ConcurrentAbortError` が送出され、同じリソースで待機している他の呼び出しには影響せず、すでにクリティカルセクションに入ったリースを自動解放することもありません。Redis の切断、タイムアウト、サービス未起動などの基盤障害は `{ acquired: false }` や `undefined` を返さず、直接エラーを送出します。
4. **標準エラークラス一覧（すべて `@nocobase/concurrency` からエクスポート）**：

| エラークラス | 主な発生条件 |
| --- | --- |
| `ConcurrentConfigurationError` | 設定構造やオプションの不正、`getManager(name)` の名称未登録、ローカル名前空間の重複、未登録アダプター |
| `ConcurrentAcquireError` | サービスの `start()` 完了前に `getManager()` を呼び出した場合、Redis 通信異常、またはコマンドタイムアウト |
| `ConcurrentAbortError` | 待機中に `AbortSignal` が発火した場合、またはサービスが `shutdown()` / クローズ後にマネージャー取得やロック取得を試みた場合 |
| `ConcurrentReleaseError` | 手動 `lease.release()` で基盤の解放処理に失敗した場合（同一 `lease` 上で再試行可能） |
| `ConcurrentCloseError` | シャットダウン時に基盤の接続やロック資源のクローズに失敗した場合 |

## 本番設定と Enterprise 版 Redis 分散ロック

### ローカル調整と複数名前空間（config.yml）

既定テンプレートの `server/config/concurrency.ts` は `defineConcurrencyConfig()` で単一プロセスの `memory` バックエンド（`adapter: mutex`）を事前設定しており、環境変数 **`CONCURRENCY_DEFAULT`** で既定バックエンドを上書きできます。ルートノードでは厳密に `default` と `backends` のみが許可されます。

```yaml
# config.yml（アプリルートに配置）
concurrency:
  default: memory
  backends:
    memory:
      adapter: mutex
      namespace: orders-main
    reports:
      adapter: mutex
      namespace: orders-reports
```

- `namespace` を省略すると既定でアプリ名が使われます。同一アプリ内で複数のローカル `mutex` バックエンドを定義する場合は **異なる `namespace` を指定する必要があり**、`adapter: mutex` では `connection` の指定が禁止されています。
- `getManager(name)` は厳格な名称ルックアップを行い、存在しない名前や `'default'` を渡すと暗黙フォールバックせず即座にエラーを送出します。実行時に `concurrency.default` を動的に切り替えた場合、影響を受けるのは切り替え後の引数なし `getManager()` 呼び出しのみです（起動時に宣言済みのバックエンドを指定する必要があります）。`connection`、`namespace`、`ttl` の変更にはいずれも再起動が必要です。
- 単一プロセス `mutex` は単一の Node.js プロセス内でのみ有効です（開発環境以外では初回初期化時に警告を出力します）。

### マルチインスタンス構成：Enterprise 版 Redis バックエンドへの切り替え

> [!NOTE]
> Redis 分散ロックバックエンドは Enterprise 版プラグイン `@nocobase/app-plugin-concurrency-redis` によって提供されます。Community 版および Professional 版テンプレートには含まれません。Enterprise 版テンプレートではプリインストール済みですが既定では未有効化のため、利用前にすべてのインスタンスの `server/plugins.ts` で明示的に登録し、**必ず `@nocobase/app-plugin-concurrency/server` の後ろに配置してください**。

手順 1：`server/plugins.ts` にプラグインを登録します。

```ts
// server/plugins.ts
import concurrency from '@nocobase/app-plugin-concurrency/server';
import concurrencyRedis from '@nocobase/app-plugin-concurrency-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  concurrency,
  // ...他のプラグイン
  concurrencyRedis,
]);

export default serverPlugins;
```

手順 2：アプリルートの `config.yml` に `adapter: redis` を設定して既定バックエンドにします（YAML 文字列はリテラルとして扱われ `${...}` は自動展開されないため、パスワードや証明書はアクセス制限されたファイル権限、設定ストア、または明示的な環境変数マッピングで注入してください）。

```yaml
# config.yml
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
        password: replace-with-your-redis-password
        connectTimeout: 1000
        commandTimeout: 1000
        tls:
          servername: redis.internal.example.com
```

本番環境で Redis 分散ロックを使う際の 4 つの重要制約は次のとおりです。

- **専用のスタンドアロン接続、フェイルファスト**：有効化された各 Redis バックエンドはスタンドアロン接続を 1 本専有し、オフラインキューと自動再接続は無効です。アダプター未登録時は即座にエラーとなり、ローカル `mutex` へ暗黙的にフォールバックしません。**Redis Cluster、Sentinel、`url` 接続文字列は非対応です**。
- **接続フィールドの厳格な検証**：許可されるのは `host`（既定 `'127.0.0.1'`）、`port`（既定 `6379`）、`db`（既定 `0`）、`username`、`password`、`connectTimeout` / `commandTimeout`（既定 `1000` ms）、および `tls`（`true` または `{ servername?, ca?, cert?, key? }`。証明書フィールドは自動でマスクされ、証明書検証が強制されます）のみです。
- **複数アプリ間の分離**：同一の Redis `db` 上で同じ `namespace` を共有する設定は同じロックを競合します。複数アプリで Redis を共用する場合は異なる `namespace` を割り当ててください。`concurrency.describe?.()` を呼ぶと資格情報を含まないバックエンド状態サマリーを取得できます。
- **フェンシングトークンは非提供**：ノードの長時間停止やネットワーク分断によりリースが失効しても、下流ストレージが期限切れ保持者からの遅延書き込みを自動拒否するわけではありません。書き込み処理側でも冪等性やデータベースのバージョン検証を維持してください。

### シャットダウン順序とカスタムバックエンド

- **ロックより先に業務処理を停止する**：アプリ終了時、`ConcurrencyService.shutdown()` は新規のロック取得を即座に拒否し、確定済みリースを解放して接続を切断します。実行中コールバックの完了は待機しません。そのため、並行制御ロックに依存する定期処理やリレーループは、並行制御サービスより先に停止させる必要があります。
- **カスタムロックバックエンドの拡張**：他の分散ロック基盤と連携したい場合は、`ServiceProvider.register()` 内で `concurrency.registerImplementation(adapter, implementation)` を呼び出して独自実装を登録できます。

## 関連ドキュメント

- [トランザクション](../database/transactions.md)：データベーストランザクション境界、一意制約、楽観ロック
- [メッセージブローカー](message-broker.md)：並行制御ロックで実行権を調停するマルチインスタンス対応アウトボックスリレー
- [キャッシュ](cache.md)：プロセス内の同時ロード統合と Enterprise 版共有 Redis キャッシュ
- [設定](configuration.md)：設定ファイル、機密情報のマスク処理、環境変数マッピング
- [サービストークン一覧](../../reference/service-tokens.md)：コアおよびプラグインのサービストークンインポートパス一覧
- [クラスター構成概要](../../../manual/operations/cluster/overview.md)：Enterprise 版マルチインスタンスクラスターの準備チェックと共有インフラ
