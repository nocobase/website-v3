---
title: データベースマイグレーション
metaDescription: "NocoBase 3 でデータベースマイグレーションを作成および実行するガイド：ディレクトリ構成と defineMigration、安全なテーブル変更と既存データ補完、CLI 運用コマンドと設定、チェックサムと同時実行ロック機構、アップグレードおよびロールバックのクローズドループテスト。"
---

NocoBase 3 において、**Migration（データベースマイグレーション）** は永続的なテーブル構造の進化と、アップグレード時の既存データ補完を担います。各構造変更は 1 つの不変なマイグレーションファイルに対応し、名前順に実行されて履歴テーブルに記録されます。

始める前に、役割に応じて関連ドキュメントを参照してください。

- フィールド、インデックス、制約、リレーション、ビューの完全な宣言構文：[コレクションとフィールド](collections.md)
- インストール時の既定データと開発環境向けサンプルデータ：[初期データとサンプルデータ](seeds.md)
- マイグレーション内の一括補完で使用する低レベルクエリビルダー：[Query による低レベルクエリ](query.md)
- マルチ接続設定と外部読み取り専用データベース：[外部データベースの接続](external-databases.md)

## 最初のマイグレーションを書く

### ディレクトリ配置とコア規約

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

> ディレクトリ名は `server/config/database.ts` で設定した管理対象接続名と一致している必要があり、ディレクトリを新規作成しても接続は自動登録されません。`schemaManagement: 'external'` を指定した外部接続ではマイグレーションを実行できません（`--all` では自動スキップされます）。テンプレートの `database/tsconfig.json` は保持し、マイグレーションファイルが型チェック対象に含まれるようにしてください。

マイグレーションを書く際は、次の 4 つのコア規約を押さえておけば十分です。

- **デフォルトエクスポートと命名一致**：各ファイルは必ず `export default defineMigration({ ... })` を使用し、`name` は拡張子を除いたファイル名と完全一致させる必要があります。また、同一接続下においてアプリと全プラグインの `name` はグローバルに一意である必要があります。補助ユーティリティ関数は `migrations/` のトップレベルに直接置かないでください。
- **名前によるグローバル順序**：同一接続上のアプリおよび有効な全プラグインのマイグレーションは統合され、**プラグインの登録順に関係なく** `name` の辞書順で実行されます。順序を明確にするため、固定長のタイムスタンプ接頭辞（例：`202612010001_<slug>`）の使用を推奨します。
- **`down` と `irreversible: true` の二者択一**：ロールバック関数 `down(context)` を定義するか、明示的に `irreversible: true` を宣言する必要があります。両方省略することも、両方同時に指定することもできません。
- **実行済みファイルは変更不可**：マイグレーションがメインブランチへマージされたり共有環境で実行されたりした後は、ロジックを直接書き換えたり、より古いタイムスタンプを割り込ませたりしないでください。後続の調整はすべて、より新しいタイムスタンプのマイグレーションを追加します。

### `defineMigration()` とオプション

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612010001_create_order_statuses',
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

`defineMigration()` が対応する全オプションは次のとおりです。

| オプション | 必須 | 説明 |
| --- | --- | --- |
| `name` | はい | マイグレーションの一意識別子。拡張子を除いたファイル名と完全一致する必要がある |
| `up` | はい | 前方アップグレードロジック。シグネチャは `(ctx: MigrationContext) => Promise<void>` |
| `down` | `irreversible` との二者択一 | ロールバックロジック。`down` を宣言した場合、`irreversible: true` は設定できない |
| `irreversible` | `down` との二者択一 | 不可逆なデータ削除や構造再編を伴う場合は `true` にして `down` を省略する。このマイグレーションを含むバッチをロールバックしようとするとエラーで中断される |
| `transaction` | いいえ（既定 `'auto'`） | `true`、`false`、`'auto'` から選択。データベースがトランザクション内実行を禁止する DDL を実行する場合は明示的に `false` を指定する |
| `shouldRun` | いいえ | 未実行マイグレーションに対する読み取り専用の事前判定。`false` を返すとスキップされ、履歴テーブルにも記録されない |

### `MigrationContext` の機能と制限

`up()`、`down()`、`shouldRun()` が受け取る `MigrationContext` は、次の制限付き機能を提供します。

| プロパティ | 説明 |
| --- | --- |
| `builder` | テーブル作成、変更、列削除、インデックス、制約、リレーション、ビュー変更の唯一の入口 |
| `query` | 既存データ補完と一括変換の既定の入口。接続の命名規則で動作し、将来の Collection 定義変更と結合しない |
| `repository(name)` | 現在のマイグレーション接続に紐づく Repository。データ変更イベントは発火しない。`query` で表現できない場合のみ `up()` で慎重に使用し、`down()` では依存しない |
| `connection` | 制限付き接続オブジェクト（`name`、`driver`、`dialect`、`capabilities`、`client()`、`notifySchemaChange()`）。`collections` は公開しない |
| `config` | 読み取り専用のアプリ設定スナップショット。`config.get(key)` で参照可能 |
| `container` | 制限付きサービスリゾルバ。**許可されるのは 2 つの基盤 Token のみ**：`idGeneratorToken`（分散主キー生成）と `secretsServiceToken`（暗号文の再ラップ）。`databaseManagerToken` や業務 Service を解決すると即座にエラーになる |

## よくあるテーブル変更とデータ補完パターン

### 列とインデックスの追加、変更、削除

後続のイテレーションでフィールドやインデックスを追加する場合は、新しいマイグレーションを作成して `builder.alterCollection()` を呼び出します。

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

### NOT NULL 列の追加、データ補完、フィールド名の変更

既存データがあるテーブルに必須列（`notNull()`）を追加する際は、既定値なしの NOT NULL 列を直接追加してはいけません。また、データ補完後に再度 `collection.string(...)` を呼び出すことも **避けてください**（再度 `ADD COLUMN` が生成されて重複列エラーになります）。

標準の 3 ステップ手順は、**まず NULL 許容列として追加し、次に `query` で既存行を補完し、最後に `builder.alterField()` で NOT NULL 化と既定値追加を行う**ことです。

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612060001_add_order_currency',
  async up({ builder, query }) {
    // 1. まず NULL 許容列としてフィールドを追加
    await builder.alterCollection('orders', (collection) => {
      collection.string('currency', { length: 16 }).nullable();
    });

    // 2. 既存レコードへ既定値を補完
    await query
      .updateTable('orders')
      .set({ currency: 'USD' })
      .where('currency', 'is', null)
      .execute();

    // 3. alterField で NOT NULL に切り替え既定値を設定（collection.string は再呼び出ししない）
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

- **フィールド名の変更**：`CollectionBuilder` には独立した `renameField` メソッドがありません。既存データを保持したまま列名を改名する場合も同様に、「移行先の NULL 許容列を追加し、旧列を読んで新列へ書き込み、必要に応じて `alterField()` で NOT NULL に切り替え、最後に `dropField()` で旧列を削除する」手順に従います（`where` なしでテーブル全体を更新する場合は、`query.updateTable()` に `.allowAllRows()` を明示的に呼び出す必要があります）。元に戻せないデータ統合や列削除を伴う場合は、`irreversible: true` を設定して `down()` を省略してください。
- **分散主キーの生成**：補完時に Snowflake ID を生成する必要がある場合は、`container.resolve(idGeneratorToken)`（`@nocobase/app-server/id-generator`）からジェネレーターを取得します。

### `query` と `repository()` の使い分け

| 観点 | `query`（既定の推奨） | `repository(name)`（必要時のみ使用） |
| --- | --- | --- |
| 長期安定性 | 接続の命名規則のみに依存し、将来の Collection 定義に依存しないためアップグレード経路が安定する | 実行時の Collection 定義に基づいてフィールドとリレーションを解決するため、将来のテーブル構造変更により旧マイグレーションの前提とずれる可能性がある |
| 適した用途 | 既存データ補完、ステータス値変換、一括クリーンアップ、複数テーブルにまたがる更新 | クロスデータベースの値エンコードおよびデコード（`json`、`boolean`、日時など）やリレーション書き込み |
| `down()` での使用 | 許可 | **非推奨**（ロールバック時には現在の Collection 定義が過去の状態から乖離していることが多い） |
| データ変更イベント | 発火しない | **同じく発火しない**（マイグレーション段階では業務リスナーが未起動の可能性があるため。[データ変更イベント](events.md) を参照） |

### 非トランザクション DDL と条件付きスキップ（`shouldRun`）

一部のデータベースではトランザクション内の DDL に特別な制限があります。

- **PostgreSQL でトランザクション内実行が禁止されている文**：`CREATE INDEX CONCURRENTLY` や `ALTER TYPE ... ADD VALUE` などは、必ず `transaction: false` を宣言する必要があります。
- **MySQL と Oracle の暗黙コミット**：これら 2 種類のデータベースは大半の DDL 実行時に現在のトランザクションを暗黙的にコミットするため、トランザクションを有効にしていても途中失敗時に先行 DDL をロールバックできません。

`transaction: false` や複数ステップの DDL を含むマイグレーションを書く際は、`IF NOT EXISTS` または `builder.getCollection()` による現在状態の確認を組み合わせ、中断後に再実行しても安全になるようにしてください。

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

特定の条件を満たす場合にのみマイグレーションを実行したい場合は、`shouldRun(context)` を宣言できます。

- 未実行のマイグレーションに対してのみ `up` トランザクション開始前に評価されます。厳密な `boolean` を返す必要があり、読み取り専用の判定のみ行ってください（テーブルへの書き込みや構造変更は禁止）。
- `false` を返した場合はそのマイグレーションがスキップされ、**履歴テーブルへ書き込まれずバッチ番号も増加しません**。次回のマイグレーション実行時に再度評価されます。
- `--dry-run` は `shouldRun()` を実行しないため実行待ち一覧に表示されたままになります。また、`rollback` も `shouldRun()` を無視します。

## 実行コマンドと設定

### よく使う CLI コマンド

```bash
# 1. リリース前に設定を検証し実行計画をプレビュー（--dry-run は完全読み取り専用で、ロックもテーブル作成も行わない）
pnpm nocobase config check
pnpm nocobase db apply --connection main --dry-run

# 2. 既定接続またはすべての管理対象接続のマイグレーションと必須 Seed を実行
pnpm nocobase db apply
pnpm nocobase db apply --all

# 3. ローカル生成された Collection キャッシュとデータベースの整合性を検証
pnpm nocobase collections generate --connection main --check
pnpm nocobase collections doctor --connection main
```

すべてのデータベース運用コマンドは次のとおりです（`--connection <name>` と `--all` は排他）。

| コマンド | 役割 | 主な引数 |
| --- | --- | --- |
| `pnpm nocobase db apply` | 未実行マイグレーションと必須 Seed を順に実行。実行前に設定済み接続のドライバー依存関係を検証 | `--connection <name>`、`--all`、`--dry-run`、`--no-collections` |
| `pnpm nocobase db rollback` | **直近 1 バッチ（batch）** の全マイグレーションをロールバックし、逆順に `down()` を実行（`--steps` 引数はありません） | `--connection <name>`、`--all`、`--dry-run`、`--force` |
| `pnpm nocobase db redo` | 直近 1 バッチのマイグレーションをロールバックし、未実行マイグレーションと Seed を再実行 | `--connection <name>`、`--all`、`--dry-run`、`--force` |
| `pnpm nocobase db repair` | 現在のソースに合わせてドリフトしたマイグレーションと Seed 履歴のチェックサムを揃える。**マイグレーションコードの実行やテーブル構造の変更は行わない** | `--connection <name>`、`--all`、`--dry-run`、`--force` |
| `pnpm nocobase db reset` | 選択した管理対象接続の管理対象テーブル構造（履歴テーブル含む）をすべて削除し、空の DB から全マイグレーションと Seed を再実行 | `--connection <name>`、`--all`、`--dry-run`、`--force` |
| `pnpm nocobase db unlock` | マイグレーションロックと Seed ロックを確認および解放。既定では期限切れロックのみ解放し、`--force` でアクティブなロックも強制解放可能 | `--connection <name>`、`--all`、`--force` |

> `rollback`、`redo`、`repair`、`reset` の 4 コマンドは、対話端末では影響を受ける接続とマイグレーション一覧を表示して確認を求めます。CI などの非対話環境で `--force` を指定しないと誤操作防止のため即座に拒否されます。

### チェックサムドリフトへの対処とロールバック境界

実行済みマイグレーションのソースファイルが変更されると、次回実行時にチェックサムドリフトが報告されます。状況に応じてコマンドを選んでください。

| 状況 | 推奨手順 | 実際の効果 |
| --- | --- | --- |
| コード整形、コメント変更、型インポート調整のみで、**テーブル構造とデータ意味論が一切変わっていない** | `pnpm nocobase db repair` | まず `--dry-run` で一覧を確認し、`up()` や `down()` を実行せずに履歴テーブルのチェックサムを現在ソースのハッシュへ揃える |
| **未マージの開発ブランチ**で直近バッチのマイグレーションロジックを修正し、再実行したい | `pnpm nocobase db redo` | 直近 1 バッチをロールバックしてから、マイグレーションと未実行 Seed を再実行する（記録済みの Seed は再実行されない） |
| マイグレーションが **メインブランチへマージ済み、または共有環境や本番環境で実行済み** で、追加の構造調整が必要 | 新規マイグレーションを追加 + `pnpm nocobase db apply` | 過去マイグレーションの不変性を維持し、新規マイグレーションで前方に進化させる |

ロールバックおよび再構築コマンドを使う際は、次の 2 つの境界に注意してください。

- **`db rollback` はバッチ単位で一括ロールバック**：1 回の `apply` で実行されたすべてのマイグレーション（同一バッチ内のアプリマイグレーションとプラグインマイグレーションを含む）は同じ `batch` 番号を共有し、ロールバック時は逆順にまとめて `down()` を実行します。バッチ内のいずれか 1 つでもソース欠損、`irreversible: true` 指定、または `down()` 未定義がある場合、どの `down()` も実行せずに全体が即座に中断されます。ロールバック時に Seed は再実行されません。
- **`db reset` は開発およびテスト専用**：`down()` を呼ばずに管理対象テーブル構造を直接削除します。`--all` 指定時に後続の接続で失敗しても、すでにリセット済みの接続はロールバックされません。

### アプリ設定と開発および本番リリースの推奨運用

マイグレーション設定は、接続ごとに `config.yml`（または `server/config/database.ts`）の `database.connections.<name>.migrations` 配下へ記述します。

```yaml
# config.yml
database:
  connections:
    main:
      migrations:
        # 本番のマルチレプリカ展開でパイプラインから明示的に db apply を実行する場合は起動時自動実行を無効化
        autoRun: false
        onChecksumMismatch: error
        onMissingSource: warn
    analytics:
      migrations:
        # 既定以外の管理対象接続は既定 false。必要に応じて有効化
        autoRun: true
        tableName: __analytics_migrations
        lockTableName: __analytics_migration_lock
```

主な設定項目は次のとおりです。

| 設定項目 | 既定値 | 説明 |
| --- | --- | --- |
| `autoRun` | 既定接続 `true`、その他の接続 `false` | アプリ起動時にその接続のマイグレーションを自動実行するかどうか |
| `directory` | `database/<connection>/migrations` | カスタムマイグレーションディレクトリのパス（アプリルート基準で解決）。`sources` とは排他 |
| `sources` | 未設定 | 複数のマイグレーションソースを明示宣言。`directory` とは排他 |
| `onChecksumMismatch` | `'warn'` | 実行済みマイグレーションのソースチェックサム変化時のポリシー（`'warn'` または `'error'`） |
| `onMissingSource` | `'warn'` | 参加パッケージの実行済みマイグレーションでソースファイルが欠損している場合のポリシー（`'warn'` または `'error'`） |
| `tableName` | `'__nocobase_migrations'` | マイグレーション履歴テーブル名のカスタマイズ |
| `lockTableName` | `'__nocobase_migration_lock'` | マイグレーション同時実行ロックテーブル名のカスタマイズ |
| `packageName` | アプリの `package.json` の `name` | 履歴テーブルに記録する提供元パッケージ名 |
| `extensions` | `['.js', '.mjs', '.cjs', '.ts']` | 読み込みを許可するファイル拡張子の一覧 |

起動時の挙動とリリースの推奨方針は次のとおりです。

- **実行順序とプラグイン統合**：起動時は既定接続が先頭となり、残りの管理対象接続が名前のアルファベット順に実行されます。各接続では未実行マイグレーションをすべて完了させた後に未実行 Seed を実行し、アプリ自身とプラグイン提供分のマイグレーションが自動統合されます。
- **開発時と `collections/` キャッシュ**：ローカル開発では既定接続の `autoRun: true` のまま手軽に利用できます。`pnpm dev` での起動、またはソースディレクトリでの `db apply`、`rollback`、`redo`、`reset` 実行によってテーブル構造が変わると、`database/<connection>/collections/` キャッシュが自動更新されます（`--no-collections` でスキップ可能）。
- **本番リリース時**：マルチレプリカ展開や変更承認が必要な本番環境では、`autoRun` を `false` に設定し、デプロイパイプラインのリリース前工程で `pnpm nocobase db apply --dry-run` と `pnpm nocobase db apply` を明示実行することを推奨します。本番ビルド成果物ディレクトリ（`dist/`）配下に `collections/` キャッシュファイルが書き出されることはありません。

## 実行メカニズムと同時実行の安全性

### 履歴テーブルとマイグレーション単位のトランザクション

- **履歴テーブル**：各マイグレーションが成功すると、同一トランザクション内で既定の履歴テーブル `__nocobase_migrations` に提供元パッケージ名、マイグレーション名、バッチ番号 `batch`、64 桁 SHA-256 チェックサム、所要時間を記録します。新たに 1 件以上のマイグレーションを実行するたびに `batch` が 1 増加します。
- **単一マイグレーションの独立トランザクション**：`transaction` が `'auto'`（既定）または `true` の場合、各マイグレーションごとに独立したトランザクションを開始し、DDL と履歴レコードを一体でコミットまたはロールバックします。同一バッチの 2 件目で失敗しても 1 件目のコミット済み変更と履歴はそのまま残り、エンジンがスキーマキャッシュを自動無効化するため、修正後に再実行すると 2 件目から続行されます。`transaction: false` の場合、途中失敗しても実行済みの文は自動ロールバックされません。

### チェックサム、ビルド成果物、ダウングレード防止

ソース状態（`.ts`）ではマイグレーションファイル内容から直接 SHA-256 チェックサムを算出します。ビルド公開済みのプラグインパッケージでは成果物ディレクトリに `.manifest.json` が生成され、読み込み前にコンパイル成果物の完全性を検証しつつ、元ソースのハッシュを履歴テーブルと照合するため、開発時と本番ビルド時で同一マイグレーションのチェックサムが一致します。

| 異常シナリオ | `'warn'`（既定） | `'error'` | 回避できない強制遮断ルール |
| --- | --- | --- | --- |
| ソースチェックサムのドリフト（`onChecksumMismatch`） | 警告ログを記録して続行 | エラーで中断し、確認後に `db repair` を実行するよう案内 | `'error'` 時の `rollback` は対象ロールバックバッチ内のドリフトのみ遮断 |
| 実行済みマイグレーションのソース欠損（`onMissingSource`） | 履歴を保持し警告を記録して続行 | エラーで中断 | 1. 履歴レコードのタイムスタンプ接頭辞が **そのパッケージの現在の最新ソースより新しい場合**、常に `The database is newer than the code` でダウングレードを遮断。2. `rollback` 対象バッチでソースが 1 つでも欠損していれば必ずエラー |

### 同時実行ロックとトラブルシューティング

複数インスタンスの同時起動やデプロイパイプラインの並行実行時は、既定のロックテーブル `__nocobase_migration_lock` により同一接続で同時に 1 つのマイグレーションのみ実行されるよう保証します。ロック取得の待機時間は既定で最大 30 秒、保持中は定期的にハートビートを更新し、元プロセスが強制終了されてハートビートがタイムアウト（約 30 秒）すると次回実行時に期限切れロックを自動引き継ぎします。

手動でロック状態を確認したり残留ロックを処理したりする場合は次を実行します。

```bash
# 現在のロック状態を確認。期限切れなら自動解放され、アクティブなら保持者を報告
pnpm nocobase db unlock --connection main

# 元のマイグレーションプロセスが完全に終了したことを確認したうえで --force により強制解放
pnpm nocobase db unlock --connection main --force
```

> 別のマイグレーションプロセスが稼働中のまま `db unlock --force` を実行しないでください。2 つのプロセスが同時に同じデータベースを変更する原因になります。

カスタムスクリプトやテストからプログラムでマイグレーションを制御する場合は、`database.createMigrator(options)`（または `createMigrator()`）を通じて `latest()`、`upTo()`、`rollback()`、`repair()`、`history()`、`lock()`、`unlock()` などを呼び出せます。また、`validateMigrations()` を使えばデータベースへ接続せずにディレクトリ内のマイグレーションファイルを静的検証できます。

## マイグレーションのテストを書く

### `describeMigration()` を使ったアップグレードとロールバックのクローズドループテスト

`@nocobase/app-testing/server` が提供する `describeMigration(name, options)` は、隔離テスト用データベース上で次の 5 段階のクローズドループ検証を自動実行します。

1. `name` より前のすべての前提マイグレーションを実行します。
2. 現在の全物理テーブルの論理スキーマスナップショットを記録し、`before()` を実行して既存テストデータを投入します。
3. 対象マイグレーション `name` を実行し、メタデータと物理テーブルの一致を検証したうえで `up()` のアサーションを実行します。
4. 対象マイグレーションを自動ロールバックし、物理スキーマスナップショットがステップ 2 と完全一致することを検証したうえで `down()` のアサーションを実行します。
5. 対象マイグレーションを再度実行して `up()` のアサーションを再検証し、リプレイの安定性を確認します。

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

`irreversible: true` を宣言したマイグレーションでは `reversible: false` を渡すことでロールバックと再実行をスキップできます。カスタムテストケース内で同じクローズドループ検証を手動実行したい場合は、`await verifyMigration(name, options)` を呼び出してください。

### 複雑なシナリオと複数データベースでの検証

- 複数バッチの連続ロールバック、チェックサム修復、ロック競合などを検証したい場合は、`@nocobase/app-testing/server` の `createDatabaseTest()` と `expectCollection()`、および `@nocobase/db` の `validateMigrations()` と `database.createMigrator()` を組み合わせてテストを作成します。
- `expectCollection(name)` は論理モデルで物理テーブル構造をアサーションし、データベースごとの大文字小文字や命名差を自動吸収します。`toExist()`、`toHaveField()`、`toHaveIndex()`、`toHaveForeignKey()`、および `.not` による否定アサーションに対応しています。
- マイグレーションテストは既定で SQLite 上で実行されるため外部サービスは不要です。環境変数を切り替えるだけで、同じテストスイートを PostgreSQL や MySQL などの対象データベースに対して回帰実行できます。

```bash
# 既定の SQLite で実行
pnpm test tests/database/migrations.test.ts

# 対象データベースへ切り替えて実行
NOCOBASE_TEST_DB_DIALECT=postgres pnpm test tests/database/migrations.test.ts
```

テストフィクスチャや分離モードの詳細は [テスト](../testing.md) を参照してください。

## 関連ドキュメント

- 論理テーブル、フィールド型、インデックス、リレーションの定義：[コレクションとフィールド](collections.md)
- 必須の初期データと任意のサンプルデータをべき等に投入する：[初期データとサンプルデータ](seeds.md)
- トランザクション境界、一意制約、並行ロックの使い分け：[トランザクション](transactions.md)
- 隔離データベーステスト環境と複数方言でのテスト構成：[テスト](../testing.md)
