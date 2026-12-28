---
title: 初期データとサンプルデータ
metaDescription: "NocoBase 3 で必須基礎 Seed、データベースサンプル Seed、sampleDataToken によるアプリ層サンプルデータを作成し、自動実行の設定、db apply と db sample の実行、冪等性テストの記述方法を解説します。"
---

初期データは、新規インストールしたアプリに既定の辞書データ、組み込みロール、システム設定を投入したり、開発環境やデモ環境で必要に応じてサンプルレコードを読み込んだりするために使用します。テーブル作成、構造変更、バージョンアップグレード時のスキーマ進化は対象外であり、それらの役割は [データベースマイグレーション](migrations.md) に属します。

## 使い分け：基礎初期データとサンプルデータ

NocoBase 3 は 3 種類の初期化方式を提供しており、データの用途と業務サービスへの依存有無に応じて選択します。

| 方式 | 記述場所 | 実行タイミング | 適した用途 |
| --- | --- | --- | --- |
| **必須基礎 Seed** | `database/<conn>/seeds/`、`defineSeed({ name, run })` | `db apply` またはアプリ起動時に自動実行。本番と開発の両方で動作 | ステータス辞書、組み込み権限セット、システム既定設定など、システムの正常稼働に不可欠な既定レコード |
| **データベースサンプル Seed** | `database/<conn>/seeds/`、`defineSeed({ name, sample: true, run })` | 既定ではスキップ。`app.sampleData` を有効化するか `pnpm nocobase db sample` を実行したときのみ動作 | 業務 Service に依存しない純粋なデータ層のデモサンプル（架空の顧客、注文、明細など） |
| **アプリ層サンプルデータ** | Provider の `register()` または `boot()` で `sampleDataToken` に登録 | 全 Provider の起動完了後に実行。同じく `app.sampleData` または `pnpm nocobase db sample` で起動 | ユーザー管理、認証、承認、ファイルなどの業務 Service を呼び出してデモデータを構築する場合 |

> **業務サービスに依存するデモデータを `defineSeed()` に書いてはいけません**
>
> `defineSeed()` はデータベース起動の早期段階で実行されるため、上位の業務 Provider はまだ準備完了しておらず、`SeedContext.container` も `idGeneratorToken` と `secretsServiceToken` の 2 つの基盤 Token のみ許可しています。業務 Service を直接解決すると即座にエラーになります。パスワードハッシュ付きのデモアカウント作成、ロールスコープの割り当て、業務オーケストレーションを通すデータはすべて `sampleDataToken` で登録し、`defineSeed()` 内でサービスを迂回して認証の内部テーブルを手動組み立てしないでください。

## 基礎初期データの作成（`defineSeed`）

### ディレクトリ配置とコア規約

データベース Seed は管理対象接続に対応する `database/<connection>/seeds/` ディレクトリに配置します。既定接続は `main` です。

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    ├── seeds/
    │   ├── 202612010002_default_order_statuses.ts
    │   └── 202612040001_sample_orders.ts
    └── collections/
```

記述前に次の 4 つのコア規約を押さえておいてください。

- **デフォルトエクスポートと命名一致**：各ファイルは必ず `export default defineSeed({ ... })` を使用し、`name` は拡張子を除いたファイル名と完全一致させる必要があります。また、同一接続下でアプリと全プラグインの `name` はグローバルに一意でなければなりません。補助ユーティリティ関数は `seeds/` のトップレベルに直接置かないでください。
- **マイグレーション先行、その後は名前順**：同一接続内では常に未実行のマイグレーションをすべて先に実行し、その後でアプリとプラグイン提供の Seed を統合して、プラグイン登録順に関係なく `name` の辞書順で実行します。
- **追記のみ、ロールバックなし**：公開済みの Seed を直接編集したり割り込み追加したりしないでください。rollback や `down()` の仕組みも提供されません。既定データの追加や補正が必要な場合は、より新しいタイムスタンプの Seed ファイルを追加してください。
- **単一 Seed の独立トランザクション**：`transaction` の既定値は `'auto'` で、各 Seed が独立したトランザクション内で実行され、履歴レコードと一体でコミットまたはロールバックされます。いずれか 1 つが失敗すると後続の Seed は即座に中断され、修正後の再実行で失敗箇所から続行されます。大量データの分割書き込みなど特殊な場合のみ明示的に `transaction: false` を設定してください（その場合は失敗リトライ時の安全性を自身で保証する必要があります）。

### 再実行可能な冪等データの作成

「システムが `__nocobase_seeds` を見て実行済みファイルをスキップしてくれること」をロジック自体の冪等性と混同しないでください。履歴テーブルがリセットされたりスクリプトがリプレイされたりしても、Seed コードは安全に繰り返し実行できる必要があります。

まずマイグレーションで業務自然キーに一意制約を設けたうえで、管理者が後から画面上で変更できるデータかどうかに応じて書き込み方法を選びます。

- **管理者が後から変更できる既定レコード**（ステータス名称、既定カテゴリなど）：業務キーで先に検索し、存在すればスキップして挿入することで、本番環境のカスタマイズ上書きを防ぎます。
- **システムが厳格に制約する組み込みメタデータや関連権限**：`repository.upsertOne()` を使い、一意の業務キーで同期します。

存在確認してから挿入する例（既存レコードをスキップ）：

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612010002_default_order_statuses',
  async run({ repository }) {
    const statuses = repository('orderStatuses');
    for (const values of [
      { code: 'draft', title: 'Draft' },
      { code: 'paid', title: 'Paid' },
      { code: 'cancelled', title: 'Cancelled' },
    ]) {
      if (await statuses.findOne({ filter: { code: values.code } })) continue;
      await statuses.createOne({ values });
    }
  },
});
```

`upsertOne()` で組み込みレコードを同期し、中間テーブルを手動保守せずにリレーションを直接書き込む例：

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612030001_default_roles',
  async run({ repository }) {
    await repository('roles').upsertOne({
      filter: { key: 'member' },
      create: {
        key: 'member',
        title: 'Member',
        permissions: {
          connect: [{ key: 'orders:read' }, { key: 'orders:comment' }],
        },
      },
      update: { title: 'Member' },
    });
  },
});
```

`context.repository()` を通じて書き込んだデータは [データ変更イベント](events.md) を発火しないため、未起動または任意の業務リスナーの副作用によって初期化結果が影響を受けるのを防げます。

### `SeedContext` の機能と制限

`defineSeed()` の任意オプションは `sample`（既定 `false`）と `transaction`（既定 `'auto'`、`true` / `false` / `'auto'` を指定可能）のみです。`run(context)` が受け取る `SeedContext` は次の機能を提供します。

| プロパティ | 説明 |
| --- | --- |
| `repository(name)` | 既定の推奨。現在の接続またはトランザクションに紐づき、フィールドのエンコードとデコード、タイムスタンプ、リレーション書き込みを自動処理。データ変更イベントは発火しない |
| `query` | 低レベルの行単位クエリと書き込み。Collection が未登録の物理テーブルを操作する場合にのみ使用 |
| `connection` | 制限付き接続情報（`name`、`driver`、`dialect`、`capabilities`、`client()`、`notifySchemaChange()`）。`collections` は公開しない |
| `config` | 読み取り専用のアプリ設定スナップショット。`config.get(key)` で参照可能 |
| `container` | `idGeneratorToken`（Snowflake 主キーを明示生成する場合など）と `secretsServiceToken` のみ許可。`databaseManagerToken` や業務 Service を解決すると即座にエラーになる |

`SeedContext` には意図的にテーブル作成や変更用の `builder` が含まれていません。対象テーブル、列、一意制約がまだ存在しない場合は、先に [データベースマイグレーション](migrations.md) を作成してください。

## 任意のサンプルデータの作成

### データベースサンプル Seed（`sample: true`）

業務サービスを呼び出す必要のない架空サンプル（注文、顧客、チケットなど）は、同じ `database/<connection>/seeds/` ディレクトリに配置し、`sample: true` を付けるだけで定義できます。

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612040001_sample_orders',
  sample: true,
  async run({ repository }) {
    const orders = repository('orders');
    if (await orders.findOne({ filter: { orderNo: 'SO-DEMO-001' } })) return;

    await orders.createOne({
      values: {
        orderNo: 'SO-DEMO-001',
        amount: '199.00',
        currency: 'USD',
        status: 'draft',
        paid: false,
        createdAt: new Date(),
      },
    });
  },
});
```

### アプリ層サンプルデータ（`sampleDataToken`）

デモアカウントの作成、ロールスコープの割り当て、他プラグインの業務 Service 呼び出しが必要な場合は、`@nocobase/app-server/sample-data` から `sampleDataToken` を解決し、`ServiceProvider` の `register()` または `boot()` 段階でタスクを登録します。

```ts
import type { Application } from '@nocobase/app-server/application';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server';
import { ServiceProvider } from '@nocobase/service-provider';

export class SalesSampleDataProvider extends ServiceProvider<Application> {
  public override readonly name = 'sales-sample-data';

  public override async boot(): Promise<void> {
    const { container } = this.app;
    const sampleData = container.resolve(sampleDataToken);

    sampleData.register({
      name: 'sales/demo-users',
      packageName: 'my-app',
      run: async () => {
        const users = container.resolve(userManagementServiceToken);
        const existing = await users.list({ search: 'alice@example.com' });
        if (existing.items.some((u) => u.email === 'alice@example.com')) {
          return;
        }

        await users.create({
          name: 'Alice Chen',
          username: 'alice',
          email: 'alice@example.com',
          password: 'demo12345',
          roleScopes: { app: ['sales-engineer'] },
        });
      },
    });
  }
}
```

> `sampleData.register()` はアプリ内で同名登録を許可していないため、`name` にはモジュールまたはパッケージ接頭辞（例：`sales/demo-users`）を付けることを推奨します。

### サンプルデータの主な挙動と注意点

- **既定では無効かつ履歴を書き込まない**：`app.sampleData` は既定で無効になっており、この状態では `sample: true` も `sampleDataToken` もそのままスキップされ、`__nocobase_seeds` に記録は **書き込まれません**。後からスイッチを有効にするか `pnpm nocobase db sample` を実行すると自動的に追加実行されます。
- **実行タイミングと重複防止**：アプリ層サンプルタスクはすべての Provider が `ready()` を完了した後に実行されるため、ロールや権限セットを含む必須基礎 Seed と業務 Service はすべて利用可能な状態です。成功後は既定接続の `__nocobase_seeds` テーブルに `sample-data:<name>` として記録され、次回以降の起動では自動スキップされます。
- **単一失敗が他を止めない**：アプリ層サンプルタスクは 1 件ずつ隔離して実行され、あるタスクがエラーを送出してもエラーログのみ記録して履歴テーブルには書き込まず、アプリ起動や他のタスクは中断しません。修正後は `pnpm nocobase db sample` で再試行できます。
- **既定接続の `seeds.autoRun` 前提条件に注意**：既定接続で Seed の自動実行が許可されている（`seeds.autoRun` が既定の `true` である）場合にのみ、`sampleDataToken` に履歴記録チャネルがバインドされます。`database.connections.main.seeds.autoRun` を `false` にすると、起動時にも `db sample` 実行時にもアプリ層サンプルタスクは実行されません。

## 実行コマンドと設定

### よく使う CLI コマンド

```bash
# マイグレーションと必須 Seed をプレビューおよび実行（既定ではサンプルデータを実行しない）
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main

# 開発環境起動時に未実行のサンプルデータをまとめて読み込む（sample: true と sampleDataToken の両方）
APP_SAMPLE_DATA=true pnpm dev

# 既存の開発用データベースで未実行のサンプルデータをオンデマンド実行（ソース開発環境限定）
pnpm nocobase db sample
pnpm nocobase db sample --all

# 整形やコメント修正のみでチェックサムが変化した場合に履歴を揃える（コードは再実行しない）
pnpm nocobase db repair --dry-run
pnpm nocobase db repair
```

各データベースコマンドによる Seed とサンプルデータの扱いは次のとおりです。

| コマンド | 必須 Seed とサンプルデータに対する挙動 |
| --- | --- |
| `pnpm nocobase db apply` | 選択した各接続でマイグレーション後に未実行の必須 Seed を実行（`--dry-run` 対応）。既定では `sample: true` をスキップし、`APP_SAMPLE_DATA=true` 有効時は `sample: true` データベース Seed も併せて実行するが、アプリは起動せず `sampleDataToken` も実行しない |
| `pnpm nocobase db sample` | **ソース開発環境限定**（ビルド済みの `dist/` デプロイディレクトリで実行すると `DEVELOPMENT_ONLY` で拒否）。`app.sampleData` スイッチを無視し、通常の必須 Seed は走らせず、選択接続の `sample: true` データベース Seed を順に実行した後、HTTP ポートを開かずにバックグラウンドでアプリを初期化して `sampleDataToken` タスクを実行。`--connection <name>` と `--all` に対応 |
| `pnpm nocobase db rollback` / `redo` | `rollback` は Seed をロールバックも再実行もしない。`redo` はマイグレーションを再実行した後、未記録の実行待ち Seed も続けて実行する |
| `pnpm nocobase db repair` | 実行済みファイル Seed の履歴チェックサムを現在ソースに揃える（コードは再実行しない）。`sampleDataToken` が書き込んだ履歴レコードには影響しない |
| `pnpm nocobase db reset` | 管理対象テーブル構造（`__nocobase_seeds` を含む）をすべて削除し、全マイグレーションと必須 Seed を再実行。`app.sampleData` が有効な場合は `sample: true` Seed も併せて実行 |
| `pnpm nocobase db unlock` | 選択接続のマイグレーションロックと Seed ロックを同時に確認および解放（アクティブなロックには `--force` が必要） |

### アプリ設定

Seed 設定は接続ごとに `config.yml`（または `server/config/database.ts`）の `database.connections.<name>.seeds` 配下に記述し、サンプルデータの有効化は `app.sampleData` または環境変数 `APP_SAMPLE_DATA=true` で制御します（本番環境では必ず無効のままにしてください）。

```yaml
# config.yml
app:
  # 開発またはデモ環境でのみ有効化。本番環境では無効を維持
  sampleData: false

database:
  connections:
    main:
      seeds:
        autoRun: true
        onChecksumMismatch: error
    analytics:
      seeds:
        autoRun: false
        tableName: __analytics_seeds
        lockTableName: __analytics_seed_lock
```

主な設定項目は次のとおりです。

| 設定項目 | 既定値 | 説明 |
| --- | --- | --- |
| `autoRun` | 既定接続 `true`、その他の接続 `false` | アプリ起動時にその接続の Seed を自動実行するかどうか |
| `directory` | `database/<connection>/seeds` | カスタム Seed ディレクトリのパス（アプリルート基準で解決）。`sources` とは排他 |
| `sources` | 未設定 | 複数の Seed ソースを明示宣言。`directory` とは排他 |
| `onChecksumMismatch` | `'warn'` | 実行済み Seed のソースチェックサムが変化した場合のポリシー（`'warn'` または `'error'`） |
| `tableName` | `'__nocobase_seeds'` | Seed 履歴テーブル名のカスタマイズ |
| `lockTableName` | `'__nocobase_seed_lock'` | Seed 同時実行ロックテーブル名のカスタマイズ |
| `packageName` | アプリの `package.json` の `name` | 履歴テーブルに記録する提供元パッケージ名 |
| `extensions` | `['.js', '.mjs', '.cjs', '.ts']` | 読み込みを許可するファイル拡張子の一覧 |

> マイグレーションとは異なり、Seed は現在無効化されているプラグインの履歴レコードが履歴テーブルに残ることを許容している（プラグインのオンオフを柔軟に行えるようにするため）ため、`onMissingSource` 設定はありません。ただし、`directory` や `sources` を明示設定していて対象ディレクトリが存在しない場合は、起動計画段階で即座にエラーになります。

## 実行メカニズムとテスト

### 履歴テーブル、チェックサム、同時実行ロック

- **独立した履歴テーブル**：Seed は既定で `__nocobase_seeds` に提供元パッケージ名、名称、チェックサム、実行時刻を記録します。ファイル Seed は拡張子を除いたファイル名を、アプリ層サンプルタスクは `sample-data:<name>` を記録します。Seed はバッチロールバックに非対応のため、マイグレーションのような `batch` 概念はありません。
- **チェックサムと同時実行ロック**：ファイル Seed の `.manifest.json` 成果物検証、`onChecksumMismatch` ポリシー、`db repair`、および `__nocobase_seed_lock` による同時再入防止の仕組みは、いずれも [データベースマイグレーション](migrations.md) と同じです。
- **プログラマティック API**：カスタムスクリプトやテストでは、`database.createSeeder(options)`（または `createSeeder()`）を通じて `run()`、`runSamples()`、`history()`、`repair()`、`lock()`、`unlock()` などを直接呼び出せます。また、`validateSeeds()` を使えばデータベースへ接続せずに Seed ファイルのエクスポートと命名を静的検証できます。

### テストを書く

`@nocobase/app-testing/server` の `createDatabaseTest()` を使えば、静的ファイルの妥当性、既定で `sample: true` を実行しないこと、空の履歴テーブルでリプレイしても書き込みロジック自体が冪等でありユーザー編集を上書きしないこと、およびオンデマンドの `runSamples()` 実行という 4 つの要点を検証できます。

```ts
import path from 'node:path';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { validateSeeds } from '@nocobase/db';
import { describe, expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');
const seedsDir = path.resolve('database/main/seeds');

const test = createDatabaseTest({
  migrations: [{ packageName: 'my-app', directory: migrationsDir }],
});

describe('order seeds', () => {
  test('validates seed files statically', async () => {
    const loaded = await validateSeeds({
      directory: seedsDir,
      packageName: 'my-app',
    });
    expect(loaded.length).toBeGreaterThan(0);
  });

  test('writes defaults once and stays idempotent without history', async ({
    database,
    connection,
  }) => {
    const seeder = database.createSeeder({
      directory: seedsDir,
      packageName: 'my-app',
      sample: { enabled: false },
    });

    // 1. 初回実行：必須 Seed のみ実行し、sample: true はスキップ
    const first = await seeder.run();
    expect(first.executed).toContain('202612010002_default_order_statuses');
    expect(first.skippedSamples).toContain('202612040001_sample_orders');

    // 管理者が画面上でステータス名称を編集した状態を再現
    await connection
      .repository('orderStatuses')
      .updateOne({ filter: { code: 'draft' }, values: { title: '下書き中' } });

    // 2. 空の履歴テーブルでリプレイ：書き込みロジック自体が冪等でありカスタム内容を上書きしないことを検証
    const replay = database.createSeeder({
      directory: seedsDir,
      packageName: 'my-app',
      tableName: '__seed_replay_check',
      sample: { enabled: false },
    });
    await replay.run();

    const draft = await connection
      .repository('orderStatuses')
      .findOne({ filter: { code: 'draft' } });
    expect(draft?.title).toBe('下書き中');

    // 3. オンデマンドでサンプル Seed を実行
    const samples = await seeder.runSamples();
    expect(samples.executed).toContain('202612040001_sample_orders');
  });
});
```

業務サービスに依存する `sampleDataToken` タスクをエンドツーエンドでテストしたい場合は、`@nocobase/app-testing/server` の `createAppTest({ createServer, config: { app: { sampleData: true } } })` で隔離テストアプリを起動し、業務 Service と `seeder.history()` を通じて業務データと `sample-data:<name>` 履歴レコードの両方が書き込まれていることをアサーションします。

`NOCOBASE_TEST_DB_DIALECT=postgres pnpm test ...` でデータベース種別を切り替えて同じテストスイートを実行できます。その他のテストユーティリティの使い方は [テスト](../testing.md) を参照してください。

## 関連ドキュメント

- スキーマ変更、チェックサム検証、マイグレーションロックの管理：[データベースマイグレーション](migrations.md)
- シードスクリプトが扱う論理テーブル、フィールド、リレーション：[コレクションとフィールド](collections.md)
- Repository API を使ったべき等な読み書き：[Repository によるデータ読み書き](repositories.md)
- 隔離テスト環境とアプリケーションテスト構成：[テスト](../testing.md)
