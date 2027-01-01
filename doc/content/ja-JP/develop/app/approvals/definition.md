---
title: 承認定義構造
metaDescription: "承認定義の構造リファレンス：ディレクトリ構成、コア JSON ファイル、データ・権限・環境ルール、フローノード、条件分岐式、部門処理者指定、自動テスト形式。"
---

各承認は、アプリリポジトリ内の `approvals/<key>/` 配下に置かれたテキストファイル群として管理され、ディレクトリ名がそのまま承認キーになります。ファイルを編集したら `pnpm nocobase approvals check` を実行して行番号と JSON ポインター付きで検証し、その出力を正として修正してください。

## パッケージ構成とコアファイル

アプリリポジトリでは、各承認は `approvals/<key>/` 配下に配置され、ディレクトリ名がそのまま一意の承認キーになります。プルリクエストを確認したり、プロフェッショナル版デザイナーの **View changes › All files** を確認したりするときは、次の対応表で影響範囲を判断できます。

| ファイルまたはディレクトリ | 対応する機能またはデザイナーのタブ | 確認時のチェックポイント |
| --- | --- | --- |
| `approval.json` | 基本情報（名前、アイコン、カテゴリー、タイトルテンプレート、文書番号形式、概要フィールド、標準フォームの並び順） | タイトルテンプレートで参照するフィールドは、すべてのステップで可視であること。文書番号形式とリセット周期を確認する |
| `model.json` | フォームのフィールド（型、選択肢、バリデーション、関連、添付ファイル） | 新規フィールドは後続ステップで既定で読み取り専用になるため、機密フィールドの権限を確認する |
| `flow.json` | フローキャンバス（ノード、条件分岐、処理者ルール、承認方式、許可する操作） | 分岐の境界値、処理者ルール、ノードの `key` が変わっていないかを確認する |
| `permissions.json` | ノードの「フィールド」タブ（ステップごとの非表示、読み取り専用、編集可能、必須） | 機密フィールドが制限対象ステップや CC ノードで非表示になっているかを確認する |
| `locales/<lang>.json` | 多言語テキスト（承認名、フィールド名、選択肢、ステップ名） | デフォルトロケールのキーが揃っているか、ノード改名時に既存キーを保っているかを確認する |
| `env.json` | 特定ユーザー（開発・テスト用アカウントのみ） | 本番環境の実在ユーザーがリポジトリへ混入していないかを確認する |
| `hooks/` | イベント（`hooks/<moment>.ts`） | 読み書きする業務テーブル、実行タイミング、外部同期戦略を確認 |
| `tests/` | 自動テストケースとテストフィクスチャ | 主要な業務ルールと権限境界がテストでカバーされているかを確認する |
| `notifications.json` | プロフェッショナル版の「通知」タブ（承認単位の上書き） | プロフェッショナル版専用。受信者、チャネル、可視フィールドを確認する |
| `steps/` | プロフェッショナル版のノード「インターフェース」タブ（カスタムフォームページ） | プロフェッショナル版専用。必須フィールドの配置漏れがないかを確認する |
| `prints.json`、`prints/` | プロフェッショナル版の「印刷」設定（印刷テンプレートと Word ファイル） | プロフェッショナル版専用。印刷できるステータスと人、Word テンプレートの変数を確認する |
| `connections/` | 対応するタブなし（外部接続の説明や型ファイル） | プロフェッショナル版専用。認証情報が含まれていないことを確認する |

コミュニティ版ではコア承認定義ファイルと基本イベント（主 DB の読み書きと同期サーバー呼び出し）を利用できます。プロフェッショナル版プラグイン（`@nocobase/app-plugin-approvals-pro`）を登録すると、承認単位の通知上書き（`notifications.json`）、カスタムフォームページ（`steps/`）、印刷テンプレート（`prints.json`）、外部接続の付属ファイル（`connections/`）、外部 DB 書き戻し・非同期イベントに加え、議決、転送、承認者追加、重複承認の統合、担当者不在時の管理者割り当てといった拡張機能も利用できます。これらのプロフェッショナル版拡張を含むパッケージの検証・インポートにはプロフェッショナル版プラグインが必要です。

```text
approvals/
  expense-claim/
    approval.json        名前、アイコン、カテゴリー、申請タイトル、概要フィールド
    model.json           申請フォームのフィールド定義
    flow.json            ノード、分岐、処理者、許可する操作
    permissions.json     ステップごとのフィールド権限
    locales/<lang>.json  多言語テキスト
    env.json             特定ユーザー（開発・テスト用アカウントのみ）
    hooks/<moment>.ts    任意: イベント
    lib/*.ts             任意: フックとページで共有する純粋関数ヘルパー
    tests/               任意: 自動テストケースとフィクスチャ
    notifications.json   任意（プロフェッショナル版）: 承認単位の通知上書き
    steps/<node>.tsx     任意（プロフェッショナル版）: カスタムフォームページ
    prints.json          任意（プロフェッショナル版）: 印刷テンプレートの設定
    prints/*.docx        任意（プロフェッショナル版）: Word テンプレートファイル
    connections/<name>/  任意（プロフェッショナル版）: 外部接続の付属ファイル
```

`@nocobase/app-plugin-approvals-pro` を登録すると、承認パッケージで `notifications.json`、`steps/`、`prints.json`、`prints/`、`connections/` に加え、`mode: "vote"`、`settings.dedupe`、`onEmpty: "admin"`、`actions.transfer`、`actions.addSigner`、ノード単位の `notifications` などの拡張設定も利用できます。対象アプリでプロフェッショナル版を有効にしていない場合は、検証とインポートを通すためにこれらのファイルとキー（値が `false` のキーを含む）をすべて削除してください。

- **`approval.json`**: `name`（必須）、`icon`（Lucide アイコン名）、`category`、`title`（`{{field}}` で参照するフィールドは `start`、`resubmit`、およびすべての `approve`、`handle`、`cc` ステップで可視である必要があり、`{{applicant.nickname}}` と `{{documentNo}}` にも対応）、任意の `numbering`（文書番号形式。最大 64 文字で、`{{0000}}` などの連番プレースホルダーをちょうど 1 つ含み、`YYYY`/`YY`、`MM`、`DD` と任意の区切り文字を `CG-{{YYYY-MM}}-{{0000}}` や `CG/{{YYYY}}/{{MM}}/{{0000}}` のように組み合わせ可能。`approvals.timeZone` 上の最小の日付単位でリセット）、`summary`（最大 3 つ推奨。6 つを超えるとスキーマ検証で失敗）、任意の `refKey`（例: `"purchases:{{orderNo}}"`）、および `startFormOrder` を宣言します。
- **`model.json`**: 順序付きの `fields` 配列（`name`、`type`、および任意の `interface`、`ui`、`validation`）を宣言します。
  - デフォルト値は `{{today}}`、`{{now}}`、`{{actor.id}}`（`users` を指す `belongsTo` 用）に対応します。
  - バリデーションは `minimum` / `maximum`、`minLength` / `maxLength` / `pattern`、`minItems` / `maxItems`、および `nullable: false`（下書き保存時も必須）に対応します。
  - 単一選択は `type: "enum"`、複数選択は `type: "json"` と `interface: "multiSelect"` を使用します。関連は `belongsTo`（スナップショット）、`hasOne`、サブテーブルに対応し、添付ファイルは `files` を指す `belongsTo` / `hasMany` を使用します。
- **`permissions.json`**: 各トップレベルフィールドの権限を列ごと（`start`、`resubmit`、および各 `approve`、`handle`、`cc` ノードのキー。`parallel` ノード自体は列を持たず、各分岐内の承認ノードがそれぞれ列を持ちます）に `hide`（デフォルト）、`read`、`edit`、`req` のいずれかで設定します（`cc` は `hide` / `read` のみ）。ノードを追加・リネームしたときは列も更新してください。
- **`locales/<lang>.json`**: アプリのデフォルトロケール（既定は `en-US`）を起点とした言語ごとのフラットなキーと値の翻訳を記述します。`flow.json` が参照するキーがデフォルトロケールに不足していると `LOCALE_KEY_MISSING` で失敗します。
- **`env.json`**: 環境固有の処理者とステップ上書きを保存します（定義ハッシュには影響しません）。`start.users` と `nodes.<key>.users` は `{ "type": "env" }` を埋め、`start.initiators`、`nodes.<key>.assignee`、`nodes.<key>.to` は現在の環境で任意のステップの既定の処理者を置き換えます（`[]` または `null` で既定値に戻し、フローの既定値変更後も上書きを保持する場合は `keep` を指定）。インポート時に一致しないユーザー名は `unknownUsers` としてログに記録されます。

### パッケージ単位の通知ファイル上書き

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

承認パッケージ内の `notifications.json` では、承認単位のオン・オフ切替 `enabled`（`false` にすると保存済みルールを保持したまま全通知を停止）、承認単位のデフォルトチャネル `channels`（省略時は個人ユーザーへ到達可能なアプリの有効チャネルをすべて継承）、およびイベントごとの `events` 上書きを指定できます。また、`flow.json` のノードでノード単位の `notifications` を指定することもできます（承認単位の上書きより優先）。各イベント内では `"default": { "title"?, "body"? }` でチャネル共通の文面を定義し、文面や有効・無効が異なるチャネルのみ個別に上書きします（`false` または `"enabled": false` でそのイベントの全チャネルを無効化）。ノードの名前変更や移動時は既存の翻訳キーを維持してください。利用するには `@nocobase/app-plugin-approvals-pro` の登録が必要です。

### 印刷テンプレート

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

`prints.json` には承認の印刷テンプレートを保存します。デザイナーの「印刷」設定に対応し、Word テンプレートのファイルは `prints/` に置きます。このファイルがない場合は、標準の **Standard document** だけを利用できます。

```json
{
  "default": "expense-form",
  "templates": [
    {
      "key": "standard",
      "type": "standard",
      "sections": ["form", "attachments", "approval"]
    },
    {
      "key": "expense-form",
      "type": "word",
      "name": "Expense form",
      "statuses": ["approved"],
      "printers": [
        { "type": "initiator" },
        { "type": "roles", "roles": ["finance"] }
      ],
      "file": { "sha256": "<sha256>", "filename": "expense-form.docx" }
    }
  ]
}
```

- **`templates`**（必須、最大 50 件）: `key` は小文字で始め、小文字、数字、`_`、`-` を使えます。`type` は `standard` または `word` です。`name` と `enabled` は任意です。
- **`default`**: **印刷** ボタンで使うテンプレートの `key`。省略時は標準のテンプレートを使います。
- **`record`**: 印刷とダウンロードを申請の履歴に記録するかどうか。既定は `true` です。
- **`statuses`**: 印刷できるステータス。`running`、`returned`、`approved`、`rejected`、`withdrawn`、`terminated` から選びます。省略時は、提出済みのすべてのステータスで印刷できます。
- **`printers`**: 印刷できる人。いずれか 1 つに該当すれば印刷できます。`type` は `viewers`、`initiator`、`handlers`、`cc`、`admins`、`roles` から選び、`roles` ではロール名も指定します。省略時は、申請を閲覧できる全員が印刷できます。
- **標準テンプレート**（`standard`）: `heading` は見出し、`sections` は印刷する内容で、`form`、`attachments`、`approval`、`comments` から選びます（既定は最初の 3 つ）。`approvalDetail` は `result`（各ステップの結果、既定）または `full`（全過程）、`orientation` は `portrait`（既定）または `landscape` です。
- **Word テンプレート**（`word`）: `file` に `prints/` 内の `.docx` のファイル名と SHA-256 を指定します。1 ファイル 10 MB までで、[テンプレート印刷](../../../manual/foundation/template-print.md)プラグインが必要です。

Word ファイルを差し替えたら `sha256` も更新してください。一致しないとインポートが `INVALID_PACKAGE` で失敗します。テンプレートでは、フォームの値に `{d.form.<フィールド>}`、ステップの結果に `{d.nodes.<ノード key>.signer}` などの変数を使います。存在しないフィールドやステップを参照していると、チェックで `FIELD_UNKNOWN` または `STEP_UNKNOWN` が報告されます。

### 外部接続ディレクトリ

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

フックから外部データベースを使う場合、説明や型定義などの付属ファイルを `connections/<接続名>/` に置くと、承認パッケージと一緒に保存・配布できます。

```text
connections/
  erp/
    README.md
    types.ts
```

- 決まった構造はなく、`.json`、`.ts`、`.tsx`、`.css`、`.md` ファイルだけが保持されます。
- これらのファイルはコンパイル、チェック、実行の対象にならず、接続も作成しません。フックからはインポートできないため、共有コードは `lib/` に置きます。
- 認証情報は保存しないでください。実際の接続はアプリの `config.yml` で宣言し（[名前付き接続を追加する](../database/external-databases.md#名前付き接続を追加する)を参照）、フックでは `ctx.db.connection('<接続名>')` で使います。

## データ、権限、環境ルール

### 独立ストレージと業務スナップショット

承認申請のデータは独立して保存されるため、先に業務テーブルを作成する必要はありません。フィールドが業務レコード（既存の顧客や発注書など）を参照している場合、提出時にその時点のレコード内容がスナップショットとして保存されます。後から業務レコードを編集しても、提出済みや終了済みの承認申請は変わりません。

ファイル添付フィールドを使うには、[ファイルストレージ](../server/file-storage.md)が有効になっており、デフォルトストレージディスクが設定されている必要があります。

### サーバー側で強制されるフィールド権限

各ステップでどのフィールドを閲覧または編集できるかは、ブラウザー上で隠すだけでなく、サーバー側で厳格に検証されます。

- **フォームと API で一貫**: そのステップで非表示のフィールドはクライアントへ送信されず、読み取り専用フィールドはリクエスト経由でも書き換えられません。
- **タイトルと概要で一貫**: 申請タイトルテンプレートで参照するフィールドは、申請、再申請、およびすべての承認・処理・CC ステップで可視である必要があります。あるステップで非表示のフィールドは、そのステップの概要カードにも表示されません。
- **通知内容でも一貫**: 通知テンプレートでフォームのフィールドを参照した場合、受信者に対して非表示のフィールドはメッセージ本文から除外されます。

### フローと処理者の環境分離

承認フローの定義はコードやエクスポート済みパッケージを通じて開発・ステージング・本番の各環境へ展開され、実際の処理者は環境ごとに管理されます。

- **ロールを優先する**: メンバーの入社や異動があっても、ロールのメンバーを更新するだけで済み、フローを変更してリリースし直す必要はありません。
- **実在ユーザーを Git に書かない**: リポジトリの `env.json` には開発・テスト用アカウントのみを記載します。配信時にオンラインで設定済みの処理者が上書きされることはなく、未設定のまま空いているステップだけが補われます。
- **部門や上司ルールの環境分離**: オフラインの `check`、`build`、`verify` はアプリに登録済みのサーバープラグイン（部門プラグインを含む）が宣言するユーザー条件を読み込むため、相対ルール（`from: "subject"`、`department.subjectSuperiors`）は検証を通過しリポジトリと一緒に配信できます。`flow.json` に特定の部門 ID（`departmentIds`）やユーザー ID（`type: "users"`）を直接記述すると `PEOPLE_NOT_PORTABLE` 警告が発生します。デザイナーで名前指定した特定ユーザーや部門は環境ごとに保存され、エクスポートからは除外されます。

## フローノード、条件分岐式、部門による処理者指定

`flow.json` は `start`（`allUsers`、`initiators`、`draft`）、全体設定 `settings`（`withdraw`、`onApplicant`、`onEmpty`、およびプロフェッショナル版の `dedupe`）、および順序付きの `nodes` ツリーを宣言します。

```json
{
  "start": { "allUsers": true, "draft": true },
  "settings": { "withdraw": "beforeFirstAction" },
  "nodes": [
    {
      "key": "mgr",
      "type": "approve",
      "name": "node.mgr",
      "assignee": { "type": "env" },
      "actions": { "return": ["applicant"] }
    },
    {
      "key": "big",
      "type": "branch",
      "name": "node.big",
      "branches": [
        {
          "key": "over1k",
          "name": "br.big.over1k",
          "when": "values.amount > 1000",
          "nodes": [
            {
              "key": "fin",
              "type": "approve",
              "name": "node.fin",
              "assignee": { "type": "env" },
              "actions": { "return": ["applicant", "previous"] }
            }
          ]
        },
        { "key": "other", "name": "br.big.other", "else": true, "nodes": [] }
      ]
    },
    { "key": "cc", "type": "cc", "name": "node.cc", "to": [{ "type": "env" }] }
  ]
}
```

- **ノードと承認方式**: `key` はツリー全体で一意とし、小文字の英字で始め、安定させてください。組み込みノード種別は `approve`、`handle`、`branch`、`cc` で、プロフェッショナル版では `parallel`（並列承認）と `subflow`（サブフロー）が追加されます。`approve` と `handle` は `mode: "any"`（デフォルト）、`"all"`（順次承認の場合は `sequential: true` を追加）、プロフェッショナル版の `"vote"`（`passCount` / `passPercentage`）に対応します。
- **並列承認**（`parallel`、プロフェッショナル版+）: `config.branches: [{ when?, node }]` に 2 つ以上の承認分岐を宣言し（各 `node` は独立した `approve` ノードのみ。処理・CC・条件分岐・サブフロー・並列承認の入れ子は不可）、`config.join: { mode: "all" | "any", shortCircuit?: boolean, onReject?: "reject" | "return" | "continue" }` を設定します。評価できない分岐の `when` 式はデフォルトでその分岐を参加扱いにします。後続の条件分岐やサブフローでは `steps.<key>.outcome`、`steps.<key>.values.approvedCount` / `rejectedCount` / `totalCount`、および `steps.<branchKey>.outcome` を参照できます。
- **サブフロー**（`subflow`、プロフェッショナル版+）: 対象の承認キー `config.flow` が必須で、任意の `initiator`（デフォルトは `[{"type":"applicant","params":{}}]`。有効なユーザー 1 人へ解決される必要があり、`type: "users"` は不可。特定ユーザーを使う場合は `{"type":"env"}` を使用）、`start`（`"auto"` / `"manual"`）、`input`（`{ "<childField>": "<parentFieldOrResult>" }`）、`output`（`{ "<childField>": "<parentFieldOrEmpty>" }`）、`onRejected`（`"reject"` / `"return"` / `"continue"`）、`onCancelled`（`"cancel"` / `"return"`）を設定できます。
- **操作設定**: ノードの `actions` では `approveNeedsComment`、`reject`、`rejectNeedsComment`、`doneNeedsComment`、`return`（`applicant` / `previous` / 通過済みノード）、プロフェッショナル版の `transfer`、`delegate`、`addSigner`（`next` / `back`）、および `extensions` 配下のカスタム操作を設定できます。
- **条件分岐**: 各分岐には `when` 式または `else: true`（末尾に 1 つだけ配置）を指定します。式では `values.<field>`、`applicant.<field>`、`steps.<key>.outcome`、`steps.<key>.values.<field>`、比較演算子、`and` / `or` / `not`、`in [...]`、複数選択の集合演算子（`hasAny [...]`、`hasAll [...]`）、四則演算が使えますが、関数呼び出しはできません。評価エラーは `false` として扱われます。
- **処理者の指定形式**: `{ "type": "role", "params": { "roles": ["finance"] } }`、`{ "type": "env" }`、または `{ "type": "users", "params": { "userIds": ["12"] } }`（`PEOPLE_NOT_PORTABLE` 警告あり）を指定できます（`cc` は `{ "type": "applicant" }` にも対応。プロフェッショナル版ではフォームの `userField` と `nodeAssignee` が追加されます）。従来の `envScope` と `env.json` トップレベルの `scopes` は廃止され、後方互換性のための読み込みのみ行われます。

部門プラグインを有効にすると、稼働中のアプリとオフラインの `approvals check` / `build` / `verify` の両方で組織に基づく処理者指定が利用できます（`departmentIds` には引き続き `PEOPLE_NOT_PORTABLE` 警告が出るため、相対ルールまたは環境ごとの上書きを優先してください）。

| `type` | `params` | 解決される対象 |
| --- | --- | --- |
| `department.leaders` | `{ "from": "subject", "up": 0, "onVacant": "ascend" }` | 申請者の主所属部門（または `up` 階層上）の責任者。`onVacant` は `ascend` / `stop` |
| `department.leaders` | `{ "departmentIds": ["<dept ID>"] }` | 指定部門の責任者 |
| `department.members` | `{ "from": "subject", "up": 0, "includeDescendants": true }` | 申請者の主所属部門のメンバー（配下部門を含める指定も可） |
| `department.members` | `{ "departmentIds": ["<dept ID>"], "includeDescendants": true }` | 指定部門のメンバー（配下部門を含める指定も可） |
| `department.subjectSuperiors` | `{ "level": 1, "type": "department" }` | 申請者の N 階層上の上司。`type: "direct"` は直属の上司を優先（エンタープライズ版の部門プラグイン） |

`department.subjectLeaders` は旧定義との互換性のために残されています。新規フローでは `department.leaders` を使用してください。

## 自動テスト形式

ローカルエージェントやオンラインエージェントが承認を作成・変更すると、業務ルールを自動テストケースへ変換して実行します。

- **隔離された実行環境**: テストは一時的な SQLite データベース上で実行され、本番や稼働中のアプリデータには一切触れません。外部サービス呼び出しも実システムには接続せず、モックフィクスチャで検証します。
- **確認のポイント**: テストファイルを直接読む必要はありません。主要なルールごとに対応するテストが成功しているか、特に分岐の境界値（未満・同値・超過）、各ステップの処理者、非表示・編集可能のフィールド権限、CC と通知、条件に一致する場合と一致しない場合の業務データ書き込みが網羅されているかを確認します。

各 `tests/*.test.json` ファイルは、一時的な SQLite データベース上で独立して実行されます。`tests/fixtures/people.json` でテスト用の実行者、ロール、`env` の上書きを定義し、`tests/fixtures/documents.json` に再利用可能なフォーム入力データを保持します。

```json
{
  "title": "A claim over $1,000 goes to finance",
  "steps": [
    { "action": "submit", "values": { "title": "Conference trip", "expenseType": "travel", "amount": 1850, "expenseDate": "2026-12-18" } },
    { "action": "approve", "as": "mike" },
    { "expect": "pendingExactly", "tasks": { "fin": ["fiona"] } }
  ]
}
```

- **アクション（`action`。`as` 省略時は申請者）**: `submit`、`save`、`resubmit`、`withdraw`、`cancel`、`terminate`、`approve`、`reject`、`complete`、`return`（`target` は `applicant` またはノードキー）、`markRead`、`executeAction`（カスタム操作）、`resumeNode`（カスタムノード）。プロフェッショナル版では `transfer`、`assign`、`addSigners`、`opine` が追加されます。想定エラーを検証するには `expectError`（例: `{ "reason": "FIELD_NOT_WRITABLE", "field": "amount" }`）を付けます。
- **アサーション（`expect`）**: `path`（`startable` / `nodes` / `assignees`）、`pendingExactly`、`document`（`status` / `title` / `refKey` / `data` / `revision`）、`visible`、`copies`、`notices`、`calls`、`writes`、`precheck`。
