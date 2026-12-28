---
title: アプリコマンドの作成
metaDescription: "cli/commands/ に自動検出される AppCommand アプリコマンドを実装し、cli/plugins.ts でプラグイン CLI を登録する方法、統一 JSON エンベロープ、ランタイム保護、dist/cli/index.js の分離とテストを解説。"
---

NocoBase 3 アプリケーションでは、ローカルの保守作業、診断、DB マイグレーション、データ出力を `pnpm nocobase <topic> <command>` で実行します。`cli/commands/` にアプリ独自のコマンドを追加し、`cli/plugins.ts` でプラグイン提供の CLI トピックを有効化すれば、ビルド後も `node dist/cli/index.js` から本番ランタイムコマンドを実行できます。

グローバルの `nocobase` ではなく常に `pnpm nocobase ...` を使用し、対象アプリが依存する `@nocobase/app-cli` を確実に解決してください。ルート `package.json` の scripts に置くのは `pnpm dev`、`pnpm build`、`pnpm start` および品質チェック（`pnpm test`、`pnpm lint`、`pnpm typecheck`、`pnpm check`）のみで、それ以外の操作はすべて `pnpm nocobase` 経由で呼び出します。

本ページはアプリディレクトリと設定にアクセスできる開発者・運用者向けです。稼働中のアプリへ HTTP 経由で接続する独立ブランド CLI については [アプリ専用 CLI](app-cli.md)、プラグインの `./cli` エントリ作成については [CLI 拡張](../../plugins/extensions/cli.md) を参照してください。

## コマンド体系と自動検出ルール

`pnpm nocobase` を実行すると、組み込みトピック、独立 CLI パッケージ、`cli/plugins.ts` に登録されたプラグイン CLI、`cli/commands/` 配下のアプリコマンドの 4 系統からコマンドツリーが構築されます。

### cli/commands の自動スキャンと命名境界

```text
cli/
├── commands/
│   └── statuses/
│       ├── export.ts       # pnpm nocobase app statuses export
│       └── _helpers.ts     # 先頭アンダースコアは検出対象外
└── plugins.ts              # プラグイン CLI 登録エントリ
```

`cli/commands/` 配下で `AppCommand` サブクラスをデフォルトエクスポートするファイルは、インデックスファイルなしで相対パスに応じて `app` トピック配下へ自動登録されます（例：`cli/commands/sync-orders.ts` は `pnpm nocobase app sync-orders`、`cli/commands/statuses/export.ts` は `pnpm nocobase app statuses export`）。

ファイル配置とバンドルの規約は次のとおりです。

- **`index.ts` の折りたたみは行われません**：`cli/commands/orders/index.ts` は `pnpm nocobase app orders` ではなく `pnpm nocobase app orders index` として登録されます。`app orders` にしたい場合は `cli/commands/orders.ts` として配置してください。
- **スキップされる補助パス**：`_` または `.` で始まるファイル・ディレクトリ、および `lib` という名前のディレクトリは検出対象外となるため、共通ヘルパーを安全に置けます。
- **ビルド予約ディレクトリ名を避ける**：`cli/commands/` 配下に `dist`、`build`、`coverage`、`generated` という名前のディレクトリを作成しないでください。Git、フォーマッター、ビルド規則により無視されます。
- **トップレベル import を軽量に保つ**：`--help` や `pnpm nocobase commands --json` 実行時にもコマンドモジュールが読み込まれます。トップレベルは `@nocobase/app-cli`、`@oclif/core`、Node 組み込みモジュールに留め、重い依存は `run()` 内で `await import(...)` により動的読み込みしてください。モジュール読み込み時に DB 接続や副作用を実行してはなりません。
- **ランタイム依存は `dependencies` に記載**：`cli/commands/` のすべてのコマンドは `dist/cli/` へコンパイルされ本番成果物に含まれるため、実行時依存はルート `package.json` の `dependencies` に宣言する必要があります。ソースコード前提の開発スクリプトは `scripts/` またはプラグインの `devCommands` に配置します。

### ビルド成果物 dist/cli/index.js における組み込み・開発専用コマンドの分離

開発環境（`pnpm nocobase`）ではすべての組み込みトピックが利用できますが、本番ビルドで生成される `node dist/cli/index.js` にはランタイム向けトピックのみが含まれ、開発専用トピックは除外されます。

| 層 | 組み込みトピック | プラグイン提供分 |
| --- | --- | --- |
| **本番ビルドに同梱（`dist/cli/index.js`）** | `backup`、`collections`、`commands`、`config`、`db`、`info`、`locales`、`openapi`、`secrets`、および全 `app` コマンド | プラグインの `commands` と `rootCommand` |
| **開発専用（ビルド時は除外）** | `authorization`、`build`、`cli`、`dev`、`dist`、`package`、`plugin`、`screenshot`、`skills`、`start` | プラグインの `devCommands` と `devRootCommand` |

開発時は `pnpm nocobase commands --json`、ビルド後は `node dist/cli/index.js commands --json` を実行すると、現在のエントリで利用可能なコマンド一覧・フラグ・提供元を JSON で確認できます。組み込みコマンドの詳細は [CLI リファレンス](../../reference/cli.md) を参照してください。

## AppCommand アプリコマンドの作成

アプリコマンドは `@nocobase/app-cli` の `AppCommand` を継承します。`@oclif/core` を土台に、アプリルート解決、`withApp()` によるライフサイクル管理、統一 `--json` エンベロープ、構造化エラーを備えています。

### 引数、フラグ、withApp、JSON 契約

受注件数をステータス別に集計して出力する `cli/commands/orders/summary.ts`（`pnpm nocobase app orders summary`）の実装例です。

```ts
// cli/commands/orders/summary.ts
import { AppCommand, CommandError, appPath } from '@nocobase/app-cli';
import { databaseManagerToken } from '@nocobase/db';
import { Flags } from '@oclif/core';

export default class OrdersSummaryCommand extends AppCommand {
  static override description = 'Export sales order counts grouped by status.';

  static override flags = {
    status: Flags.string({
      description: 'Filter orders by status.',
      options: ['draft', 'pending', 'approved', 'shipped', 'completed'],
    }),
    output: appPath({
      description: 'Write the JSON summary to a file relative to the app root.',
    }),
  };

  override async run() {
    const { flags } = await this.parse(OrdersSummaryCommand);

    const summary = await this.withApp(async ({ app }) => {
      const db = app.container.resolve(databaseManagerToken);
      const repo = db.repository('orders');
      const total = await repo.count(flags.status ? { filter: { status: flags.status } } : {});
      return {
        status: flags.status ?? 'all',
        total,
      };
    });

    if (summary.total === 0) {
      this.setStatus('success-noop');
      this.warn('No matching orders were found.');
    }

    if (flags.output) {
      const { writeFile } = await import('node:fs/promises');
      await writeFile(flags.output, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
    }

    if (!this.jsonEnabled()) {
      this.log(`Orders (${summary.status}): ${summary.total}`);
      this.log(`Run ${this.cliCommand(['orders', 'summary', '--json'])} for structured output.`);
    }

    return summary;
  }
}
```

主な組み込み機能は次のとおりです。

- **`enableJsonFlag = true` が既定で有効**：すべてのコマンドが `--json` をサポートし、環境変数 `NOCOBASE_CONTENT_TYPE=json` でも JSON モードに切り替えられます。JSON モードでは `run()` の戻り値がスキーマバージョン 1（`COMMAND_JSON_SCHEMA_VERSION = 1`）のエンベロープとして `stdout` へ出力され、`warn()` などの診断メッセージは `stderr` へ送られます。

```json
{
  "ok": true,
  "command": "app orders summary",
  "status": "success",
  "result": { "status": "all", "total": 42 },
  "warnings": []
}
```

- **`withApp(({ app, env }) => ...)`**：現在の設定でサーバーアプリを生成し、コールバック終了または例外送出後に必ずシャットダウンして DB 接続やハンドルを解放します。`withApp()` を使わずにランタイムを開いたままにした場合、CLI 終了前に `stderr` へ警告が出力され強制クローズされます。コールバック内で設定を読み取る際は用途に応じて 3 段階の起動深度を選べます（[サーバー › 設定](../server/configuration.md)）。
  - **静的設定のみ（最速・DB 非接続）**：直接 `app.config.get(...)` を呼び出し、`defaults` + `config.yml` + `env` を取得（DB の `store` 上書きは含まない）；
  - **サービス登録のみ**：先に `app.registerProviders()` を呼び出してコンテナからサービスを解決（`store` は未接続）；
  - **完全な設定とサービス**：先に `await app.start()` を実行し、DB 実行時 `store` 上書きを含む最終設定と全サービスを利用。
- **`appPath()` フラグヘルパー**：サブディレクトリや `dist/cli/index.js` から呼び出しても、`this.rootDir` 基準で一貫してパスを解決します。
- **`cliCommand(args)`**：実行中のエントリに応じた案内コマンドを整形します（開発時は `pnpm nocobase ...`、本番成果物では `node dist/cli/index.js ...`）。

### ステータス、CommandError、ランタイム保護

スクリプトや CI が結果を正確に判定できるよう、`setStatus()` と `CommandError` を用いて構造化された状態を返します。

- **`setStatus(status)`**：`'success'`（既定）、`'success-noop'`（正常終了・変更なし）、`'partial-success'`（一部成功）を指定でき、JSON エンベロープの `status` に反映されます。
- **`CommandError`**：機械可読な `code`、メッセージ `message`、任意の `exitCode`（既定 `1`）、`details`、`suggestions` を保持します。`--json` モードでは `{ ok: false, command, error: { code, message, details, suggestions }, warnings }` として出力されます。`NOCOBASE_CLI_DEBUG=1` を指定すると原因チェーンとスタックトレースも表示されます。

```ts
throw new CommandError('ORDER_EXPORT_EMPTY', 'No orders matched the given status filter.', {
  exitCode: 2,
  details: { status: flags.status },
  suggestions: [{ command: this.cliCommand(['app', 'orders', 'summary']), summary: 'Run without status filter' }],
});
```

- **ランタイム保護と Lint ガード**：
  - `AppCommand` 内で `this.exit()` や `this.logJson()` を直接呼び出すとランタイムエラーが送出されます。処理を中断するときは `CommandError` を投げ、構造化データを返すときは `run()` からオブジェクトをそのまま返してください。
  - 人間向け出力は `if (!this.jsonEnabled())` 内で `this.log()` を使い、診断ログは `this.logToStderr()` または `this.warn()` を使用します。`@nocobase/dev-config` の ESLint ルールも `cli/` 配下での `process.stdout` 直接出力や `process.exit()` を禁止します。

## アプリへのプラグイン CLI 登録

プラグインは `./cli` サブパスエクスポートを通じて保守コマンド、開発コマンド、ライフサイクルフックを提供できます。

### cli/plugins.ts の設定と既存トピックの拡張

`cli/plugins.ts` はアプリ側でプラグイン CLI を明示登録する唯一のエントリです。デフォルトテンプレートでは `@nocobase/app-plugin-agents/cli` のみが登録されています（存在しない `@nocobase/app-plugin-foundation/cli` を import しないでください）。

```ts
// cli/plugins.ts
import { defineCliPlugins } from '@nocobase/app-cli';
import agents from '@nocobase/app-plugin-agents/cli';
import approvals from '@nocobase/app-plugin-approvals/cli';

export default defineCliPlugins([agents, approvals]);
```

OSS および商用版で `./cli` をエクスポートする主な組み込みプラグインは次のとおりです。

- **Community 版**：`@nocobase/app-plugin-agents/cli`、`@nocobase/app-plugin-approvals/cli`、`@nocobase/app-plugin-demo-mode/cli`、`@nocobase/app-plugin-scheduler/cli`。
- **商用版**：`@nocobase/app-plugin-approvals-pro/cli`（`extendsTopic` で `approvals` トピックを拡張）、`@nocobase/app-plugin-snowflake-worker/cli`（Enterprise 版 `snowflake-worker` 管理トピック）。

`defineCliPlugin()` で定義したプラグインは `pluginTopicFor(packageName)` から既定トピック名を決定し（例：`@nocobase/app-plugin-scheduler` は `scheduler`）、`extendsTopic` で既存トピックへコマンドを追加したり、`rootCommand` / `devRootCommand` でトピック既定コマンドを用意したりできます。

独自プラグイン（例：`@nocobase/app-plugin-orders-cli`）を追加する場合は、`cli/plugins.ts` の `defineCliPlugins([...])` にデフォルトエクスポートを加えます。`commands` で宣言されたランタイムコマンドは `pnpm build` 時に `dist/cli/plugins.json` へ自動出力されます。

### 独立 CLI パッケージとビルド・開発フック

`cli/plugins.ts` 以外にも、`@nocobase/app-cli` には 2 つの拡張ポイントがあります。

- **独立 CLI パッケージの自動検出**：アプリの依存関係に含まれる独立した `@nocobase/*-cli` パッケージは、パッケージメタデータから自動検出されてトピックがマウントされます。
- **ビルド・開発フック**：プラグイン CLI 定義には `buildHooks`（`beforeBuild`、`afterClientBuild`、`afterServerBuild`、`afterBuild`）および `devHooks`（`beforeDev`）を持たせられます。たとえば `@nocobase/app-plugin-agents/cli` は `afterServerBuild` フックを使い、`pnpm build` 中に配布用ユニバーサル CLI 成果物を自動生成します。詳細は [ビルド](../build.md) と [CLI 拡張](../../plugins/extensions/cli.md) を参照してください。

## 単体テストとアプリコマンドの検証

コマンドの単体テストは `tests/cli/` に配置し、`@nocobase/app-testing/cli` の `createTestAppConfig()`、`bindTestAppCommand()`、`runAppCommand()` を使用します。隔離された設定ファイル、ストレージディレクトリ、`stderr` ログ出力が自動で配線されます。

```ts
// tests/cli/orders-summary.test.ts
import {
  bindTestAppCommand,
  createTestAppConfig,
  runAppCommand,
} from '@nocobase/app-testing/cli';
import { afterEach, describe, expect, it } from 'vitest';
import OrdersSummaryCommand from '../../cli/commands/orders/summary.js';

describe('app orders summary', () => {
  const cleanups: Array<() => Promise<void>> = [];

  afterEach(async () => {
    while (cleanups.length > 0) {
      await cleanups.pop()?.();
    }
  });

  it('returns structured JSON summary on an isolated database', async () => {
    const config = await createTestAppConfig({ rootDir: process.cwd() });
    cleanups.push(config.cleanup);

    const Command = bindTestAppCommand(OrdersSummaryCommand, { config });
    const result = await runAppCommand(Command, ['--json']);

    expect(result.exitCode).toBe(0);
    const envelope = JSON.parse(result.stdout);
    expect(envelope.ok).toBe(true);
    expect(envelope.status).toBe('success-noop');
    expect(envelope.result).toEqual({ status: 'all', total: 0 });
  });
});
```

コミット前に開発環境とビルド成果物の双方を確認します。

```bash
pnpm nocobase commands --json                  # app トピック配下での自動検出を確認
pnpm nocobase app orders summary --json        # 開発環境での実行と JSON エンベロープを確認
pnpm test tests/cli/orders-summary.test.ts     # 単体テストを実行
pnpm build && node dist/cli/index.js app orders summary --json  # 本番ビルド CLI 成果物を検証
```

テスト支援ツールの詳細は [テスト](../testing.md) を参照してください。

## 関連ドキュメント

- OpenAPI エンドポイントから利用者向けのアプリ専用 CLI を生成する：[アプリ専用 CLI](app-cli.md)
- 組み込み `pnpm nocobase` コマンド一覧と `--json` 出力規約：[CLI リファレンス](../../reference/cli.md)
- プラグインから CLI トピック、開発コマンド、ビルドフックを拡張する：[プラグイン開発 › CLI 拡張](../../plugins/extensions/cli.md)
- CLI、サーバー、データベースの隔離テスト構成：[テスト](../testing.md)
