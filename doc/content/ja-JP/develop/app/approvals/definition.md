---
title: 承認定義構造
metaDescription: "承認定義の構造リファレンス：ディレクトリ構成、コア JSON ファイル、データ・権限・環境ルール、フローノード、条件分岐式、部門処理者指定、自動テスト形式。"
---

各承認は、アプリリポジトリ内の `approvals/<key>/` 配下に置かれたテキストファイル群として管理され、ディレクトリ名がそのまま承認キーになります。ファイルを編集したら `pnpm nocobase approvals check` を実行して行番号と JSON ポインター付きで検証し、その出力を正として修正してください。

## パッケージ構成とコアファイル

アプリリポジトリでは、各承認は `approvals/<key>/` 配下に配置され、ディレクトリ名がそのまま一意の承認キーになります。プルリクエストを確認したり、プロフェッショナル版デザイナーの読み取り専用「コード」ビューで差分を見たりするときは、次の対応表で影響範囲を判断できます。

| ファイルまたはディレクトリ | 対応する機能またはデザイナーのタブ | 確認時のチェックポイント |
| --- | --- | --- |
| `approval.json` | 基本情報（名前、アイコン、カテゴリー、タイトルテンプレート、概要フィールド、標準フォームの並び順） | タイトルテンプレートで参照するフィールドは、すべてのステップで可視であること |
| `model.json` | フォームのフィールド（型、選択肢、バリデーション、関連、添付ファイル） | 新規フィールドは後続ステップで既定で読み取り専用になるため、機密フィールドの権限を確認する |
| `flow.json` | フローキャンバス（ノード、条件分岐、処理者ルール、承認方式、許可する操作） | 分岐の境界値、処理者ルール、ノードの `key` が変わっていないかを確認する |
| `permissions.json` | ノードの「フィールド」タブ（ステップごとの非表示、読み取り専用、編集可能、必須） | 機密フィールドが制限対象ステップや CC ノードで非表示になっているかを確認する |
| `locales/<lang>.json` | 多言語テキスト（承認名、フィールド名、選択肢、ステップ名） | デフォルトロケールのキーが揃っているか、ノード改名時に既存キーを保っているかを確認する |
| `env.json` | 特定ユーザー（開発・テスト用アカウントのみ） | 本番環境の実在ユーザーがリポジトリへ混入していないかを確認する |
| `hooks/` | イベント（`hooks/<moment>.ts`） | 読み書きする業務テーブル、実行タイミング、外部同期戦略を確認 |
| `tests/` | 自動テストケースとテストフィクスチャ | 主要な業務ルールと権限境界がテストでカバーされているかを確認する |
| `notifications.json` | プロフェッショナル版の「通知」タブ（承認単位の上書き） | プロフェッショナル版専用。受信者、チャネル、可視フィールドを確認する |
| `steps/` | プロフェッショナル版のノード「インターフェース」タブ（カスタムフォームページ） | プロフェッショナル版専用。必須フィールドの配置漏れがないかを確認する |

コミュニティ版ではコア承認定義ファイルと基本イベント（主 DB の読み書きと同期サーバー呼び出し）を利用できます。プロフェッショナル版プラグイン（`@nocobase/app-plugin-approvals-pro`）を登録すると、承認単位の通知上書き（`notifications.json`）、カスタムフォームページ（`steps/`）、外部 DB 書き戻し・非同期イベントに加え、議決、転送、承認者追加、重複承認の統合、担当者不在時の管理者割り当てといった拡張機能も利用できます。これらのプロフェッショナル版拡張を含むパッケージの検証・インポートにはプロフェッショナル版プラグインが必要です。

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
```

`@nocobase/app-plugin-approvals-pro` を登録すると、承認パッケージで `notifications.json` や `steps/` に加え、`mode: "vote"`、`settings.dedupe`、`onEmpty: "admin"`、`actions.transfer`、`actions.addSigner`、ノード単位の `notifications` などの拡張設定も利用できます。対象アプリでプロフェッショナル版を有効にしていない場合は、検証とインポートを通すためにこれらのファイルとキー（値が `false` のキーを含む）をすべて削除してください。

- **`approval.json`**: `name`（必須）、`icon`（Lucide アイコン名）、`category`、`title`（`{{field}}` で参照するフィールドは `start`、`resubmit`、およびすべての `approve`、`handle`、`cc` ステップで可視である必要があり、申請者プレースホルダーは `{{applicant.nickname}}` のみ対応）、`summary`（最大 3 つ推奨）、任意の `refKey`（例: `"purchases:{{orderNo}}"`）、および `startFormOrder` を宣言します。
- **`model.json`**: 順序付きの `fields` 配列（`name`、`type`、および任意の `interface`、`ui`、`validation`）を宣言します。
  - デフォルト値は `{{today}}`、`{{now}}`、`{{actor.id}}`（`users` を指す `belongsTo` 用）に対応します。
  - バリデーションは `minimum` / `maximum`、`minLength` / `maxLength` / `pattern`、`minItems` / `maxItems`、および `nullable: false`（下書き保存時も必須）に対応します。
  - 単一選択は `type: "enum"`、複数選択は `type: "json"` と `interface: "multiSelect"` を使用します。関連は `belongsTo`（スナップショット）、`hasOne`、サブテーブルに対応し、添付ファイルは `files` を指す `belongsTo` / `hasMany` を使用します。
- **`permissions.json`**: 各トップレベルフィールドの権限を列ごと（`start`、`resubmit`、および各 `approve`、`handle`、`cc` ノードのキー）に `hide`（デフォルト）、`read`、`edit`、`req` のいずれかで設定します（`cc` は `hide` / `read` のみ）。ノードを追加・リネームしたときは列も更新してください。
- **`locales/<lang>.json`**: アプリのデフォルトロケール（既定は `en-US`）を起点とした言語ごとのフラットなキーと値の翻訳を記述します。`flow.json` が参照するキーがデフォルトロケールに不足していると `LOCALE_KEY_MISSING` で失敗します。
- **`env.json`**: `{ "type": "env" }` エントリ（`start.users` および `nodes.<key>.users`）の開発・テスト用ユーザー名を保存します。定義ハッシュには影響せず、インポート時に一致しないユーザー名は `unknownUsers` としてログに記録されます。

### パッケージ単位の通知ファイル上書き

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

承認パッケージ内では、`notifications.json`（`events`）で承認単位、`flow.json` の `notifications` でノード単位にアプリのデフォルト通知を上書きできます（ノード単位が承認単位より優先されます）。ノードの名前変更や移動時は既存の翻訳キーを維持し、上書き設定が外れないようにしてください。利用するには `@nocobase/app-plugin-approvals-pro` の登録が必要です。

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
- **部門や上司による指定の配信制限**: オフラインチェックやリポジトリからのビルドでは部門プラグインが読み込まれず、部門 ID も環境ごとに異なります。部門や上司で処理者を選ぶ承認は、アプリリポジトリと一緒にビルドするのではなく、対象環境のプロフェッショナル版デザイナーで管理してください。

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

- **ノードと承認方式**: `key` はツリー全体で一意とし、小文字の英字で始め、安定させてください。組み込みノード種別は `approve`、`handle`、`branch`、`cc` です。`approve` と `handle` は `mode: "any"`（デフォルト）、`"all"`（順次承認の場合は `sequential: true` を追加）、プロフェッショナル版の `"vote"`（`passCount` / `passPercentage`）に対応します。
- **操作設定**: ノードの `actions` では `approveNeedsComment`、`reject`、`rejectNeedsComment`、`doneNeedsComment`、`return`（`applicant` / `previous` / 通過済みノード）、プロフェッショナル版の `transfer` と `addSigner`（`next` / `back`）、および `extensions` 配下のカスタム操作を設定できます。
- **条件分岐**: 各分岐には `when` 式または `else: true`（末尾に 1 つだけ配置）を指定します。式では `values.<field>`、`applicant.<field>`、`steps.<key>.outcome`、比較演算子、`and` / `or` / `not`、`in [...]`、四則演算が使えますが、関数呼び出しはできません。評価エラーは `false` として扱われます。
- **処理者の指定形式**: `{ "type": "role", "params": { "roles": ["finance"] } }`、`{ "type": "env" }`、または `{ "type": "users", "params": { "userIds": ["12"] } }` を指定できます（`cc` は `{ "type": "applicant" }` にも対応。プロフェッショナル版では `envScope` とフォームのユーザーフィールドが追加されます）。

部門プラグインを有効にすると、稼働中のアプリと `--offline` なしの `approvals check` で組織に基づく処理者指定が利用できます（`check --offline`、`approvals test`、`approvals build`、`pnpm build` は部門プラグインを読み込まないため、部門指定を含むパッケージはオフライン・ビルド検証を通りません。エクスポート定義のレビュー用に形式を記載します）。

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
