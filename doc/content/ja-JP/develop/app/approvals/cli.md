---
title: コマンドライン
metaDescription: "承認プラグインの手動インストール・登録、アプリ CLI の操作範囲、ローカル pnpm nocobase approvals コマンド、バージョン同期、config.yml 設定項目、開発時エラーコードのリファレンス。"
---

承認プラグインの手動インストールと登録、アプリ CLI の操作範囲、ローカル開発用 `pnpm nocobase approvals` コマンド、低レベル `config.yml` 設定項目、開発・コンパイル時エラーコードをまとめています。

## 手動でインストールして登録する

通常は Coding Agent にプラグインの有効化を依頼できます。コミュニティ版をアプリルートから手動で登録するには次を実行します。

```bash
pnpm nocobase plugin register approvals
```

このコマンドは `server/plugins.ts`、`client/plugins.ts`、`cli/plugins.ts` にプラグインを登録し（CLI 登録により `pnpm build` のビルド成果物へ承認定義が自動的に含まれるようになります）、`server/config/approvals.ts`（`defineApprovalsConfig()` を使用）を作成・登録し、承認スキルを同期します。

プロフェッショナル版の機能（デザイナー、オンラインエージェント、カスタムフォームページ、外部 DB 書き戻し）を使う場合は、先に商用レジストリへのアクセスを設定し（[バージョンアップグレード](../../../manual/operations/upgrade.md)を参照）、デザイナーのコードエディター依存パッケージを追加したうえで、コミュニティ版を先頭にして両プラグインを登録します（設定は `defineApprovalsProConfig()` に切り替わります）。

```bash
pnpm add @codemirror/commands @codemirror/lang-javascript @codemirror/lang-json @codemirror/language @codemirror/merge @codemirror/search @codemirror/state @codemirror/view @lezer/highlight
pnpm nocobase plugin register approvals approvals-pro
```

登録後にアプリを再起動してください。公開されている承認サービストークンの一覧は[サービストークン一覧](../../reference/service-tokens.md#エージェント承認ナレッジベース)を参照してください。

> [!NOTE]
> `@nocobase/app-plugin-approvals` は、非推奨となった `@nocobase/app-plugin-approval` や `@nocobase/app-plugin-task-center` とはテーブル、ルート、グローバル識別子を一切共有しておらず、それらのデータの読み込みや移行も行いません。

## アプリ CLI の操作範囲

[アプリ CLI](../cli/app-cli.md) にログインした運用管理者や認可済みのローカルエージェントは、`nocobase-app approvals` を通じて稼働中アプリの承認を照会・運用できます（現在のアカウントで使えるコマンドは `nocobase-app approvals --help` で確認できます）。

- **ロール権限を厳格に適用**: すべてのコマンドはログイン中のユーザーとして実行され、管理画面と同じ権限が検証されます。
- **高リスク操作は人のみ実行可能**: 承認のインポート、バージョンの有効化、承認の有効化・無効化、承認やバージョンの削除、他ユーザーの申請の閲覧・処理、外部同期の再試行、ToDo 引き継ぎの実行では、エージェントからの呼び出しが拒否されます。認可されたエージェントが実行できるのは、ユーザー検索（`people list`）、バージョン状態の確認、引き継ぎのプレビュー（`preview-handover`）のみです。
- **代表的な運用場面**: コミュニティ版の対象環境で候補バージョンに処理者を設定する場合（[複数環境の処理者](../../../manual/foundation/approvals/config.md#バージョン管理)を参照）、外部同期失敗時の `retryId` を調べる場合、またはターミナルからバージョンや配信履歴を確認する場合に使います。

## ローカル開発コマンドとビルド検証

アプリリポジトリのルートディレクトリで `pnpm nocobase approvals <command>` を実行すると、ログインや承認権限チェックなしでローカルの承認ディレクトリとローカルアプリのデータベースを操作できます（`--json` を付けると構造化出力になり、成功時は `result`、失敗時は `error.code` と `error.details` を取得できます。デプロイ成果物に含まれるのは `check` のみです）。プロフェッショナル版のコマンドを使うには、`cli/plugins.ts` に 2 つの承認プラグインを両方登録しておく必要があります。

| コマンド | エディション | 使える場所 | 用途 |
| --- | --- | --- | --- |
| `check [dir]` | コミュニティ版 | ソースディレクトリ、デプロイ成果物 | インポートせずに 1 つまたはすべての承認ディレクトリを検証する（`--offline` はファイルのみ検証、`--version <no>` は保存済みバージョンのユーザー設定と照合）。エラー時は終了コード 1 |
| `test [dir]` | コミュニティ版 | ソースディレクトリ | 一時的な SQLite データベースに対して `tests/` のケースを実行する（`--only <id>`、`--tag <tag>` で絞り込み可能）。失敗時は終了コード 1 |
| `build` | コミュニティ版 | ソースディレクトリ | すべての承認を検証し、`dist/approvals/` にコピーして `manifest.json` を生成する（`pnpm build` 中に自動実行） |
| `verify <dir>` | コミュニティ版 | ソースディレクトリ | 展開したデプロイ成果物が現在のチェックアウトおよび `manifest.json` と一致するかを照合する |
| `simulate <key> <no> --file <json>` | プロフェッショナル版 | ソースディレクトリ | 申請を作成せずに経路、処理者、イベントをシミュレーションする |
| `diff <key> <no>` | プロフェッショナル版 | ソースディレクトリ | 親バージョン、別バージョン（`--against <no>`）、またはローカルディレクトリ（`--dir <path>`）との差分を表示する |
| `pull` / `status` / `push` | プロフェッショナル版 | ソースディレクトリ | ローカルファイルとローカルデータベースのバージョンを同期する |

CI や手動リリース前には、アプリルートから次を実行します。

```bash
pnpm nocobase approvals check approvals/expense-claim --offline
pnpm nocobase approvals check approvals/expense-claim
pnpm nocobase approvals test approvals/expense-claim
pnpm build
```

クリーンなチェックアウトで `sh .agents/skills/nocobase-app-plugin-approvals/scripts/verify-build.sh` を実行すると、展開した成果物がソースと一致するかを確認できます。

## ローカルファイルをバージョンと同期する

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

これらのコマンドはローカルリポジトリのファイルとローカルの開発用データベースのみを対象とし（本番環境は対象外）、ユーザーファイルには一切書き込みません。

| コマンド | 用途 |
| --- | --- |
| `pnpm nocobase approvals pull <key> --version <no>` | 指定バージョンを `approvals/<key>/` へ取り込んで紐づける（`--current` で現在のバージョンを選択、`--dir <path>` で出力先ディレクトリを指定） |
| `pnpm nocobase approvals pull <key> --version <no> --bind` | 既存のローカルファイルを上書きせずに紐づけだけを作成する |
| `pnpm nocobase approvals status <key>` | ローカルの変更と紐づけ済みバージョンを比較する |
| `pnpm nocobase approvals push <key>` | 環境別のユーザー設定を保ったままローカルファイルを紐づけ済みバージョンへ書き戻す。`--as version` を付けると新しい候補バージョンとして配信する |

両側で変更がある場合は、ローカルの編集内容をバックアップしたうえで対象バージョンを一時ディレクトリへ取得してマージし、`pull --version <no> --bind` で再紐づけしてください。

## 設定項目と環境変数

低レベルの実行時設定は `config.yml` の `approvals` セクションに記述し、アプリの再起動後に反映されます。環境変数は `config.yml` より優先されます。**設定されているが値が空の `APPROVALS_*` 環境変数があるとアプリは起動しません**。下表で「プロフェッショナル版」と記された項目は `@nocobase/app-plugin-approvals-pro` の登録後に有効になるため、未導入の環境では設定しないでください。

| 設定項目 | エディション | 値 | デフォルト | 環境変数 | 説明 |
| --- | --- | --- | --- | --- | --- |
| `dir` | コミュニティ版 | パス | `approvals/`（デプロイ時は `dist/approvals/`） | `APPROVALS_DIR` | 承認ディレクトリのパス。アプリルートからの相対パスとして解決される |
| `agentMaxSteps` | プロフェッショナル版 | 正の整数 | — | `APPROVALS_AGENT_MAX_STEPS` | オンラインエージェントの 1 ターンあたりのモデルステップ数上限 |
| `ui.packages` | プロフェッショナル版 | npm パッケージ名のリスト | `[]` | `APPROVALS_UI_PACKAGES`（カンマ区切り） | カスタムフォームページで追加利用できるサードパーティパッケージ（アプリの `dependencies` にインストールしておく必要がある） |

## 開発・コンパイル時のエラーコード

以下のコードは、承認パッケージ作成、フック型チェック、カスタムフォームページのコンパイル時に発生します。

| エラーコード | 意味と対処 |
| --- | --- |
| `LOCALE_KEY_MISSING` | 参照している多言語キーがデフォルトロケールに存在しない。インポート前に追加する |
| `DRAFT_HAS_ERRORS` / `DRAFT_CHANGED` | バージョンに検証エラーがあるためシミュレーションや有効化ができない、または `revision` が古いため再読み込みが必要 |
| `HOOKS_SHAPE`、`HOOKS_METADATA_REQUIRED`、`HOOKS_DUPLICATE_ID`、`HOOKS_WHEN_INVALID` | フックのパス、エクスポート、メタデータ（`id` / `title` / `description` / `kind`）、または `when` 条件が不正 |
| `HOOKS_TYPE`、`HOOKS_UNKNOWN_FUNCTION`、`HOOKS_FUNCTION_NOT_READONLY`、`HOOKS_DATA_NOT_ALLOWED` | フックの型エラー、`register()` 未登録の関数、事前フックからの書き込み関数呼び出し、または許可されていない承認用テーブルへのアクセス |
| `UI_COMPILE`、`UI_IMPORT` | カスタムフォームページのコンパイルエラー、または許可されていない npm パッケージのインポート |
| `INVALID_PACKAGE` | アップロードされた承認 ZIP パッケージの構造または形式が不正 |
