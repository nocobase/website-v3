---
title: コマンドラインと設定
description: 承認のコマンドライン、config.yml の設定項目と環境変数、権限、エラーコードです。
deprecated: true
---

## CLI

### ローカルコマンド

アプリリポジトリのルートディレクトリで `pnpm nocobase approvals <コマンド>` を実行します。これらのコマンドはローカルファイルと、ローカルのアプリが接続するデータベースを扱い、ログインも承認の権限チェックも行いません。デプロイ成果物に含まれるのは `check` だけで、ほかのコマンドはアプリのソースディレクトリでのみ使えます。`--json` を付けると構造化された結果を出力します。成功時は `result`、失敗時は `error.code` と `error.details` を読みます。プロフェッショナル版のコマンドを使うには、`cli/plugins.ts` に 2 つの承認プラグインを両方登録する必要があります。

| コマンド | エディション | 使える場所 | 機能 |
| --- | --- | --- | --- |
| `check [dir]` | コミュニティ版 | ソースディレクトリ、デプロイ成果物 | 1 つの承認ディレクトリ、または承認ディレクトリ配下の各承認をチェックする。インポートはしない。`--offline` はアプリを読み込まずにファイルだけをチェックし、`--env prod` は `env.prod.json` のユーザーをチェックし（プロフェッショナル版）、`--version <no>` はそのバージョンに保存済みのユーザー設定で 1 つの承認ディレクトリをチェックする。エラーがあると終了コードは 1 |
| `test [dir]` | コミュニティ版 | ソースディレクトリ | 一時的な SQLite データベースで `tests/` のケースを実行する。`--only <id>`、`--tag <tag>` でケースを選ぶ。ケースが失敗すると終了コードは 1 |
| `build` | コミュニティ版 | ソースディレクトリ | すべての承認をチェックして `dist/approvals/` にコピーし、`manifest.json` を生成する。CLI を登録すると `pnpm build` で自動的に実行される |
| `verify <dir>` | コミュニティ版 | ソースディレクトリ | 展開したデプロイ成果物内の承認が、現在のチェックアウトおよびビルドマニフェストと一致するかを照合する |
| `simulate <key> <no> --file <json>` | プロフェッショナル版 | ソースディレクトリ | 指定した申請者とフィールド値で経路、処理者、イベントを計算する。承認申請は作成しない |
| `diff <key> <no>` | プロフェッショナル版 | ソースディレクトリ | 親バージョンと比較する。`--against <no>` で指定したバージョンと、`--dir <path>` でローカルディレクトリと比較する |
| `pull <key>`、`status <key>`、`push <key>` | プロフェッショナル版 | ソースディレクトリ | ローカルディレクトリとバージョンを同期する。[ローカルとバージョンの同期](#ローカルとバージョンの同期)を参照 |

バージョンの確認、ユーザーの検索と設定、バージョンの有効化などは実行中のアプリに対する操作なので、次のアプリ CLI コマンドを使います。

### アプリ CLI コマンド

実行中のアプリは、[アプリ CLI](../../../manual/foundation/cli-and-mcp.md) を通じて `approvals …` コマンドを提供します。たとえば `nocobase-app approvals list` です。先に対象環境へログインしてください。コマンドはログインしたユーザーとして実行され、承認の権限を 1 つずつチェックします。`approvals --help` で現在のユーザーが使えるコマンドを、`<コマンド> --help` で引数を確認できます。

コミュニティ版とプロフェッショナル版の両方で使えるコマンド:

| グループ | コマンド |
| --- | --- |
| 承認 | `approvals list`、`get`、`settings update`、`delete` |
| バージョン | `approvals versions list`、`get`、`enable`、`env set`、`delete` |
| ユーザー | `approvals people list` |
| 配信記録 | `approvals deliveries list` |
| 承認申請 | `approvals documents list`、`get`、`events list`、`terminate` |

プロフェッショナル版で加わるコマンドは次のとおりです。オンラインエージェントもこれらを使って作業しますが、`import`、`retry-external-sync`、`tasks list`、`handover` を実行できるのは人だけです。

| グループ | コマンド |
| --- | --- |
| 承認 | `approvals create`、`export`、`import` |
| バージョン | `approvals versions create`、`copy`、`editor`、`edit`、`file get / put / delete` |
| チェックとテスト | `approvals check`、`simulate`、`diff`、`test run / get / cancel` |
| 照会 | `approvals options`、`data options`、`functions list` |
| 承認申請と ToDo | `approvals documents retry-external-sync`、`tasks list`、`preview-handover`、`handover` |

たとえば、対象環境でユーザーを名前で検索し、バージョンのステップに担当者を指定します。

```bash
nocobase-app approvals people list --q mike
nocobase-app approvals versions get expense-claim 2 --json
nocobase-app approvals versions env set expense-claim 2 --revision 0 --nodes '{"mgr":{"users":["<ユーザー ID>"]}}'
```

`people list` には「Configure approval participants」または「Manage approvals」の権限が必要です。プロフェッショナル版では「Hand over tasks」でも使えます。`versions env set` には「Configure approval participants」が必要で、現在のバージョンの担当者を変更する場合は「Manage approval flows」も必要です。`--revision` には `versions get` が返す `revision` を指定します。`--nodes` にはノードのキーごとにユーザー ID を書きます。`--file` で JSON ファイルから読み込むこともできます。

プロフェッショナル版では、リスクの高い承認操作は必ず人が実行します。インポート、バージョンの使用、承認の有効化と無効化、削除、承認申請の閲覧と処理を行う API は、エージェントからの呼び出しを拒否します。ToDo の引き継ぎも人が実行し、権限を付与されたエージェントにできるのは、`people list` でのユーザーの検索と `preview-handover` によるプレビューだけです。コミュニティ版では、エージェントに該当する権限が付与され、代わりに作業する相手もその権限を持つ場合、バージョンの使用、承認の有効化、削除、終了ができますが、申請や承認申請の処理はできません。

## アプリと一緒にビルドしてインポートする

### チェック、テスト、ビルド

アプリのルートディレクトリで順に実行します。

```bash
pnpm nocobase approvals check approvals/expense-claim --offline
pnpm nocobase approvals check approvals/expense-claim
pnpm nocobase approvals test approvals/expense-claim
pnpm build
```

- `check --offline` はファイルだけをチェックします。[部門と上司による指定](files.md#部門と上司で選ぶ)は認識されず、[サーバー側の関数](hooks.md#サーバー側の関数を呼び出す)の戻り値の型も参照できません。`--offline` を付けない場合はアプリを読み込み、開発用データベースと照合してロールとユーザーもチェックします。エラーがあるとコマンドは 0 以外のステータスで終了し、警告だけの場合は終了しません。
- `test` は一時データベースでテスト用ユーザーを使って `tests/` のケースを実行し、アプリのデータには触れません。
- `pnpm build` はすべての承認をもう一度チェックし、エラーがあればビルドは失敗します。成功すると `approvals/` を `dist/approvals/` にコピーし、各承認の内容ハッシュとビルド時のコミットを記録した `manifest.json` を生成します。

コミュニティ版でチェックすると、プロフェッショナル版にしかないファイルや設定項目（`env.prod.json`、`notifications.json`、`steps/`、投票など）は `FEATURE_UNAVAILABLE` と報告され、承認パッケージ全体がインポートされません。プロフェッショナル版プラグインを登録するか、これらの内容を削除してください。値が `false` のプロフェッショナル版の設定項目も項目ごと削除する必要があります。

リリース前に、クリーンなチェックアウトで `sh .agents/skills/nocobase-app-plugin-approvals/scripts/verify-build.sh` を実行できます。このスクリプトはアプリをビルドして成果物を展開し、成果物内の承認定義がソースと一致するかを照合します。ビルドに成功した成果物だけをデプロイしてください。

### 起動時のインポート

起動時インポート（`approvals.import.enabled`、デフォルトで有効）を有効にしていると、アプリは起動のたびにデプロイディレクトリ内のすべての承認をチェックします。

- **新しい承認**: V1 としてインポートされ、現在のバージョンになります。承認は無効のままです。
- **変更のある配信**: 候補を 1 つ作成するか、内容が同じ既存の候補を再利用します。現在のバージョンは変わりません。
- **変更のない配信**: スキップします。同じ配信は何度再起動しても 1 回だけ処理されます。コミットやテストケースだけの変更は変更とみなされません。
- **読み込めない、またはインポートに失敗した承認**: 起動ログにキーごとに記録され、現在のバージョンは変わらず、ほかの承認は通常どおりインポートされます。

配信によって作成された候補を削除することは、その配信を破棄することと同じです。同じパッケージで再起動しても再び作成されることはありません。取り戻したい場合は、内容またはユーザー設定が異なる定義を配信します。プロフェッショナル版では、この承認パッケージを明示的にインポートすることもできます。

プロフェッショナル版では、バージョン履歴の Git deliveries でインポートの結果を確認します。コミュニティ版では起動ログで確認し、バージョンの出所はアプリ CLI の `approvals versions list <key> --json`（`origin.commit` と `hash`）で確認して、`dist/approvals/manifest.json` と照合できます。

## ローカルとバージョンの同期

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

同期コマンドを使うには、`cli/plugins.ts` に 2 つの承認プラグインのコマンドを両方登録する必要があります。これらはアプリリポジトリで実行し、ローカルファイルと、ローカルのアプリが接続しているデータベースを読み書きします。本番環境には接続しません。ここでの「オンラインのバージョン」とは、このデータベースにあるバージョンのことで、たとえばローカルのアプリのデザイナーで変更したバージョンです。

| コマンド | 機能 |
| --- | --- |
| `pnpm nocobase approvals pull <key> --version <no>` | 指定したバージョンを `approvals/<key>/` に取得し、バインドを作成する。`--current` で現在のバージョンを選び、`--dir <path>` でディレクトリを指定する |
| `pnpm nocobase approvals pull <key> --version <no> --bind` | Git にソースがすでにある場合に、ローカルファイルを残したままバインドだけを作成する |
| `pnpm nocobase approvals status <key>` | ローカルファイルとバインドしたバージョンのそれぞれの変更を表示する |
| `pnpm nocobase approvals push <key>` | ローカルファイルをバインドしたバージョンに書き戻す。対象環境のユーザー設定は保持する |
| `pnpm nocobase approvals push <key> --as version` | ディレクトリを新しい候補バージョンとして配信し、人が使用を選択するのを待つ |

両側で変更がある場合、`push` と `pull` は競合を通知します。まずローカルの変更をバックアップし、オンラインのバージョンを別のディレクトリに取得して比較・マージしてから、`pull --version <no> --bind` で再度バインドし、チェックとテストを行います。`push` と `pull` はユーザーファイルを書き込みません。

本番環境で変更された承認は、デザイナーから承認パッケージをエクスポートしてリポジトリに取り込みます。[オンラインの変更を同期する](../../../manual/foundation/approvals/versions.md#オンラインの変更を同期する)を参照してください。

## 設定項目と環境変数

設定は `config.yml` の `approvals` セクションに書き、変更後にアプリを再起動すると反映されます。環境変数は `config.yml` より優先されます。設定されているが空の `APPROVALS_*` 変数があるとアプリは起動しません。コミュニティ版でプロフェッショナル版の設定項目があると `FEATURE_UNAVAILABLE` を報告し、アプリは起動しません。

| 設定項目 | エディション | 値 | デフォルト | 環境変数 | 説明 |
| --- | --- | --- | --- | --- | --- |
| `import.enabled` | コミュニティ版 | `true` / `false` | `true` | `APPROVALS_IMPORT` | 起動時に承認ディレクトリからインポートするか。配信のたびに候補バージョンを作成または再利用するだけ |
| `import.only` | コミュニティ版 | `all` / `new` | — | `APPROVALS_IMPORT_ONLY` | 非推奨。インポートする承認を制限しなくなった |
| `dir` | コミュニティ版 | パス | `database/` の隣の `approvals/`。デプロイ時は `dist/approvals/` | `APPROVALS_DIR` | 承認ディレクトリ。相対パスはアプリのルートディレクトリを基準に解決される |
| `agent` | プロフェッショナル版 | `true` / `false` | `true` | — | オンラインエージェントが承認を新規作成し、候補バージョンを変更できるか |
| `agentMaxSteps` | プロフェッショナル版 | 正の整数 | — | `APPROVALS_AGENT_MAX_STEPS` | オンラインエージェントの会話 1 ターンあたりのモデルのステップ数の上限 |
| `env.file` | プロフェッショナル版 | 名前 | 未設定。`env.json` を読む | `APPROVALS_ENV_FILE` | 例: `prod` は `env.prod.json` を読む。ファイルが存在しない場合はユーザーを提供せず、`env.json` にもフォールバックしない |
| `ui.packages` | プロフェッショナル版 | npm パッケージ名のリスト | `[]` | `APPROVALS_UI_PACKAGES`（カンマ区切り） | カスタムページで追加でインポートできるパッケージ。アプリの `dependencies` にインストールされている必要がある。`lucide-react` は常に使える |

`draft`、`activateOnSave`、`editable`、`import.activate` は削除されました。オンライン編集と Git による配信はどの環境でも併用でき、誰がオンラインで編集できるかは権限で決まり、配信のたびに人が使用を選択します。これらの項目を設定していると、起動ログに効果がないことが通知されます。

`pnpm nocobase plugin register approvals` は `server/config/approvals.ts` を作成し、`server/config/index.ts` に `approvals` 設定セクションを登録します。登録すると、`pnpm nocobase config check` が `approvals` を検証し、`config set approvals.<item>=<value>` が書き込み前に検証し、`config variables` がこれらの環境変数を列挙します。コミュニティ版で生成されるファイルは次のとおりです。

```ts
// server/config/approvals.ts
import {
  defineApprovalsConfig,
  type ApprovalsConfigInput,
} from '@nocobase/app-plugin-approvals/server';
import type { AppConfigFactory } from '@nocobase/app-server/config';

const approvals: AppConfigFactory<ApprovalsConfigInput> =
  defineApprovalsConfig();

export default approvals;
```

`pnpm nocobase plugin register approvals approvals-pro` でプロフェッショナル版を登録すると、このファイルがプロフェッショナル版の設定に切り替わり、コマンドラインとサーバーが同じ設定項目を共有します。

```ts
// server/config/approvals.ts
import { defineApprovalsProConfig } from '@nocobase/app-plugin-approvals-pro/server';

const approvals: ReturnType<typeof defineApprovalsProConfig> =
  defineApprovalsProConfig();

export default approvals;
```

`plugin unregister approvals-pro` を実行するとコミュニティ版のファイルに戻ります。このファイルを変更している場合、コマンドはファイルを残してファイル名を知らせるので、対応するファクトリーに自分で変更してください。プロフェッショナル版を登録したままコミュニティ版のファクトリーを使うと、起動時に不足している設定項目が列挙されます。このファイルができる前にプラグインを登録したアプリでは、登録コマンドをもう一度実行すると補われます。

登録していない場合も承認プラグインはこのセクションを読み込んで使いますが、`config check` は `approvals` が既知の設定セクションではないと通知するだけで、`config set` は書き込み時に承認関連のチェックを行わず、空の `APPROVALS_*` 変数は起動時まで検出されません。登録すると、この 2 つのコマンドも空の変数を検出します。承認プラグインを使うアプリでは登録をおすすめします。

不正な値があるとアプリの起動は失敗します。効果のない項目を設定している場合は起動時に通知されます。

## 権限

承認の権限は **システム設定 › Roles & permissions** で付与します。「システム設定」タブの「Approvals」の行に、ページと、「承認フロー」「承認」の 2 つの業務の操作がまとめて表示されます。ロールには「Approvals」ページを開く権限（`page:settings.approvals/access`）と、「View approval flows」または「View all approvals」の少なくとも一方が必要です。どちらか片方だけでは承認管理に入れません。承認センターに権限は不要で、ログインしているユーザーは誰でも開けますが、表示されるのは自分の承認申請と ToDo だけです。

| 業務 | 画面上の名前（アクション） | できること | オンラインエージェントへの付与（プロフェッショナル版） |
| --- | --- | --- | --- |
| 承認フロー（`approvalFlows.flows`） | View approval flows（`view`） | 承認管理の **Flows** タブとデザイナー（コミュニティ版では読み取り専用ビュー）を開き、承認、バージョン、設定を閲覧する | 個別に付与すれば可 |
| | Manage approval flows（`manage`） | 承認の新規作成と設計、フックとカスタムページのコードの記述、テストの実行、バージョンのインポートと使用、承認の有効化と無効化。ロールエディターでは高リスクと表示され、システム管理者に相当する | エージェントに個別に付与する必要がある。付与後はバージョンを変更できるが、バージョンの使用と承認の有効化・無効化は人のみ |
| | Configure approval participants（`configure`） | まだ申請されていないバージョンにこの環境のユーザーを指定する。定義をインポートでしか変更できない環境でも可能。現在のバージョンの担当者を変更するには「Manage approval flows」も必要 | 個別に付与すれば可 |
| | Delete approval flows（`delete`） | 未使用で現在のバージョンではないバージョンを削除し、承認申請がない承認を削除する | 人のみ |
| 承認（`approvalFlows.documents`） | View all approvals（`view`） | 承認管理の **Items** タブを開き、すべての承認申請とその詳細を閲覧する | 選択できるが、ToDo の引き継ぎのプレビューにのみ使われる。承認申請の閲覧は人のみ |
| | Manage approvals（`manage`） | 承認申請を終了し、管理者に許可されたカスタム操作を実行する。プロフェッショナル版では、管理者としての転送、処理者の指定、外部同期の再試行もできる | 人のみ |

「Follow current user (business operations only)」を選んだオンラインエージェントには承認管理の権限がまったくなく、閲覧も担当者の設定もできません。必要な権限はエージェントの「Custom scope」で 1 つずつ選びます。その場合も、現在のユーザー自身の権限を超えることはありません。[オンラインエージェントの権限と制限](../../../manual/foundation/approvals/design-with-agent.md#オンラインエージェントの権限と制限)を参照してください。

プロフェッショナル版は、この 2 つの業務に ToDo の引き継ぎや個人の承認委任の設定などの独自のアクションを追加します。「Hand over tasks」と「View all approvals」の両方を付与されたエージェントも、ユーザーの検索と引き継ぎのプレビューしかできず、実行は必ず人が行います。「Manage approval flows」を持つユーザーやその代わりに操作するエージェントは、承認のトランザクション内でシステムレベルのデータベース権限で動作するフックを書けるため、この権限はシステム管理者にのみ付与します。デザイナーでロールによって処理者を選ぶとき、ロールの一覧は承認専用の API から取得されるため、追加の「ユーザーの閲覧」やロール設定の権限は不要です。

## エラーコード

| エラーコード | 意味と対処 |
| --- | --- |
| `NOT_INITIATOR` | 現在のバージョンの申請者の範囲に含まれていない |
| `NOT_PARTICIPANT` | この承認申請の申請者、処理者、CC 受信者のいずれでもなく、すべての承認申請を閲覧する権限もない |
| `APPROVAL_DISABLED` | 承認が有効になっていない |
| `ACTION_NOT_ALLOWED` | ノードでこの操作（却下、転送、追加署名）が有効になっていない。または、再試行しようとした外部同期が失敗の状態ではないか、失われてもよいものである |
| `WITHDRAW_NOT_ALLOWED` | 承認申請が進行中でないか、取り下げのルールにより取り下げできない |
| `COMMENT_REQUIRED` | この操作には意見の入力が必須 |
| `FIELD_NOT_WRITABLE` | 現在のステップで読み取り専用または非表示のフィールドを送信した |
| `URGE_TOO_FREQUENT` | 1 時間以内にすでに催促している（プロフェッショナル版） |
| `DOCUMENT_CHANGED` | 承認申請が他のユーザーによって処理または変更された。再読み込みしてから操作する |
| `NO_ASSIGNEE` | あるステップで処理者が見つからず、承認が `onEmpty: "fail"` に設定されている（コミュニティ版はこれのみ）。今回の操作はロールバックされる。そのステップに担当者を補ってから再試行する |
| `FEATURE_UNAVAILABLE` | 現在登録されているプラグインにないファイル、フィールド、オプションを使っている。オフラインチェックとビルドでは、[部門と上司による指定](files.md#部門と上司で選ぶ)でもこのエラーになる。報告されたファイル、行と列、JSON ポインターでスペルを確認するか、プロフェッショナル版プラグインを登録する。フックの `ctx.enqueue` にもプロフェッショナル版が必要。[外部サービスを呼び出す](hooks.md#外部サービスを呼び出す)を参照 |
| `HOOK_REJECTED` | ブロック型のフックが今回の操作を拒否した。返されたフィールドのメッセージに従って修正する |
| `HOOK_FAILED` | フックのコンパイルまたは実行に失敗したか、`ctx.fn` で呼び出した関数が失敗またはタイムアウトし、今回の操作がロールバックされた。診断情報とログを確認し、サービスの復旧後にもう一度操作する |
| `DRAFT_CHANGED` | バージョンの revision が古くなっている。読み込み直してマージしてから保存する |
| `VERSION_ACTIVE` | 有効な承認の現在のバージョンはエージェントが直接変更できない。新しいバージョンとして複製する、バージョンを切り替える、承認を無効にする、のいずれかを行う |
| `VERSION_FROZEN` | バージョンが申請されたことがあり、定義もユーザー設定も変更できない。新しいバージョンを配信するか、（プロフェッショナル版）複製してコピーを変更する |
| `ENV_MISSING` | あるステップに指定ユーザーが欠けている。補ってからでないとこのバージョンは使用できない |
| `ENV_UNUSED` | ユーザーファイルに、フローから参照されなくなったユーザーや範囲がある。示されたファイルとフィールドに従って削除する |
| `DRAFT_HAS_ERRORS` | バージョンにチェックエラーがあり、シミュレーションも使用もできない |
| `LOCALE_KEY_MISSING` | `flow.json` などのファイルが参照する文言のキーがデフォルト言語に存在せず、承認パッケージはインポートされない。このキーを追加する |
| `HOOKS_SHAPE`、`HOOKS_METADATA_REQUIRED`、`HOOKS_DUPLICATE_ID`、`HOOKS_WHEN_INVALID` | フックファイルの場所、エクスポート、`id`/`title`/`description`/`kind`、または `when` が要件を満たしていない。報告されたファイルを修正する |
| `HOOKS_TYPE` | フックの型チェックに失敗した。`Invalid delivery mode` の場合は、関数の `delivery` と呼び出し方が一致していない。`Only post hooks can enqueue functions` の場合は、`ctx.enqueue` を事後型のフックに移す |
| `HOOKS_UNKNOWN_FUNCTION` | フックが呼び出す関数が登録されていないか、`register()` で登録されていない |
| `HOOKS_FUNCTION_NOT_READONLY` | ブロック型のフックが、データを書き込む関数を呼び出した |
| `HOOKS_DATA_NOT_ALLOWED` | フックが許可されていない接続、テーブル、フィールドにアクセスした。承認専用のテーブルは読み書きできない |
| `CODE_NOT_ALLOWED` | 「Manage approval flows」権限がないのにページやフックを変更した |
| `AGENT_NOT_ALLOWED` | この操作は人しか行えない、またはアプリでエージェントの書き込みが無効になっている |
| `PERMISSION_DENIED` | 必要な承認の権限がない |
| `KEY_EXISTS` | 新規作成する承認のキーがすでに使われている |
| `APPROVAL_BUSY` | この承認はインポート中またはバージョンの切り替え中か、同じ外部同期を再試行中。しばらくしてから再試行する |
| `UI_COMPILE`、`UI_IMPORT` | カスタムページのコンパイルに失敗した、または `ui.packages` に列挙されていないパッケージをインポートした |
| `INVALID_PACKAGE` | アップロードされた承認パッケージが読み込める ZIP ではない、パスが安全ではない、または承認ディレクトリがない |

## よくあるエラー

### チェックで `FEATURE_UNAVAILABLE` が報告される

承認パッケージが、現在登録されているプラグインにないファイル、フィールド、オプションを使っています。たとえばコミュニティ版での `env.prod.json`、`notifications.json`、`steps/`、投票、転送の設定です。報告されたファイル、行と列、JSON ポインターでスペルを確認します。本当に必要ならプロフェッショナル版プラグインを登録し、そうでなければ値が `false` であってもキーごとこれらの設定を削除します。コミュニティ版では、この種のエラーがある承認パッケージはインポートされません。

### `config check` で `approvals` が既知の設定セクションではないと表示され、`config set approvals.…` が `UNKNOWN_KEY` を報告する

アプリがまだ承認の設定セクションを登録していません。登録していなくても承認プラグインはこのセクションを読み込みますが、設定コマンドがこのセクションを認識しません。`pnpm nocobase plugin register approvals`（プロフェッショナル版は `approvals approvals-pro`）をもう一度実行すると、`server/config/approvals.ts` とその登録が補われ、2 つのコマンドが承認の設定を検証するようになります。[設定項目と環境変数](#設定項目と環境変数)を参照してください。

### 起動ログに `editable` または `import.activate` は効果がないと表示される

これらの設定項目は削除済みで、`draft`、`activateOnSave` も同様です。オンライン編集と Git による配信はどの環境でも併用でき、誰がオンラインで編集できるかは権限で決まります。配信のたびに候補が作成され、使用は人が選択します。これらの設定項目を削除すれば解決します。`import.only` は非推奨で、インポートを制限しなくなりました。

### `config.yml` の `approvals.ui.packages` を変更しても反映されない

デプロイ環境で環境変数 `APPROVALS_UI_PACKAGES` が設定されていると、`config.yml` のリストを丸ごと置き換えるため、環境変数を変更する必要があります。ほかの `APPROVALS_*` 変数も同様で、環境変数が優先されます。

### 起動時に `APPROVALS_… is set but empty` が報告される

デプロイ環境でこの環境変数が定義されていますが、値が入っていません。空の変数は `config.yml` の値を引き継がず、デフォルト値にもフォールバックしません。この変数を削除すれば `config.yml` の設定が使われます。または値を入れてください。
