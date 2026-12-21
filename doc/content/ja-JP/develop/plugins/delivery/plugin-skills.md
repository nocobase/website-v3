---
title: プラグイン Skill と開発ガイド
metaDescription: アプリのエージェント向けに skills/ でプラグイン Skill を作成、同期、検証し、プラグインルートの AGENTS.md でソース保守規約を管理する方法を解説します。
---

NocoBase 3 のプラグインには、対象と目的が異なる 2 種類のエージェント向けガイダンスがあります。

| ファイル | 対象 | 役割 | `skills sync` の同期対象 |
| --- | --- | --- | --- |
| `<plugin>/skills/<skill>/SKILL.md` | プラグインを利用するアプリのエージェント | 公開エントリ、前提条件、統合手順、権限、検証方法 | はい（`<app>/.agents/skills/<skill>/` へコピー） |
| `<plugin>/AGENTS.md`（および `CLAUDE.md`） | プラグインのソースを保守する開発者とエージェント | 内部の責務、ファイル境界、互換性契約、検証コマンド | いいえ（プラグインルートに保持） |

プラグイン Skill は機能を実装したり Client、Server、CLI エントリを自動登録したりしません。利用側向けの統合知識を `skills/` に、ソース保守規約を `AGENTS.md` に分けて保つことで、それぞれの文書を簡潔かつ正確に維持できます。

## プラグイン Skill を作成する（`skills/`）

### Skill が必要な場面と命名規則

アプリのエージェントがプラグインの API 呼び出し、公開コンポーネントや Hook の組み立て、`ServiceToken` の利用、CLI 実行、設定診断を頻繁に行う場合は Skill を用意します。特殊な統合手順のない単純な 1 ページプラグインに、ディレクトリを埋める目的だけで Skill を足す必要はありません。

新規プラグインでは `--with skills`（`pnpm create @nocobase/plugin@beta <name> --with skills`）で下書きを生成し、登録前にすべて検証済みの実装内容へ書き換えます。既存プラグイン（[CLI 拡張](cli-extensions.md) の `notice-cli` など）では再生成せず `skills/` を直接追加します。

```text
packages/app-plugin-notice-cli/
├── cli/
├── skills/
│   └── nocobase-app-plugin-notice-cli/
│       └── SKILL.md
└── package.json
```

パッケージ所有権に基づく命名規則を厳守します。

- `@nocobase/app-plugin-notice-cli` が所有する接頭辞は `nocobase-app-plugin-notice-cli` です。
- 独自スコープの場合はスコープを接頭辞に維持します（`@acme/app-plugin-notice-cli` は `acme-app-plugin-notice-cli` となり、`nocobase-app-plugin-notice-cli` は使えません）。
- 複数 Skill に分ける場合は `client/` や `server/` ではなくアプリ側の独立したタスク単位で分け、同一接頭辞に小文字ケバブケースの接尾辞を付けます（例：`nocobase-app-plugin-audit-log` と `nocobase-app-plugin-audit-log-diagnostics`）。
- 他パッケージの接頭辞や `@nocobase/app-skills` が所有する予約名 `nocobase-app-plugin-development` を使用してはいけません。

TypeScript コンパイルは不要ですが、公開パッケージへ含めるため `package.json` の `files` に `dist` と並べて `skills` を宣言します。

```json
{
  "files": ["dist", "skills"]
}
```

### タスク指向で実行可能な Skill を書く

`SKILL.md` はアプリのエージェントが受ける実タスクを中心に構成します。frontmatter の `name` はディレクトリ名と一致させ、`description` には具体的な利用トリガーと対象外を明記します。本文は入口、前提条件、最短の実行手順、所有境界、確認方法に絞り、長いスキーマやトラブルシュート表は同ディレクトリから直接リンクした `references/` へ分けます。

`skills/nocobase-app-plugin-notice-cli/SKILL.md` の例：

````markdown
---
name: nocobase-app-plugin-notice-cli
description: Preview notice text with the installed notice-cli plugin when checking whitespace or character counts. Does not save, publish or send notices.
---

# Preview notice text

Work from the target App root. This Skill describes the public CLI of the installed plugin; do not import its private source files.

## Prerequisites

The App depends on `@nocobase/app-plugin-notice-cli` and registers its `./cli` export in `cli/plugins.ts`. If the command is unavailable, check the installed package exports and registration before retrying.

## Preview

Run:

```bash
pnpm nocobase notice-cli preview --text "Hello" --json
```

The command trims surrounding whitespace, accepts 1-200 UTF-16 code units after trimming, and returns `result.text` plus `result.length` counted in Unicode code points. It creates no records and starts no App background services. For deployment-only use, run the built CLI entry instead of pnpm.

A successful result has `ok: true`, `result.text: "Hello"` and `result.length: 5`. Blank or oversized text returns `error.code: "INVALID_TEXT"` and a nonzero exit status. Report the error and correct the input; do not retry unchanged input.

This capability does not store, publish or send notices. Those actions need a separate implemented capability and the user's request.
````

### 所有境界、公開エントリ、権限、UI 資産を明記する

各 Skill で公開契約と所有境界を明確に示します。

| 明記すべき事項 | アプリのエージェントに指示してはいけないこと |
| --- | --- |
| 公開エクスポート、元の `ServiceToken`、API、CLI コマンド、UI Library 項目 | 非公開ソースファイルや未公開の深いパスのインポート |
| 認証、リソースと操作の認可、データ範囲の分離 | ボタンの非表示をサーバー認可の代わりにすること |
| アプリ側の前提（コレクション、権限、設定、実行時登録） | ファイル存在だけで機能が登録済みとみなすこと |
| 安定したエラーコード、出力、冪等性、観察可能な検証手順 | 偶発的なログから成功を推測したり `plugin inspect` を動作検証に代えること |
| 実際に実装済みの動作と対象外の境界 | 未実装の予定機能を呼び出せるかのように書くこと |

紛らわしい統合条件も明示します。公開 Client コンポーネントをインポートするだけでは `client/plugins.ts` へ登録する理由にはならず、`./client` が実際の Client プラグインファクトリーを提供する場合のみ登録します。また Server 利用側には同じ文字列で作り直さず元の `ServiceToken` をインポートするよう案内します。

UI Library（`shadcn add`）で配布する編集可能 UI ソース資産と組み合わせる場合は、項目名、依存関係、必要なバックエンドやルートと翻訳の前提に加え、インストール済みソースはアプリが保守しプラグイン更新で上書きされない点を記載します。詳細は [コンポーネント、スタイル、テーマトークン](../client/components-and-tokens.md) を参照してください。

### プラグイン Skill を同期して検証する

`pnpm nocobase plugin register` は `--no-skills` を付けない限り既定で同梱 Skill を同期します。対象アプリルートから明示同期することもできます。

```bash
# 直接宣言された @nocobase/* 依存と登録済みプラグインの Skill を一括同期
pnpm nocobase skills sync

# 特定のインストール済みパッケージのみ同期
pnpm nocobase skills sync --package @nocobase/app-plugin-notice-cli
```

アプリの `.agents/` 配下は自動生成され Git 管理外となり、所有パッケージは `.agents/.skills-sync.json` に記録されます。全体同期では削除済みパッケージの Skill が除去される一方、`nocobase-` で始まらないアプリ独自の Skill は保持されます。`.agents/skills/` のコピーは編集せず、`<plugin>/skills/` を修正して再同期してください。

配信と動作の両面を確認します。

1. `<app>/.agents/skills/<skill>/SKILL.md` が生成され、`pnpm --filter <plugin> pack` に `skills/` が含まれることを確認する。
2. 対象アプリでエージェントに Skill 通り実行させ（例：`preview --text "Hello" --json` と空入力エラーの確認）、記載したコマンド、権限、出力が実装と一致することを確かめる。
3. 公開エクスポート、コマンド、入出力、権限、検証手順を変更したら同じ変更内で `skills/` も更新する。

## プラグイン開発ガイドを保守する（`AGENTS.md`）

### 配置と `CLAUDE.md` との関係

`@nocobase/create-plugin` はすべてのプラグインルートに `AGENTS.md` と `CLAUDE.md` を生成します。

```text
my-app/
├── AGENTS.md                       # アプリ全体の開発規約
├── .agents/skills/                 # 依存から同期された開発と利用の Skill
└── packages/
    └── app-plugin-notice-cli/
        ├── AGENTS.md              # このプラグインのソース保守規約
        ├── CLAUDE.md              # @AGENTS.md を参照
        ├── README.md              # プラグイン概要と統合手順
        ├── cli/                   # 実装コード
        ├── tests/                 # テスト
        └── skills/                # 利用者向け Skill（任意）
```

保守規約の参照先を一本化するため `CLAUDE.md` の `@AGENTS.md` を維持します。生成された `AGENTS.md` は `@nocobase/app-skills` 由来の `.agents/skills/nocobase-app-plugin-development/SKILL.md` を参照しているため、共通のプラグイン開発ガイドを丸ごと複製せず、このプラグイン固有の規約だけを書き足します。

### `AGENTS.md` に記録すべき内容

ファイル名だけでは判断できない保守上の重要事項を具体的に記述します。

| 項目 | 記載内容 |
| --- | --- |
| 責務と境界 | このプラグインが実装する機能と、アプリや他プラグインが所有するデータ、権限、業務ルール |
| 主要エントリ | 実装ファイルと、それに対応する宣言、登録、公開エクスポートのファイル |
| 連動変更 | 機能変更時に合わせて更新すべき宣言、依存関係、テスト、README、Skill |
| 互換性契約 | 外部が依存する公開パス、CLI 引数、レスポンス形式、エラーコード、`operationId`、`ServiceToken` |
| 検証コマンド | 作業ディレクトリ、実際のパッケージスクリプト、期待出力、対象アプリ確認の要否 |
| 固有の制約 | 誤解しやすい仕様（UTF-16 と Unicode コードポイントの違いなど）、マイグレーション制約、リソース解放順 |

`packages/app-plugin-notice-cli/AGENTS.md` に追記する例：

````markdown
## notice-cli maintenance

### Responsibility

This plugin previews text through `notice-cli preview`. It does not save,
publish, or send notices, and the preview command does not start application services.

### Implementation and public contract

- `cli/preview.ts` implements the preview command.
- `cli/index.ts` declares commands. Preserve the generated `info` command when adding commands.
- `package.json` exposes `./cli` for source and compiled consumers. Keep both mappings valid.
- Input is trimmed and must contain 1-200 UTF-16 code units after trimming.
- `result.text` is the trimmed value; `result.length` counts Unicode code points.
- Blank or oversized text returns `INVALID_TEXT` with exit code 2.

### Changes and verification

When changing command behavior, update `tests/cli/preview.test.ts`, `README.md`,
and `skills/nocobase-app-plugin-notice-cli/SKILL.md` where affected.

Run from the owning application root:

```bash
pnpm --filter @nocobase/app-plugin-notice-cli test tests/cli/preview.test.ts
pnpm --filter @nocobase/app-plugin-notice-cli typecheck
pnpm --filter @nocobase/app-plugin-notice-cli build
```

After the application's `cli/plugins.ts` registers this plugin, verify:

```bash
pnpm nocobase notice-cli preview --text " Hello " --json
```

Expect `ok: true`, `result.text: "Hello"`, and `result.length: 5`.
````

### ガイダンスを実作業で検証して更新し続ける

実際の保守タスクで `AGENTS.md` を検証し、記載パスが存在すること、コマンドが現在の `package.json` スクリプトと一致していること（NocoBase ソースリポジトリ専用の検査スクリプトを通常アプリのプラグインへ持ち込まないこと）、プラグイン単位の確認と対象アプリでの確認が区別されていることを確かめます。

一時的なデバッグ記録や古い手順は削除し、公開契約の変更に合わせて `AGENTS.md`、`README.md`、テスト、`skills/` を一体で更新してください。詳細は [プラグインの作成とディレクトリ構成](../start/create-and-structure.md)、[マニフェストと公開エントリ](../start/manifest-and-exports.md)、[テストと検証](testing-and-verification.md)、[テストとチェック](../../app/engineering/testing-and-checks.md)、[ビルドと公開](build-and-publish.md) を参照してください。
