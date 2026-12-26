---
title: プラグイン Skills
metaDescription: ホストアプリのエージェント向けに skills/ でプラグイン統合 Skill を作成して同期し、プラグインルートの AGENTS.md でソースレベルの開発および検証規約を管理します。
---

NocoBase 3 のプラグインには、対象と責務が異なる 2 種類のエージェント向けガイダンスを含められます。

| ファイル | 対象 | 主な内容 | `skills sync` で同期されるか |
| --- | --- | --- | --- |
| `<plugin>/skills/<skill>/SKILL.md` | プラグインを利用するホストアプリのエージェント | 公開エントリ、前提条件、統合手順、権限、検証方法 | はい（`<app>/.agents/skills/<skill>/` に同期） |
| `<plugin>/AGENTS.md`（および `CLAUDE.md`） | プラグインのソースを保守する開発者とエージェント | 内部モジュールの役割分担、連動変更、互換性契約、検証コマンド | いいえ（プラグインルートに保持） |

プラグイン Skill はプラグインの公開契約の使い方を説明するものであり、ランタイムロジックを**実装せず**、Client、Server、CLI エントリを自動登録することも**ありません**。利用者向けの統合手順を `skills/` に、ソース保守の制約を `AGENTS.md` に分けることで、双方のドキュメントを簡潔に保てます。

## プラグイン Skill を作成する（`skills/`）

### 作成が必要な場面とパッケージ所有権に基づく命名規則

アプリのエージェントがプラグインの公開 API を呼び出したり、公開コンポーネントやフックを組み合わせたり、`ServiceToken` を解決したり、CLI コマンドの実行や設定のトラブルシュートを行ったりする必要がある場合にプラグイン Skill を用意します。単純な独立ページだけで特別な統合手順がないプラグインに無理に用意する必要はありません。

新規プラグインの作成時には `--with skills` で下書きを生成し、登録前に検証済みの実装内容へ書き換えます。既存のプラグインでは `skills/` ディレクトリを直接追加してください。

```text
packages/app-plugin-notice-cli/
├── cli/
├── skills/
│   └── acme-app-plugin-notice-cli/
│       └── SKILL.md
└── package.json
```

Skill のディレクトリ名と frontmatter の `name` は一致させ、パッケージ所有権に基づく接頭辞（すべて小文字のケバブケース）を厳守します。

- `@nocobase/app-plugin-notice-cli` に対応する接頭辞は `nocobase-app-plugin-notice-cli` です。
- 独自スコープは接頭辞に残します。`@acme/app-plugin-notice-cli` は `acme-app-plugin-notice-cli` とし、`nocobase-*` 接頭辞は使用できません。
- 複数の Skill に分ける場合は `client/` や `server/` のディレクトリ別ではなく**独立したホストタスク**単位で分割し、所有する接頭辞の後ろにタスク接尾辞を付けます（例：`acme-app-plugin-audit-diagnostics`）。
- 他パッケージの接頭辞や予約名 `nocobase-app-plugin-development` を使用してはいけません。

公開パッケージに Skill を同梱できるよう、プラグインの `package.json` の `files` に `dist` と `skills` の両方を含めます。

```json
{
  "files": ["dist", "skills"]
}
```

### ホストタスク指向で `SKILL.md` を構成する

アプリのエージェントが実際に担当するタスクを中心に内容を構成します。

- `description` には具体的な利用トリガーと明確な対象外の範囲を記載します。
- `SKILL.md` は簡潔かつ実行可能な内容に留め、前提条件、最短の統合手順、権限と所有境界、観察可能な受け入れ基準だけを記載します。長いパラメータ一覧やトラブルシューティング手順は同階層の `references/` に切り出して直接リンクします。
- 作成時に明確に記すべき境界を次の表にまとめます。

| 明記すべき内容 | アプリのエージェントに指示してはいけないこと |
| --- | --- |
| 公開サブパスエクスポート、元の `ServiceToken`、API パス、CLI コマンド、UI Library アセット | プラグインの非公開ソースファイルや未公開の深いパスのインポート |
| 認証アイデンティティ、リソースと操作の権限、データ範囲、公開 API の境界 | フロントエンドのボタン非表示をサーバー側の権限チェック代わりとみなすこと |
| アプリ側で用意する前提（業務テーブル、設定セクション、ロールへの権限付与、明示的なプラグイン登録） | 依存がインストール済みであるだけでプラグインが登録および有効化済みとみなすこと |
| 安定したエラーコード、出力フィールド、冪等性の要件、観察可能な検証方法 | `plugin inspect` で実際の動作検証を代替すること |
| 現在実装済みの機能と明確な非対応範囲のみを記述すること | 計画中で未実装の API を Skill に書き込むこと |

誤解されやすい境界ははっきり明記します。たとえば、公開されている Client コンポーネントをインポートするだけであればプラグインを `client/plugins.ts` に追加する必要はありません（`./client` がランタイムのプラグインファクトリーを提供する場合のみ登録します）。また、サーバー側の利用元は提供元が公開している元の `ServiceToken` をインポートする必要があり、同じ文字列で新しく作り直してはいけません。

最小構成の `SKILL.md` 例：

````markdown
---
name: acme-app-plugin-notice-cli
description: Preview notice text with the installed notice-cli plugin when checking whitespace or character counts. Does not save, publish, or send notices.
---

# Preview notice text

Work from the target App root using the plugin's public CLI; do not import private source files.

- **Prerequisites**: `@acme/app-plugin-notice-cli` is installed and its `./cli` entry is registered in `cli/plugins.ts`.
- **Command**: run `pnpm nocobase notice-cli preview --text "Hello" --json`.
- **Contract**: trims surrounding whitespace, accepts 1-200 UTF-16 code units, and returns `ok: true`, `result.text`, and `result.length` (Unicode code points). Blank or oversized text exits nonzero with `error.code: "INVALID_TEXT"`.
- **Scope**: read-only preview; does not persist, publish, or send notices.
````

### プラグイン Skill の同期と検証

対象アプリで `pnpm nocobase plugin register` を実行すると、`--no-skills` を指定しない限りプラグイン同梱の Skill が自動で同期されます。アプリルートからいつでも手動で同期することもできます。

```bash
# 直接宣言された @nocobase/* 依存と登録済みプラグインの Skill を一括同期
pnpm nocobase skills sync

# 指定したインストール済みパッケージのみ同期
pnpm nocobase skills sync --package @acme/app-plugin-notice-cli
```

アプリ側の `.agents/` の所有境界（テンプレートの `.gitignore` と一致）に注意してください。

- **`.agents/skills/`、`.claude/skills/`、`.agents/.skills-sync.json`**：同期によって生成される成果物であり `.gitignore` に登録済みです。コピーを直接編集しないでください。全体同期はアンインストール済みパッケージの古い Skill を自動削除しつつ、`nocobase-` 接頭辞を持たないアプリ独自の Skill は保持します。
- **`.agents/rules/`**：アプリ側が所有して Git にコミットする領域であり、`skills sync` によって上書きされません。

同期完了後、次の 3 点を確認します。

1. `<app>/.agents/skills/<skill>/SKILL.md` が同期されており、`pnpm --filter <plugin> pack` のアーカイブに `skills/` が含まれていることを確認する。
2. 対象アプリで Skill の手順に沿って正常系の統合とエラー経路を一通り実際に実行し、コマンド、入力パラメータ、権限、出力が実装と完全に一致することを確認する。
3. 公開エクスポート、コマンド、入力パラメータ、権限、または検証手順を変更した際は、同じ変更内で `skills/` も更新する。

## プラグイン開発ガイダンスの保守（`AGENTS.md`）

`@nocobase/create-plugin` はプラグインルートに `AGENTS.md` と `CLAUDE.md` を生成します（後者は `@AGENTS.md` のみを参照し、単一の信頼できる情報源を保ちます）。`AGENTS.md` には汎用的なプラグイン開発ガイドを重複して書き写さず、ディレクトリ構成だけではエージェントが推測できないプラグイン固有の規約を中心に記載します。

| テーマ | 記載のポイント |
| --- | --- |
| 責務と所有境界 | このプラグインが担当する範囲と、ホストアプリや他プラグインが所有するテーブル、権限、フロー |
| 主要エントリと連動変更 | 中核モジュールのパス、および機能変更時に合わせて更新すべきエクスポート、テスト、README、Skill |
| 互換性契約 | 外部から利用されているエクスポートパス、API パス、`operationId`、CLI 引数、エラーコード、`ServiceToken` |
| 検証コマンド | アプリルートから実行する実際のパッケージスクリプト（`pnpm --filter <pkg> check` など）とホストアプリでの受け入れ確認手順 |
| 固有の制約 | 見落としやすい注意点（文字数カウント規則、マイグレーション制約、終了時のリソース解放順など） |

公開契約が変更された際は `AGENTS.md`、`README.md`、テスト、`skills/` を一体で更新し、一時的なトラブルシューティング記録は速やかに削除します。

## 関連ドキュメント

- プラグインのディレクトリ構成、パッケージマニフェスト、公開エントリ：[プラグイン構成](../start/plugin-structure.md)
- プラグインのテストとリリース向けパッケージング：[テスト](testing.md)、[ビルドと公開](build-and-publish.md)
