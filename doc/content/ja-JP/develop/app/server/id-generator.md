---
title: ID ジェネレーター
metaDescription: "NocoBase 3 サーバーで @nocobase/snowflake と idGeneratorToken を使って 53 ビット JS 安全整数の分散 ID を段階的に活用する方法：すぐ使える基本手順、マイグレーション再利用と構造解析、オーバーフローと時刻巻き戻り境界、手動マルチインスタンス設定、および Enterprise 版の自動 Worker ID 割り当て。"
---

NocoBase 3 は `@nocobase/snowflake` を用いて 53 ビットの JavaScript 安全整数（`Number.MAX_SAFE_INTEGER` 以内）による単調増加傾向の分散 ID を生成し、データベース主キーインデックスの局所性、JSON 転送時の精度劣化ゼロ、複数インスタンス間の非中央集権生成を両立しています。

デフォルトテンプレートではすでに `server/app.ts` に `IdGeneratorProvider` が登録され、`server/config/snowflake.ts` に `workerId: 0` が事前構成されているため、**単一インスタンスでの開発時は設定不要で、`idGeneratorToken` を解決するだけですぐに利用できます。**

> [!TIP]
> マルチインスタンス並列デプロイでは、各インスタンスに重複しない `workerId`（`0..31`）を割り当てる必要があります。固定レプリカ構成では `SNOWFLAKE_WORKER_ID` で手動割り当てを行い、コンテナオーケストレーションやオートスケール環境では後述の Enterprise 版自動割り当てプラグインを使用します。マルチインスタンス全体のアーキテクチャは [クラスター構成概要](../../../manual/operations/cluster/overview.md) および [PM2 クラスターと Docker Compose 複数インスタンス](../../../manual/operations/cluster/pm2-and-docker.md) を参照してください。

## クイックスタート：ID の生成と解析

### 業務サービスやルートで ID を生成する

`@nocobase/app-server/id-generator` から `idGeneratorToken` を解決し、同期的に `generate()`（53 ビット安全整数の `number` を返す）または `generateString()`（10 進数文字列を返す）を呼び出します。

```ts
// ルートハンドラーまたは業務サービスメソッド内で
import { idGeneratorToken } from '@nocobase/app-server/id-generator';

const idGenerator = app.container.resolve(idGeneratorToken);

const orderId = idGenerator.generate(); // 53 ビット安全整数の number
const orderIdStr = idGenerator.generateString(); // 10 進数文字列形式
```

数値型の Snowflake ID をデータベースに保存する場合、列型には必ず `bigInt` を使用してください（32 ビットの `integer` は即座にオーバーフローします。[コレクションとフィールド](../database/collections.md) を参照）。`generateString()` を使用する場合は `string` 列に対応させます。

### データベースマイグレーションとシードで再利用する

データベースマイグレーションおよびシードのコールバックへ渡される `container` はホワイトリスト制のリゾルバーであり、アプリ層の `idGeneratorToken` が自動で橋渡しされています（[データベースマイグレーション](../database/migrations.md) を参照）。Enterprise 版の自動スロット割り当てを有効にしている場合でも、マイグレーション実行前にノード番号の取得が完了するため、業務コードとマイグレーションは常に同一の生成器を共有します。

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612100001_backfill_order_numbers',
  async up({ query, container }) {
    const idGenerator = container.resolve(idGeneratorToken);
    const rows = await query
      .selectFrom('orders')
      .select(['id'])
      .where('orderNumber', 'is', null)
      .execute();

    for (const row of rows) {
      await query
        .updateTable('orders')
        .set({ orderNumber: idGenerator.generateString() })
        .where('id', '=', row.id)
        .execute();
    }
  },
  irreversible: true,
});
```

### トラブルシューティング時に ID 構造を解析する

`IdGeneratorService` が公開するメソッドは `generate()` と `generateString()` の 2 つだけです。障害調査や監査で ID 内部のタイムスタンプ、ノード番号、連番を分解したい場合は、同じ `epoch` を指定して `SnowflakeIdGenerator` インスタンスを作成し、そのインスタンスメソッド `parse()` を呼び出します（静的メソッドではなく、`number` と 10 進数 `string` の両方を受け付けます）。

```ts
import {
  SNOWFLAKE_EPOCH_SECONDS,
  SnowflakeIdGenerator,
} from '@nocobase/snowflake';

// 解析専用。epoch は該当 ID を生成したときの設定と一致させる（既定は SNOWFLAKE_EPOCH_SECONDS）
const parser = new SnowflakeIdGenerator({
  workerId: 0,
  epoch: SNOWFLAKE_EPOCH_SECONDS,
});

const parts = parser.parse(orderId);
// -> { id: number, timestamp: number (Unix 秒), workerId: number, sequence: number }
```

> [!IMPORTANT]
> **ライフサイクル上の呼び出しタイミング**：`ServiceProvider.register()` 段階で先に `resolve(idGeneratorToken)` を呼び出すこと自体は安全です（ホストが安定した転送オブジェクトを返します）。ただし、**`register()` 段階で `generate()` や `generateString()` を決して呼び出さないでください**。初回生成のタイミングで背後の実装が即座に固定されるため、拡張プラグインの登録より前に呼び出してしまうと、アプリは永続的に既定の手動生成器へフォールバックしてしまいます。`boot()`（`IdGeneratorProvider` より後）、ルートハンドラー、バックグラウンドジョブ、およびデータベースマイグレーション内での呼び出しはすべて安全です。

## 構造原理、境界挙動、手動マルチインスタンス設定

### 53 ビット安全整数のビット構造

一般的な 64 ビットミリ秒単位の Snowflake とは異なり、`@nocobase/snowflake` は**秒単位のタイムスタンプ**を採用し、`timestampOffset * 32 * 65536 + workerId * 65536 + sequence` の式でエンコードします。これにより、生成された ID は標準の JavaScript `number` としてそのまま表現でき、JSON シリアライズ時にも下位ビットの精度が失われません。

| 構成セグメント | ビット幅と範囲 | 説明 |
| --- | --- | --- |
| `timestampOffset` | 上位（最大 32 ビット） | 基準エポック `epoch` からの経過 **Unix 秒**。既定値は `SNOWFLAKE_EPOCH_SECONDS = 1_605_024_000`（`2020-11-10T16:00:00Z`）。`1e12` より大きいミリ秒値を渡した場合は自動で `1000` で割って秒換算される |
| `workerId` | 5 ビット（`0..31`） | 同時稼働インスタンスの一意ノード番号。上限は `SNOWFLAKE_MAX_WORKER_ID = 31`（最大 32 台の同時稼働ワーカー） |
| `sequence` | 16 ビット（`0..65535`） | 同一秒内のインクリメント連番。単一ノードあたり毎秒最大 `65,536` 個の ID を生成可能 |

### オーバーフローと時刻巻き戻り時の挙動

`@nocobase/snowflake` は Node.js のイベントループを塞がないよう、異常境界では**スピン待機を行わず即座に失敗（フェイルファスト）**する方針を採っています。

- **単一秒の連番枯渇**：同一ノードが同一 Unix 秒内に `65,536` 個を超える ID を生成しようとすると、次の秒までビジーウェイトせず即座に `'Snowflake sequence exhausted for the current second.'` を送出します。
- **システム時刻の巻き戻り**：現在のシステム時刻が前回生成記録より 1 秒以上巻き戻った場合（`timestamp < lastTimestamp`）、重複 ID の生成を防ぐため `generate()` は即座に例外を送出して拒否します。本番の複数ノード構成では必ず NTP 時刻同期を有効にしてください。

### 手動マルチインスタンス設定（`workerId` `0..31`）

デフォルトテンプレートの `server/config/snowflake.ts` では起動時読み取り専用設定（`bootstrap: true`、変更には再起動が必要）が宣言されており、既定値は `workerId: 0`、`epoch: 1605024000` で、環境変数 **`SNOWFLAKE_WORKER_ID`** による上書きに対応しています。

```yaml
# config.yml（アプリルート直下）
snowflake:
  workerId: 1
  epoch: 1605024000
```

- **`workerId` は `0..31` の整数に厳密制限**：テンプレートコメントに `0 to 1023` の記載が残っている場合でも無視してください。実際のバリデータは `32` 以上を厳格に拒否し、既定の生成器は初回 ID 生成時に遅延構築と検証を行います。
- **手動マルチインスタンス運用**：同時稼働する各インスタンスに対し、環境変数 `SNOWFLAKE_WORKER_ID` または各ノード固有の `config.yml` で重複しない `workerId`（`0..31`）を割り当てます。
- **運用途中で `epoch` を変更しない**：既存データがあるアプリでは既定のエポックを維持してください。途中で変更すると新旧 ID の衝突や解析タイムスタンプのずれを引き起こします。

## Enterprise 版による自動 Worker ID 割り当て

> [!NOTE]
> 自動 Worker ID 割り当ては Enterprise 版プラグイン `@nocobase/app-plugin-snowflake-worker` が提供します。Community 版および Professional 版テンプレートには含まれておらず、Enterprise 版テンプレートでもプリインストール済みですが未有効化の状態です。利用するには設定ファクトリーの差し替え、プラグイン登録、および `config.yml` での `mode: auto` の明示的な有効化が必要です。

コンテナオーケストレーションやオートスケール環境では、`SNOWFLAKE_WORKER_ID` の手動管理は番号衝突を招きやすくなります。`@nocobase/app-plugin-snowflake-worker` を有効化すると、各インスタンスがアプリの既定共有リレーショナルデータベースを通じて `0..31` のスロットを自動で取得および返却し、業務コードは `idGeneratorToken` の同期呼び出しをそのまま変更なく使い続けられます。

### 3 ステップで自動割り当てを有効化する

ステップ 1：アプリ内の `server/config/snowflake.ts` を**置き換えます**（複数の設定ファクトリーを重ねず、元ファイルを置き換えてください。`server/app.ts` にある `DatabaseProvider` の後ろの `IdGeneratorProvider` はそのまま維持します）。

```ts
// server/config/snowflake.ts
import { defineSnowflakeWorkerConfig } from '@nocobase/app-plugin-snowflake-worker/config';

export default defineSnowflakeWorkerConfig();
```

ステップ 2：`server/plugins.ts` と `cli/plugins.ts` にサーバー側および CLI 側のプラグインエントリーを明示的に登録します。

```ts
// server/plugins.ts
import snowflakeWorker from '@nocobase/app-plugin-snowflake-worker/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  // ...その他のプラグイン
  snowflakeWorker,
]);

export default serverPlugins;
```

```ts
// cli/plugins.ts
import snowflakeWorkerCli from '@nocobase/app-plugin-snowflake-worker/cli';
import { defineCliPlugins, type AppCliPlugins } from '@nocobase/app-cli';

const cliPlugins: AppCliPlugins = defineCliPlugins([
  // ...その他の CLI プラグイン
  snowflakeWorkerCli,
]);

export default cliPlugins;
```

**システム設定 › システム › クラスター準備状況** 画面で「稼働インスタンス」を確認し、異常スロットをオンラインから安全に解放したい場合は、あわせて `client/plugins.ts` で `@nocobase/app-plugin-snowflake-worker/client` をインポートし、`snowflakeWorker()` を `defineClientPlugins([...])` に追加します（クラスター準備状況プラグインが未導入でも安全に起動します）。

ステップ 3：アプリルート直下の `config.yml` で `mode: auto` を明示的に有効にします（未設定または `mode: manual` のままではホストの手動モードが維持され、DB 負荷は発生しません。モード切り替えにはアプリの再起動が必要です）。

```yaml
# config.yml（アプリルート直下）
snowflake:
  mode: auto
  # 任意：割り当て許可スロットを 0..31 内の重複なし 1..32 個の整数へ限定（既定は全 32 個）。
  # 手動モードから自動モードへローリング移行する際、稼働中の手動ノード番号を避ける用途に使えます
  workerIds: [0, 1, 2, 3, 4, 5, 6, 7]
  releasePolicy:
    # 安全な既定ポリシー。heartbeat-timeout に切り替える場合は timeoutSeconds（>= 86400）の明示指定が必須
    strategy: manual
```

### 本番運用で必須の 4 つの動作とリスク境界

1. **データベース要件と設定適用範囲**：自動割り当ては既定の共有リレーショナルデータベース（PostgreSQL や MySQL に限らず対応）をサポートし、起動時に調整テーブルを自動準備してマイグレーションおよびシード実行前にノード番号を取得します。**SQLite** 環境では `mode: auto` を設定しても自動的にホストの手動モードへフォールバックし、警告ログを出力します。非 SQLite の自動モードでは標準エポックが固定使用され、`workerId`、`epoch`、`SNOWFLAKE_WORKER_ID` は無視されます。
2. **ハートビート診断とローカル発番の完全分離**：各インスタンスは専用の単一接続プール経由で `30` 秒ごとにハートビートを報告し（失敗時は最大 `300` 秒まで指数バックオフ）、約 `5` 分ごとに回収巡回を実行します。データベースの一時的な揺らぎやタイムアウトが発生しても診断警告を記録するだけで、すでにスロットを保持しているノードのローカル ID 生成を**一切ブロックまたは中断しません**。
3. **正常返却、クールダウン期間、解放ポリシーのリスク**：
   - インスタンスの正常停止時は、まず同期的にローカル発番を恒久停止してからスロットを返却します。**正常返却および手動解放のいずれも既定では追加クールダウンなし（`0` 秒）**であり、同一秒での再利用を防ぐために本プロセスが生成した最大秒数までスロットの再利用境界のみを進めます。
   - 既定の `strategy: manual` は異常終了したインスタンスのスロットを自動回収しません。`strategy: heartbeat-timeout` では `timeoutSeconds`（`86400..2147483647` 秒、最低 24 時間）の明示指定が必要となり、タイムアウト回収時には固定 `60` 秒のクールダウンが付与されます（起動時にスロットプールが枯渇していた場合も、各スロットに保存されたポリシーに従って補償スキャンを 1 回実行します）。ポリシーはスロット割り当てレコードとともに保存されるため、**`releasePolicy` を変更しても以降の新規割り当てスロットにのみ適用**され、既存の占有スロットへ遡及して回収することはありません。また、**タイムアウト回収もクールダウンもフェンシング機構ではありません**。通信断になった旧プロセスが生存して発番を続けていた場合、同じ番号を再割り当てすると ID 重複が発生します。厳格な整合性が求められる環境では既定の `manual` を維持してください。
4. **ローカルホスト時刻同期の前提**：スロット割り当て、クールダウン検証、タイムアウト判定はすべて DB 時刻ではなく**アプリおよび CLI ノードのローカル時刻**を基準とし、引き継ぎ後の新ノードは ID を生成するたびにローカル時刻が引き継いだ再利用境界を厳密に上回っているか検証します。すべてのアプリノードと運用ホストで NTP 時刻同期を有効にしてください。

### 運用調査、CLI コマンド、HTTP エンドポイント

応答のない異常ノードを検出した場合は、`cli/plugins.ts` に登録した 4 つの CLI コマンドでオフライン調査と安全な解放を行えます（管理コマンドはアプリを起動せずスロットも占有しません。`list`、`inspect`、`release` はテーブルを自動作成しないため、アプリが一度も `mode: auto` で起動していない場合は先に `prepare` を実行してください。直近 120 秒以内にハートビートがあるノードは解放が拒否され、強制引き継ぎはできません）。

```sh
pnpm nocobase snowflake-worker prepare --json             # 初回の mode: auto 起動時に自動作成。オフライン事前操作時は先に実行
pnpm nocobase snowflake-worker list --status suspect --json
pnpm nocobase snowflake-worker inspect 7 --json
# 旧プロセスが完全に停止し自動再起動しないことを確認したうえで、先にプレビューしてから --apply で実行（任意で --cooldown-seconds）
pnpm nocobase snowflake-worker release 7 --expect-owner '<owner>' --confirmed-stopped --reason 'Pod terminated' --json
pnpm nocobase snowflake-worker release 7 --expect-owner '<owner>' --confirmed-stopped --reason 'Pod terminated' --apply --json
```

`@nocobase/app-plugin-snowflake-worker/server`（および `@nocobase/app-plugin-snowflake-worker/server/tokens`）は `snowflakeWorkerStoreToken` をエクスポートしており、プラグインはイジェクト可能な 3 つの HTTP エンドポイントを提供します（すべてのレスポンスに `Cache-Control: no-store` が付与され、対応権限を持つ API キーでの呼び出しにも対応します）。

| HTTP エンドポイント | `operationId` | 必要権限と動作説明 |
| --- | --- | --- |
| `GET /api/snowflakeWorker/workers` | `snowflakeWorkerListWorkers` | `resource:cluster.readiness` `read`。占有中およびクールダウン中のスロットを返す（空きスロットは含まず、総容量は `capacity: 32`）。手動モードまたは SQLite では固定 `workerId` と空一覧を返す |
| `GET /api/snowflakeWorker/workers/:workerId` | `snowflakeWorkerGetWorker` | `resource:cluster.readiness` `read`（非 SQLite の自動モードのみ）。単一スロットの状態と直近 20 件の解放監査ログを参照 |
| `POST /api/snowflakeWorker/workers/:workerId/release` | `snowflakeWorkerReleaseWorker` | `resource:cluster.readiness` `read` と `resource:snowflakeWorker` `release`（高リスク）の両方が必要。`apply: false` はプレビューのみ、`apply: true` では `Idempotency-Key` ヘッダー（厳格形式 `<13 桁ミリ秒タイムスタンプ>.<UUIDv4>`、再試行時は同じキーとボディを再利用）、`expectOwner`、`confirmedStopped: true`、`reason` が必須（任意で `cooldownSeconds`） |

## カスタム実装と単体テスト

既定の Snowflake アルゴリズムを差し替えたり外部の発番サービスへ接続したりする場合は、カスタムプラグインの `ServiceProvider.register()` で `@nocobase/app-server/id-generator` の `idGeneratorImplementationToken`（`IdGeneratorService` に `initialize(): Promise<void>` を加えた `IdGeneratorImplementation` インターフェースを実装）に単一の実装を登録します。

- `IdGeneratorProvider.boot()` はその実装の `initialize()` 完了を自動で待機します。複数の実装を登録するとコンテナ制約により即座にエラーとなります。
- ホストは拡張向けのクリーンアップフックを提供しないため、プラグインは自身の `shutdown()` 内で**まず同期的に発番を停止してから非同期でリソースを解放**する必要があります。初期化失敗時や停止後に既定の手動生成器へ暗黙フォールバックすることはありません。

単体テストでは、制御可能な `clock` を注入して `SnowflakeIdGenerator` を直接生成し、安全整数、解析の往復一致、不正な `workerId`、および時刻巻き戻り検知を検証できます。

```ts
import { describe, expect, it } from 'vitest';
import {
  SNOWFLAKE_EPOCH_SECONDS,
  SnowflakeIdGenerator,
} from '@nocobase/snowflake';

describe('snowflake id generator', () => {
  it('generates JS-safe IDs, parses parts, and rejects invalid inputs', () => {
    let now = (SNOWFLAKE_EPOCH_SECONDS + 100) * 1_000;
    const gen = new SnowflakeIdGenerator({
      workerId: 7,
      clock: () => now,
    });

    const id = gen.generate();
    expect(Number.isSafeInteger(id)).toBe(true);
    expect(gen.parse(id)).toEqual({
      id,
      timestamp: SNOWFLAKE_EPOCH_SECONDS + 100,
      workerId: 7,
      sequence: 0,
    });

    // 範囲外の workerId と時刻巻き戻りを拒否する
    expect(() => new SnowflakeIdGenerator({ workerId: 32 })).toThrow();
    now -= 1_000;
    expect(() => gen.generate()).toThrow('clock moved backwards');
  });
});
```

## 関連ドキュメント

- [データベースマイグレーション](../database/migrations.md)：マイグレーションおよびデータバックフィルで制限付きコンテナ経由の `idGeneratorToken` を再利用する方法
- [設定](configuration.md)：起動時読み取り専用設定（`bootstrap: true`）、`config.yml`、および環境変数マッピング
- [サービスとコンテナ](services-and-container.md)：`ServiceProvider` のライフサイクル段階とコンテナトークンの登録および解決
- [サービストークン一覧](../../reference/service-tokens.md)：コアおよびプラグインのサービストークンのインポートパス早見表
- [クラスター構成概要](../../../manual/operations/cluster/overview.md)：Enterprise 版のクラスター準備状況画面と稼働インスタンスの状態確認
- [PM2 クラスターと Docker Compose 複数インスタンス](../../../manual/operations/cluster/pm2-and-docker.md)：複数レプリカ構成での `workerId` 割り当てと本番展開の実践
