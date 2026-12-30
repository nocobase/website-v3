---
title: CLI リファレンス
metaDescription: "NocoBase 3 のアプリ CLI（pnpm nocobase）、package.json の品質スクリプト、設定とランタイムストア編集、データベースとバックアップ操作、OpenAPI、認可、ロケール検証、プラグイン登録と eject、Skills 同期、JSON 自動化をまとめたリファレンスです。"
---

このページでは、アプリの `nocobase` コマンド（`@nocobase/app-cli`）、既定テンプレートの `package.json` スクリプト、および `@nocobase/create-plugin` と `@nocobase/create-portal` のオプションを解説します。アプリ作成と本番デプロイは[アプリの作成と起動](../../manual/start/create-and-start.md)および[デプロイ](../../manual/operations/deployment/overview.md)、開発手順は[最初のプラグインを書く](../plugins/start/first-plugin.md)および[最初のポータルを書く](../portal/start/first-portal.md)を参照してください。

## 呼び出し入口

NocoBase 3 アプリには Node.js 24 以上と pnpm が必要です（具体的なバージョンはプロジェクトの `package.json` の `packageManager` を確認してください）。グローバルに別バージョンの `nocobase` が存在する場合を避けるため、常に裸の `nocobase` ではなく `pnpm nocobase` を実行してください。

アプリのソースルートから実行する例:

```bash
pnpm nocobase commands --json
pnpm nocobase config check --no-connect
pnpm nocobase plugin register --help
```

`package.json` のスクリプトとして提供されるのは `pnpm dev`、`pnpm build`、`pnpm start` および品質チェック系（`pnpm check`、`pnpm check:packages`、`pnpm lint`、`pnpm typecheck`、`pnpm test` など）のみです。その他の操作はすべて `pnpm nocobase <topic> <command>` から実行します（`pnpm db:apply` や `nocobase app db apply` といった旧エイリアスは存在しません）。CLI コマンドはファイルやデータベースへ直接作用するため、`pnpm dev` を起動しておく必要はありません。

ビルド済みデプロイ環境には `dist/cli/index.js` が含まれます。デプロイ先のアプリルートから実行します。

```bash
node dist/cli/index.js commands
node dist/cli/index.js config check --no-connect
```

デプロイ環境にはランタイム用トピック（`backup`、`collections`、`commands`、`config`、`db`、`info`、`locales`、`openapi`、`secrets`、アプリ固有コマンド、プラグインのランタイムコマンド）のみが含まれます。開発用トピック（`authorization`、`build`、`cli`、`dev`、`dist`、`package`、`plugin`、`screenshot`、`skills`、`start`）はソースチェックアウトでのみ利用できます。

## package.json スクリプト

既定テンプレートの `package.json` には次の標準スクリプトが定義されています。

| スクリプト | 用途 |
| --- | --- |
| `pnpm dev` | 開発用サーバーと Vite クライアントを起動 |
| `pnpm build` | ワークスペース依存パッケージ、サーバー、クライアント、`dist/cli/index.js`、`dist/variables.json` をビルド |
| `pnpm start` | ビルド済みアプリを起動 |
| `pnpm check` | 完全な検証パイプラインを実行（`pnpm check:packages && pnpm nocobase openapi check && pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build`） |
| `pnpm check:packages` | `packages/**` 配下の全内部パッケージに空でない `check` スクリプトがあるか検証し、すべて実行 |
| `pnpm lint` / `pnpm lint:fix` | Oxlint（型認識あり、警告エラー扱い）と UI リントを実行 |
| `pnpm format` / `pnpm format:check` | Prettier による整形またはチェックを実行 |
| `pnpm fix` | `pnpm lint:fix && pnpm format` を実行 |
| `pnpm typecheck` | クライアント、Node ツール、サーバーの各 tsconfig を型チェック（`tsc -b ... --noEmit`） |
| `pnpm test` / `pnpm test:watch` / `pnpm test:coverage` | Vitest テストを実行 |
| `pnpm test:e2e` | Playwright の E2E テストを実行 |

対象プラットフォーム向けのデプロイアーカイブを生成するには次のように実行します。

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

`--target` でサーバーの OS、アーキテクチャ、libc（`linux-x64`、`linux-arm64-musl` など）を、`--node-version` で対象 Node メジャーバージョンを指定します。`--tar` は `storage/exports/dist.tar.gz` を出力します。

## 組み込みコマンド一覧

「ソース」は開発チェックアウト専用、「両方」はソースと `dist/` デプロイの双方で利用可能です。プラグインが独自のトピックを追加する場合があるため、現在のアプリ全体のコマンドツリー、引数、フラグ、機能は `pnpm nocobase commands --json` で確認してください。

| コマンド | 環境 | 用途と主なオプション |
| --- | --- | --- |
| `commands` / `info` | 両方 | コマンドツリーの確認（`commands --json` でソース、引数、フラグ、機能を出力）/ アプリ情報の表示 |
| `dev` / `build` / `start` | ソース | 開発起動、ビルド、ビルド成果物の起動 |
| `dist check` / `dist retarget` | ソース | 既存 `dist/` の検証または別プラットフォーム向けネイティブ依存の再配置 |
| `screenshot` | ソース | 検証用にアプリのブラウザー画面をキャプチャ |
| `config init` | 両方 | `config.example.yml` から `config.yml` を初期化（`--dialect`, `--config`, `--force`）。ドライバーはインストールしない |
| `config get [path...]` | 両方 | 有効な設定値と由来を表示（`--explain`, `--json`） |
| `config list` | 両方 | 設定パス一覧を表示（`--section`, `--path`, `--editable`, `--status customized`） |
| `config set <key=value...>` | 両方 | 設定値を更新（`--from-env`, `--literal`, `--json-value`, `--from-file`, `--stdin`, `--target auto\|file\|store`, `--dry-run`, `--if-revision`, `--fail-on-shadowed`） |
| `config unset <path...>` | 両方 | YAML からキーを削除、またはランタイムストアの上書きをリセット（`--target auto\|file\|store`, `--entry`, `--dry-run`, `--if-revision`） |
| `config status` | 両方 | 各インスタンスの設定リビジョン、オンライン状態、再起動待ち、エラーを表示 |
| `config store export` / `import` / `clear` | 両方 | ランタイムストア設定の暗号化付きエクスポート、インポート、クリア |
| `config check` | 両方 | 設定検証と不足プラグインセクションの検出（`--no-connect`, `--connect`, `--strict`） |
| `config env` | 両方 | 宣言済み環境変数の一覧を表示（`--section`, `--missing-required`） |
| `config variables` / `config manifest` | 両方 | デプロイ変数メタデータ（`dist/variables.json`）/ セクション規則と型定義（`dist/config-manifest.json`）を出力（`--out` 対応） |
| `db apply` | 両方 | 未適用のマイグレーションとシードを実行（`--connection`, `--all`, `--dry-run`） |
| `db rollback` / `db redo` | 両方 | 直近バッチのロールバック、またはロールバックと再適用（非対話環境では `--force` が必要） |
| `db reset` | 両方 | 管理対象テーブルを初期化（データ削除を伴うため非対話環境では `--force` が必要） |
| `db repair` | 両方 | スキーマ変更を伴わない意図的な編集後にマイグレーションのチェックサムを修復（`--dry-run`, `--force`） |
| `db unlock` | 両方 | 残存したマイグレーションロックを解除（他プロセスが稼働していない確認後のみ `--force`） |
| `db sample` | 開発専用 | 未適用のサンプルシードとサンプルサービス登録を実行（デプロイ環境では拒否） |
| `collections generate` / `collections doctor` | 両方 | `database/<connection>/collections/` を再生成（`--check`）/ モデルとテーブルの差分を診断（`--fix`） |
| `openapi check` | 両方 | ルートの `describeRoute()`、スキーマ、エージェント読み取り規約を検証（`--all`, `--json`, `--verbose`） |
| `openapi export` | 両方 | サーバー起動なしで OpenAPI 3.1 JSON をローカル出力（`--output`, `--verbose`） |
| `authorization check` | ソース | アプリを起動せずページ、アクション、レコード権限宣言を静的検証（`--dir`, `--json`） |
| `locales check` | 両方 | クライアントとサーバーのロケール宣言の整合性を検証 |
| `secrets status` / `secrets rotate` | 両方 | キーリング状態を確認 / 暗号化データをローテーション（`--dry-run`, `--batch-size`） |
| `backup capabilities` / `create` / `verify` / `inspect` / `restore` | 両方 | バックアップ対応状況の確認、検証済み `tar.gz` 作成、整合性検証、内容確認、停止状態での復元 |
| `plugin inspect <name>` | ソース | ファイルを変更せずプラグインの入口と統合状態を確認（`--json`） |
| `plugin register <name>` | ソース | プラグインの Client、Server、CLI 入口をインストールして登録（`--dry-run`） |
| `plugin unregister <name>` | ソース | `devDependencies` に残したまま登録を解除（`--dry-run`）。業務データは削除しない |
| `plugin remove <name>` | ソース | プラグインと同期済み Skills をあわせてアンインストール（`--dry-run`） |
| `plugin update [name]` | ソース | 指定プラグイン（省略時は登録済みすべて）を更新し Skills を同期（`--dry-run`） |
| `plugin eject` | ソース | プラグインの eject 対象ページや API ルートをアプリ側へ取り込む（`--list`, `<package> <unit...>`, `--remove`, `--status`, `--merged`, `--check`, `--sync`, `--dry-run`） |
| `package remove <package>` | ソース | プラグイン以外の直接依存 NocoBase パッケージと Skills を削除（`--dry-run`） |
| `skills sync` | ソース | インストール済みパッケージから `.agents/skills/` と `.claude/skills/` を再同期（`--dry-run`） |
| `cli link` / `cli build` | ソース | アプリ独自のブランド CLI（`nocobase.cli`）のローカルリンク / CLI やランナーの配布アーカイブ生成（`--runner`, `--universal`） |

## 設定とランタイムストアのコマンド

値を変更する前に、どのレイヤーが有効値を決めているか確認します。

```bash
pnpm nocobase config get logging.level --explain --json
pnpm nocobase config list --status customized
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config set logging.level=debug --target store --dry-run
pnpm nocobase config unset logging.level --target store
pnpm nocobase config status --json
pnpm nocobase config check --no-connect --strict
```

- **`config get <path> --explain`:** 有効値、由来レイヤー（`defaults`、`deployment`、`store`、`env`、`runtime`）、書き込みポリシー、`recommendedTarget`、アクティブなストア名、楽観的同時実行制御（`--if-revision`）用の `revisions.file` / `revisions.store` を表示します。
- **`config set --from-env`:** コマンドラインに機密値を直接書かず、既存の環境変数から `config.yml` またはストアへ書き込みます（配列やオブジェクト、バッチ更新には `--json-value`、`--from-file`、`--stdin` を使用）。機密項目に既存の環境変数名を `--from-env` なしで渡すと確認のため拒否されます（文字列そのものを設定したい場合のみ `--literal` を指定）。
- **書き込み先の指定（`--target auto | file | store`）:** 既定の `auto` はロックされていない書き込み可能パスをランタイムストア（`@nocobase/app-plugin-config`）へ、ブートストラップ設定を `config.yml` へ振り分けます。両者が混在するバッチは `CONFIG_MIXED_TARGET` で失敗するため、CI やスクリプトでは `--target file` または `--target store` を明示してください。
- **ストアの移行:** `config store export --file settings.json` は通常値を `entries` に、機密値を `secrets.keys` で暗号化して `sealed` に出力します。`config store import settings.json` は 1 リビジョンで復元し、`config store clear` は保存済み上書き（復号不能な項目や廃止項目を含む）を削除します。詳細は [設定リファレンス](configuration.md) を参照してください。

## データベースと Collection コマンド

接続選択に対応するコマンドは `--connection <name>` または `--all`（排他指定）を受け付けます。どちらも省略すると既定接続を対象にします。

```bash
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main
pnpm nocobase db redo --dry-run
pnpm nocobase db sample
pnpm nocobase collections generate --check
pnpm nocobase collections doctor
```

- **`--dry-run` で事前確認:** `db apply`、`db rollback`、`db redo`、`db reset`、`db repair` は `--dry-run` に対応しており、何も変更せず（未作成の SQLite ファイルも作らず）`result.plan` を返します。
- **非対話環境の安全確認（`--force`）:** `db reset`、`db rollback`、`db redo`、`db repair` は非対話シェルで `--force` なしに実行すると拒否され（`error.code: FORCE_REQUIRED`、終了コード `2`）、`error.details.plan` に実行予定内容を示します。`db reset` は管理対象テーブルをすべて削除するため、重要なデータベースに安易に `--force` を付けないでください。
- **ロック解除:** マイグレーションロックが残っている場合は `DATABASE_LOCKED` となり、`lockedBy`、`heartbeatAt`、`expired` が報告されます。他の実行プロセスが存在しないことを確認できた場合のみ `db unlock --force` を使用してください。
- **サンプルデータ:** `db sample` は開発環境で未適用のサンプルシード（`sample: true`）と `sampleDataToken` 登録を実行します。本番デプロイでは実行が拒否されます。詳細は [マイグレーションとシード](../app/database/migrations.md) を参照してください。

## OpenAPI、認可、ロケールのチェック

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all --json
pnpm nocobase openapi export --output openapi.json
pnpm nocobase authorization check --json
pnpm nocobase locales check
```

- **`openapi check` / `openapi export`:** 一時的な SQLite データベースとプロセス内のキュー、ジョブ、リアルタイムバックエンドでアプリをオフライン起動し、各ルートの `describeRoute()`、スキーマ、`$ref` 解決、組み込みエージェントの読み取り規約（`runToken` または `'x-agent-read-opt-out'`）を検証、あるいは OpenAPI 3.1 JSON を出力します。`--all` でプラグインとフレームワークルートも含めて検査し、`--verbose` で stderr にログを出力します。稼働中サーバーの `/api/swagger` と比較する際は `APP_SERVER_PORT` と `APP_BASE_PATH` を揃えてください。
- **`authorization check`:** アプリを起動せずにアプリおよびプラグインのソースを静的解析し、認可サーフェスの混在、ページやリソースの紐付け漏れ、翻訳ラベルや権限付与の不整合を検出します。動的な振る舞いは引き続き実行時テストで検証します。
- **`locales check`:** クライアントとサーバーで宣言された言語設定が一致しているか検証します。詳細は [テストと品質チェック](../app/testing.md) を参照してください。

## プラグイン、`plugin eject`、パッケージ、Skills

```bash
pnpm nocobase plugin inspect users --json
pnpm nocobase plugin register @nocobase/app-plugin-approvals --dry-run
pnpm nocobase plugin unregister approvals
pnpm nocobase plugin remove approvals
pnpm nocobase plugin update
pnpm nocobase plugin eject --list users
pnpm nocobase plugin eject users <unit...> --dry-run
pnpm nocobase plugin eject --check
pnpm nocobase skills sync --dry-run
```

- プリインストール済みの任意プラグインは `devDependencies` に配置され、Agent Skills を提供します。`plugin register` で有効化、`plugin unregister` で開発用依存と Skills を残したまま登録解除、`plugin remove` でパッケージと同期済み Skills をあわせて削除します。
- **`plugin eject`:** 短いプラグイン名（`users` など）を受け付け、プラグインコードを実行せずに動作します。`--list`、`<package> <unit...>`、`--remove`、`--status`、`--merged`、`--check`、`--sync` の各モードがあり、`--dry-run` で事前確認できます。取り込んだファイルは `client/overrides/` と `server/overrides/` に置かれ、`index.ts` が自動生成されます。詳細は [プラグイン管理](../plugins/delivery/build-and-publish.md) と [プラグインの eject](../plugins/delivery/source-customization.md) を参照してください。
- **`skills sync`:** インストール済みパッケージから `.agents/skills/`（および `.claude/skills/`）を再生成します。同期されたコピーは直接編集せず、元のパッケージ側を更新して再同期してください。詳細は [プラグイン Skills](../plugins/delivery/plugin-skills.md) を参照してください。

## プラグイン生成ツール（`@nocobase/create-plugin`）

既存 App のルートで実行し、`packages/app-plugin-<name>/` にローカルプラグインを生成して pnpm ワークスペースへ組み込みます（`--with` を 1 つ以上、または `--empty` のいずれかが必須で併用不可）。

```bash
pnpm create @nocobase/plugin@beta <name> (--with <capability>... | --empty) [options]
```

| オプション | 用途 |
| --- | --- |
| `--with <capability>` | 複数指定可能な能力選択（`all` で全 12 種）：`database`、`server.service-providers`、`server.routes`、`server.jobs`、`server.locales`、`client.routes`、`client.components`、`client.service-providers`、`client.react-providers`、`client.locales`、`cli`、`skills` |
| `--empty` | ランタイムエントリーを持たない最小パッケージ基盤のみ生成 |
| `--dir <directory>` | 対象 App ディレクトリを明示指定（既定はカレントディレクトリ） |
| `--display-name <name>` / `--description <text>` | パッケージの表示名と説明を設定 |
| `--no-install` | ファイル書き込みのみ行い `pnpm install` をスキップ |
| `--dry-run` / `--json` | 書き込まずに生成計画を検証・プレビュー、または標準 JSON エンベロープを出力（失敗時は `error.code` で分岐） |

短い名前（`audit-log` 等）は既定で `@nocobase/app-plugin-audit-log` になり、スコープ付き完全名（`@my-company/app-plugin-audit-log` 等）を指定するとスコープをそのまま保持します。各能力に対応するディレクトリとエントリーは[プラグイン構成](../plugins/start/plugin-structure.md)を参照してください。

## ポータル生成ツール（`@nocobase/create-portal`）

`@nocobase/app-plugin-multi-portal` をインストールしクライアントとサーバーの両方で登録済みのエンタープライズ版 App ルートで実行し、`packages/app-portal-<name>/` にローカルポータルを生成、依存インストールとエントリー登録まで自動で行います。

```bash
pnpm create @nocobase/portal@beta <name> [options]
```

| オプション | 用途 |
| --- | --- |
| `--dir <directory>` | 対象 App ディレクトリを明示指定（既定はカレントディレクトリ） |
| `--template minimal` | ポータルテンプレート（現在は `minimal` のみ対応） |
| `--title <locale=text>` | 言語別タイトル（複数指定可。言語省略時は `en-US`、`=` を含む英語は `en-US=A=B`） |
| `--description <locale=text>` | 言語別説明文（複数指定可、空文字可） |
| `--key <key>` | `/portals/<key>` と `/api/portals/<key>` のパスセグメント（既定は `app-portal-` を除いた短いパッケージ名。公開後は変更不可） |
| `--icon <name>` | 対応する組み込みアイコン名（12 種類、既定は `LayoutGrid`） |
| `--tone <n>` | `1` から `5` の整数チャートトーン（既定は `1`） |
| `--no-install` | ファイル生成のみ行い後続の `pnpm install` と `plugin register` コマンドを表示 |
| `--dry-run` / `--json` | 書き込まずに生成計画と `result.nocobase` を検証・プレビュー、または JSON 出力 |

生成されたポータルは未インストール状態で始まるため、DB 初期化後に **システム設定 › ポータル** からインストールして有効化します。詳細は[最初のポータルを書く](../portal/start/first-portal.md)と[ポータル構成](../portal/start/portal-structure.md)を参照してください。

## アプリ固有コマンドとブランド業務 CLI

- **アプリ固有コマンド（`app` トピック）:** `cli/commands/` 配下のファイルがそのまま `pnpm nocobase app ...` にマップされます（例: `cli/commands/orders/sync.ts` → `pnpm nocobase app orders sync`）。プラグインのコマンドはスコープと `app-plugin-` 接頭辞を除いたトピック名で登録されます。詳細は [コマンド開発](../app/cli/app-commands.md) と [CLI 拡張](../plugins/extensions/cli.md) を参照してください。
- **ブランド業務 CLI（`nocobase.cli`）:** `package.json` の `nocobase.cli` で設定し、`@nocobase/app-cli-client` によって動作します。利用者や外部コーディングエージェントがブラウザーのデバイス認可でサインインし、`GET /api/cli/manifest` が公開する業務コマンドを実行できます。ローカル確認には `pnpm nocobase cli link`、配布アーカイブ作成には `pnpm nocobase cli build --universal`（または `--runner`）を使います。詳細は [アプリ CLI クライアント](../app/cli/app-cli.md) を参照してください。

## JSON 出力、終了コード、自動化

対応コマンドに `--json` を付ける（またはセッション中 `NOCOBASE_CONTENT_TYPE=json` を設定する）と、stdout に 1 つの JSON ドキュメントが出力され、ログや進捗は stderr に送られます。

```json
{
  "schemaVersion": 1,
  "ok": true,
  "command": "config check",
  "status": "success",
  "result": {},
  "warnings": []
}
```

- **`status` の値:** `success`（成功）、`success-noop`（ドライランまたは変更不要）、`partial-success`（一部完了、`warnings` を確認）、`failure`（失敗、`error.code`、`error.suggestions`、`error.details` を確認）。
- **終了コード:** `0` は成功、`1` は実行時失敗、`2` は使い方エラーまたは安全拒否（`INVALID_USAGE`、`FORCE_REQUIRED`、`CONFIG_SHADOWED` など）。
- **診断:** 原因調査時は `NOCOBASE_CLI_DEBUG=1` を指定すると、機密情報をマスクした内部エラー詳細が stderr に出力されます。各コマンドの `--json`、`--dry-run`、`--force` 対応状況は `pnpm nocobase commands --json` で確認してください（`dev`、`build`、`start` などのパススルーコマンドは JSON エンベロープを出力しません）。

## 関連ドキュメント

- `cli/commands/` にアプリ独自の運用コマンドを作成する：[アプリコマンドの作成](../app/cli/app-commands.md)
- 業務 API を利用者向けのアプリ専用 CLI として提供する：[アプリ専用 CLI](../app/cli/app-cli.md)
- プラグインから CLI コマンド、ビルドフック、開発フックを提供する：[プラグイン開発 › CLI 拡張](../plugins/extensions/cli.md)
- 組み込み設定セクション、環境変数、`CONFIG_*` エラーコード一覧：[設定リファレンス](configuration.md)
