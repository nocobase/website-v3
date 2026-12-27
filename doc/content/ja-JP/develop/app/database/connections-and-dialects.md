---
title: データベース接続と方言
metaDescription: "NocoBase 3 アプリのメインデータベースを設定または切り替えるガイド：オープンソースと商用の 8 種類の対応データベース、ドライバー依存関係、config.yml と環境変数の記述方法、各データベース固有のフィールド差、バージョン制限、接続トラブルシューティング。"
---

このページでは、NocoBase 3 がサポートするデータベースの種類、アプリの **メインデータベース**（`database.connections.main`）を設定または切り替える手順、および各データベースのドライバー依存関係、固有フィールド、バージョン制限を解説します。

既定のアプリテンプレートはローカルの SQLite を使用するため、独立したデータベースサーバーをインストールせずに開発を始められます。本番運用やチーム開発へ移行する際は、いつでも PostgreSQL、MySQL、MariaDB、SQL Server、Oracle、または対応する商用データベースへ切り替えられます。複数のデータベースへ同時に接続したり既存の外部業務テーブルを読み取ったりする場合は、[外部データベースの接続](external-databases.md) を参照してください。

## 対応データベース

接続設定では `dialect` フィールドでデータベース種別（例：`postgres`、`mysql`）を指定します。対応するドライバーパッケージをアプリの本番 `dependencies` にインストールしておけば、起動時に `dialect` に応じてドライバーが自動読み込みされるため、手動登録は不要です。

### オープンソースデータベース

| データベース | `dialect` | ドライバーパッケージ | 既定ポート | 主な接続フィールド |
| --- | --- | --- | --- | --- |
| SQLite | `sqlite` | `@nocobase/db-sqlite` | なし | `database`（相対パスは `storage/` 配下として解決） |
| PostgreSQL | `postgres` | `@nocobase/db-postgres` | 5432 | `database`、`schema`（既定 `public`）、`ssl` |
| MySQL、MariaDB | `mysql` | `@nocobase/db-mysql` | 3306 | `database`、`charset`（既定 `utf8mb4`）、`ssl` または `socketPath` |
| Microsoft SQL Server | `mssql` | `@nocobase/db-mssql` | 1433 | `database`、`encrypt`、`trustServerCertificate` |
| Oracle Database | `oracle` | `@nocobase/db-oracle` | 1521 | `serviceName`（例：`FREEPDB1`。オブジェクトはアカウント対応スキーマに格納） |

*(MariaDB は MySQL とドライバーパッケージおよび `dialect: mysql` を共有します。)*

### 商用データベース

| データベース | `dialect` | ドライバーパッケージ | 既定ポート | 前提条件と主なフィールド |
| --- | --- | --- | --- | --- |
| Dameng<br><span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span> | `dameng` | `@nocobase/db-dameng` | 5236 | 実験段階のドライバーであり対象バージョンでの検証が必要。`schema` を使用（`connectString` にも対応） |
| KingbaseES<br><span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span> | `kingbase` | `@nocobase/db-kingbase` | 54321 | PostgreSQL 互換モード（`DB_MODE=pg`）での稼働が必要。`database` と `schema` を使用 |
| OceanBase CE<br><span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span> | `oceanbase` | `@nocobase/db-oceanbase` | 2881 | MySQL 互換テナントが必要。ユーザー名にテナント情報を含め、`socketPath` にも対応 |

上記 3 つのドライバーは商用パッケージです。インストール前に **NocoBase Customer Portal** へログインし、商用ライセンスを取得して非公開レジストリーへのアクセス権限を設定してください。

## メインデータベースの設定と切り替え

アプリ用に独立した空のデータベースまたはスキーマを用意し、使用するアカウントが接続、データの読み書き、テーブル作成、テーブル変更、インデックス作成の権限を持つことを確認してください。以下の操作はすべてアプリルートディレクトリで実行します。

### ステップ 1：ドライバーの準備と設定の初期化

- **新規プロジェクトの初回初期化（オープンソースデータベース）**：既定テンプレートの `devDependencies` には上記 5 種類のオープンソースドライバーが事前インストールされています。初期化コマンドを実行すると、CLI が選択したドライバーを本番 `dependencies` へ自動昇格し、ロックファイルを更新したうえで `config.yml` と最初の暗号化マスターキー `secrets.keys` を生成します。

```bash
# 対話形式でデータベースを選択し、接続情報を入力して接続確認まで実行
pnpm nocobase config init

# またはデータベース種別を直接指定（sqlite / postgres / mysql / mssql / oracle）
pnpm nocobase config init --dialect postgres
```

- **既存の `config.yml` がある状態でデータベースを切り替える場合、または商用データベースを使う場合**：まず対象ドライバーを本番 `dependencies` へインストールします（`pnpm build` は `dependencies` 内のドライバーのみ同梱します）。その後、既存の `config.yml` の `database` セクションだけを編集し、**元の `secrets.keys` はそのまま保持** してください（接続設定を変更しても旧データベースのデータは自動移行されません）。

```bash
# 例：商用ドライバーや別ドライバーを dependencies へインストール
pnpm add @nocobase/db-kingbase
```

### ステップ 2：接続パラメータの設定（`config.yml` または環境変数）

次の節の対応フォーマットに従って、`config.yml` の `database.connections.main` を記入します（ファイル内の `secrets` など他のセクションは保持し、ファイル全体を上書きしないでください）。

- **`config.yml` を Git にコミットしないでください**。また、**YAML 内に `${DB_PASSWORD}` のように記述しないでください**（YAML は変数展開を行わず、`config check` が警告を出します）。
- メイン接続のパラメータは環境変数での上書きを推奨します：`DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME`、`DB_PASSWORD`、`DB_SSL`、`DB_FILENAME`（あるいはシェル履歴にパスワードを残さない CLI 書き込みを使用します）。

```bash
pnpm nocobase config set database.connections.main.host=db.example.com database.connections.main.username=app_user
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
```

### ステップ 3：接続確認と起動

```bash
pnpm nocobase config check --connect
pnpm dev
```

既定の `pnpm nocobase config check` は SQLite 以外のデータベース接続を検証します。`--connect` を付けると SQLite も含めて確認し、`--no-connect` はオフラインで書式と依存関係のみを検証し、`--strict` は警告も失敗として扱います。空のデータベースへ初めて接続して起動すると、マイグレーションと初期化が自動実行されます。

## 各データベースの `config.yml` 設定例

以下の例にあるホスト、ポート、データベース名、アカウント、パスワードは実際の環境値に置き換えてください。

### SQLite

```yaml
database:
  default: main
  connections:
    main:
      dialect: sqlite
      database: database.sqlite
```

- YAML では統一して `database` でファイルパスを指定します。相対パスは `storage/` ディレクトリ基準で解決されます（絶対パスや `:memory:` も指定可能）。起動前に `storage/` ディレクトリが存在し実行プロセスに書き込み権限があることを確認し、再デプロイ時もこのファイルを永続化してください。

### PostgreSQL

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

- `schema` の既定値は `public` ですが、権限付与済みの独立したスキーマも指定できます。TLS を使わない場合は `ssl: false` に変更してください。専用 CA を使用する場合は、`ssl` をオブジェクト形式にして `ssl.ca` にファイルパスではなく **PEM 証明書本文** を指定します。

### MySQL と MariaDB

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

- MariaDB でも同じく `dialect: mysql` を指定します（`mariadb` とは書かないでください）。TLS を使わない場合は `ssl: false` にし、専用 CA は `ssl.ca` に PEM 証明書本文を渡します。Unix ソケット接続では `host` と `port` の代わりに `socketPath` を使用できます。

### Microsoft SQL Server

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

- 名前付きインスタンスであっても、直接到達可能なホストと TCP ポートを指定する必要があります。自己署名証明書を使うローカル検証環境では一時的に `trustServerCertificate` を `true` にできますが、本番環境では `false` のまま信頼できる証明書を使用してください。

### Oracle Database

```yaml
database:
  default: main
  connections:
    main:
      dialect: oracle
      host: db.example.com
      port: 1521
      serviceName: FREEPDB1
      username: app_user
      password: "replace-with-your-password"
```

- Oracle では `serviceName`（SID ではなく対象 PDB のサービス名）を使用し、`database` フィールドは **記入しないでください**。アカウントに表領域クォータが割り当てられていることも確認してください。

### Dameng（プロフェッショナル版+）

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

- `schema` には割り当てられたスキーマ名の大文字小文字をそのまま記入し（`host` と `port` の代わりに `connectString` も使用可能）、`database` フィールドは **記入しないでください**。このドライバーは実験段階のため、本番投入前に対象の Dameng バージョンで十分に検証してください。

### KingbaseES（プロフェッショナル版+）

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

- PostgreSQL 互換モード（`DB_MODE=pg`）が必要ですが、必ず `@nocobase/db-kingbase` をインストールして `dialect: kingbase` を指定してください。TLS の使い方は PostgreSQL と同じです。

### OceanBase（プロフェッショナル版+）

```yaml
database:
  default: main
  connections:
    main:
      dialect: oceanbase
      host: db.example.com
      port: 2881
      database: my_app
      username: app_user@tenant_name
      password: "replace-with-your-password"
      charset: utf8mb4
      ssl: true
```

- MySQL 互換テナントを使用します。プロキシ（OBProxy）経由で接続する場合は実際のプロキシエンドポイントを指定し、ユーザー名にはテナント情報を含む完全な形式を指定してください。`socketPath` も利用できます。

## バージョン制限、ネイティブ依存関係、クロスプラットフォームビルド

- **MySQL と MariaDB**：JSON フィルタリングは `JSON_OVERLAPS` に依存するため **MySQL 8.0.17 以上** または **MariaDB 10.9 以上** が必要です。TEXT 列の式既定値には **MySQL 8.0.13 以上** または **MariaDB 10.2.1 以上** が必要です。
- **OceanBase**：TEXT 列および JSON 列の既定値に対応していません（ドライバーはテーブル作成および変更時に JSON 既定値を自動スキップして警告を出力するため、レコード書き込み時は明示的に値を渡す必要があります）。既存データテーブルに `NOT NULL` 列を追加する際は、まず NULL 許容列として作成し既存データを補完してから `NOT NULL` へ引き締めてください。
- **ネイティブドライバーとクロスプラットフォームデプロイ**：
  - `better-sqlite3`（SQLite）は主要な Linux（glibc / musl）、macOS、Windows の x64 / arm64 プラットフォームで既定としてプリビルドバイナリーを使用します（`pnpm-workspace.yaml` の `allowBuilds` で既定値 `better-sqlite3: false`）。その他のプラットフォームでは C++ ツールチェーンを用意して `true` に変更したうえで再インストールしてください。
  - `oracledb` のバイナリーが不足している場合は、`allowBuilds` を確認したうえで `pnpm rebuild oracledb` を実行します。
  - 異なる OS や CPU アーキテクチャへデプロイする際は、ローカルの `node_modules` をそのままコピーせず、必ずソースディレクトリで対象プラットフォーム向けに再ビルドしてください（例：`pnpm build --target linux-x64`。詳細は [ビルド](../build.md) を参照）。
- **公式統合テストの参照バージョン**（参考情報であり、完全な下限互換バージョンを示すものではありません）：PostgreSQL 16、MySQL 8.4、MariaDB 10.11、SQL Server 2022、Oracle Free 23、Dameng DM8、KingbaseES V9R1C1B30、OceanBase CE 4.4.2-lts。

## よくある接続トラブルシューティング

| 現象 | 確認ポイント |
| --- | --- |
| データベースドライバー不足のエラーが出る | 対応する `@nocobase/db-*` がアプリの本番 `dependencies` に入っているか確認します（商用ドライバーは先に非公開レジストリー認証が必要）。ドライバー追加後は `pnpm build` を再実行します |
| 接続がタイムアウトする、または拒否される | アプリの実行マシンからホスト、ポート、データベースの待ち受けアドレス、ファイアウォール、クラウドサービスの許可リストを検証します |
| ユーザー名またはパスワードエラー | アカウント、パスワード、許可された接続元ホストを確認します。OceanBase ではテナント情報を含む完全なユーザー名も確認します |
| データベース、スキーマ、またはサービスが存在しない | 対象データベースが作成済みでスキーマ権限が付与されているか確認します。Oracle では `serviceName` を確認します |
| TLS または証明書エラー | サーバー側の暗号化要件、証明書ドメイン名、CA を確認します。`ssl.ca` にはファイルパスではなく PEM 本文を記入する必要があります |
| `config check` は通るが起動時のマイグレーションに失敗する | 最初のマイグレーションエラーを確認し、テーブル作成、変更、インデックス作成の権限を点検します。Oracle では表領域クォータも確認します |
| `config.yml` を変更しても旧データベースに接続する | `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE` などの環境変数がファイル設定を上書きしていないか確認します（`pnpm nocobase config get database --explain` で調査可能） |
| SQLite ファイルを開けない | `storage/` 親ディレクトリの存在と、実行アカウントの書き込み権限を確認します |

## 関連ドキュメント

- マルチデータベース接続と既存外部データベースの読み取り：[外部データベースの接続](external-databases.md)
- モデリング、マイグレーション、初期データ：[コレクションとフィールド](collections.md)、[データベースマイグレーション](migrations.md)、[初期データとサンプルデータ](seeds.md)
- 設定の完全な優先順位、環境変数、キーローテーション：[マニュアル › アプリ設定](../../../manual/operations/configuration.md)、[設定リファレンス](../../reference/configuration.md)
- クロスプラットフォームビルドと本番デプロイ：[ビルド](../build.md)、[マニュアル › 本番デプロイ概要](../../../manual/operations/deployment/overview.md)
