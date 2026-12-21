---
title: データベース設定と互換性
metaDescription: SQLite、PostgreSQL、MySQL、MariaDB、SQL Server、Oracle、Dameng、KingbaseES、OceanBase 向けの NocoBase 3 データベース接続設定、ドライバー要件、機能制限、実行環境の互換性を解説します。
---

NocoBase 3 はオープンソースおよび商用の 8 種類のデータベースダイアレクトに対応しています。このガイドでは、対応データベースの選定、メイン接続の設定、ドライバーやバージョン要件の確認、アップグレードとクロスプラットフォームデプロイ時の注意点を説明します。

ここではアプリのメインデータベースを設定します。起動時にアプリが必要とするテーブルが初期化されます。複数の管理対象接続や既存の外部テーブルとの連携については、[マルチ DB 接続と既存 DB 連携](multiple-and-existing-databases.md) を参照してください。接続設定を変更しても、既存データが別のデータベースへ自動移行されることはありません。

## 対応データベースとドライバー

ダイアレクトは接続設定の `dialect` に指定する値で、使用するドライバーを選択します。MariaDB は MySQL と同じ `mysql` ダイアレクトを使います。公式ダイアレクトパッケージは本番の `dependencies` にインストールして `dialect` を設定すると、起動時の `resolveDatabaseConfig()` で自動的に読み込まれるため、`database.drivers` への明示登録は不要です（カスタムダイアレクトのみ明示登録が必要です）。

### オープンソースのデータベースドライバー

| データベース | ドライバーパッケージ | 基盤ドライバー | `dialect` | 既定ポート | 主な既定値とフィールド |
| --- | --- | --- | --- | --- | --- |
| SQLite | `@nocobase/db-sqlite` | `better-sqlite3` | `sqlite` | なし | YAML では `database`、TypeScript では `filename`。相対パスは `storage/` 基準 |
| PostgreSQL | `@nocobase/db-postgres` | `pg` | `postgres` | 5432 | `database`、`schema`（既定 `public`）、`ssl`（既定 `false`） |
| MySQL、MariaDB | `@nocobase/db-mysql` | `mysql2` | `mysql` | 3306 | `database`、`charset`（既定 `utf8mb4`）、`ssl`、または `socketPath` |
| Microsoft SQL Server | `@nocobase/db-mssql` | `tedious` | `mssql` | 1433 | `database`、`encrypt`、`trustServerCertificate` |
| Oracle Database | `@nocobase/db-oracle` | `oracledb` | `oracle` | 1521 | `serviceName`（例：`FREEPDB1`）、アカウントのスキーマを使用 |

既定のアプリテンプレートでは SQLite がコード既定値のため、ローカル開発で別途データベースサーバーを用意する必要がありません。既定テンプレートは上記 5 つのオープンソースドライバーを `devDependencies` に事前収録しており、初回の `pnpm nocobase config init --dialect <dialect> --json` で選択したドライバーを `dependencies` へ自動昇格し、ロックファイルを更新します。デプロイ時には、有効な設定で使われるすべての公式ダイアレクトが直接の本番 `dependencies` に入っている必要があります。

### 商用データベースドライバー

| データベース | ドライバーパッケージ | 基盤ドライバー | `dialect` | 既定ポート | 要件 |
| --- | --- | --- | --- | --- | --- |
| Dameng<br><span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span> | `@nocobase/db-dameng` | `dmdb` | `dameng` | 5236 | 実験段階のドライバー。使用前に対象バージョンで検証が必要。`schema`（または `connectString`）を使用 |
| KingbaseES<br><span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span> | `@nocobase/db-kingbase` | `pg` | `kingbase` | 54321 | PostgreSQL 互換モード（`DB_MODE=pg`） |
| OceanBase CE<br><span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span> | `@nocobase/db-oceanbase` | `mysql2` | `oceanbase` | 2881 | MySQL 互換テナント。`socketPath` または `host` と `port` を指定 |

この 3 つのドライバーは NocoBase Pro の商用パッケージであり、該当するライセンスと Pro レジストリーへの認証済みアクセスが必要です。先に非公開レジストリーと読み取りトークンを設定してください。[開発概要](../../index.md) を参照してください。

## 接続情報とプロジェクトを準備する

データベースサーバーはローカル、別サーバー、クラウドのいずれでも利用でき、Docker は必須ではありません。新しいアプリ専用の空のデータベースまたはスキーマを用意し、接続、データの読み書き、テーブルやインデックスの作成と変更を行えるアカウントを準備してください。ネットワーク経由のデータベースでは、アプリ実行マシンからのアクセスを許可します。

データベース管理者またはクラウドサービスから次の情報を取得します。

| 情報 | 用途 |
| --- | --- |
| ホストとポート | データベースの接続先。クラウドでは提供されたエンドポイントとポートを使用 |
| データベース名、スキーマ、サービス名 | アプリのデータ保存先。フィールドはデータベースにより異なる |
| ユーザー名とパスワード | アプリ用に割り当てられたアカウント |
| TLS の要件 | 暗号化の要否と、専用 CA 証明書の要否 |

Node.js 24 以降と pnpm 11 を用意します（Windows では WSL 上の Bash など POSIX シェルを使用）。プロジェクト作成後、SQLite の初期化はまだ実行しないでください。

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
```

作成ツールが `my-app` を生成し、依存関係をインストールします。NocoBase 3 はベータ版のため、`PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` によりこの作成コマンドに限って公開直後のパッケージを許可しています。

## ドライバーをインストールしてデータベースを設定する

以下のコマンドは `my-app` ディレクトリで実行し、使用するデータベースの節を 1 つ選びます。`config init --json` はデータベースへ接続せず、`config.yml`、`secrets.keys` の初期キー、入力用のプレースホルダーを非対話で生成します。実際の接続情報と TLS 設定を入力してから接続確認を実行してください。

各 YAML 例は `database` セクション全体を示しています。`config.yml` 全体を上書きせず、`secrets` や他の設定は保持してください。`db.example.com`、ポート、`my_app`、アカウント、パスワードは実際の値に置き換えます。

`config.yml` は Git に入れないでください。シェルの履歴に秘密情報を残さずに CLI から設定を反映するには、`config set` を利用します。

```bash
pnpm nocobase config set database.connections.main.host=db.example.com database.connections.main.username=app_user --json
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD --json
```

既定テンプレートでは、プロセス環境変数 `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME`、`DB_PASSWORD`、`DB_SSL`、`DB_FILENAME` で `main` 接続を上書きできます。YAML に `${DB_PASSWORD}` と書いても展開されず、`config check` がリテラル `${NAME}` の警告を出します。優先順位の詳細は [設定リファレンス](../../reference/configuration.md) を参照してください。

すでに `config.yml` がある場合は、必要なドライバーを `dependencies` にインストールし、既存のシークレットを保持したまま接続セクションを編集してください。ドライバーバージョンはアプリの依存関係を満たす必要があり、以下の `@beta` コマンドは新規ベータ版アプリ向けです。

### SQLite

既定テンプレートには SQLite ドライバーが含まれるため、そのまま初期化できます。

```bash
mkdir -p storage
pnpm nocobase config init --dialect sqlite --json
```

```yaml
database:
  default: main
  connections:
    main:
      dialect: sqlite
      database: database.sqlite
```

YAML の `database` はファイルパスで、相対パスはアプリの `storage/` 配下に解決されます（絶対パスと `:memory:` も指定可能）。`filename` や `DB_FILENAME` を使う場合は、`database` を削除し `DB_DATABASE` による上書きがないことを確認してください。残っている場合は正規化時に `database` が優先されます。接続確認前に親ディレクトリを作成し、実行アカウントへ書き込み権限を付与し、再デプロイ時もファイルを保持してください。

### PostgreSQL

PostgreSQL データベースと対象スキーマを使用できるアカウントを準備します。

```bash
pnpm add @nocobase/db-postgres@beta
pnpm nocobase config init --dialect postgres --json
```

```yaml
database:
  default: main
  connections:
    main:
      dialect: postgres
      host: db.example.com
      port: 5432
      database: my_app
      schema: public
      username: app_user
      password: "replace-with-your-password"
      ssl: true
```

`database` はデータベース名、`schema` は `public` または管理者が準備し認可したスキーマを指定します。TLS を使わない場合は `ssl: false` に変更し、専用 CA が必要な場合は `ssl` をオブジェクトにして `ssl.ca` にファイルパスではなく PEM 証明書の内容を指定します。

### MySQL と MariaDB

MySQL と MariaDB は同じドライバーと `mysql` ダイアレクトを共有します。

```bash
pnpm add @nocobase/db-mysql@beta
pnpm nocobase config init --dialect mysql --json
```

```yaml
database:
  default: main
  connections:
    main:
      dialect: mysql
      host: db.example.com
      port: 3306
      database: my_app
      username: app_user
      password: "replace-with-your-password"
      charset: utf8mb4
      ssl: true
```

データベースは事前に作成し、アプリが必要とする文字セット（例：`utf8mb4`）に対応させてください。TLS を使わない場合は `ssl: false`、専用 CA は `ssl.ca` に PEM 内容を指定します。Unix ソケット接続では `host` と `port` の代わりに `socketPath` を指定し、古いホストやポートの上書き設定を削除します。MariaDB でも `dialect: mysql` を維持し、`mariadb` には変更しないでください。

### Microsoft SQL Server

データベースと、アクセス、読み書き、構造管理の権限を持つ SQL ログインを準備します。

```bash
pnpm add @nocobase/db-mssql@beta
pnpm nocobase config init --dialect mssql --json
```

```yaml
database:
  default: main
  connections:
    main:
      dialect: mssql
      host: db.example.com
      port: 1433
      database: my_app
      username: app_user
      password: "replace-with-your-password"
      encrypt: true
      trustServerCertificate: false
```

`database` はデータベース名です。名前付きインスタンスでも接続可能なホストと TCP ポートを指定します。例では接続を暗号化しサーバー証明書を検証します。ローカルテストの自己署名証明書では必要に応じて `trustServerCertificate: true` を指定できますが、証明書検証を省略するため、本番環境では検証可能な証明書を使用してください。

### Oracle Database

Oracle のサービス名と、必要なスキーマ権限および表領域クォータを持つアプリ用ユーザーを準備します。

```bash
pnpm add @nocobase/db-oracle@beta
pnpm nocobase config init --dialect oracle --json
```

```yaml
database:
  default: main
  connections:
    main:
      dialect: oracle
      host: db.example.com
      port: 1521
      serviceName: APPPDB
      username: app_user
      password: "replace-with-your-password"
```

`serviceName` には対象 PDB のサービス名など管理者から提供されたサービス名を指定します（SID や通常のデータベース名ではありません）。アプリのオブジェクトはアカウントに対応するスキーマに作成されるため、MySQL の `database` フィールドで代用しないでください。

### Dameng

Dameng ドライバーには NocoBase Pro の商用ライセンスと Pro レジストリー認証が必要です（[開発概要](../../index.md) を参照）。実験段階のため、対象バージョンで十分に検証してから利用してください。

```bash
pnpm add @nocobase/db-dameng@beta
pnpm nocobase config init --dialect dameng --json
```

```yaml
database:
  default: main
  connections:
    main:
      dialect: dameng
      host: db.example.com
      port: 5236
      schema: APP_USER
      username: APP_USER
      password: "replace-with-your-password"
```

`schema` には割り当てられたスキーマ名を大文字と小文字を含めて正確に指定します（`host` と `port` の代わりに `connectString` も利用可能）。初期化で `database` フィールドは生成されないため、そこにスキーマ名を入れないでください。

### KingbaseES

サーバーが PostgreSQL 互換モード（`DB_MODE=pg`）であることを確認し、データベースとスキーマを準備します。NocoBase Pro の商用ライセンスと Pro レジストリー認証が必要です（[開発概要](../../index.md) を参照）。

```bash
pnpm add @nocobase/db-kingbase@beta
pnpm nocobase config init --dialect kingbase --json
```

```yaml
database:
  default: main
  connections:
    main:
      dialect: kingbase
      host: db.example.com
      port: 54321
      database: my_app
      schema: public
      username: app_user
      password: "replace-with-your-password"
      ssl: true
```

`schema` には権限が付与されたスキーマを指定します。TLS 設定は PostgreSQL と同じです（使わない場合は `ssl: false`、専用 CA は `ssl.ca` に PEM 内容を指定）。PostgreSQL 互換モードでも `@nocobase/db-kingbase` をインストールし、`dialect: kingbase` を指定してください。

### OceanBase

OceanBase CE の MySQL 互換テナント内にデータベースとアカウントを準備します。NocoBase Pro の商用ライセンスと Pro レジストリー認証が必要です（[開発概要](../../index.md) を参照）。

```bash
pnpm add @nocobase/db-oceanbase@beta
pnpm nocobase config init --dialect oceanbase --json
```

```yaml
database:
  default: main
  connections:
    main:
      dialect: oceanbase
      host: db.example.com
      port: 2881
      database: my_app
      username: app_user
      password: "replace-with-your-password"
      charset: utf8mb4
      ssl: true
```

実際の接続先ホストとポート（プロキシ経由の場合はプロキシのエンドポイント）または `socketPath` を指定します。ユーザー名には必要なテナント情報を含む完全な形式を指定し、TLS 設定はサービス要件に合わせてください。

## 接続を確認してアプリを起動する

`config.yml` を保存し、設定と接続確認が成功してからアプリを起動します。

```bash
pnpm nocobase config check --connect
pnpm dev
```

既定の `pnpm nocobase config check` は SQLite 以外の接続を確認します。SQLite も含めるには `--connect`、ネットワーク接続せずに設定、シークレット、ドライバー依存関係だけを確認するには `--no-connect` を付けます。失敗時は非ゼロで終了し、`CONFIG_INVALID` とともに問題点と修正コマンド候補を表示します。この確認はマイグレーションを実行せず、起動後の動作確認の代わりにはなりません。

初回起動時に未実行のマイグレーションと初期化が実行されます。ターミナルに `Local:` の URL が表示されたら、`/main/` などのアプリパスを含む完全なアドレスを開き、[サインインの手順](../../../getting-started/develop-your-first-app.md#アプリを作成して起動する) に従ってログインします。

### よくある接続の問題

| 現象 | 確認すること |
| --- | --- |
| データベースドライバーが見つからない | 対応する `@nocobase/db-*` パッケージを `dependencies` にインストールします。商用ドライバーではライセンスと Pro レジストリー認証を確認し、デプロイ用パッケージを再ビルドします |
| 接続がタイムアウトする、拒否される | アプリのマシンからホスト、ポート、待ち受けアドレス、ファイアウォール、クラウドの許可リストを確認します |
| ユーザー名やパスワードが正しくない | 認証情報と許可された接続元を確認します。OceanBase ではテナントと完全なユーザー名も確認します |
| データベース、スキーマ、サービスが見つからない | データベースの作成とスキーマ権限を確認します。Oracle では `serviceName` を確認します |
| TLS や証明書のエラー | 暗号化要件、ホスト名、CA の信頼設定をダイアレクト固有のフィールドで確認します |
| 接続確認は通るが起動時マイグレーションに失敗する | 最初のマイグレーションエラーと、テーブルやインデックスの作成や変更権限を確認します。Oracle では表領域クォータも確認します |
| ファイルを編集しても以前のデータベースに接続する | `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE` などの環境変数が `config.yml` を上書きしていないか確認します |
| SQLite ファイルを開けない | 解決後のファイルパス、親ディレクトリ、実行アカウントの書き込み権限を確認します |

すでに別のデータベースで初期化している場合は、そのデータベースとシークレットを保持したままデータ移行を別途計画してください。`config init` の再実行では既存データは移行されません。

## データベースのバージョンと機能の制限

以下はドライバー統合テストの対象として設定されているバージョンです。対応バージョンの全範囲や最小要件を示すものではありません。

| データベース | 統合テストの対象バージョン |
| --- | --- |
| PostgreSQL | 16 |
| MySQL | 8.4 |
| MariaDB | 10.11 |
| Microsoft SQL Server | 2022 |
| Oracle Database | Oracle Free 23 |
| OceanBase CE | 4.4.2-lts |

デプロイ先のバージョンはアプリが使用する機能要件も満たす必要があります。

- **MySQL と MariaDB**：JSON フィルターは `JSON_OVERLAPS` を使うため MySQL 8.0.17 以降または MariaDB 10.9 以降が必要です。TEXT フィールドの既定値に使う式の構文には MySQL 8.0.13 以降または MariaDB 10.2.1 以降が必要です。[MySQL ドライバーの説明](https://github.com/nocobase/nocobase/blob/09646a97a60ce0758b3635454cb483cb3f1a57c3/packages/libs/db-mysql/README.md) を参照してください。
- **OceanBase**：OceanBase は MySQL の式構文を含め、TEXT 列および JSON 列の既定値を受け付けません。`oceanbase` ダイアレクトでは `CREATE TABLE` と `ALTER TABLE` のコンパイル時に JSON 列の既定値を警告付きで省略し、挿入時にランタイムが自動補完することもありません。挿入時に明示的に値を指定してください。既存データがあるテーブルへ `NOT NULL` 列を追加する場合は、まず NULL 許容で追加して既存行をバックフィルしてから `NOT NULL` 制約を適用します。
- **SQLite とネイティブバイナリー**：ネイティブモジュールは Node.js バージョン、OS、CPU アーキテクチャと一致している必要があります。生成アプリは `pnpm-workspace.yaml` の `allowBuilds` で `better-sqlite3: false` を既定とし、Linux（glibc と musl）、macOS、Windows の x64 および arm64 で C++ ツールチェーンなしにプリビルドバイナリーを読み込みます。その他のプラットフォームでは C++ ツールチェーンを用意して `better-sqlite3: true` に変更し、クリーン再インストールしてください。`oracledb` のバイナリーが不足する場合は `allowBuilds` を確認し `pnpm rebuild oracledb` を実行します。

KingbaseES と OceanBase では [対応データベースとドライバー](#対応データベースとドライバー) に記載した互換モードが必要です。デプロイ前に対象データベース上でクエリー、マイグレーション、トランザクションを検証してください。

## 実行環境、パッケージバージョン、クロスプラットフォームデプロイ

| 項目 | 要件と確認方法 |
| --- | --- |
| Node.js | 24 以降 |
| pnpm | アプリの `package.json` の `packageManager` に指定されたバージョン |
| アプリテンプレート | `package.json` の `nocobase.defaultTemplateVersion` を確認 |
| Core、データベースドライバー、プラグイン | 各パッケージの依存範囲と `peerDependencies` に合うバージョンを導入し、ロックファイルを保持 |

NocoBase の各パッケージは独立したバージョン番号を持ち、パッケージのメジャーバージョンは NocoBase 製品バージョンを表すものではありません。現在の環境と導入済みパッケージを確認するには次を実行します。

```bash
node --version
pnpm --version
pnpm list @nocobase/app-client @nocobase/app-server @nocobase/app-cli @nocobase/db --depth 0
```

アップグレード前にはデータベース、実行時設定、シークレットをバックアップし、ロックファイルを保持してください。[ビルドとアップグレード](../engineering/build-and-upgrade.md) に従ってテンプレートと依存関係を更新し、分離環境でマイグレーション、クエリー、トランザクション、権限を検証します。コードを戻してもスキーマ変更は元に戻らないため、データ復旧計画も準備してください。

異なる OS や CPU アーキテクチャへデプロイする場合は、ローカルのネイティブ依存をコピーせず対象プラットフォーム向けに再ビルドしてください（例：`pnpm build --target linux-x64`）。データベースドライバーは本番 `dependencies` に追加し、追加後にデプロイ用パッケージを再ビルドします。ビルドオプションは [CLI リファレンス](../../reference/cli.md)、デプロイ手順は [デプロイ](../../../manual/operations/deployment/overview.md) を参照してください。
