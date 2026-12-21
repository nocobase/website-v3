---
title: アプリコマンドとプラグインコマンド
metaDescription: cli/commands/ で自動検出される AppCommand を作成し、cli/plugins.ts にプラグインの CLI 機能を統合して、commands --json と統一 JSON エンベロープ規約に従いデプロイビルドまで検証します。
---

アプリ環境内の保守、診断、データエクスポートは `pnpm nocobase` で実行します。`cli/commands/` 配下にアプリ独自のコマンドを作成し、`cli/plugins.ts` でプラグインが提供するコマンドを統合できます。

グローバルの別バイナリーと衝突しないよう、素の `nocobase` ではなく常に `pnpm nocobase <topic> <command>` を使ってアプリ自身の `@nocobase/app-cli` を呼び出します。package scripts として定義されているのは `pnpm dev`、`pnpm build`、`pnpm start` と品質スクリプト（`pnpm test`、`pnpm lint`、`pnpm typecheck`、`pnpm check`）のみで、その他はすべて `pnpm nocobase` 経由です。

このガイドはアプリのディレクトリと設定にアクセスできる開発者や運用担当者向けです。ユーザーやコーディングエージェントがネットワーク経由で業務操作を行う単独クライアントについては [アプリ CLI クライアントの提供](app-cli.md)、プラグイン側の `./cli` 実装については [CLI 拡張](../../plugins/delivery/cli-extensions.md) を参照してください。

## ディレクトリ構造と自動検出

```text
cli/
├── commands/
│   └── statuses/
│       ├── export.ts       # pnpm nocobase app statuses export
│       └── _helpers.ts     # ヘルパーモジュール（コマンドとしては登録されない）
└── plugins.ts              # プラグイン CLI の登録入口
```

`cli/commands/` 配下で `AppCommand` サブクラスをデフォルトエクスポートするファイルは、インデックスファイルへの手動登録なしで相対パスに応じた `app` トピック配下へ自動検出されます（例：`cli/commands/sync-orders.ts` は `pnpm nocobase app sync-orders`、`cli/commands/statuses/export.ts` は `pnpm nocobase app statuses export`）。

自動検出とパッケージングでは次の規約に従います。

- `_` で始まるファイルやディレクトリ、および `lib` ディレクトリはスキップされるため、ヘルパーコードをコマンドの隣に配置できます。
- `cli/commands/` 配下に `dist`、`build`、`coverage`、`generated` という名前のディレクトリを作らないでください。プロジェクトの無視設定によりバージョン管理や検査から外れます。
- すべてのアプリコマンドは `dist/cli/` へコンパイルされてデプロイ物に含まれるため、実行時依存は本番 `dependencies` に宣言します。アプリコマンドに開発専用モードはないため、ソース依存のジェネレーターはプロジェクトスクリプトかプラグインの `devCommands` に置きます。
- `--help` やコマンド一覧取得時にも各モジュールがインポートされるため、トップレベルのインポートは `@nocobase/app-cli`、`@oclif/core`、Node 組み込みモジュールに留めます。重い依存は `run()` 内で `await import(...)` し、モジュールスコープでデータベース接続や処理を行わないでください。

## アプリコマンドを書く

次の例は、[マイグレーションとシードデータ](../database/migrations-and-seeds.md) で作成した `appStatuses` 辞書を読み取り、既存ファイルを上書きせずに JSON へエクスポートします。

`cli/commands/statuses/export.ts` を作成します。

```ts
// cli/commands/statuses/export.ts
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { AppCommand, CommandError, appPath } from '@nocobase/app-cli';
import { Flags, type Interfaces } from '@oclif/core';

export interface StatusExportResult {
  readonly file: string;
  readonly count: number;
  readonly written: boolean;
}

export default class ExportStatuses extends AppCommand {
  static override summary = 'Export the application status dictionary.';
  static override examples = [
    '<%= config.bin %> <%= command.id %> --dry-run --json',
    '<%= config.bin %> <%= command.id %> --output ./statuses.json --json',
  ];
  static override flags: {
    output: Interfaces.OptionFlag<string | undefined>;
    'dry-run': Interfaces.BooleanFlag<boolean>;
  } = {
    output: appPath({ description: 'Write a new JSON file at this path.' }),
    'dry-run': Flags.boolean({
      default: false,
      description: 'Read the dictionary without writing a file.',
    }),
  };

  async run(): Promise<StatusExportResult> {
    const { flags } = await this.parse(ExportStatuses);
    const { databaseManagerToken } = await import('@nocobase/db');
    const result = await this.withApp(async ({ app }) => {
      app.registerProviders();
      const database = app.container.resolve(databaseManagerToken);
      const rows = await database.repository('appStatuses').findMany({
        select: (s) => s.fields('code', 'title'),
        sort: (s) => [s.field('code').asc()],
        limit: 101,
      });
      if (rows.length > 100) {
        throw new CommandError('This example exports at most 100 statuses.', {
          code: 'EXPORT_LIMIT_EXCEEDED',
          suggestions: ['Add pagination before exporting larger dictionaries.'],
        });
      }

      const file = flags.output ?? app.paths.storage('exports/statuses.json');
      if (flags['dry-run'] || rows.length === 0) {
        return { file, count: rows.length, written: false };
      }
      try {
        await mkdir(dirname(file), { recursive: true });
      } catch (cause) {
        throw new CommandError('The output directory could not be prepared.', {
          code: 'EXPORT_WRITE_FAILED',
          cause,
        });
      }
      try {
        await writeFile(file, JSON.stringify(rows, null, 2) + '\n', {
          encoding: 'utf8',
          flag: 'wx',
        });
      } catch (cause) {
        if ((cause as NodeJS.ErrnoException).code === 'EEXIST') {
          throw new CommandError('The output file already exists.', {
            code: 'OUTPUT_EXISTS',
            exit: 2,
            suggestions: ['Choose another path with --output.'],
          });
        }
        throw new CommandError('The export file could not be written.', {
          code: 'EXPORT_WRITE_FAILED',
          cause,
        });
      }
      return { file, count: rows.length, written: true };
    });

    if (!result.written) this.setStatus('success-noop');
    this.log(result.written
      ? `Exported ${result.count} statuses to ${result.file}.`
      : `No file written: ${result.count} statuses; target ${result.file}.`);
    return result;
  }
}
```

アプリのルートから実行します。

```bash
pnpm nocobase app statuses export --help
pnpm nocobase app statuses export --dry-run --json
pnpm nocobase app statuses export --output ./statuses.json --json
```

同じパスで最後のコマンドをもう一度実行すると、既存ファイルを保護したまま終了コード `2` と `OUTPUT_EXISTS` を返します。

### 必要なアプリ機能の選択とパス解決

| 用途 | 入口 |
| --- | --- |
| アプリ配下のファイル位置を参照する | `this.rootDir`（アプリランタイムは読み込まない） |
| 設定、パス、環境を読む | `await this.withApp(async ({ app, env }) => ...)` |
| データベースや業務サービスを解決する | `withApp()` 内で `app.registerProviders()` を呼び、`app.container` を使う |
| 完全な起動ライフサイクルを使う | 必要な場合に限りコールバック内で `await app.start()` を呼ぶ |

`withApp()` は `server/app` からアプリを構築してコールバックを実行し、成功時も失敗時も終了と破棄を行います。終了処理の失敗は警告に留め、完了した処理が失敗扱いにならないようにします。`await app.start()` はコンシューマーやスケジュールも起動するため本当に必要な場合のみ呼び、`app` はコールバック内だけで使用してプレーンデータを返してください。

ローカルコマンドはアプリ設定で直接サービスにアクセスするため、ブラウザーユーザーのセッションやデータ範囲を引き継ぎません。ユーザー依存の操作は身元を明示検証するか、保護された HTTP API で提供してください（[認証、権限、行レベルデータ範囲](../server/auth-permissions-and-data-scopes.md) を参照）。

パスオプションには `appPath({ description, default })` を使います。ユーザー指定の相対パスは現在の作業ディレクトリから、既定値はアプリルートから解決され、`run()` は常に絶対パスを受け取ります。ストレージ配下の既定パスはデプロイ構成に対応するため `app.paths.storage()` で算出してください。

## コマンド発見と JSON エンベロープ規約

### `pnpm nocobase commands --json` による発見

`pnpm nocobase commands --json` は、組み込み、アプリ独自、プラグイン提供の全コマンドについて、出典、概要、引数、フラグ、使用例、`--json`、`--dry-run`、`--force` の対応状況を一覧出力します。コーディングエージェントや自動化スクリプトは実行前にこの一覧を参照します。

`examples` は安全な形式（`--dry-run --json`）を先頭にし、各フラグに説明を付け、次の標準安全フラグを用います。

- **`--dry-run`**：ファイルもデータベースも変更せず（存在しない SQLite ファイルも作らず）、`this.setStatus('success-noop')` を設定して `result` に実行計画を返します。
- **`--force`**：破壊的操作を非対話シェルで実行する際に必須です。確認できない場合は `new CommandError(..., { code: 'FORCE_REQUIRED', exit: 2, details: { plan }, suggestions })` を投げます。

### JSON エンベロープ、終了コード、ログ規約

`AppCommand` は標準で `--json` を提供します（セッション全体で有効にするには `NOCOBASE_CONTENT_TYPE=json`）。成功時も失敗時も stdout には統一形式の 1 つの JSON ドキュメントが出力されます。

```json
{
  "schemaVersion": 1,
  "ok": true,
  "command": "app statuses export",
  "status": "success-noop",
  "result": {
    "file": "/path/to/my-app/storage/exports/statuses.json",
    "count": 2,
    "written": false
  },
  "warnings": []
}
```

失敗時は `ok: false`、`status: "failure"` となり、`error` に `{ code, message, suggestions, details }` が入ります。

| 用途 | API | `--json` なし | `--json` あり |
| --- | --- | --- | --- |
| 人向けの要約 | `this.log(text)` | stdout 出力 | 出力しない |
| プログラム向け結果 | `return result` | 出力しない | `result` に格納 |
| 進捗表示 | `this.logToStderr(text)` | stderr 出力 | stderr 出力 |
| 警告 | `this.warn(text)` | stderr 出力 | `warnings` 配列に格納 |
| 失敗 | `throw new CommandError(msg, opts)` | stderr にメッセージと提案 | `error` を返し非ゼロ終了 |

次の規約を守ってください。

- **ステータス値**：既定は `success`。プレビューや変更なしの場合は `this.setStatus('success-noop')`、一部未完了がある場合は `this.setStatus('partial-success')` を使います。`result` にシークレットや巨大な出力を含めないでください。
- **終了コード**：成功は `0`、実行時エラーは `1`（`CommandError` の既定）、使い方の誤りは `2`（`INVALID_USAGE`、`FORCE_REQUIRED`、`OUTPUT_EXISTS`）。
- **実行可能な提案**：`suggestions` には文字列または `{ message, run: this.cliCommand(['db', 'apply']) }` を渡します。`this.cliCommand()` はソース環境では `pnpm nocobase ...`、ビルド済み `dist/` では `node <dist>/cli/index.js ...` を自動生成します。
- **禁止 API**：`console.log()`、`process.exit()`、`this.exit()`、`this.logJson()`、`this.error()` は JSON エンベロープや終了コードを壊すため使用禁止です（共有 Lint 規則でも拒否されます）。
- **ログとデバッグ**：コマンド実行中のアプリログは stderr に出るため stdout の JSON を汚しません。`CommandError` はシークレット漏洩防止のため既定で `cause` を出力しませんが、`NOCOBASE_CLI_DEBUG=1` で伏せ字済みのエラー連鎖を stderr に確認できます。永続的な運用ログは `withApp()` 内で `@nocobase/app-server/logging` の `loggingToken` を使います（[サポートユーティリティ](../../framework/support-utilities.md) を参照）。

## プラグインコマンドを組み込む

プラグインは `./cli` エントリーからコマンドを公開し、アプリは `cli/plugins.ts` で登録します。先にプラグインのドキュメントと `package.json` の exports を確認してください。CLI を登録しても `server/plugins.ts` のサービス登録は自動で行われません（[プラグイン管理](../capabilities/plugin-management.md) を参照）。

### `cli/plugins.ts` へ登録する

[CLI 拡張](../../plugins/delivery/cli-extensions.md) で作成したチュートリアルパッケージ `@nocobase/app-plugin-notice-cli` の例では、プレビュー後に登録を適用します。

```bash
pnpm nocobase plugin register @nocobase/app-plugin-notice-cli --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-notice-cli --no-install
```

`cli/plugins.ts` を確認し、Foundation、Scheduler、Agents など既存エントリーを保持します。

```ts
// cli/plugins.ts
import { defineCliPlugins, type AppCliPlugins } from '@nocobase/app-cli';
import foundation from '@nocobase/app-plugin-foundation/cli';
import scheduler from '@nocobase/app-plugin-scheduler/cli';
import noticeCli from '@nocobase/app-plugin-notice-cli/cli';

const cliPlugins: AppCliPlugins = defineCliPlugins([
  scheduler,
  foundation,
  noticeCli,
]);

export default cliPlugins;
```

トピック名は通常、パッケージ名から npm スコープと `app-plugin-` 接頭辞を除いた名称（`notice-cli` や `cli-example`）になります。重複トピックは競合し、配列順で上書きできません。

```bash
pnpm nocobase notice-cli preview --help
pnpm nocobase notice-cli preview --text " Hello " --json
pnpm nocobase cli-example greet world --json
```

### 実行時コマンド、開発用コマンド、ビルドフック

| プラグイン CLI 機能 | 用途 | ビルド済み `dist/` |
| --- | --- | --- |
| `commands` | 実行時の診断や保守 | 含まれる |
| `devCommands` | ソース検査やコード生成 | 登録されない |
| `buildHooks` | `beforeBuild`、`afterClientBuild`、`afterServerBuild`、`afterBuild` タスク | `pnpm build` 時に実行 |
| `devHooks` | `beforeDev` 準備タスク | `pnpm dev` 前に実行 |

登録済みフックは `pnpm build` と `pnpm dev` が自動収集して実行するため、アプリのスクリプトにコピーしないでください。フックの `command` はシェル文字列ではなく実行ファイルと引数の配列です。

プラグインの CLI 公開だけを止める場合は、`cli/plugins.ts` からインポートと配列項目を削除して再ビルドします。

## テストとビルド済みデプロイでの検証

コマンドテストは `tests/cli/` に配置し、`@nocobase/app-testing/cli` を使います。

- フラグやファイル操作、スタブサービスのみを使うコマンドは `bindAppCommand()` と `runAppCommand()` を使います。
- 実際のアプリと分離テストデータベースを開くコマンドは `createTestAppConfig()` と `bindTestAppCommand()` を使い、必ず `finally` で `config.dispose()` を呼びます。
- `exitCode ?? 0`、`run.json()`、データベース行、出力ファイルを検証し、出力キャプチャを伴う CLI テストは順次実行します（[テストと品質チェック](../engineering/testing-and-checks.md) を参照）。

ソース環境とビルド済みデプロイ入口の両方を確認します。

```bash
pnpm lint
pnpm typecheck
pnpm nocobase commands --json
pnpm build
node dist/cli/index.js commands --json
node dist/cli/index.js app statuses export --dry-run --json
```

ビルド済み `dist/` では、`node dist/cli/index.js` に実行時組み込みコマンド（`config`、`db`、`collections`、`locales`、`info`）、`cli/commands/` のアプリコマンド、プラグインの `commands` だけが登録され、`devCommands` およびソース専用コマンド（`dev`、`build`、`start`、`dist`、`plugin`、`package`、`skills`）は除外されます。

参考実装：[アプリのコマンド作成リファレンス](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-skills/skills/nocobase-app-development/references/commands.md)、[既定テンプレートの CLI 登録](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/templates/app-template-default/cli/plugins.ts)、[CLI Example の宣言](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/examples/app-plugin-cli-example/cli/index.ts)、[概要とランタイム](../../framework/overview-and-runtime.md)、[CLI リファレンス](../../reference/cli.md)。
