---
title: ID ジェネレーター
metaDescription: "NocoBase 3 サーバーで @nocobase/snowflake、idGeneratorToken、Enterprise 版 @nocobase/app-plugin-snowflake-worker を使って 53 ビット JS 安全整数の分散 ID を生成し、workerId 0..31 制約・オーバーフローと時刻巻き戻り・自動スロット割り当てを解説します。"
---

NocoBase 3 は `@nocobase/snowflake` を用いて 53 ビットの JavaScript 安全整数（`Number.MAX_SAFE_INTEGER` 以内）による時系列傾向の分散 ID を生成し、DB インデックスの局所性・JSON での精度欠損なし・複数インスタンス間の非中央集権生成を両立しています。

## 53 ビット安全整数 Snowflake の構造

一般的な 64 ビットミリ秒 Snowflake とは異なり、`@nocobase/snowflake` は **秒単位のタイムスタンプ** を採用することで、すべての ID を精度劣化なく標準 JavaScript の `number` および JSON 数値として扱えます。

```text
id = timestampOffset * 32 * 65536 + workerId * 65536 + sequence
```

| 構成セグメント | ビット幅 / 範囲 | 説明 |
| --- | --- | --- |
| `timestampOffset` | 上位（最大 32 ビット） | `epoch` からの経過 **Unix 秒**（ミリ秒ではない）。既定 `SNOWFLAKE_EPOCH_SECONDS = 1_605_024_000`（`2020-11-10T16:00:00Z`） |
| `workerId` | 5 ビット（`0..31`） | 同時稼働インスタンスごとの一意ノード番号（`SNOWFLAKE_MAX_WORKER_ID = 31`、最大 32 並列） |
| `sequence` | 16 ビット（`0..65535`） | 同一秒内の連番。1 ノードあたり毎秒最大 `65,536` 件生成可能 |

コンストラクターの `epoch` は秒・ミリ秒の両方を受け付けます（`1e12` を超える値は自動で `1000` で割って秒換算します）。

## アプリおよびマイグレーションでの ID 生成

### idGeneratorToken の解決と SnowflakeIdGenerator.parse

`@nocobase/app-server/id-generator` の `IdGeneratorProvider`（既定の `server/app.ts` で登録）がコンテナへ `idGeneratorToken` を提供し、マイグレーションおよびシード実行コンテナにも自動橋渡しされるため、通常処理とマイグレーションで同一の生成器を共有できます。

`IdGeneratorService` は `generate()` と `generateString()` のみを公開します。生成済み ID からタイムスタンプやノード番号を分解したい場合は、`@nocobase/snowflake` の `SnowflakeIdGenerator.parse()` を使用します。

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import { SnowflakeIdGenerator } from '@nocobase/snowflake';

const idGenerator = container.resolve(idGeneratorToken);

const orderId = idGenerator.generate();          // 53 ビット安全整数
const orderIdStr = idGenerator.generateString(); // 10 進文字列形式

// デバッグ時に ID の構成要素を解析（設定と同じ epoch を使用）
const parts = SnowflakeIdGenerator.parse(orderId);
// -> { timestamp, workerId, sequence }
```

### 単一インスタンスおよび手動マルチインスタンス設定（workerId 0..31）

既定テンプレートの `server/config/snowflake.ts` では起動時専用設定（`bootstrap: true`、ライブ更新不可）を定義しています。

```ts
import {
  defineAppConfig,
  envInteger,
  type AppConfigFactory,
} from '@nocobase/app-server/config';
import type { SnowflakeIdGeneratorConfig } from '@nocobase/snowflake';
import { SNOWFLAKE_EPOCH_SECONDS } from '@nocobase/snowflake';

const snowflake: AppConfigFactory<SnowflakeIdGeneratorConfig> = defineAppConfig({
  bootstrap: true,
  defaults: { workerId: 0, epoch: SNOWFLAKE_EPOCH_SECONDS },
  env: {
    SNOWFLAKE_WORKER_ID: envInteger('workerId', {
      description: 'Unique worker ID for each concurrently running instance (0..31).',
    }),
  },
});

export default snowflake;
```

- **厳密な範囲は `0..31`**：一部テンプレートコメントに `0 to 1023` と誤記されていますが、`@nocobase/snowflake` 本体の検証は厳密に `0..31` であり、`32` 以上を指定すると生成時に即座にエラーとなります。
- **手動マルチインスタンス運用**：同時稼働する各インスタンスに重複しない `SNOWFLAKE_WORKER_ID`（または `config.yaml` の `snowflake.workerId`）を割り当てます。既定生成器は初回 ID 生成時に遅延初期化されます。

## オーバーフローと時刻巻き戻り時の挙動

`@nocobase/snowflake` はイベントループを塞がないようスピン待機を行わず、異常時は即座に例外を送出します。

- **連番オーバーフロー**：同一ノードで同一 Unix 秒内に `65,536` 件を超えて生成しようとすると、次秒まで待たず `'Snowflake sequence exhausted for the current second.'` を送出します。
- **時刻巻き戻り**：システム時刻が前回生成時刻から 1 秒以上巻き戻った場合（`timestamp < lastTimestamp`）、ID 重複を防ぐため `generate()` が即座にエラーになります。本番ノードでは NTP 同期を有効にしてください。

## Enterprise 版による自動 Worker ID 割り当て

### @nocobase/app-plugin-snowflake-worker と自動モードの有効化

コンテナオーケストレーションやオートスケール環境では手動の `SNOWFLAKE_WORKER_ID` 管理が衝突しやすいため、Enterprise 版プラグイン **`@nocobase/app-plugin-snowflake-worker`**（`edition: "enterprise"`、`pluginPolicy: "preinstall-only"`）を使って既定 SQL データベース上で `0..31` のスロットを自動管理します。

`server/plugins.ts` に登録し、`server/config/snowflake.ts` を `defineSnowflakeWorkerConfig()` に切り替えたうえで `mode: 'auto'` を有効にします。

```ts
// server/plugins.ts
import snowflakeWorkerPlugin from '@nocobase/app-plugin-snowflake-worker/server';

export default [
  // ...他のプラグイン
  snowflakeWorkerPlugin,
];
```

```yaml
snowflake:
  mode: auto
  # 任意：割り当て候補を 0..31 の 1〜32 個の重複なし整数に限定（既定は全 32 個）
  workerIds: [0, 1, 2, 3, 4, 5, 6, 7]
  releasePolicy:
    strategy: manual # 安全な既定値。heartbeat-timeout も選択可能
```

プラグインは `register()` 時に `idGeneratorImplementationToken` へ `AutomaticIdGenerator` を登録し、`databaseTaskHooksToken`（`beforeTasks`）にもフックするため、本起動前のマイグレーションやシードでも有効な Worker ID を取得できます。

### データベース要件、SQLite フォールバック、解放ポリシーのリスク

自動割り当ては共有リレーショナル DB（PostgreSQL・MySQL 等）を前提とし、次の挙動を持ちます。

- **SQLite での手動フォールバック**：SQLite 環境で `mode: 'auto'` を設定した場合、自動で手動生成器（既定 `workerId: 0`）へフォールバックし `SQLITE_MANUAL_WORKER` 警告を記録します。
- **クールダウンとホスト時刻基準**：正常終了でスロット返却すると `60` 秒のクールダウンが記録され、後続ノードは **毎回の ID 生成時** に `second > worker.reuseAfterSecond` を検証します（違反時は `CLOCK_BEFORE_COOLDOWN`）。判定は DB 時刻ではなく **アプリノード側の時刻** 基準（`CLOCK_BOUNDARY`）のため、クラスタ全体の時刻同期が必要です。
- **ハートビートは診断専用で発番を止めない**：`30` 秒間隔のハートビート（失敗時は最大 `300` 秒へ指数バックオフ）と約 `5` 分間隔の回収スキャンは診断用であり、一時的な DB 障害時は `CENTER_UNAVAILABLE` / `CENTER_TIMEOUT` 警告を出すのみで **ローカル ID 生成を停止しません**。
- **タイムアウト自動回収のリスク**：`releasePolicy.strategy: 'heartbeat-timeout'` は `timeoutSeconds >= 86400`（24 時間以上、上限 `2147483647`）が必須で、フェンシングではないため起動時に `TIMEOUT_RECYCLING_RISK` 警告を出力します。厳格な衝突回避が求められる場合は既定の `strategy: 'manual'` を維持してください。

### 運用 HTTP エンドポイント、権限、CLI コマンド

`@nocobase/app-plugin-snowflake-worker` は `snowflakeWorkerStoreToken`、イジェクト可能な 3 つの HTTP ルート（すべて `Cache-Control: private, no-store`、スコープ付き API キー対応）、および 4 つの CLI コマンドを提供します。

| HTTP ルート | `operationId` | 必要権限と動作 |
| --- | --- | --- |
| `GET /api/snowflakeWorker/workers` | `snowflakeWorkerListWorkers` | `resource:cluster.readiness` `read`。全 32 スロットの状態一覧 |
| `GET /api/snowflakeWorker/workers/:workerId` | `snowflakeWorkerGetWorker` | `resource:cluster.readiness` `read`（`mode: 'auto'` のみ）。単一スロットと直近 20 件の解放監査 |
| `POST /api/snowflakeWorker/workers/:workerId/release` | `snowflakeWorkerReleaseWorker` | `resource:cluster.readiness` `read` と `resource:snowflakeWorker` `release`（`risk: 'high'`）の両方が必要。`apply: false` でプレビュー、`apply: true` では `Idempotency-Key`・`expectOwner`・`confirmedStopped: true`・`reason` が必須（所有者変更または直近ハートビートありなら拒否） |

障害復旧向けの CLI コマンドとして `prepare`・`list`・`inspect`・`release` の 4 つが用意されています。

## カスタム生成器と検証テスト

独自の ID 生成方式へ差し替える場合は、プラグインの `register()` フェーズで `@nocobase/app-server/id-generator` の `idGeneratorImplementationToken`（`IdGeneratorService & { initialize(): Promise<void> }`）に単一実装を登録します。`IdGeneratorProvider` が `boot()` で自動的に `initialize()` を呼び出します。

単体テストでは `SnowflakeIdGenerator` を使って安全整数検証・往復パース・不正な `workerId` 拒否を確認します。

```ts
import { describe, expect, it } from 'vitest';
import { SnowflakeIdGenerator } from '@nocobase/snowflake';

describe('snowflake id generator', () => {
  it('generates JS-safe IDs and rejects workerId above 31', () => {
    const gen = new SnowflakeIdGenerator({ workerId: 7 });
    const id = gen.generate();

    expect(Number.isSafeInteger(id)).toBe(true);
    expect(SnowflakeIdGenerator.parse(id).workerId).toBe(7);

    expect(() => new SnowflakeIdGenerator({ workerId: 32 })).toThrow();
  });
});
```
