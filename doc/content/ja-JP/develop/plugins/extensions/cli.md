---
title: CLI 拡張
metaDescription: defineCliPlugin を中心に NocoBase 3 プラグインの CLI 機能を構成し、commands・devCommands・rootCommand・extendsTopic・ビルド／開発フック・テストと dist 配布境界を解説します。
---

プラグインのコマンドライン機能は `./cli` エントリーから **`defineCliPlugin()`** の静的宣言として公開し、ホストアプリの `cli/plugins.ts` に明示登録します。CLI は `./client` や `./server` から独立したエントリーであり、フロントエンドやサーバーの実装は不要です。アプリ固有の `app` コマンドは[アプリコマンドの作成](../../app/cli/app-commands.md)を参照し、本ページでは **`defineCliPlugin()` の全スロットとプラグイン固有の契約**を解説します。

## `defineCliPlugin` 入口と提供スロット一覧

`cli/index.ts` でコマンドクラスを静的インポートして `defineCliPlugin()` に渡します（別ファイル `cli/plugin.ts` は不要です）。

```ts
// cli/index.ts
import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';

import ArtifactBuild from './artifact-build.js';
import PreviewNotice from './preview.js';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-plugin-notice',
  description: 'Commands for the Notice plugin.',
  topics: {
    artifact: 'Manage generated notice artifacts.',
  },
  commands: {
    preview: PreviewNotice,
  },
  devCommands: {
    'artifact:build': ArtifactBuild,
  },
  buildHooks: {
    afterServerBuild: [
      {
        label: 'Verify notice artifacts',
        command: ['node', './scripts/verify-notice.mjs'],
      },
    ],
  },
});

export default cliPlugin;
```

| フィールド | 役割 |
| --- | --- |
| `packageName` | 必須。スコープ付きパッケージ名（既定トピック導出・衝突時の識別に使用） |
| `topic` / `extendsTopic` | 任意かつ排他。`topic` は自動導出名と一致必須（改名不可）。`extendsTopic` は別プラグインのトピック配下へサブコマンドを追加 |
| `description` / `topics` | `--help` に表示するトップトピックおよびネスト子トピック（例：`artifact:build` に対する `artifact`）の説明。コマンドを持たない子キーは拒否 |
| `commands` / `devCommands` | `commands` はソースと本番 `dist/` の両方で利用可能、`devCommands` はソース専用で `dist/` から除外（キー重複不可） |
| `rootCommand` / `devRootCommand` | 排他。`pnpm nocobase <topic>` 自体で実行されるコマンド（サブコマンドが優先されるため位置引数よりフラグ推奨） |
| `buildHooks` / `devHooks` | `pnpm build`（4 段階）および `pnpm dev`（`beforeDev`）へ差し込むフック配列 |

> [!NOTE]
> `pnpm nocobase --help` 実行時にコマンドツリー組み立てのため全 `cli/index.ts` とコマンドクラスがインポートされます。トップレベルのインポートは `@nocobase/app-cli`・`@oclif/core`・Node 標準モジュールに抑え、重い依存は `run()` 内で `await import()` してください。

## コマンドの実装と出力契約

### `AppCommand` の継承と 3 段階のアクセス深度

すべてのプラグインコマンドは `@nocobase/app-cli` の `AppCommand` を継承します（`--json` フラグと標準 JSON エンベロープは組み込み済み。`--json` を再定義せず、`this.exit()`・`this.logJson()`・`this.error()`・`console.log()` は使用禁止）。

```ts
// cli/preview.ts
import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Flags, type Command, type Interfaces } from '@oclif/core';

export interface NoticePreviewResult {
  readonly text: string;
  readonly length: number;
}

export default class PreviewNotice extends AppCommand {
  static override summary = 'Preview normalized notice text.';
  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --text "Hello" --json',
  ];
  static override flags: { text: Interfaces.OptionFlag<string> } = {
    text: Flags.string({ description: 'Notice text to preview.', required: true }),
  };

  public async run(): Promise<NoticePreviewResult> {
    const { flags } = await this.parse(PreviewNotice);
    const text = flags.text.trim();
    if (!text || text.length > 200) {
      throw new CommandError('Text must be 1 to 200 characters.', {
        code: 'INVALID_TEXT',
        exit: 2,
      });
    }
    const result: NoticePreviewResult = { text, length: Array.from(text).length };
    this.log(`${result.text} (${result.length})`);
    return result;
  }
}
```

目的に応じて最小限の読み込み深度を選びます（単一の設定値確認のためだけに `app.start()` を呼ばないでください）。

| 用途 | API |
| --- | --- |
| アプリ内ファイル参照のみ | `this.rootDir`（読み込みコストなし） |
| 静的設定・環境変数・コンテナサービス | `await this.withApp(async ({ app, env }) => ...)`（サービス必要時のみ `app.registerProviders()`） |
| DB マイグレーション・設定ストア・全ライフサイクル | `withApp()` 内で明示的に `await app.start()` |

### パスフラグ・ログ・エラー規約

- **パスフラグには `appPath()` を使用**：`@nocobase/app-cli` の `appPath({ description, default })` はユーザー入力をカレントディレクトリ基準、既定値をアプリルート基準で絶対パスへ解決するため、`process.cwd()` の手計算が不要です。
- **出力系統の分離**：人間向け表示は `this.log()`（`--json` 時は抑制）、プログラム向け結果は `return result`、進捗は `this.logToStderr()`、警告は `this.warn()`、失敗は `CommandError(message, { code, suggestions, details, exit })`（使い方エラーは `exit: 2`、次のコマンド提案には `this.cliCommand(['db', 'apply'])` を使用）。ドライランや変更なしは `this.setStatus('success-noop')` を呼び出します。
- **`isolatedDeclarations` 準拠**：公開 `.d.ts` 生成のため `args`・`flags`・`examples`・戻り値型を明示してください。

## トピック命名・`extendsTopic`・開発専用コマンド

### 自動導出トピックと `extendsTopic`

プラグインは単一のフラットなトピック空間を共有します。
- **自動導出**：スコープと `app-plugin-` 接頭辞（非アプリプラグインは `-cli` 接尾辞）を除いた名前になります（例：`@nocobase/app-plugin-notice` → `notice`、`@nocobase/audit-cli` → `audit`）。異なるスコープでも同名トピックは衝突エラーになり、組み込み予約語（`build`・`config`・`db`・`plugin` 等）も使用不可です。
- **既存プラグインへのコマンド追加（`extendsTopic`）**：拡張・商用プラグイン（例：`@nocobase/app-plugin-approvals-pro` が `approvals` を拡張）は `topic` を省いて `extendsTopic: 'approvals'` を指定します。`package.json#nocobase.cli.entry` で検出されるパッケージでは、`package.json` 側にも一致する `nocobase.cli.extendsTopic: "approvals"` を宣言してください。対象トピック未登録時は警告を出してスキップされ、コマンド名重複はエラーになります。

### `commands`・`devCommands`・`rootCommand`

- **`commands`**：ソース環境（`pnpm nocobase <topic> <cmd>`）とビルド済み `dist/`（`node dist/cli/index.js <topic> <cmd>`）の両方で動作。階層コマンドはコロン区切り（`'artifact:build'` → `nocobase notice artifact build`）。
- **`devCommands` / `devRootCommand`**：ソースチェックアウト専用（コード生成や静的検査）で `dist/` ビルド時に除外されます。
- コマンドを持たずフックのみを提供する定義も有効です（コマンドもフックもない場合は警告）。

## ビルドおよび開発ライフサイクルフック

`pnpm build` には `buildHooks`、`pnpm dev` には `devHooks` を登録します。

| フック定義 | ステージ | 実行タイミング |
| --- | --- | --- |
| `buildHooks` | `beforeBuild` | `dist/` クリア**直後**（ここで `dist/` へ書いた成果物は消されない） |
| `buildHooks` | `afterClientBuild` | `dist/client` ビルド完了後 |
| `buildHooks` | `afterServerBuild` | `dist/server` ビルド完了後 |
| `buildHooks` | `afterBuild` | `pnpm build` 完了直前 |
| `devHooks` | `beforeDev` | `pnpm dev` が前後監視プロセスを起動する前（`dev` は常駐するため `after*` なし） |

各フックは `{ command: readonly string[], label?: string }` 形式で、**シェルを経由せず**直接プロセス起動されます（`&&`・パイプ・リダイレクト・`FOO=1` は不可）。複数工程は配列で分割し、非ゼロ終了時はビルド／起動が中断されます。

## エクスポート・テスト・登録確認

`package.json` に `./cli` のソース／ビルド両エクスポートを対で記載し、`@nocobase/app-cli` と `@oclif/core` を `peerDependencies`（`@nocobase/app-testing` は `devDependencies`）に置きます。

`tests/cli/` では `@nocobase/app-testing/cli` の `bindAppCommand()` と `runAppCommand()` で出力・終了コード・JSON エンベロープを検証します（実 App 構成が必要な場合は `createTestAppConfig()` と `bindTestAppCommand()` を使用し、標準入出力キャプチャのため直列実行します）。

```ts
import { bindAppCommand, runAppCommand } from '@nocobase/app-testing/cli';
import { describe, expect, it } from 'vitest';

import cliPlugin from '../../cli/index.js';
import PreviewNotice from '../../cli/preview.js';

const Bound = bindAppCommand(PreviewNotice, {
  id: `${cliPlugin.topic}:preview`,
  rootDir: import.meta.dirname,
});

describe('notice preview', () => {
  it('returns structured JSON on success and exit 2 on invalid input', async () => {
    const ok = await runAppCommand(Bound, ['--text', ' Hello ', '--json']);
    expect(ok.exitCode ?? 0).toBe(0);
    expect(ok.json()).toMatchObject({
      ok: true,
      command: 'notice preview',
      result: { text: 'Hello', length: 5 },
    });

    const bad = await runAppCommand(Bound, ['--text', ' ', '--json']);
    expect(bad.exitCode).toBe(2);
    expect(bad.json()).toMatchObject({ ok: false, error: { code: 'INVALID_TEXT' } });
  });
});
```

App ルートで登録し、ソース環境とビルド済み `dist/` の両方で動作を確認します。

```bash
pnpm --filter @nocobase/app-plugin-notice check
pnpm nocobase plugin register @nocobase/app-plugin-notice --no-install
pnpm nocobase notice preview --text "Hello" --json
pnpm build && node dist/cli/index.js notice preview --text "Hello" --json
```

## 関連ドキュメント

- アプリ固有 `app` コマンド：[アプリコマンドの作成](../../app/cli/app-commands.md)
- 組み込み CLI と JSON エンベロープ：[CLI リファレンス](../../reference/cli.md)
- 全体構成とテスト：[プラグイン構成](../start/plugin-structure.md)、[プラグインテスト](../delivery/testing.md)
