---
title: 初期データとサンプルデータ
metaDescription: "NocoBase 3 の初期データとサンプルデータの完全ガイドおよびリファレンス：必須基礎 Seed、データベースサンプル Seed、sampleDataToken アプリ層サンプルデータ、defineSeed と SeedContext の契約、冪等な書き込みパターン、アプリ設定と db sample の 2 段階実行フロー、履歴テーブルと同時実行ロック、プログラマティック Seeder API、テスト。"
---

初期データは、新規インストールしたアプリに既定の辞書データ、組み込みロール、設定を投入したり、開発環境やデモ環境で必要に応じてサンプルレコードを読み込んだりするために使用します。テーブル構造の進化とは異なり、初期データはテーブル作成、構造変更、アップグレード時の既存データ補完を担いません。それらの役割は [データベースマイグレーション](migrations.md) に属します。

---

## 3 種類の初期化方式と選定境界

### 必須基礎 Seed、データベースサンプル Seed、アプリ層サンプルデータの比較

NocoBase 3 はデータベース層とアプリ層の 2 系統、計 3 種類の初期化方式を提供しており、データの用途とサービス依存レイヤーに応じて選択します。

| 方式 | 宣言入口 | 実行タイミング | 適した用途 |
| --- | --- | --- | --- |
| **必須基礎 Seed** | `database/<conn>/seeds/`、`defineSeed({ name, run })` | `db apply` およびアプリ起動時（接続で `seeds.autoRun` が有効な場合）に自動実行。本番と開発の両方で動作 | ステータス辞書、組み込み権限セット、システム既定設定など、正常稼働に不可欠な安定レコード |
| **データベースサンプル Seed** | `database/<conn>/seeds/`、`defineSeed({ name, sample: true, run })` | 既定ではスキップし履歴も記録しない。`app.sampleData`（`APP_SAMPLE_DATA=true`）を有効化するか `pnpm nocobase db sample` 実行時のみ動作 | 業務サービスに依存しない純粋なデータ層のデモデータ（架空の顧客、注文、明細など） |
| **アプリ層サンプルデータ** | Provider の `register()` または `boot()` で `sampleDataToken` へ登録 | 全 Provider の `ready()` 完了後に実行。同じく `app.sampleData` または `pnpm nocobase db sample` で起動 | ユーザー管理、認証、承認、ファイルなどの業務 Service を呼び出してデモデータを構築する場合 |

### 業務サービスを使うデモデータを defineSeed に書いてはいけない理由

`defineSeed()` はデータベース起動の早期段階（`DatabaseProvider.boot()`）で実行されるため、上位の業務 Provider はまだ起動完了していません。また、アプリ層が Seed に注入する `SeedContext.container` は 2 つの基盤 Token（`idGeneratorToken` と `secretsServiceToken`）のみを許可しており、`userManagementServiceToken`、`databaseManagerToken`、その他の業務サービスを解決しようとすると即座にエラーとなります。

したがって、次の方針を守ってください。

- パスワードハッシュ付きのデモアカウント作成、ロールスコープの割り当て、業務オーケストレーションを通すサンプルデータは、すべて `sampleDataToken` でアプリ層サンプルタスクとして登録します。
- `defineSeed()` の中で認証の内部テーブルを手動組み立てしてユーザーサービスを迂回したり、架空のアカウントを必須基礎 Seed に混ぜたりしないでください。

---

## ディレクトリ規約、defineSeed() および SeedContext

### ディレクトリ配置、読み込み検証およびグローバル順序

データベース Seed は管理対象接続に対応する `database/<connection>/seeds/` ディレクトリに配置します。既定接続は `main` です。

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    ├── seeds/
    │   ├── 202612010002_default_order_statuses.ts
    │   └── 202612010003_sample_orders.ts
    └── collections/
```

`loadSeeds()` はディレクトリ読み込み時に次の厳格な検証を行い、条件を満たさない場合はロック取得前に即座にエラーとします。

| 検証項目 | ソースコード上のルール | 説明 |
| --- | --- | --- |
| 既定のスキャン拡張子 | `.js`、`.mjs`、`.cjs`、`.ts`。ドットファイルと `.d.ts` は自動除外 | 補助関数は `seeds/` 直下に置かない |
| デフォルトエクスポートのマーカー | `export default defineSeed({...})` が必須。内部 Symbol マーカーを検証 | プレーンオブジェクトのエクスポートは拒否される |
| ファイル名と `name` の一致 | `name` は空でない文字列であり、拡張子を除いたファイル名と完全一致する必要がある | ファイル名変更時は `name` も同期変更する |
| グローバル一意性 | 同一接続内でアプリと全プラグインを統合した `name` が重複してはならない | ソースをまたぐ重複名は即座にエラー |
| フィールド型 | `run` は関数必須。`sample` は `boolean` または省略のみ。`transaction` は `true`、`false`、`'auto'`、または省略のみ | その他の値を渡すとエラー |

**グローバル実行順序と不変原則**：

- 同一接続上のアプリ本体およびプラグイン提供の Seed は統合され、プラグイン登録順に関係なく `a.name.localeCompare(b.name)` 順で実行されます。`packageName` は履歴テーブルの帰属記録と警告表示にのみ使われます。
- 同一接続内では常に**未実行の Migration をすべて完了させた後、未実行の Seed を実行**します。
- 公開済みの Seed は直接編集や割り込み追加ができず、**rollback、refresh、truncate、repeatable モードも提供されません**。既定データを追加または補正する必要がある場合は、より新しいタイムスタンプの Seed ファイルを追加してください。
- **旧ディレクトリ配置との互換性**：既定接続で `directory` や `sources` を明示設定しておらず、旧パス `database/seeds/` のみが存在する場合は自動的に互換読み込みします。`database/seeds/` と `database/<default>/seeds/` が同時に存在する場合は、計画段階で即座にエラーとなります。

### defineSeed() オプション

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612010002_default_order_statuses',
  sample: false,
  transaction: 'auto',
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

`SeedDefinition` がサポートする全オプションは次のとおりです。

| オプション | 型 | 必須 | 説明 |
| --- | --- | --- | --- |
| `name` | `string` | はい | Seed の一意識別子。拡張子を除いたファイル名と一致する必要がある |
| `run` | `(ctx: SeedContext) => Promise<void>` | はい | データ初期化ロジック |
| `sample` | `boolean` | いいえ（既定 `false`） | `true` を設定すると任意のサンプル Seed となり、サンプルデータ有効時のみ実行される |
| `transaction` | `true \| false \| 'auto'` | いいえ（既定 `'auto'`） | この Seed を独立したトランザクションでラップして実行するかどうかを制御する |

### SeedContext のプロパティ、container 2 Token 許可リストおよびトランザクション意味論

`run(context)` に渡される `SeedContext` は、次の制限付き機能を提供します。

| プロパティ | 型 | 用途と使用境界 |
| --- | --- | --- |
| `repository(name)` | `(collection: string) => Repository` | **既定の推奨ツール**。現在の Seed 接続（またはトランザクション接続）に紐づき、論理名、リレーション書き込み、方言別フィールドのエンコードおよびデコード、タイムスタンプを自動処理。書き込み時に `onRepositoryMutation` イベントを**発火しない** |
| `query` | `QueryAdapter` | 低レベルの行単位クエリと書き込み。Collection を持たない物理テーブルなど `repository` で表現できない場面で使用 |
| `connection` | `SeedConnection` | `MigrationConnection` と同構造の制限付き接続（`name`、`driver`、`dialect`、`capabilities`、`client()`、`notifySchemaChange()`）。`collections` は公開しない |
| `config` | `DatabaseTaskConfig` | 読み取り専用のアプリ設定スナップショット（`config.get(key)` を提供） |
| `container` | `ServiceResolver` | アプリ実行時は **`idGeneratorToken` と `secretsServiceToken` のみ許可**。`databaseManagerToken` や任意の業務サービスを解決すると `Service "..." is not allowed in migrations or seeds.` が送出される |

**`builder` は存在しません**：`SeedContext` は意図的に `CollectionBuilder` を公開していません。対象テーブル、列、一意制約がまだ存在しない場合は、先に [データベースマイグレーション](migrations.md) を作成してください。

**Seed 単位の独立トランザクションと失敗時の意味論**：

- `transaction: 'auto'`（既定）および `transaction: true` では、**各 Seed ごとに**独立トランザクション（`connection.transaction(..., { collectionCache: 'isolated' })`）を開始し、データ書き込みと `__nocobase_seeds` レコード更新を同一トランザクション内でコミットまたはロールバックします。
- ある Seed がエラーを送出した場合、その変更と履歴レコードは共にロールバックされ、**後続の Seed は即座に中断**されます。原因を修正して再実行すると、失敗した Seed から再開されます。
- `transaction: false` を指定するとトランザクションでラップせずに実行します。失敗時に書き込み済みの部分データは自動ロールバックされず履歴も残らないため、コード側で再試行時の冪等性を必ず保証してください。

---

## 冪等な基礎 Seed の作成

### 未存在時のみ挿入 vs upsertOne による上書き更新

「Seeder が `__nocobase_seeds` に基づいて実行済みファイルをスキップしてくれること」を書き込み処理自体の冪等性と混同しないでください。履歴テーブルの初期化、マイグレーション統合、スクリプト再実行が起きても、Seed コードは安全に繰り返し実行できる必要があります。必ずテーブルの自然業務キーに一意制約を設けたうえで、管理画面からの編集を許容するかどうかに応じて書き込み方針を選んでください。

- **管理者が後から変更しうるレコード**（ステータス表示名や既定グループなど）：業務キーで存在確認してから挿入し、既存レコードはスキップすることで本番環境のカスタマイズ上書きを防ぎます（前節の `orderStatuses` の例を参照）。
- **システムが厳密に管理する組み込みメタデータや通貨およびレート辞書**：一意の業務キーで `repository.upsertOne()` を使って同期します。

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612020001_default_currencies',
  async run({ repository }) {
    const currencies = repository('currencies');
    for (const item of [
      { code: 'USD', symbol: '$', precision: 2 },
      { code: 'CNY', symbol: '¥', precision: 2 },
      { code: 'JPY', symbol: '¥', precision: 0 },
    ]) {
      await currencies.upsertOne({
        filter: { code: item.code },
        create: item,
        update: { symbol: item.symbol, precision: item.precision },
      });
    }
  },
});
```

### repository() を使ったリレーションおよびネストデータの書き込み

初期データが Collection の意味論に沿って構成されている場合は、`context.repository()` のリレーション書き込みを直接使って親子レコードの作成や多対多の関連付けを行います。中間テーブルや方言エンコードを手動管理する必要はありません。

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

マイグレーションと同様、Seed 内で `context.repository()` を通じて書き込まれたレコードは [データ変更イベント](events.md) を発火しません（内部で `unobservedRepository` によりサイレントにラップされます）。これにより、未起動または任意の業務リスナーの副作用でインストール結果が左右されるのを防ぎます。

### query や非トランザクションモードへフォールバックすべき場面

- **`query` の使用**：登録済み Collection を持たない内部物理テーブルを読み書きする必要がある場合（システム補助テーブルを読んで初期設定を決める場合など）に限定し、通常の業務テーブルは `repository()` を優先します。
- **`idGeneratorToken` の使用**：Snowflake 主キーを明示的に生成したい場合は、`context.container.resolve(idGeneratorToken)` から取得します。
- **`transaction: false` の使用**：単一の Seed で大量の分割バッチを書き込む場合や、対象データベースで長時間トランザクションが制限される操作を行う場合のみ使用し、一意キーによる冪等性を確保します。

---

## サンプルデータと sampleDataToken

### データベース層のサンプル Seed（`sample: true`）

業務サービスの呼び出しが不要な架空レコード（注文、顧客、チケットのサンプルなど）は、同じ `database/<connection>/seeds/` ディレクトリに配置して `sample: true` を設定します。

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

### アプリ層のサンプルデータ（`sampleDataToken`）

デモアカウントの作成、ロールスコープの割り当て、他プラグインの業務サービス呼び出しが必要なサンプルデータは、`@nocobase/app-server/sample-data` から `sampleDataToken` を解決し、`ServiceProvider` の `register()` または `boot()` 段階でタスクを登録します。

```ts
import type { Application } from '@nocobase/app-server';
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
          // この時点で必須基礎 Seed は完了しており、該当する権限セット ID は利用可能
          roleScopes: { app: ['sales-engineer'] },
        });
      },
    });
  }
}
```

> プラグインが `sampleDataToken` に登録する際は、`name` にパッケージまたはモジュール接頭辞（例：`sales/demo-users`）を付けることを推奨します。`sampleData.register()` はアプリ全体で重複名を禁止しており、重複登録すると即座にエラーとなります。

### 起動タイミング、台帳接頭辞、失敗隔離および autoRun 前提条件

`sampleDataToken` に関する次の 5 つの実行時ルールを理解しておくと、「サンプルデータが動かない」原因の切り分けに役立ちます。

1. **実行タイミング**：`Application.start()` の末尾で、すべての Provider が `register()`、`boot()`、ルートマウント、`start()`、`ready()` を順に完了した後で `buildSampleData()` が実行されます。そのためコールバック内から有効な任意プラグインの業務 Service を安全に呼び出せ、ロールや権限セットを含む必須基礎 Seed もすべて完了済みです。
2. **既定接続の台帳へ一元記録**：アプリ層サンプルタスクの実行が成功すると、`sampleDataRecordName(name)` により **`sample-data:<name>`** という名前で既定接続の `__nocobase_seeds` テーブルに記録されます（`status = 'executed'`、`checksum` は `entry:<name>` を最大 128 文字に切り詰め）。次回起動時は自動でスキップされます。
3. **サンプルデータ無効時は履歴を書き込まない**：`app.sampleData` が無効（既定）の場合、`sample: true` のデータベース Seed も `sampleDataToken` 登録項目もそのままスキップされ、**`__nocobase_seeds` 履歴テーブルは変更されません**（新たな `skipped` レコードは書き込みません）。後から `APP_SAMPLE_DATA=true` を有効にするか `pnpm nocobase db sample` を実行すると、未実行項目および旧バージョンが残した `status = 'skipped'` レコードがまとめて実行され、`'executed'` として記録されます。
4. **項目単位の失敗隔離**：アプリ層サンプルタスクは `SampleDataService.run()` 内で 1 件ずつ `try/catch` されます。いずれか 1 件がエラーを送出しても**アプリ起動を中断したり他の登録項目をブロックしたりはせず**、エラーログを記録して `failed` リストに残し履歴テーブルには書き込みません。修正後に `pnpm nocobase db sample` で再試行できます。
5. **隠れた前提条件**（既定接続の `seeds.autoRun`）：`DatabaseProvider.boot()` は、**既定接続の `seeds.autoRun` が自動実行を許可**しており起動時 Seed タスクが正常完了した（`seeds/` ディレクトリ不在によるスキップを含む）場合にのみ `sampleData.prepare(...)` を呼び出して台帳をバインドします。既定接続で `database.connections.main.seeds.autoRun: false` を設定すると `sampleDataToken` は準備されず、起動時にも `db sample` 実行時にもアプリ層サンプルタスクは動作しません。

---

## アプリ設定と CLI コマンドリファレンス

### `connections.<name>.seeds` 全設定項目と `app.sampleData`

Seed 設定は接続ごとに `server/config/database.ts` または `config.yml` の `database.connections.<name>.seeds` 配下へ宣言します。トップレベルの `database.seeds` は `@deprecated` とマークされています（既定接続互換のためのみ維持されており、新規プロジェクトでは使用せず、接続レベルの `directory` や `sources` と競合する設定も行わないでください）。

```yaml
# config.yml
app:
  # 開発またはデモ環境でのみ有効化。本番環境では常に無効を維持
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

`AppDatabaseSeedConfig` がサポートする全設定項目は次のとおりです。

| 設定項目 | 型 | 既定値 | 説明 |
| --- | --- | --- | --- |
| `directory` | `string` | `database/<connection>/seeds` | Seed ディレクトリのパス（相対パスはアプリルート基準で解決）。`sources` とは排他 |
| `sources` | `readonly SeedSource[]` | 未設定 | 複数のアプリ側 Seed ソースを明示宣言。`directory` とは排他 |
| `packageName` | `string` | アプリの `package.json` の `name` | `__nocobase_seeds.package_name` 列に記録されるパッケージ名 |
| `autoRun` | `boolean` | 既定接続は `true`、その他は `false` | アプリ起動時に `DatabaseProvider.boot()` が当該接続の Seed を自動実行するかどうかを制御 |
| `tableName` | `string` | `'__nocobase_seeds'` | Seed 履歴テーブル名のカスタマイズ |
| `lockTableName` | `string` | `'__nocobase_seed_lock'` | Seed 同時実行ロックテーブル名のカスタマイズ |
| `extensions` | `readonly string[]` | `['.js', '.mjs', '.cjs', '.ts']` | 読み込みを許可するファイル拡張子一覧 |
| `onChecksumMismatch` | `'warn' \| 'error'` | `'warn'` | 実行済み Seed のソースファイルチェックサムが変化した場合の扱い |

> マイグレーションとは異なり、**Seed には `onMissingSource` ポリシーがありません**。履歴テーブルに他の未参加パッケージの記録が残っていることは既定で許容されます（プラグインの柔軟な有効化および無効化に対応するため）。ただし、`directory` または `sources` を明示設定して対象ディレクトリが存在しない場合は、実行時まで先送りせず計画段階で即座にエラーとなります。

サンプルデータのスイッチは `config.yml` の `app.sampleData: true` または環境変数 `APP_SAMPLE_DATA=true` で有効化できます（既定テンプレートの `server/config/app.ts` に環境変数マッピングが定義済みです）。本番環境では必ず無効のままにしてください。

### CLI コマンドにおける Seed の挙動

| コマンド | 必須 Seed に対する挙動 | サンプルデータ（`sample: true` および `sampleDataToken`）に対する挙動 |
| --- | --- | --- |
| `pnpm nocobase db apply` | 選択した各接続のマイグレーション後に未実行の必須 Seed を順実行。`--dry-run` プレビュー対応 | `app.sampleData` 無効時（既定）は `sample: true` データベース Seed をスキップ（`skippedSamples` に記録）。**`APP_SAMPLE_DATA=true` 有効時は未実行の `sample: true` データベース Seed も併せて実行**。アプリを起動しないため `sampleDataToken` は実行しない |
| `pnpm nocobase db sample` | 通常の必須 Seed は実行しない | 開発環境専用。選択接続の未実行 `sample: true` データベース Seed を実行した後、ポートを開かずにアプリを起動して未実行の `sampleDataToken` 登録項目をすべて実行 |
| `pnpm nocobase db rollback` | Seed のロールバックも再実行も行わない（Seed に `down()` はない） | サンプルデータは操作しない |
| `pnpm nocobase db redo` | 直近バッチのマイグレーションをロールバックした後、マイグレーションと未実行 Seed を再実行（記録済み Seed は再実行されない） | `app.sampleData` の設定に応じて未実行 `sample: true` データベース Seed を実行するか決定 |
| `pnpm nocobase db repair` | `status = 'executed'` かつソースがドリフトした Seed のチェックサムを現在ソースに揃える（コードは実行しない） | 実行済みの `sample: true` ファイルのチェックサムのみ揃える。`skipped` レコードおよび `sampleDataToken` が書き込んだ `entry:*` 台帳項目は無視 |
| `pnpm nocobase db reset` | 管理対象スキーマ（`__nocobase_seeds` 含む）を初期化後に全マイグレーションと必須 Seed を再実行 | `app.sampleData` の設定に応じて `sample: true` データベース Seed を実行するか決定。リセット後にアプリ層サンプルも投入したい場合は `APP_SAMPLE_DATA=true` 付きで起動するか `pnpm nocobase db sample` を実行 |
| `pnpm nocobase db unlock` | 選択接続のマイグレーションロックと Seed ロックを同時に確認および解放（アクティブなロックは `--force` 必須） | `__nocobase_seed_lock` も対象 |

よく使うコマンド例：

```bash
# マイグレーションと必須 Seed のみ実行（APP_SAMPLE_DATA が無効であることを確認）
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main

# 開発環境起動時にすべての未実行サンプルデータを一括投入（sample: true と sampleDataToken の両方）
APP_SAMPLE_DATA=true pnpm dev

# 既存の開発用 DB に対して未実行のサンプル Seed とアプリ層サンプルデータを追実行
pnpm nocobase db sample
pnpm nocobase db sample --all --json

# 整形やコメント修正のみによる Seed チェックサムドリフトを修復
pnpm nocobase db repair --dry-run
pnpm nocobase db repair
```

### `db sample` の 2 段階実行フロー、開発環境ガードおよびステータスコード

`pnpm nocobase db sample` は `--connection <name>`、`--all`（両者は排他）、`--json` に対応し、実行時は次のガードと 2 段階フローを厳格に辿ります。

1. **開発環境ガード**：ソース開発ディレクトリでのみ実行できます。ビルド済みのデプロイディレクトリ（`dist/`）配下で実行すると、エラーコード `DEVELOPMENT_ONLY` を返して即座に拒否されます。
2. **フェーズ 1**（データベースサンプル Seed）：`runAppDatabaseTasks({ kind: 'seeds', operation: 'sample' })` を呼び出し、選択された管理対象接続上で `Seeder.runSamples()` により未実行（旧版 `skipped` を含む）のすべての `sample: true` ファイルを `app.sampleData` の現在値に関係なく実行します。このフェーズが失敗すると即座に中断してエラーを返します。
3. **フェーズ 2**（アプリ層サンプルデータ）：HTTP リッスンポートなしで `app.start()` を呼び出して全 Provider と業務サービスを初期化し、続いて `sampleDataToken` に対して `service.rerunSkipped()` と `service.run()` を実行して未実行の登録項目をすべて処理した後、アプリを終了します。
4. **CLI ステータスコード**：フェーズ 2 で一部の `sampleDataToken` 登録項目が失敗した場合でも、コマンドは成功一覧と失敗警告を出力してステータスを `partial-success` とします。両フェーズで新規実行項目が 1 件もなかった場合は `success-noop` となります。

---

## 履歴テーブル、チェックサムおよび同時実行ロック機構

### `__nocobase_seeds` テーブル構造と旧版 `skipped` 互換

Seed はマイグレーションとは独立した履歴テーブル `__nocobase_seeds` を使用します（Seed はバッチ管理やロールバックを持たないため `batch` 列がなく、代わりに `status` 列を持ちます）。

| 列名 | 型 | 制約 | 説明 |
| --- | --- | --- | --- |
| `id` | 自動採番整数 | 主キー | 増加連番 |
| `package_name` | `varchar(191)` | NOT NULL | 提供元パッケージ名（アプリ名またはプラグインパッケージ名） |
| `name` | `varchar(191)` | NOT NULL、一意 | ファイル Seed は拡張子なしファイル名。アプリ層サンプルは `sample-data:<name>` |
| `checksum` | `varchar(128)` | NOT NULL | ファイル Seed は 64 桁 SHA-256。`record()` で書き込む非ファイル項目は `entry:<name>` |
| `executed_at` | `datetime` | NOT NULL | 実行記録時刻 |
| `duration_ms` | 整数 | NULL 許容 | 実行所要時間（ミリ秒） |
| `status` | `varchar(16)` | NULL 許容（既定 `'executed'`） | `'executed'` は実行成功を示す。`'skipped'` は旧バージョンが残したスキップ記録との互換用であり、互換期間の古い `null` 行は `'executed'` として読み込まれる |

古い DB に `status = 'skipped'` のサンプル Seed レコードが存在する場合、後から `app.sampleData` を有効化するか `db sample` を実行するとその Seed が再実行され、同一トランザクション内で既存レコードが `status = 'executed'` と最新チェックサムへその場更新されるため、重複した履歴行は発生しません。

### `.manifest.json` フィンガープリント、`onChecksumMismatch` および `db repair`

Seed はマイグレーションと同一の `.manifest.json`（`version: 1`）ビルド成果物検証機構を共有しています。

- ソース状態（`.ts`）ではファイル内容から直接 SHA-256 を算出します。ビルドおよび公開されたプラグインパッケージでは各 `.js`/`.mjs`/`.cjs` 末尾の `// @nocobase/task-manifest v1` マーカーと `artifactChecksum` を検証し、履歴テーブルの記録と比較には `sourceChecksum` を使用します。
- 旧版の未パッケージ成果物が記録した履歴ハッシュ（`legacyChecksum`）と一致した場合は、透過的にその場で `sourceChecksum` へアップグレードされます。
- チェックサム比較は `status = 'executed'` の履歴レコードに対してのみ行われます。ソースドリフト検出時は `onChecksumMismatch: 'warn'`（既定）なら警告を記録して続行し、`'error'` ならエラーで中断します。意味論が変わっていないことを確認した後は、`pnpm nocobase db repair` で CAS 条件付き更新により履歴テーブルのチェックサムを書き換えられます（Seed 本体は再実行されません）。

### `__nocobase_seed_lock` 同時実行ロックとプログラマティック Seeder API

Seed 実行中は既定のロックテーブル `__nocobase_seed_lock`（マイグレーションロックと完全同一構造）で同時再入を防止します。待機タイムアウトは既定 `30s`（バックオフ `50ms..500ms`）、保持中は `5s` ごとにハートビートを更新し、異常終了から `30s` 経過で自動引き継ぎします。タイムアウト時は `TaskLockBusyError`（`code: 'TASK_LOCK_BUSY'`、CLI では `DATABASE_LOCKED` に対応）を送出します。

ユーティリティスクリプトやカスタム統合では、`database.createSeeder(options)` または `createSeeder({ database, ...options })` で Seeder を直接駆動できます。

```ts
import { createSeeder } from '@nocobase/db';

const seeder = createSeeder({
  database,
  connection: 'main',
  sources: [
    { packageName: 'my-app', directory: 'database/main/seeds' },
    { packageName: '@acme/plugin-billing', directory: billingSeedsDir },
  ],
  sample: { enabled: false },
  onChecksumMismatch: 'error',
});

const result = await seeder.run();
console.log(result.executed, result.skipped, result.skippedSamples, result.warnings);
```

`Seeder` インスタンスは次の 7 つのメソッドを提供します。

| メソッド | 戻り値 | 動作説明 |
| --- | --- | --- |
| `run()` | `Promise<SeedRunResult>` | ロック保持下で未実行の必須 Seed をすべて実行。`sample.enabled === true` の場合のみ未実行の `sample: true` Seed も同時実行し、`{ executed, skipped, skippedSamples, warnings }` を返す |
| `runSamples()` | `Promise<SeedSampleRunResult>` | `sample.enabled` の設定に関係なく、ロック保持下で未成功（旧版 `skipped` 含む）のすべての `sample: true` Seed を実行し、`{ executed }` を返す |
| `record(entry)` | `Promise<void>` | 非ファイルタスク（`sampleDataToken` など）の履歴レコードを挿入または更新する。コードは実行せず、`checksum` は自動で `entry:<name>` と記録される |
| `repair(options?)` | `Promise<SeedRepairResult>` | `status = 'executed'` レコードのチェックサムを揃える。`options` は `{ dryRun?: boolean }` に対応し、`{ repaired, dryRun }` を返す |
| `history()` | `Promise<SeedHistoryRecord[]>` | 実行順に全履歴レコードを返す。読み取り専用で、履歴テーブルが存在しない場合はテーブルを作成せず `[]` を返す |
| `lock()` | `Promise<TaskLockState \| undefined>` | 現在の Seed ロック状態を読み取る。読み取り専用で、ロックテーブルが存在しない場合はテーブルを作成せず `undefined` を返す |
| `unlock(options?)` | `Promise<TaskLockReleaseResult>` | Seed ロックを解放する。アクティブなロックには `{ force: true }` が必要。`{ released, lock, reason }` を返す |

対となる静的ユーティリティ関数：`loadSeeds(options)` と `validateSeeds(directoryOrOptions)` はデータベースへ接続せずに全 Seed ファイルのエクスポート、命名、一意性、`.manifest.json` の整合性を検証できます。`CreateSeederOptions.taskFilter` を使うと、チェックサム検査用に全ソースを保持したまま今回の実行対象となる未実行サブセットだけを絞り込めます。

---

## Seed とサンプルデータのテスト

### `createDatabaseTest()` による初回書き込み、再実行、トランザクションロールバック、真の冪等性検証

アプリとプラグインのテストでは、`@nocobase/app-testing/server` から統一して `createDatabaseTest()` をインポートします（独立したデータベースパッケージでは `@nocobase/db-testing/vitest` からインポート可能）。静的ファイルの妥当性、初回書き込みと再実行でカスタム項目を上書きしないこと、別履歴テーブル下での真の業務ロジック冪等性、`sample: true` のスイッチ挙動の 4 点を重点的に検証してください。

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

  test('writes required defaults once and stays idempotent without history', async ({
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

    // 管理者が画面上でステータス表示名を変更した状態を再現
    await connection
      .repository('orderStatuses')
      .updateOne({ filter: { code: 'draft' }, values: { title: '下書き中' } });

    // 2. 2 回目実行：履歴によりスキップ
    const second = await seeder.run();
    expect(second.executed).toEqual([]);

    // 3. 空の履歴テーブルでリプレイ：書き込みロジック自体が冪等でありカスタム表示名を上書きしないことを証明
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

    // 4. オンデマンドでサンプル Seed を実行
    const samples = await seeder.runSamples();
    expect(samples.executed).toContain('202612040001_sample_orders');
  });
});
```

失敗時のロールバックを検証したい場合は、一時テストディレクトリに 1 行書き込んだ後に意図的に `throw new Error('boom')` する Seed を配置し、`seeder.run()` がエラーになった後で対象テーブルの行数と `seeder.history()` がいずれも空のまま保たれることをアサーションします。

### `createAppTest()` による `sampleDataToken` アプリ層サンプルの検証

アプリ層サンプルデータは完全なアプリ起動フローと業務 Service に依存するため、`@nocobase/app-testing/server` の `createAppTest()` を使い、隔離テスト用データベース上で `app.sampleData: true` を有効化してエンドツーエンドの結果と台帳レコードを検証します。

```ts
import { createAppTest } from '@nocobase/app-testing/server';
import { sampleDataRecordName } from '@nocobase/app-server/sample-data';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server';
import { describe, expect } from 'vitest';
import { createStandaloneServer } from '../../server/standalone.js';

const test = createAppTest({
  createServer: createStandaloneServer,
  config: {
    app: { sampleData: true },
  },
});

describe('sales sample data', () => {
  test('provisions demo user through Users service and records ledger entry', async ({
    app,
    database,
  }) => {
    const users = app.container.resolve(userManagementServiceToken);
    const page = await users.list({ search: 'alice@example.com' });
    expect(page.items.some((u) => u.email === 'alice@example.com')).toBe(true);

    const history = await database
      .createSeeder({ directory: 'database/main/seeds' })
      .history();
    const record = history.find(
      (item) => item.name === sampleDataRecordName('sales/demo-users'),
    );
    expect(record?.status).toBe('executed');
  });
});
```

`NOCOBASE_TEST_DB_DIALECT=postgres pnpm test ...` を実行すれば、同じ Seed およびサンプルデータのテストスイートを PostgreSQL や MySQL など任意のターゲット方言へシームレスに切り替えて検証できます。隔離テスト設定の詳細は [テスト](../testing.md) を参照してください。
