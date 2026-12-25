---
title: データベースマイグレーション
metaDescription: "NocoBase 3 データベースマイグレーションの完全ガイドおよびリファレンス：ディレクトリ配置、defineMigration と MigrationContext、安全なテーブル変更と既存データ補完、アプリ設定と複数接続の自動実行、全 db CLI コマンド、チェックサムと同時実行ロック機構、プログラマティック Migrator API、隔離テスト。"
---

NocoBase 3 において、**Migration**（データベースマイグレーション）は永続的なテーブル構造の進化と、アップグレード時の既存データ補完を担います。各スキーマ変更は 1 つの不変なマイグレーションファイルに対応し、名前順に実行されて履歴テーブルに記録されます。

始める前に、役割ごとの関連ドキュメントも併せて参照してください。

- フィールド、インデックス、制約、リレーション、ビューの完全な宣言構文は、[コレクションとフィールド](collections.md) を参照してください。
- インストール時の既定データおよび開発環境向けデモデータは、[初期データとサンプルデータ](seeds.md) を参照してください。
- マイグレーション内の一括データ補完で使用するマルチ方言クエリビルダーは、[Query による低レベルクエリ](query.md) を参照してください。
- 複数接続や外部読み取り専用データベースの構成は、[外部データベースの接続](external-databases.md) を参照してください。

---

## ディレクトリ規約、命名および読み込みルール

### ディレクトリ構造と複数接続の配置

アプリのマイグレーションは管理対象データベース接続ごとにディレクトリを分けて配置します。既定接続は `main` です。

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    │   ├── 202612010001_create_order_statuses.ts
    │   └── 202612050001_add_order_status_description.ts
    ├── seeds/
    └── collections/  # マイグレーション実行後に自動生成される Collection キャッシュ（.gitignore 済み）
```

- **接続名の制約**：ディレクトリ名は `server/config/database.ts` で設定した管理対象接続名に対応し、英数字、アンダースコア、ハイフンのみ使用できます（`/^[a-zA-Z0-9_-]+$/`）。ディレクトリを新規作成しても接続は自動登録されません。
- **外部接続でのマイグレーション禁止**：`schemaManagement: 'external'` の接続は外部システムが管理するため、マイグレーションおよび Seed には対応していません。外部接続に対して直接マイグレーションを実行すると `SchemaManagementNotAllowedError` が送出され、`--all` 指定時は外部接続がスキップ扱いになります。
- **型チェック設定**：テンプレートの `database/tsconfig.json` を維持し、マイグレーションファイルがサーバー側の型チェック対象に含まれるようにしてください。

### ファイル検証、排他制約およびグローバル実行順序

`loadMigrations()` はマイグレーションディレクトリを読み込む際に次の厳格な検証を行い、1 つでも満たさない場合はトランザクション開始前に即座に失敗します。

| 検証項目 | ソースコード上のルール | よくある誤り |
| --- | --- | --- |
| 既定のスキャン拡張子 | `.js`、`.mjs`、`.cjs`、`.ts`。ドットファイル（`.manifest.json` など）と `.d.ts` は自動除外 | 補助ユーティリティファイルを `migrations/` 直下に配置する |
| デフォルトエクスポートのマーカー | `export default defineMigration({...})` が必須。ローダーが内部 Symbol マーカーを検証 | `defineMigration()` の戻り値ではなくプレーンオブジェクトをエクスポートする |
| ファイル名と `name` の一致 | `name` は空でない文字列であり、拡張子を除いたファイル名と完全一致する必要がある | ファイル名を変更した後に `name` の同期更新を忘れる |
| グローバル一意性 | 同一接続内で、アプリと全プラグインを統合した `name` が重複してはならない | 2 つのソースが同名のマイグレーションファイルを宣言する |
| `down` と `irreversible` の排他 | `down(context)` を定義する**か** `irreversible: true` を設定する必要がある。**両方省略も両方同時指定も不可** | `down()` を書いたうえで `irreversible: true` も付ける |
| `transaction` の値 | `true`、`false`、`'auto'`、または省略のみ許可 | その他の文字列やオブジェクトを渡す |

**グローバル実行順序**：同一接続上にあるアプリ本体、名前付き接続向けの提供分、および有効な全プラグインのマイグレーションは読み込み段階で統合され、`a.name.localeCompare(b.name)` で全体ソートされます。**プラグインの登録順はマイグレーションの実行順を決定しません**。`packageName` は履歴テーブルの帰属記録、警告メッセージ、ソース欠損時のダウングレード判定にのみ使われます。ソースをまたいで順序を確定させるため、固定長のタイムスタンプ接頭辞（例：`202612010001_<slug>`）を使用してください。

### 不変原則と旧ディレクトリ互換

- **実行済みファイルは不変として扱う**：マイグレーションがメインブランチへマージされたり共有環境で実行されたりした後は、そのロジックを直接編集したり、既存履歴の途中に古いタイムスタンプを割り込ませたりしないでください。後続の変更はすべて、より新しいタイムスタンプのマイグレーションファイルとして追加します。
- **旧ディレクトリ配置との互換性**：既定接続で `directory` や `sources` を明示設定しておらず、ディスク上に旧来の `database/migrations/` のみが存在する場合、アプリは自動的にそのパスを互換読み込みします。ただし、**旧来の `database/migrations/` と新しい `database/<default>/migrations/` が同時に存在する場合**は、計画段階で即座にエラーとなり、明示的なディレクトリ設定または旧ディレクトリからの移行を求めます。

---

## defineMigration() と MigrationContext

### マイグレーション定義オプション

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612010001_create_order_statuses',
  transaction: 'auto',
  async up({ builder }) {
    await builder.createCollection('orderStatuses', (collection) => {
      collection.string('code', { length: 32 }).primary().notNull();
      collection.string('title', { length: 100 }).notNull();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orderStatuses');
  },
});
```

`MigrationDefinition` がサポートする全フィールドは次のとおりです。

| オプション | 型 | 必須 | 説明 |
| --- | --- | --- | --- |
| `name` | `string` | はい | マイグレーションの一意識別子。拡張子を除いたファイル名と完全一致する必要がある |
| `up` | `(ctx: MigrationContext) => Promise<void>` | はい | 前方アップグレード処理 |
| `down` | `(ctx: MigrationContext) => Promise<void>` | `irreversible` との二者択一 | ロールバック処理。`down` を宣言した場合は `irreversible: true` を設定してはならない |
| `irreversible` | `boolean` | `down` との二者択一 | 不可逆なデータ削除や構造再編の場合は `true` を指定して `down` を省略する。このマイグレーションを含むバッチをロールバックしようとするとエラーで中断される |
| `transaction` | `true \| false \| 'auto'` | いいえ（既定 `'auto'`） | マイグレーション単位のトランザクションでラップするかどうかを制御する。DB がトランザクション内実行を禁止する DDL を実行する場合は明示的に `false` を設定する |
| `shouldRun` | `(ctx: MigrationContext) => boolean \| Promise<boolean>` | いいえ | 未実行の待機中マイグレーションに対してのみ評価される。`false` を返すとスキップされ、履歴テーブルにも書き込まれない |

### MigrationContext のプロパティと境界

`up(context)`、`down(context)`、`shouldRun(context)` に渡される `MigrationContext` は、次の制限付き機能を提供します。

| プロパティ | 型 | 用途と使用境界 |
| --- | --- | --- |
| `builder` | `CollectionBuilder` | テーブル作成、変更、列削除、インデックス、制約、リレーション、ビュー変更の唯一の入口 |
| `query` | `QueryAdapter` | 既存データ補完と一括変換の既定の入口。接続の命名規則に従って動作し、将来の Collection メタデータと疎結合を保つ |
| `repository(name)` | `(collection: string) => Repository` | 現在のマイグレーション接続に紐づく Repository。書き込み時に `onRepositoryMutation` イベントを**発火しない**。`query` で表現できない場合のみ `up()` で慎重に使用し、`down()` では依存しない |
| `connection` | `MigrationConnection` | 制限付き接続オブジェクト。`name`、`driver`、`dialect`、`capabilities`、`client()`、`notifySchemaChange()` を持ち、`collections` と `collectionMetadata` は公開しない |
| `config` | `DatabaseTaskConfig` | 読み取り専用のアプリ設定スナップショット（ドット区切りパス形式の `config.get(key)` のみ提供） |
| `container` | `ServiceResolver` | 制限付きサービスリゾルバ。アプリ実行時は**許可リスト内の 2 つの Token のみ解決可能**で、その他のサービスは一律拒否される |
| `parameters` | `Readonly<Record<string, string>> \| undefined` | マイグレーションソースで宣言された不変ターゲットパラメータ（履歴識別ハッシュに含まれる） |
| `configuration` | `readonly Readonly<Record<string, unknown>>[] \| undefined` | マイグレーションソースで宣言された実行時適用性設定（履歴識別ハッシュには含まれない） |

**アプリ層 `container` の 2 Token 許可リスト**：アプリ層がマイグレーションおよび Seed を実行する際は、`createTaskServiceResolver` でサービスコンテナをラップし、**次の 2 つの基盤 Token のみを許可**します。

- `idGeneratorToken`（`@nocobase/app-server/id-generator`）：データ補完時に分散主キーを生成します。
- `secretsServiceToken`（`@nocobase/app-server/secrets`）：フィールド移行やテーブル移動時に、旧ロケーションの付加データを含む暗号文を再ラップします。

マイグレーション内で `container.resolve(databaseManagerToken)` や業務サービスを解決しようとすると即座に `Service "..." is not allowed in migrations or seeds.` が送出され、現在のトランザクション接続の迂回や未起動の業務サービスへの依存を防止します。

```ts
import { idGeneratorToken } from '@nocobase/app-server/id-generator';
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612020001_backfill_external_ids',
  async up({ container, query }) {
    const ids = container.resolve(idGeneratorToken);
    const rows = await query
      .selectFrom('orders')
      .select(['id'])
      .where('externalId', 'is', null)
      .execute();

    for (const row of rows) {
      await query
        .updateTable('orders')
        .set({ externalId: String(ids.next()) })
        .where('id', '=', row.id)
        .execute();
    }
  },
  irreversible: true,
});
```

### トランザクション分離、スキーマキャッシュ更新および shouldRun() の意味論

**マイグレーション単位の独立トランザクションとキャッシュ分離**：

- **1 マイグレーションにつき 1 トランザクション**：`transaction: 'auto'`（既定）でも `transaction: true` でも、エンジンは**各マイグレーションごとに**個別の `connection.transaction(..., { collectionCache: 'isolated' })` を開始し、`up()` と `__nocobase_migrations` への挿入（または `down()` と履歴削除）を同一トランザクション内で実行します。同一バッチに複数件あり 2 件目で失敗した場合、1 件目のコミット済み履歴と構造変更は有効なまま残り、次回実行時は 2 件目から再開されます。
- **失敗後のキャッシュ無効化**：トランザクションがロールバックされてプール接続が解放された後、エンジンは追加で `connection.notifySchemaChange()` を 1 回発火し、後続処理が中途半端な Collection メタデータや物理スキーマを参照しないようにします。
- **`transaction: false` のリスク**：`connection.transaction()` をスキップし、`connection.notifySchemaChange()` のみで実行をラップします。途中でエラーが発生しても、それ以前にコミットされた DDL/DML は自動ロールバックされず履歴テーブルにも記録されないため、次回実行時に同じファイルが再実行されます。したがって各ステップの冪等性を必ず担保してください。

**`shouldRun(context)` の正確な動作**：

- **評価タイミング**：履歴テーブルに未記録の実行待ちマイグレーションに対してのみ、**マイグレーションロックを取得済みで、`up` トランザクションを開始する前**に呼び出されます。
- **戻り値の検証**：厳密な `boolean` を返す必要があり、非ブール値を返すと即座にエラーを送出して中断します。
- **読み取り専用制約**：`shouldRun()` は設定確認、テーブル存在確認、環境条件判定などの読み取り専用チェックのみにとどめ、業務データの書き込みやテーブル構造の変更を行わないでください。
- **スキップの意味論**：`false` を返した場合、そのマイグレーションは `result.skipped` に計上され、**`__nocobase_migrations` へ書き込まれず、`batch` も増加しません**。次回のマイグレーション実行時に再評価されます。
- **評価されない 2 つのケース**：`--dry-run` はソースと履歴テーブルの差分比較のみを行い、**`shouldRun()` を実行しません**（そのため `false` を返すマイグレーションも `--dry-run` の一覧では実行待ちとして表示されます）。また、`rollback()` も **`shouldRun()` を無視**し、履歴レコードに従って直接 `down()` を実行します。

---

## よくあるスキーマ進化とデータ補完パターン

### テーブル作成と列の追加、変更、削除

テーブル作成後、後続の開発で NULL 許容フィールドやインデックスを追加する場合は、新しいマイグレーションで `builder.alterCollection()` または単機能ショートカット（`builder.dropField()`、`builder.addIndex()` など）を呼び出します。

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612050001_add_order_status_description',
  async up({ builder }) {
    await builder.alterCollection('orderStatuses', (collection) => {
      collection.text('description').nullable();
      collection.integer('sortOrder').notNull().defaultTo(0);
      collection.index(['sortOrder'], { name: 'idx_order_statuses_sort' });
    });
  },
  async down({ builder }) {
    await builder.alterCollection('orderStatuses', (collection) => {
      collection.dropIndex('idx_order_statuses_sort');
      collection.dropFields('description', 'sortOrder');
    });
  },
});
```

### NOT NULL 列の追加と既存データ補完

既存データがあるテーブルに必須列（`notNull()`）を追加する際は、既存行が存在する状態で既定値なしの NOT NULL 列を直接追加しないでください。また、データ補完後に再び `collection.string(...)` を呼び出しても**いけません**（再度 `ADD COLUMN` が生成され、重複列エラーになります）。

標準の 3 ステップパターンは、**まず NULL 許容列として追加し、次に `query` で既存行を補完し、最後に `alterField` で NOT NULL 化と既定値設定を行う**手順です。

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612060001_add_order_currency',
  async up({ builder, query }) {
    // 1. まず NULL 許容列としてフィールドを追加
    await builder.alterCollection('orders', (collection) => {
      collection.string('currency', { length: 16 }).nullable();
    });

    // 2. 既存レコードに既定値を補完
    await query
      .updateTable('orders')
      .set({ currency: 'USD' })
      .where('currency', 'is', null)
      .execute();

    // 3. alterField で NOT NULL へ切り替え既定値を設定（collection.string を再呼び出ししない）
    await builder.alterField('orders', 'currency', {
      type: 'string',
      length: 16,
      nullable: false,
      defaultValue: 'USD',
    });
  },
  async down({ builder }) {
    await builder.dropField('orders', 'currency');
  },
});
```

**フィールド名変更のマイグレーション**：`CollectionBuilder` には独立した `renameField` メソッドがありません。既存データを保持したまま列名を改名する場合も同様に、新しい NULL 許容列を追加し、バッチ単位で旧列から新列へ値をコピーし、必要に応じて `alterField` で NOT NULL へ切り替え、最後に `dropField` で旧列を削除する流れを取ります（`where` なしで全行を更新する場合は、`query.updateTable()` に明示的に `.allowAllRows()` をチェーンする必要があります）。元に戻せないデータ統合や列削除を伴う場合は、直接 `irreversible: true` を設定して `down()` を省略してください。

### query と repository() の使い分け境界

| 観点 | `query`（既定の推奨） | `repository(name)`（必要時のみ使用） |
| --- | --- | --- |
| 結合リスク | 接続レベルの命名規約（`underscored`、`tablePrefix`）のみに依存し、将来の Collection メタデータに依存しないため長期的に自己完結する | 実行時の Collection 定義からフィールドとリレーションを解決するため、将来の構造変更によって古いマイグレーションの前提とずれる可能性がある |
| 適した用途 | 大半の既存データ補完、ステータス値変換、一括クリーンアップ、複数テーブルにまたがる集合更新 | マルチ方言での値エンコードおよびデコード（`json`、`boolean`、日時など）、Collection 単位のローカル命名上書き、リレーション書き込み |
| `down()` での使用 | 許可 | **非推奨**：ロールバック時には現在の Collection 定義が過去の構造から乖離していることが多い |
| Repository イベント | `onRepositoryMutation` を発火しない | **同じく発火しない**（内部で `unobservedRepository` によりサイレントにラップされる） |

マイグレーションはアプリのインストールまたはアップグレード段階で実行され、業務リスナーが依存するサービスはまだ起動していない可能性があるため、マイグレーション内では `query` と `repository()` のいずれを使っても [データ変更イベント](events.md) は配信されません。やむを得ず `repository()` を使う場合は、`query` では表現できない理由をコメントに残すことを推奨します。

### 非トランザクション DDL と冪等な記述

一部のデータベースエンジンにはトランザクション内 DDL に対する厳格な制限があります。

- **PostgreSQL でトランザクション内実行が禁止されている文**：`CREATE INDEX CONCURRENTLY` や `ALTER TYPE ... ADD VALUE` などは、必ず `transaction: false` を宣言してください。
- **MySQL と Oracle の暗黙的コミット**：これらの方言では大半の DDL 文で現在のトランザクションが暗黙的にコミットされるため、`transaction` が `'auto'` または `true` であっても、後続の DDL が失敗した際に先行 DDL をロールバックできません。

`transaction: false` や複数ステップの DDL を含むマイグレーションを書く場合は、実行前に `builder.getCollection()` で現在状態を確認し、中断後に再実行しても安全な構成にしてください。

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612090001_create_orders_status_index_concurrently',
  transaction: false,
  async up({ connection }) {
    if (connection.dialect !== 'postgres') return;
    const knex = await connection.client<import('knex').Knex>();
    await knex.raw(
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_status_created ON orders (status, created_at)',
    );
  },
  async down({ connection }) {
    if (connection.dialect !== 'postgres') return;
    const knex = await connection.client<import('knex').Knex>();
    await knex.raw(
      'DROP INDEX CONCURRENTLY IF EXISTS idx_orders_status_created',
    );
  },
});
```

---

## アプリ設定と起動時自動実行

### `connections.<name>.migrations` の全設定項目

マイグレーション設定は、接続ごとに `server/config/database.ts` または `config.yml` の `database.connections.<name>.migrations` 配下へ宣言します。トップレベルの `database.migrations` は `@deprecated` とマークされています（既定接続のみ対象で移行期間中のみ維持されます。新規プロジェクトでは使用せず、接続レベルの `directory` や `sources` と競合する設定も行わないでください）。

```yaml
# config.yml
database:
  connections:
    main:
      migrations:
        autoRun: false # 本番リリース前に別パイプラインで db apply を実行する場合は起動時自動実行を無効化
        onChecksumMismatch: error
        onMissingSource: warn
    analytics:
      migrations:
        autoRun: true # 既定以外の管理対象接続は既定 false。必要に応じて起動時自動実行を有効化
        tableName: __analytics_migrations
        lockTableName: __analytics_migration_lock
```

`AppDatabaseMigrationConfig` がサポートする全設定項目は次のとおりです。

| 設定項目 | 型 | 既定値 | 説明 |
| --- | --- | --- | --- |
| `directory` | `string` | `database/<connection>/migrations` | マイグレーションディレクトリのパス（相対パスはアプリルート基準で解決）。`sources` とは排他 |
| `sources` | `readonly MigrationSource[]` | 未設定 | 複数のアプリ側マイグレーションソースを明示宣言。`directory` とは排他 |
| `packageName` | `string` | アプリの `package.json` の `name` | 履歴テーブルの `package_name` 列に記録されるアプリ識別子 |
| `autoRun` | `boolean` | 既定接続は `true`、その他は `false` | アプリ起動時に `DatabaseProvider.boot()` が当該接続のマイグレーションを自動実行するかどうかを制御 |
| `tableName` | `string` | `'__nocobase_migrations'` | マイグレーション履歴テーブル名のカスタマイズ |
| `lockTableName` | `string` | `'__nocobase_migration_lock'` | マイグレーション同時実行ロックテーブル名のカスタマイズ |
| `extensions` | `readonly string[]` | `['.js', '.mjs', '.cjs', '.ts']` | 読み込みを許可するファイル拡張子一覧 |
| `onChecksumMismatch` | `'warn' \| 'error'` | `'warn'` | 実行済みマイグレーションのソースチェックサムが変化した場合の扱い |
| `onMissingSource` | `'warn' \| 'error'` | `'warn'` | 参加パッケージの実行済みマイグレーションに対応するソースファイルが欠損している場合の扱い（ダウングレード遮断は除く、後述） |

> `directory` または `sources` を明示設定したにもかかわらず対象ディレクトリがディスク上に存在しない場合、履歴テーブルにそのパッケージの実行記録がまだなければ設定エラーとしてデータベース接続前に即座に失敗します。すでにそのパッケージの実行記録が履歴テーブルにある場合は、`onMissingSource` ポリシーに委ねられます。

### 起動時の実行順序、複数接続およびプラグイン提供分の統合

アプリ起動時、`DatabaseProvider.boot()` は確定的な順序で管理対象タスクを計画して実行します。

1. **接続順**：既定接続（`database.default`、未設定時は `connections` の最初のキー）が最優先となり、残りの管理対象接続は接続名のアルファベット順に実行されます。
2. **接続内の順序**：各接続では必ず未実行マイグレーションをすべて完了させた後に、未実行 Seed を実行します。
3. **ソースの統合**：プランナーはアプリ自身のマイグレーションソースと、プラグインが標準機構を通じて提供するマイグレーションソースを同一のタスク計画へ自動統合します（プラグインは既定で既定接続に紐づきますが、アプリ側で設定済みの名前付き管理対象接続へ明示バインドすることも可能です）。そのため `config.yml` を上書きしてもプラグインのマイグレーションが暗黙に欠落することはありません。
4. **警告の出力**：自動起動フェーズには対話端末がないため、`'warn'` ポリシーで通過したチェックサム不整合やソース欠損の警告はすべて `database` サブロガー（`loggingToken`）へ出力されます。

単一インスタンスの開発環境や小規模デプロイでは、既定接続の `autoRun: true` のままでそのまま利用できます。本番環境のマルチレプリカ展開や承認を伴う段階リリースでは、`config.yml` で `autoRun` を `false` にし、デプロイパイプラインのリリース前工程で `pnpm nocobase db apply --dry-run` と `pnpm nocobase db apply` を明示実行することを推奨します。

### 開発時の collections キャッシュ更新と本番 dist での挙動

マイグレーション実行でテーブル構造が変わった後、NocoBase は実行モードに応じて `.gitignore` 対象の `database/<connection>/collections/` キャッシュディレクトリを更新するかどうかを決定します。

- **開発モード**（`pnpm dev` およびソースディレクトリの CLI）：`nocobase dev` は現在のアプリプロセスに `NOCOBASE_COLLECTIONS_REFRESH=<アプリルート>` を注入し、起動時の自動マイグレーションで構造が変わると該当接続の `collections/` キャッシュを自動更新します。ソースディレクトリで `db apply`、`db rollback`、`db redo`、`db reset` を実行する際は既定で `--collections` が有効になっており、`--no-collections` でスキップしたり、事後に `pnpm nocobase collections generate --connection main` で再生成したりできます。
- **本番デプロイモード**（ビルド成果物 `dist/`）：`--collections` を指定しても、デプロイ成果物ディレクトリ配下に **`collections/` キャッシュファイルを書き出すことは決してありません**。これにより、読み取り専用またはバージョン管理されたリリースディレクトリの汚染を防ぎます。

---

## CLI 運用コマンドリファレンス

### コマンド一覧と引数マトリクス

以下のコマンドはすべてアプリルートで実行します。いずれも機械可読な `--json` 出力に対応しており、実際の変更が発生しなかった場合は CLI ステータスが `success-noop` となります。

| コマンド | 役割 | 対応引数 |
| --- | --- | --- |
| `pnpm nocobase db apply` | 起動時と同じ順序で未実行マイグレーションと必須 Seed を実行。実行前に設定済み全接続の本番ドライバ依存関係を検証 | `--connection <name>`、`--all`、`--collections` / `--no-collections`、`--dry-run`、`--json` |
| `pnpm nocobase db rollback` | **直近 1 バッチ**（`batch`）の全マイグレーションをロールバック。逆順に `down()` を実行し該当履歴レコードを削除 | `--connection <name>`、`--all`、`--collections` / `--no-collections`、`--dry-run`、`--force`、`--json` |
| `pnpm nocobase db redo` | 直近 1 バッチのマイグレーションをロールバックした後、未実行のマイグレーションと Seed を再実行 | `--connection <name>`、`--all`、`--collections` / `--no-collections`、`--dry-run`、`--force`、`--json` |
| `pnpm nocobase db repair` | 現在のソースに合わせてドリフトしたマイグレーションおよび Seed 履歴のチェックサムを書き換える。**マイグレーションコードの実行やスキーマ変更は一切行わない** | `--connection <name>`、`--all`、`--dry-run`、`--force`、`--json` |
| `pnpm nocobase db reset` | 選択した管理対象接続の管理対象スキーマオブジェクト（履歴テーブル含む）をすべて削除し、空の DB から全マイグレーションと Seed を再実行 | `--connection <name>`、`--all`、`--collections` / `--no-collections`、`--dry-run`、`--force`、`--json` |
| `pnpm nocobase db unlock` | マイグレーションロックおよび Seed ロックの確認と解放。既定では期限切れロックのみ解放し、`--force` でハートビート継続中のアクティブなロックも強制解放可能 | `--connection <name>`、`--all`、`--force`、`--json` |

> 注意：`db rollback` には **`--steps` 引数はありません**。最小ロールバック単位は常に直近 1 `batch` 固定であり、`--connection` と `--all` は排他です。現在のスキーマとメタデータの整合確認だけを行いたい場合は、`pnpm nocobase config check` と `pnpm nocobase collections doctor --connection main` を併用してください。

よく使う運用コマンドの組み合わせ：

```bash
# 1. リリース前に設定、接続、実行計画を検証（ロック取得なし、テーブル作成なし、書き込みなし）
pnpm nocobase config check
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main --dry-run --json

# 2. 既定接続または全管理対象接続へ正式適用
pnpm nocobase db apply
pnpm nocobase db apply --all

# 3. 生成済み Collection キャッシュの整合性を検証
pnpm nocobase collections generate --connection main --check
pnpm nocobase collections doctor --connection main
```

### `--dry-run`、`--json` および CI 確認保護

- **`--dry-run` は完全に読み取り専用**：`db apply`、`rollback`、`redo`、`repair`、`reset` の `--dry-run` は同時実行ロックを取得せず、空のデータベースに `__nocobase_migrations` や `__nocobase_migration_lock` テーブルを自動作成することもありません。`--json` 指定時は `dryRun: true` と接続別およびタスク別の `plan` 配列（`action` は `'apply' | 'reset' | 'rollback' | 'repair' | 'skip'`）を返します。
- **対話確認と `--force`**：`rollback`、`redo`、`repair`、`reset` の 4 つの変更系または破壊的コマンドは、対話端末では影響を受ける接続、マイグレーション名、所属パッケージを一覧表示して確認を求めます（拒否時はエラーコード `CANCELLED`）。CI や非対話端末で `--force` を付けずに実行すると即座に拒否され、エラーコード `FORCE_REQUIRED` とともに `error.details.plan` に完全な計画が含まれるため、自動化フローで事前確認したうえで実行を許可できます。
- **主な CLI エラーコード**：ロック取得タイムアウトは `DATABASE_LOCKED`、マイグレーション実行失敗は `DATABASE_TASK_FAILED`（完了済みおよび失敗項目の一覧付き）を返します。

### チェックサムドリフトへの対処：`db repair` と `db redo` の選び方

実行済みマイグレーションのソースファイルが変更されると、次回マイグレーション実行時にチェックサムドリフトが報告されます。状況に応じて次のいずれかを選択してください。

| 状況 | 推奨コマンド | 実際の挙動 |
| --- | --- | --- |
| コード整形、コメント修正、型インポート調整のみで、**生成されるテーブル構造とデータ意味論が完全に同一** | `pnpm nocobase db repair` | まず `--dry-run` でドリフト一覧を確認した後、CAS（Compare-And-Swap）条件付き更新で履歴テーブルの `checksum` を現在のソースハッシュに揃える。**`up()` や `down()` は実行せず、業務テーブルも変更しない**。ソース欠損の履歴レコードは削除しない |
| **未マージの開発ブランチ**で直近バッチのマイグレーションの建表や補完ロジックを書き換え、新しいロジックで再実行したい | `pnpm nocobase db redo` | 直近 1 バッチをロールバックしてから、マイグレーションと未実行 Seed を再実行する（記録済みの Seed は再実行されない） |
| マイグレーションが**メインブランチへマージ済み、または共有環境や本番環境で実行済み**であり、追加の構造変更が必要 | 新しいマイグレーションファイルを追加 + `pnpm nocobase db apply` | 既存マイグレーションの不変性を維持し、新しいマイグレーションで前方に進化させる |

### ロールバックと再構築のリスク境界

- **`db rollback` はバッチ単位で一括ロールバック**：履歴テーブルは 1 回の `apply` で実行された全マイグレーションを同一 `batch` として記録します。直近バッチにアプリのマイグレーションとプラグインのマイグレーションが混在している場合、`rollback` は `id` 降順で**それらを 1 つの単位としてすべてロールバック**し、確認プロンプトに各マイグレーションと `packageName` を列挙します。ロールバック対象バッチ内にソース欠損、`irreversible: true` 指定、または `down()` 未定義のマイグレーションが 1 つでもある場合、どの `down()` も実行する前にエラーで全体が中断されます。ロールバック時に Seed は再実行されません。
- **`db reset` は `down()` を呼ばず接続横断ロールバックもしない**：`db reset` は選択された全管理対象接続の管理対象スキーマオブジェクトを先に削除し、その後接続順にマイグレーションと Seed を実行します。`--all` 使用時に後ろの接続のリセットやマイグレーションが失敗しても、先にリセット済みの接続は元に戻りません。開発およびテスト環境専用として使用してください。

---

## 履歴テーブル、チェックサムおよび同時実行ロック機構

### `__nocobase_migrations` テーブル構造と `.manifest.json` フィンガープリント

マイグレーションが成功するたび、エンジンは同一トランザクション内で既定の履歴テーブル `__nocobase_migrations` にレコードを記録します。

| 列名 | 型 | 制約 | 説明 |
| --- | --- | --- | --- |
| `id` | 自動採番整数 | 主キー | 増加連番。同一バッチをロールバックする際は `id` 降順で `down()` を実行 |
| `package_name` | `varchar(191)` | NOT NULL | 提供元パッケージ名（アプリ名またはプラグインパッケージ名） |
| `name` | `varchar(191)` | NOT NULL、一意 | マイグレーションの完全識別子（`parameters` 指定時は `_<sha256>` 接尾辞を含む） |
| `batch` | 整数 | NOT NULL | 実行バッチ番号。新たに 1 件以上のマイグレーションが実行されるたびに `1` 増加 |
| `checksum` | `varchar(128)` | NOT NULL | 64 桁の SHA-256 16 進ハッシュ |
| `executed_at` | `datetime` | NOT NULL | 実行完了時刻 |
| `duration_ms` | 整数 | NULL 許容 | `up()` の所要時間（ミリ秒） |

**ソース状態とビルド公開済みパッケージのフィンガープリント**（`.manifest.json`）：

- **ソース状態**（`.ts` または未パッケージ JS）：マイグレーションファイルの内容から直接 SHA-256 を算出して `checksum` とします。
- **ビルドおよび公開されたプラグインパッケージ**：ビルド出力ディレクトリに `.manifest.json`（`version: 1`）が生成され、コンパイル済みの各 `.js`/`.mjs`/`.cjs` ファイル末尾に `// @nocobase/task-manifest v1` マーカーが付与されます。ローダーはモジュールをインポートする前に各ファイルの `artifactChecksum` を検証し（成果物の改ざんやビルド漏れを防止）、履歴テーブルへの書き込みと比較には `sourceChecksum`（元ソースのハッシュ）を用いることで、開発時と本番ビルド時で同一マイグレーションのチェックサムが一致するようにします。古い DB に manifest 導入以前の成果物ハッシュ（`legacyChecksum`）が記録されている場合は、検証通過後にロック保持下で自動的に `sourceChecksum` へその場アップグレードされ、誤検知を防ぎます。

### `onChecksumMismatch` と `onMissingSource`

| 状況 | `'warn'`（既定） | `'error'` | 例外および強制遮断ルール |
| --- | --- | --- | --- |
| 実行済みマイグレーションのソースチェックサムが変化（`onChecksumMismatch`） | `result.warnings` と `database` ログに出力して続行 | エラーを送出して中断し、確認のうえ `nocobase db repair` の実行を案内 | `rollback` は**ロールバック対象バッチ内**のチェックサムドリフトのみ `'error'` で遮断し、それ以前のバッチのドリフトは警告のみ記録 |
| 参加パッケージの実行済みマイグレーションにソースファイルがない（`onMissingSource`） | 履歴レコードを保持し、`result.warnings` に出力して続行 | エラーを送出して中断 | **ポリシーに関係なく発動する 2 つの強制遮断**：1）履歴レコードのタイムスタンプ接頭辞（`name.split('_', 1)[0]`）が**そのパッケージの最新ソースより新しい場合**は、常に `The database is newer than the code` を送出してダウングレードを遮断。2）`rollback` 対象バッチにソース欠損が 1 件でもあれば必ずエラー |

### `__nocobase_migration_lock` 同時実行ロック、ハートビート引き継ぎおよび障害対応

複数インスタンスの同時起動や手動コマンドと自動デプロイが重なった場合、エンジンは既定のロックテーブル `__nocobase_migration_lock`（固定単一行 `id = 1`）を用いて、同一接続上で同時に 1 つのマイグレーションのみが動作することを保証します。

- **ロック構造とプロセス内分離**：ロックテーブルには `locked_by`（`<pid>:<timestamp>:<random>`）、`locked_at`、`heartbeat_at` が記録されます。さらにプロセス内では `WeakMap` により `DatabaseConnection` インスタンス単位でロック所有権を分離しているため、同一プロセスに 2 つの独立アプリを埋め込んだ場合や並列テストがそれぞれ `main` に接続しても相互に誤エラーにならず、同一の物理 DB を指す 2 つの接続同士はロックテーブル経由で直列化されます。
- **待機、ハートビート、自動引き継ぎ**：
  - ロック取得の待機タイムアウトは既定で **`30s`**（`DEFAULT_TASK_LOCK_ACQUIRE_TIMEOUT_MS`、指数バックオフ間隔 `50ms` から `500ms`）です。
  - ロック保持中は **`5s`** ごとにハートビートを更新します（`TASK_LOCK_HEARTBEAT_INTERVAL_MS`）。
  - `SIGKILL`、コンテナ強制終了、ホスト障害などでプロセスが異常中断し、ハートビート停止から **`30s`**（`TASK_LOCK_EXPIRY_MS`）を超過すると、次回実行が期限切れロックを自動引き継ぎします（1 回の取得試行につき最大 3 回まで引き継ぎ、`onStaleLock` コールバックへ通知）。
- **ロック競合エラーと手動トラブルシュート**：待機タイムアウトまたは同一プロセス内の再入時には `TaskLockBusyError`（`code: 'TASK_LOCK_BUSY'`、パッケージ境界をまたぐ判定は `isTaskLockBusyError(error)` を使用）が送出されます。期限切れを待たずに状態確認や解放を行いたい場合は次を実行します。

```bash
# 現在のロック状態を確認。期限切れなら自動解放され、ハートビート継続中なら保持者情報のみ報告
pnpm nocobase db unlock --connection main --json

# 元プロセスが完全に終了しており、ハートビート未タイムアウトであることを確認した場合にのみ --force で強制解放
pnpm nocobase db unlock --connection main --force
```

> 別のマイグレーションプロセスが実行中であるにもかかわらず `db unlock --force` を実行してはなりません。2 つのマイグレーションが同一データベースを同時に変更してしまう危険があります。

---

## プログラマティック Migrator API とパラメータ化マイグレーションソース

### `createMigrator()` オプションと 7 つのコアメソッド

低レベルライブラリ開発、スクリプト、カスタムテストでは、`database.createMigrator(options)` または `createMigrator({ database, ...options })` からマイグレーションエンジンを直接駆動できます。

```ts
import { createMigrator, isTaskLockBusyError } from '@nocobase/db';

const migrator = createMigrator({
  database,
  connection: 'main',
  sources: [
    { packageName: 'my-app', directory: 'database/main/migrations' },
    { packageName: '@acme/plugin-billing', directory: billingMigrationsDir },
  ],
  tableName: '__nocobase_migrations',
  lockTableName: '__nocobase_migration_lock',
  lockAcquireTimeoutMs: 30_000,
  onChecksumMismatch: 'error',
  onMissingSource: 'warn',
  onStaleLock: (takeover) => {
    console.warn('Took over stale migration lock:', takeover);
  },
});

try {
  const result = await migrator.latest();
  console.log(result.batch, result.executed, result.skipped, result.warnings);
} catch (error) {
  if (isTaskLockBusyError(error)) {
    console.error('Locked by:', error.lockedBy, 'expired:', error.expired);
  }
  throw error;
}
```

`Migrator` インスタンスは次の 7 つのメソッドを提供します。

| メソッド | 戻り値 | 動作説明 |
| --- | --- | --- |
| `latest()` | `Promise<MigrationRunResult>` | ソート順ですべての未実行マイグレーションを実行し、`{ batch, executed, skipped, warnings }` を返す |
| `upTo(name)` | `Promise<MigrationRunResult>` | 指定したマイグレーション（そのマイグレーションを含む）までの未実行マイグレーションを実行する。対象名が見つからない場合はエラー |
| `rollback(options?)` | `Promise<MigrationRollbackResult>` | 直近 1 バッチをロールバックする。`options` は `{ dryRun?: boolean }` のみ対応し、`{ batch, rolledBack, records, warnings, dryRun }` を返す |
| `repair(options?)` | `Promise<MigrationRepairResult>` | CAS で履歴テーブルのドリフト済みチェックサムを現在ソースに揃える。`options` は `{ dryRun?: boolean }` に対応し、`{ repaired, dryRun }` を返す |
| `history()` | `Promise<MigrationHistoryRecord[]>` | 実行順に履歴レコードを返す。**読み取り専用**で、履歴テーブルが存在しない場合はテーブルを作成せず `[]` を返す |
| `lock()` | `Promise<TaskLockState \| undefined>` | 現在のロック状態（`expired` を含む）を読み取る。**読み取り専用**で、ロックテーブルが存在しない場合はテーブルを作成せず `undefined` を返す |
| `unlock(options?)` | `Promise<TaskLockReleaseResult>` | ロック行を解放する。期限切れ前のアクティブなロックには `{ force: true }` が必要。`{ released, lock, reason }` を返す |

独自のブートストラップ処理で同じデータベースタスクリースを再利用したい場合は、`@nocobase/db` からエクスポートされる `withDatabaseTaskLock(connection, options, execute)` を使用できます。

### `loadMigrations()`、`validateMigrations()` および `taskFilter`

- `loadMigrations(options)`：マイグレーションファイルをスキャン、検証、ソートして `LoadedMigration[]` を返します。**データベースへ接続せず、マイグレーションも実行しません**。
- `validateMigrations(directoryOrOptions)`：`loadMigrations()` の便利なエイリアスです。CI の静的検証やユニットテストでよく使われ、データベース依存なしでエクスポート漏れ、ファイル名不一致、重複名、`down` と `irreversible` の競合、`.manifest.json` 破損を早期検出できます。
- `taskFilter`：`CreateMigratorOptions.taskFilter` を使うと、**履歴検証のために全ソースを保持したまま**、今回の実行対象となる未実行マイグレーションのサブセットだけを絞り込めます（ソース欠損警告を発生させずに段階適用するフレームワーク級オーケストレーターに適しています）。

### `parameters` による識別分離と `configuration` 適用性設定

基盤プラグインが同一接続上の複数のターゲットテーブル接頭辞やインスタンスに対して同じマイグレーションディレクトリを再利用したい場合、`MigrationSource` に次の 2 つの追加フィールドを宣言できます。

- **`parameters: Readonly<Record<string, string>>`**（不変ターゲットパラメータ）：すべての値が文字列である必要があります。ローダーはキー名順にソートして JSON シリアライズし、SHA-256 を算出して `<migration.name>_<sha256>` を履歴テーブルへ保存する最終 `name` として結合し、`MigrationContext.parameters` へそのまま渡します。パラメータセットが異なれば履歴レコードは衝突しません。
- **`configuration: readonly Readonly<Record<string, unknown>>[]`**（実行時適用性設定）：`MigrationContext.configuration` へそのまま渡され、通常は `shouldRun(context)` と組み合わせて特定の基盤テーブルを導入すべきかどうかを判定します。履歴テーブルの識別ハッシュには**含まれません**。

---

## マイグレーションのテスト

### `describeMigration()` と `verifyMigration()` による完全なアップグレードおよびロールバック検証

`@nocobase/app-testing/server`（および下層の `@nocobase/db-testing/vitest`）は、マイグレーションのクローズドループ検証専用ヘルパー `describeMigration(name, options)` と `verifyMigration(name, options)` を提供しています。

対象のマイグレーションごとに、隔離されたテスト用データベース上で**次の 5 段階のクローズドループ検証を自動実行**します。

1. `name` より前に並ぶすべてのマイグレーションを適用する（`upTo(previous)`）。
2. 現在の全物理テーブルの論理スキーマスナップショット（フィールド型、NULL 許容性、長さ、主キー、インデックス、外部キー）を取得し、`before(ctx)` を実行して前提となる既存データを投入する。
3. `upTo(name)` を実行し、Collection メタデータと物理テーブルの一致を検証したうえで `up(ctx)` のアサーションを実行する。
4. `reversible !== false` の場合、`rollback()` を呼び出して `[name]` のみがロールバックされたことを検証し、メタデータ整合性と**物理スキーマスナップショットが手順 2 と完全一致すること**を確認した後に `down(ctx)` のアサーションを実行する。
5. 再度 `upTo(name)` を実行し、メタデータ整合性を確認して `up(ctx)` を再実行し、リプレイの安定性を確認する。

```ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');

describeMigration('202612060001_add_order_currency', {
  sources: [{ packageName: 'my-app', directory: migrationsDir }],

  async before({ connection }) {
    await connection.query
      .insertInto('orders')
      .values({ orderNo: 'SO-001', amount: '120.00' })
      .execute();
  },

  async up({ connection, expectCollection }) {
    await expectCollection('orders').toHaveField('currency', {
      type: 'string',
      nullable: false,
      length: 16,
    });

    const row = await connection.query
      .selectFrom('orders')
      .select(['orderNo', 'currency'])
      .where('orderNo', '=', 'SO-001')
      .executeTakeFirst();
    expect(row?.currency).toBe('USD');
  },

  async down({ expectCollection }) {
    await expectCollection('orders').not.toHaveField('currency');
  },
});
```

`irreversible: true` を宣言しているマイグレーションでは、オプションに `reversible: false` を渡すとロールバックおよび 2 回目のリプレイ段階がスキップされ、先行マイグレーション、アップグレード、メタデータ整合性のみを検証します。カスタムテストブロック内で同じクローズドループ手順を手動実行したい場合は、`await verifyMigration(name, options)` を直接呼び出してください。

### `createDatabaseTest()`、`upTo()`、`expectCollection()` を使った複雑なシナリオのテスト

複数バッチにまたがるロールバック、チェックサムドリフトの修復、ロック競合、静的ルール検証を行う場合は、`createDatabaseTest()`、`validateMigrations()`、`database.createMigrator()` を組み合わせてテストを書きます。

```ts
import path from 'node:path';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { validateMigrations } from '@nocobase/db';
import { describe, expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');
const test = createDatabaseTest();

describe('order migrations', () => {
  test('validates migration files statically', async () => {
    const loaded = await validateMigrations({
      directory: migrationsDir,
      packageName: 'my-app',
    });
    expect(loaded.length).toBeGreaterThan(0);
  });

  test('rolls back only the latest batch while preserving earlier rows', async ({
    database,
    connection,
    expectCollection,
  }) => {
    const migrator = database.createMigrator({
      directory: migrationsDir,
      packageName: 'my-app',
    });

    // バッチ 1：テーブル作成と既存行の書き込み
    await migrator.upTo('202612010001_create_order_statuses');
    await connection
      .repository('orderStatuses')
      .createOne({ values: { code: 'draft', title: 'Draft' } });

    // バッチ 2：後続マイグレーションへ個別にアップグレード
    await migrator.latest();
    await expectCollection('orderStatuses').toHaveField('description', {
      type: 'text',
      nullable: true,
    });

    // バッチ 2 をロールバック（steps 指定なし、直近 1 バッチを自動ロールバック）
    const rolled = await migrator.rollback();
    expect(rolled.rolledBack).toEqual([
      '202612050001_add_order_status_description',
    ]);
    await expectCollection('orderStatuses').not.toHaveField('description');

    const kept = await connection
      .repository('orderStatuses')
      .findOne({ filter: { code: 'draft' } });
    expect(kept?.title).toBe('Draft');
  });
});
```

`expectCollection(name)` は論理モデル越しに物理テーブル構造をアサーションし、データベースごとの識別子切り詰め、大文字と小文字の折りたたみ、自動インデックス命名の差異を吸収します。`toExist()`、`toHaveField(name, expected?)`、`toHaveIndex(fields, { unique? })`、`toHaveForeignKey(fields, collection, expected?)` およびそれらの `.not` 否定アサーションを提供します。`createDatabaseTest({ isolation })` の既定値は `'schema'`（各テストケースごとに独立して初期化およびマイグレーション再実行を行い、`test.concurrent` には自動的に独立データベースを割り当てます）です。読み取り専用スイートでは `'none'` を指定してファイル単位のデータベースを共有し高速化できます。

### インポート入口の選択とマルチ方言検証

- **アプリおよびプラグインリポジトリ**：既定テンプレートには `@nocobase/app-testing` があらかじめ導入されています。`describeMigration`、`verifyMigration`、`createDatabaseTest`、`expectCollection` は `@nocobase/app-testing/server` から統一してインポートしてください（この入口は `@nocobase/db-testing/vitest` をすべて再エクスポートしています）。
- **独立したデータベースパッケージ**：`@nocobase/db` のみに依存する場合は、`@nocobase/db-testing/vitest` から同名関数をインポートします。
- **クロス方言リグレッション検証**：マイグレーションテストは既定で SQLite 上で動作し外部サービスは不要です。環境変数を切り替えるだけで、同じテストスイートをそのまま本番ターゲットのデータベース方言で検証できます。

```bash
# 既定の SQLite で実行
pnpm test tests/database/migrations.test.ts

# PostgreSQL や MySQL などターゲット方言を指定して実行
NOCOBASE_TEST_DB_DIALECT=postgres pnpm test tests/database/migrations.test.ts
```

アプリ全体のテストディレクトリ規約、フィクスチャ設定、CI マトリクスは [テスト](../testing.md) を参照してください。
