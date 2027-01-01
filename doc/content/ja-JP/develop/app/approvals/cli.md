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

プロフェッショナル版の機能（デザイナー、オンラインエージェント、カスタムフォームページ、外部 DB 書き戻し）を使う場合は、先に商用レジストリへのアクセスを設定し（[バージョンアップグレード](../../../manual/operations/upgrade.md)を参照）、コミュニティ版を先頭にして両プラグインを登録します（設定は `defineApprovalsProConfig()` に切り替わります。デザイナーは `@codemirror/*` や `@lezer/highlight` を不要としたため、デザイナー目的のみでインストールしていたアプリはこれらを削除できます）。

```bash
pnpm nocobase plugin register approvals approvals-pro
```

登録後にアプリを再起動してください。`@nocobase/app-plugin-agents` と `@nocobase/app-plugin-template-print` はプロフェッショナル版の任意のピア依存関係です。いずれかを省略しても、エージェント入口の非表示や Word 印刷テンプレートの無効化を除き、プロフェッショナル版のそのほかの機能（デザイナー、並列承認、サブフロー、代理承認、承認者追加、標準帳票の印刷）は正常に動作します。公開されている承認サービストークンの一覧は[サービストークン一覧](../../reference/service-tokens.md#エージェント承認ナレッジベース)を参照してください。

> [!NOTE]
> `@nocobase/app-plugin-approvals` は、非推奨となった `@nocobase/app-plugin-approval` や `@nocobase/app-plugin-task-center` とはテーブル、ルート、グローバル識別子を一切共有しておらず、それらのデータの読み込みや移行も行いません。

## アプリ CLI の操作範囲

[アプリ CLI](../cli/app-cli.md) にログインした運用管理者や認可済みのローカルエージェントは、`nocobase-app approvals` を通じて稼働中アプリの承認を照会・運用できます（現在のアカウントで使えるコマンドは `nocobase-app approvals --help` で確認できます）。

- **ログインユーザーの権限で判定**: すべてのコマンドはログイン中のユーザーとして実行され、管理画面と同じ権限が適用されます。エージェントも同じように判定され、たとえば `documents/view` があれば他ユーザーの承認申請を閲覧できます。
- **確認が必要なコマンド**: 下表の「要確認」に ✓ があるコマンドは、ローカルでは実行前に確認を求め、非対話で実行する場合は `--yes` が必要です。オンラインエージェントは実行できず、`--yes` を付けても `CONFIRMATION_REQUIRED` が返るため、人が操作を完了する必要があります。
- **代表的な運用場面**: コミュニティ版の対象環境で使用済みバージョンを複製して処理者を設定する場合（`versions copy` + `versions env set`）、自分の対応待ちタスクを確認する場合（`tasks list --box pending`）、外部同期失敗時の `retryId` を調べる場合、またはプロフェッショナル版のサブフローを `approvals subflows options / issues / source / sources / retry / reassign / continue` で運用する場合に使います。

### リモートコマンド

CLI アクセスは既定で無効のため、先に管理者が[有効にします](../../../manual/foundation/cli-and-mcp.md)。下表のコマンドはすべて `nocobase-app approvals` に続けて入力し、必須オプションのみを記載しています。すべてのオプションは `nocobase-app approvals <コマンド> --help` で確認できます。

権限の列では `approvalFlows.` を省略しています。`/` で区切られた権限は、いずれか 1 つで足ります。`versions copy` と、管理、設定、公開、削除、引き継ぎの権限が必要なコマンドには、同じグループの閲覧権限（`flows/view` または `documents/view`）も必要です。

| コマンド | エディション | 権限 | 要確認 | 用途 |
| --- | --- | --- | --- | --- |
| `list` | コミュニティ版 | `flows/view` | | 承認を一覧表示する |
| `get <key>` | コミュニティ版 | `flows/view` | | 承認の概要（`settingsRevision` と現在のバージョンを含む）を表示する |
| `functions list` | コミュニティ版 | `flows/view` | | フックから呼び出せる登録済み関数を一覧表示する |
| `roles list` | コミュニティ版 | `flows/view` | | 申請者や処理者に指定できるロールを一覧表示する |
| `people list` | コミュニティ版 | `flows/configure` / `documents/manage` / `documents/handover` | | ユーザーとユーザー ID を検索する |
| `deliveries list <key>` | コミュニティ版 | `flows/view` | | 承認のインポートと配信の記録を表示する |
| `settings update <key> --revision --enabled` | コミュニティ版 | `flows/publish` | ✓ | 申請の受付を開始または停止する |
| `delete <key>` | コミュニティ版 | `flows/delete` | ✓ | 申請のない承認を削除する |
| `versions list <key>` | コミュニティ版 | `flows/view` | | バージョンを一覧表示する |
| `versions get <key> <no>` | コミュニティ版 | `flows/view` | | バージョンの担当者、不足項目、ファイルを表示する |
| `versions copy <key> <no>` | コミュニティ版 | `flows/configure` / `flows/manage` | | 担当者を含めて新しい候補バージョンに複製する |
| `versions env set <key> <no>` | コミュニティ版 | `flows/configure` | | この環境の処理者を設定する |
| `versions enable <key> <no> --revision` | コミュニティ版 | `flows/publish` | ✓ | バージョンを使用する |
| `versions delete <key> <no>` | コミュニティ版 | `flows/delete` | ✓ | 未使用のバージョンを削除する |
| `tasks list` | コミュニティ版 | — | | 自分の対応待ち、対応済み、CC を一覧表示する |
| `documents list` | コミュニティ版 | `documents/view` | | すべての承認申請を一覧表示する |
| `documents get <id>` | コミュニティ版 | `documents/view` | | 承認申請の詳細を表示する |
| `documents events list <id>` | コミュニティ版 | `documents/view` | | 承認申請の履歴を表示する |
| `documents terminate <id> --request-id --reason` | コミュニティ版 | `documents/manage` | ✓ | 承認申請を終了する |
| `options` | プロフェッショナル版 | `flows/view` | | 設計時に選べるノード、操作、ロール、テーブルを一覧表示する |
| `data options` | プロフェッショナル版 | `flows/view` | | フックからアクセスできる接続、テーブル、フィールドを一覧表示する |
| `create` | プロフェッショナル版 | `flows/manage` | | 承認を作成する |
| `import` | プロフェッショナル版 | `flows/manage` | ✓ | 承認パッケージを候補バージョンとしてインポートする |
| `export <key> --version` | プロフェッショナル版 | `flows/view` | | 指定したバージョンを ZIP でエクスポートする |
| `versions create <key>` | プロフェッショナル版 | `flows/manage` | | 編集できる候補バージョンを作成する |
| `versions editor <key> <no>` | プロフェッショナル版 | `flows/view` | | バージョンのファイル、診断結果、変更者を表示する |
| `versions edit <key> <no>` | プロフェッショナル版 | `flows/manage` | | バージョンの複数ファイルを変更する |
| `versions file get <key> <no> <path>` | プロフェッショナル版 | `flows/view` | | ファイルを 1 つ読み取る |
| `versions file put <key> <no> <path>` | プロフェッショナル版 | `flows/manage` | | ファイルを 1 つ書き込む |
| `versions file delete <key> <no> <path> --revision` | プロフェッショナル版 | `flows/manage` | | ファイルを 1 つ削除する |
| `check <key> <no>` | プロフェッショナル版 | `flows/view` | | 指定したバージョンをチェックする |
| `diff <key> <no>` | プロフェッショナル版 | `flows/view` | | 2 つのバージョンを比較する |
| `simulate <key> <no>` | プロフェッショナル版 | `flows/view` | | 指定した値で承認の経路をシミュレートする |
| `test run <key>` | プロフェッショナル版 | `flows/manage` | | テストケースを実行する |
| `test get <runId>` | プロフェッショナル版 | `flows/view` | | テスト結果を表示する |
| `test cancel <runId>` | プロフェッショナル版 | `flows/manage` | | テストをキャンセルする |
| `preview-handover` | プロフェッショナル版 | `documents/handover` | | 引き継ぎ対象のタスクをプレビューする |
| `handover` | プロフェッショナル版 | `documents/handover` | ✓ | タスクの引き継ぎを実行する |
| `documents retry-external-sync <id> <effectId>` | プロフェッショナル版 | `documents/manage` | ✓ | 失敗した外部同期を再試行する |
| `subflows options` | プロフェッショナル版 | `flows/view` | | サブフローに使える承認とフィールドを一覧表示する |
| `subflows issues` | プロフェッショナル版 | `documents/view` | | 対応が必要なサブフロー障害を一覧表示する |
| `subflows source <id>` | プロフェッショナル版 | `documents/view` | | サブフローの申請の呼び出し元を表示する |
| `subflows sources --document-ids` | プロフェッショナル版 | `documents/view` | | 自分の提出待ちになっているサブフロー申請の呼び出し元をまとめて表示する |
| `subflows retry <nodeRunId> --attempt` | プロフェッショナル版 | `documents/manage` | ✓ | 失敗したサブフローの処理を再試行する |
| `subflows reassign <nodeRunId> --attempt --initiator-id` | プロフェッショナル版 | `documents/manage` | ✓ | サブフローの申請者を変更する |
| `subflows continue <nodeRunId> --attempt` | プロフェッショナル版 | `documents/manage` | ✓ | 結果の書き戻しを省略して続行する |

使用時の注意:

- **`settings update`**: `--enabled=true` または `--enabled=false` で申請の受付を開始・停止します。`--revision` には `approvals get <key>` が返す `settingsRevision` を指定します。その間に設定が変更されていると `SETTINGS_CHANGED` が返るので、読み直してから再実行してください。
- **`versions enable`**: 既定で申請の受付も開始します。現在の状態を維持するには `--enable-flow=false` を指定します。
- **`test run`**: 既定ではすぐに応答を返し、テストはバックグラウンドで続きます。`--wait-ms <ミリ秒>`（最大 6000）で結果を待てます。時間内に終わらない場合は `test get <runId>` で確認します。
- **`diff`**: `--summary-only` を付けると、各ファイルのパスと変更種別だけを返し、内容は返しません。
- **`versions get`**: `--names-only` はファイルパスのみを表示し、`--paths` は読み取るファイルを指定します。
- **`check`**: `valid`、`errors`（エラー数）、`warnings`（警告数）、`problems`（問題の詳細）を返します。エラーが見つかってもコマンド自体は成功するため、スクリプトでは `valid` を確認してください。
- **コードファイル**: フックやカスタムフォームページなどのコードをインポート・変更するには `flows/code` も必要です。使用中のバージョンを変更するには `flows/publish` も必要です。
- **利用できる範囲**: `tasks list` は個人ログインまたは個人 API キーでのみ使えます。`export` はファイルをダウンロードするため、オンラインエージェントでは使えません。

## ローカル開発コマンドとビルド検証

アプリリポジトリのルートディレクトリで `pnpm nocobase approvals <command>` を実行すると、ログインや承認権限チェックなしでローカルの承認ディレクトリとローカルアプリのデータベースを操作できます（`--json` を付けると構造化出力になり、成功時は `result`、失敗時は `error.code` と `error.details` を取得できます。デプロイ成果物に含まれるのは `check` のみです）。プロフェッショナル版のコマンドを使うには、`cli/plugins.ts` に 2 つの承認プラグインを両方登録しておく必要があります。

| コマンド | エディション | 使える場所 | 用途 |
| --- | --- | --- | --- |
| `check [dir]` | コミュニティ版 | ソースディレクトリ、デプロイ成果物 | インポートせずに 1 つまたはすべての承認ディレクトリを検証する（`--offline` は登録済み拡張機能と部門条件も読み込む、`--version <no>` は保存済みバージョンのユーザー設定と照合）。エラー時は終了コード 1 |
| `list` / `versions list <key>` | コミュニティ版 | ソースディレクトリ | アプリを再起動せずにローカル開発用データベースの承認とバージョンを一覧表示する |
| `import <dir>` / `enable <key>` / `disable <key>` | コミュニティ版 | ソースディレクトリ | ローカル開発環境で候補バージョン（Word テンプレートを含む）をインポート、または承認を有効・無効化する。`--dry-run` に対応（開発専用、アプリ権限をバイパス） |
| `test [dir]` | コミュニティ版 | ソースディレクトリ | 一時的な SQLite データベースに対して `tests/` のケースを実行する（`--only <id>`、`--tag <tag>` で絞り込み可能）。失敗時は終了コード 1 |
| `build` | コミュニティ版 | ソースディレクトリ | すべての承認を検証し、`dist/approvals/` にコピーして `manifest.json` を生成する（`pnpm build` 中に自動実行） |
| `verify <dir>` | コミュニティ版 | ソースディレクトリ | 展開したデプロイ成果物が現在のチェックアウトおよび `manifest.json` と一致するかを照合する |
| `simulate <key> <no>` | プロフェッショナル版 | ソースディレクトリ | `--file <json>` またはインラインの `--applicant` / `--values` / `--action-steps` で申請を作成せずに経路、処理者、イベントをシミュレーションする（`--path-only` でフックトランザクションを省略） |
| `diff <key> <no>` | プロフェッショナル版 | ソースディレクトリ | 親バージョン、別バージョン（`--against <no>`）、またはローカルディレクトリ（`--dir <path>`）との差分を表示する。`--summary-only` でファイル内容を省略 |
| `sync pull` / `sync status` / `sync push` | プロフェッショナル版 | ソースディレクトリ | ローカルファイルとローカルデータベースの紐づけ済みバージョンを同期する |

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
| `pnpm nocobase approvals sync pull <key> --version <no>` | 指定バージョンを `approvals/<key>/` へ取り込んで紐づける（`--current` で現在のバージョンを選択、`--dir <path>` で出力先ディレクトリを指定） |
| `pnpm nocobase approvals sync pull <key> --version <no> --bind` | 既存のローカルファイルを上書きせずに紐づけだけを作成する |
| `pnpm nocobase approvals sync status <key>` | ローカルの変更と紐づけ済みバージョンを比較する |
| `pnpm nocobase approvals sync push <key>` | 環境別のユーザー設定を保ったまま、ローカルファイルを未使用の紐づけ済み候補バージョンへ書き戻す |

両側で変更がある場合は、ローカルの編集内容をバックアップしたうえで対象バージョンを一時ディレクトリへ取得してマージし、`sync pull --version <no> --bind` で再紐づけしてください。独立した新しい候補バージョンとして配信する場合は、`pnpm nocobase approvals import <dir>` を実行します。

## 設定項目と環境変数

低レベルの実行時設定は `config.yml` の `approvals` セクションに記述し、アプリの再起動後に反映されます。環境変数は `config.yml` より優先されます。**設定されているが値が空の `APPROVALS_*` 環境変数があるとアプリは起動しません**。下表で「プロフェッショナル版」と記された項目は `@nocobase/app-plugin-approvals-pro` の登録後に有効になるため、未導入の環境では設定しないでください。

| 設定項目 | エディション | 値 | デフォルト | 環境変数 | 説明 |
| --- | --- | --- | --- | --- | --- |
| `dir` | コミュニティ版 | パス | `approvals/`（デプロイ時は `dist/approvals/`） | `APPROVALS_DIR` | 承認ディレクトリのパス。アプリルートからの相対パスとして解決される |
| `timeZone` | コミュニティ版 | IANA タイムゾーン | サーバーのタイムゾーン | `APPROVALS_TIME_ZONE` | すべての承認で文書番号の日付部分を計算する際に使用するタイムゾーン（例: `Asia/Shanghai`） |
| `agentMaxSteps` | プロフェッショナル版 | 正の整数 | `200` | `APPROVALS_AGENT_MAX_STEPS` | 新規オンライン承認セッションの 1 ターンあたりのモデルステップ数上限 |
| `env.file` | プロフェッショナル版 | 名前 | 未設定（`env.json` を読み込み） | `APPROVALS_ENV_FILE` | 例: `prod` は `env.prod.json` を読み込み、ファイルが存在しない場合でも `env.json` へフォールバックしない |
| `ui.packages` | プロフェッショナル版 | npm パッケージ名のリスト | `[]` | `APPROVALS_UI_PACKAGES`（カンマ区切り） | カスタムフォームページで追加利用できるサードパーティパッケージ（アプリの `dependencies` にインストールしておく必要がある） |

`approvals.agent` は非推奨となり無視されます。オンラインエージェントの編集可否は、すべて承認フロー権限によって制御されます。

## 開発・コンパイル時のエラーコード

以下のコードは、承認パッケージ作成、フック型チェック、カスタムフォームページのコンパイル時に発生します。

| エラーコード | 意味と対処 |
| --- | --- |
| `LOCALE_KEY_MISSING` | 参照している多言語キーがデフォルトロケールに存在しない。インポート前に追加する |
| `DRAFT_HAS_ERRORS` / `DRAFT_CHANGED` | バージョンに検証エラーがあるためシミュレーションや有効化ができない、または `revision` が古いため再読み込みが必要 |
| `HOOKS_SHAPE`、`HOOKS_METADATA_REQUIRED`、`HOOKS_DUPLICATE_ID`、`HOOKS_WHEN_INVALID` | フックのパス、エクスポート、メタデータ（`id` / `title` / `description` / `kind`）、または `when` 条件が不正 |
| `HOOKS_TYPE`、`HOOKS_UNKNOWN_FUNCTION`、`HOOKS_FUNCTION_NOT_READONLY`、`HOOKS_DATA_NOT_ALLOWED` | フックの型エラー、`register()` 未登録の関数、事前フックからの書き込み関数呼び出し、または許可されていない承認用テーブルへのアクセス |
| `UI_COMPILE`、`UI_IMPORT` | カスタムフォームページのコンパイルエラー、または許可されていない npm パッケージのインポート |
| `PARALLEL_INVALID` / `SUBFLOW_INVALID` / `NUMBERING_INVALID` | 並列分岐が 2 つ未満、サブフローの対象・申請者・マッピングが不正、または文書番号形式が不正 |
| `PEOPLE_NOT_PORTABLE` / `REFERENCE_NOT_FOUND` | `flow.json` にユーザー・部門 ID を直接指定したときの警告（`env` やロールの使用を推奨）、または対象環境に部門・ロールが存在せず有効化をブロックするエラー |
| `INVALID_PACKAGE` | アップロードされた承認 ZIP パッケージの構造または形式が不正 |
