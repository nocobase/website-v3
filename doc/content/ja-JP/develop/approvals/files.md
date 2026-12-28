---
title: 承認ディレクトリのファイル
description: "承認ディレクトリ approvals/<key>/ の各ファイルの形式: approval.json、model.json、flow.json、permissions.json、locales、ユーザーファイル、テストケース。"
---

各承認は、アプリリポジトリの `approvals/<key>/` にある一連のテキストファイルで、ディレクトリ名が承認のキーです。`pnpm nocobase approvals check` は各ファイルを形式に沿ってチェックし、ファイル、行番号、JSON パスを示します。最終的にはチェック結果に従ってください。このページでは経費精算の承認を例にします。マネージャーが承認し、金額が 1000 ドルを超える場合は財務も承認し、最後に買掛金担当に CC します。

```text
approvals/
  expense-claim/
    approval.json        名前、アイコン、カテゴリー、承認申請のタイトルと概要フィールド
    model.json           承認申請のフィールド
    flow.json            ノード、条件分岐、処理者、利用できる操作
    permissions.json     各ステップのフィールド権限
    locales/<lang>.json  各言語の文言
    env.json             指定ユーザー（開発・テスト用のユーザー）
    hooks/<moment>.ts    任意: フック
    lib/*.ts             任意: フックとページで共有するコード
    tests/               任意: テストケースとテスト用ユーザー
    notifications.json   任意、プロフェッショナル版: 承認単位の通知設定
    env.<name>.json      任意、プロフェッショナル版: ある環境のユーザー
    steps/<node>.tsx     任意、プロフェッショナル版: カスタムフォームページ
```

`notifications.json`、`env.<name>.json`、`steps/`、および `mode: "vote"`、`settings.dedupe`、`onEmpty: "admin"`、`actions.transfer`、`actions.addSigner`、ノードの `notifications` などの設定は、プロフェッショナル版プラグインを登録している場合にのみ使えます。コミュニティ版だけの場合、チェックは該当するファイルと JSON ポインターに `FEATURE_UNAVAILABLE` を報告し、承認パッケージ全体がインポートされません。この種の設定を削除するときは、値が `false` であってもキーごと削除してください。

## approval.json

```json
{
  "name": "approval.name",
  "icon": "receipt",
  "category": "Finance",
  "title": "{{title}}",
  "summary": ["expenseType", "amount"],
  "startFormOrder": ["title", "expenseType", "amount", "expenseDate", "description"]
}
```

| キー | 説明 |
| --- | --- |
| `name` | 必須。文言のキー、または直接書いたテキスト |
| `icon` | lucide のアイコン名 |
| `category` | カテゴリー。文言のキーまたはテキスト |
| `title` | 承認申請のタイトルテンプレート。`{{フィールド}}` で参照するフィールドは、申請、差し戻し後の修正、各承認・処理・CC ステップのすべてで閲覧可能である必要がある。申請者のプレースホルダーとしてサポートされるのは `{{applicant.nickname}}` のみ |
| `summary` | カードに表示する概要フィールド。3 つ以下を推奨 |
| `refKey` | 任意。業務レコードとの関連付け。例: `"purchases:{{orderNo}}"` |
| `startFormOrder` | 任意。デフォルトの申請フォームと差し戻し後の修正フォームでのフィールドの順序 |

## model.json

承認申請のフィールドは順序付きの配列 `fields` です。各フィールドは `name` と保存型 `type` を持ち、`interface` でフィールドの種類、`ui` で表示方法、`validation` で検証を指定します。フィールドのタイトル、説明、選択肢の文言は `locales/` に書きます。

```json
{
  "fields": [
    { "name": "title", "type": "string", "validation": { "maxLength": 120 } },
    { "name": "expenseType", "type": "enum", "values": ["travel", "meals", "office"] },
    { "name": "amount", "type": "decimal", "interface": "money", "scale": 2, "ui": { "currency": "USD" }, "validation": { "minimum": 0 } },
    { "name": "expenseDate", "type": "date", "defaultValue": "{{today}}" },
    { "name": "description", "type": "text" }
  ]
}
```

- **デフォルト値**: `{{today}}`（日付）、`{{now}}`（日時）、`{{actor.id}}`（現在のユーザー。`users` への `belongsTo` に使う）。
- **検証**: 数値は `minimum`、`maximum`。テキストは `minLength`、`maxLength`、`pattern`。複数選択と複数の関連は `minItems`、`maxItems`。`nullable: false` は下書き保存時にも値が必要であることを示します。
- **選択肢**: 単一選択は `type: "enum"`、複数選択は `type: "json"` に `interface: "multiSelect"` を加えます。どちらも `values` に安定した選択肢の値を書きます。
- **関連と明細**: `belongsTo` に `target` を加えると既存の業務レコードを選んでスナップショットを保存し、`hasOne` に `fields` を加えるとレコードを 1 件新規作成します。サブテーブルは行ごとに入力できます。
- **添付ファイル**: `"type": "belongsTo", "target": "files"` は単一の添付ファイル、`hasMany` は複数です。アプリにファイルプラグインを登録し、デフォルトのストレージを設定する必要があります。

## flow.json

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

- **ノード**は順番に実行されます。`key` はツリー全体で一意で、小文字で始めます。これは `permissions.json` の列名でもあるため、一度決めたら変更しないでください。種類は `approve`（承認）、`handle`（処理）、`branch`（条件分岐）、`cc`（CC）です。
- **承認方式**: `approve` と `handle` の `mode` は `any`（いずれか 1 人、デフォルト）または `all`（全員）で、`all` に `sequential: true` を加えると順次の全員承認になります。プロフェッショナル版では `vote`（`passCount` または `passPercentage` による投票）が加わります。
- **処理者と申請者**: `{ "type": "role", "params": { "roles": ["finance"] } }` はロールによる指定、`{ "type": "users", "params": { "userIds": ["12"] } }` は固定のローカルユーザー ID、`{ "type": "env" }` は具体的なユーザーをユーザーファイルに書くことを示します。CC の `to` には `{ "type": "applicant" }` も使えます。部門と上司による指定は[次のセクション](#部門と上司で選ぶ)を参照してください。プロフェッショナル版では `envScope` と、フォームのユーザーフィールドによる選択が加わります。
- **申請者の範囲**: `start.allUsers: true` は有効なすべてのユーザーが申請できることを示します。`false` にすると `start.initiators` に従います。`start.draft` はデフォルトで下書きの保存を許可します。
- **条件分岐**: 各分岐は `key`、`name` と、`when` 式または `else: true` を持ちます。`else` はちょうど 1 つで、最後に置きます。式では、フィールド（`values.amount`）、申請者のフィールド（`applicant.<フィールド>`）、前のノードの結果（`steps.<ノードのキー>.outcome`）、比較、`and`/`or`/`not`、`in [...]`、算術を使えますが、関数は呼び出せません。エラーになる式（空のフィールドの比較など）は false として扱われます。
- **ルール**: `settings.withdraw` は `beforeFirstAction`（デフォルト）、`beforeEnd`、`never` のいずれか。`settings.onApplicant` は `normal`（デフォルト）または `autoApprove`。処理者が見つからない場合、コミュニティ版は `onEmpty: "fail"` のみをサポートします。
- **利用できる操作**はノードの `actions` に書き、カスタム操作は `actions.extensions` に書きます。[承認操作](actions.md)を参照してください。

### 部門と上司で選ぶ

アプリで部門プラグインが有効な場合（デフォルトのアプリテンプレートでは有効）、処理者を部門や上司でも選べます。

| `type` | `params` | 処理する人 |
| --- | --- | --- |
| `department.leaders` | `{ "from": "subject", "up": 0, "onVacant": "ascend" }` | 申請者の主所属部門の責任者 |
| `department.leaders` | `{ "departmentIds": ["<部門 ID>"] }` | 指定した部門の責任者 |
| `department.members` | `{ "from": "subject", "up": 0, "includeDescendants": true }` | 申請者の主所属部門のメンバー |
| `department.members` | `{ "departmentIds": ["<部門 ID>"], "includeDescendants": true }` | 指定した部門のメンバー |
| `department.subjectSuperiors` | `{ "level": 1, "type": "department" }` | 申請者の N 階層上の上司。その階層だけが対象 |

- `up` は申請者の主所属部門から上へ数えた階層数です。`0` は主所属部門そのもの、`1` は 1 つ上の部門です。
- `onVacant` は、その部門に責任者がいないときの扱いを決めます。`ascend`（デフォルト）は 1 つ上の部門を順に探し、`stop` は処理者が見つからない場合として扱います。申請者自身がその部門の責任者の場合は、常に 1 つ上の部門の責任者が処理します。
- `includeDescendants` が `true` なら下位部門も含みます。
- `type` が `department` なら部門の構成に従って上司を探します。`direct` なら直属の上司を優先します。これにはエンタープライズ版の部門プラグインが必要で、ない場合は部門の構成に従います。
- `department.subjectLeaders`（`params` は `{}`）は既存の設定との互換性のためだけに残されています。新しい承認では `department.leaders` を使ってください。

たとえば、申請者の主所属部門の責任者が承認し、不在なら上の部門から探す場合は次のように書きます。

```json
{
  "key": "mgr",
  "type": "approve",
  "name": "node.mgr",
  "assignee": {
    "type": "department.leaders",
    "params": { "from": "subject", "up": 0, "onVacant": "ascend" }
  }
}
```

申請者に主所属部門がない、階層数が最上位を超える、最上位まで責任者がいない、のいずれかの場合は、処理者が見つからない場合の扱いになります。上司の算出方法は[部門の上司の算出ルール](../../manual/foundation/organization.md#部門ベースのデータ範囲と承認ルート)を参照してください。

`--offline` を付けない `approvals check` と実行中のアプリは、これらの種類をすべて受け付けます。`check --offline`、`approvals test`、`approvals build`、`pnpm build` は部門プラグインを読み込まないため、処理者の `type` に `FEATURE_UNAVAILABLE` を報告し、ビルドは停止します。プロフェッショナル版を登録していても同じです。そのため、アプリリポジトリの `approvals/` から配信する承認では、処理者にロールか `env` を使ってください。部門や上司で選ぶ必要がある場合は、プロフェッショナル版で対象環境のデザイナーから設定します。部門 ID は環境ごとに異なるため、別の環境へそのまま写さないでください。

## permissions.json

各トップレベルのフィールドの、各列に対する権限は `hide`、`read`、`edit`、`req`（必須）のいずれかで、書かれていないものは `hide` です。列は `start`（申請）、`resubmit`（差し戻しまたは取り下げ後の修正）と、各承認・処理・CC ノードのキーです。CC の列は `hide` または `read` のみです。ノードを追加または名前変更するときは、その列も一緒に追加します。

```json
{
  "fields": {
    "title": { "start": "req", "resubmit": "edit", "mgr": "read", "fin": "read", "cc": "read" },
    "amount": { "start": "req", "resubmit": "edit", "mgr": "read", "fin": "read", "cc": "read" },
    "description": { "start": "edit", "resubmit": "edit", "mgr": "read", "fin": "read", "cc": "hide" }
  }
}
```

## locales/&lt;lang&gt;.json

言語ごとにフラットな文言ファイルを 1 つ用意し、アプリのデフォルト言語（デフォルトは `en-US`）から書き始めます。`flow.json` で使う名前のキーはデフォルト言語に存在する必要があり、欠けているとチェックが `LOCALE_KEY_MISSING` を報告し、承認パッケージはインポートされません。

```json
{
  "approval.name": "Expense claim",
  "field.title": "Title",
  "field.amount": "Amount",
  "option.expenseType.travel": "Travel",
  "help.description": "What the expense was for",
  "node.mgr": "Manager review",
  "node.big": "Amount check",
  "br.big.over1k": "Over $1,000",
  "br.big.other": "$1,000 or less",
  "node.fin": "Finance review",
  "node.cc": "Copy to accounts payable"
}
```

## ユーザーファイル

`env.json` には、`{ "type": "env" }` のステップを具体的に誰が処理するかをユーザー名で書きます。申請者は `start.users`、ノードは `nodes.<ノードのキー>.users` に書きます。インポート時に対象環境のユーザー ID に変換され、見つからないユーザー名はインポートログの `unknownUsers` に記録されます。ユーザーファイルは定義のハッシュに含まれません。

```json
{
  "nodes": {
    "mgr": { "users": ["mike"] },
    "fin": { "users": ["fiona"] },
    "cc": { "users": ["carol"] }
  }
}
```

`env.<name>.json` はプロフェッショナル版での特定の環境のユーザーです。

### 複数環境のユーザー

- コミュニティ版は `env.json` だけを読みます。開発やテスト用のユーザーを置くのに適しています。本番環境の処理者はロールで指定することをおすすめします。人の異動があってもロールのメンバーを調整するだけで済み、新しいバージョンを配信する必要がありません。どちらの版でも、対象環境の[アプリ CLI](cli.md#アプリ-cli-コマンド) にログインし、`approvals versions env set <key> <バージョン番号> --revision <revision> --file <json>` でまだ申請されていないバージョンに担当者を指定できます。
- プロフェッショナル版では環境ごとにユーザーファイルを分けられます。`APPROVALS_ENV_FILE=prod`（または `config.yml` の `approvals.env.file: prod`）で `env.prod.json` を選びます。選択しない場合は `env.json` を読みます。選択したファイルが存在しない場合は担当者を一切提供せず、`env.json` にフォールバックすることもありません。
- ビルド成果物にはすべての環境のファイルが含まれます。プロフェッショナル版では、開発以外のすべての環境で、対応するファイルがなくても `APPROVALS_ENV_FILE` を設定してください。設定しないと `env.json` が読まれ、同名の実在アカウントをテスト用ユーザーとみなしてタスクを割り当てるおそれがあります。
- 実在のユーザーは Git に入れません。`env.json` にはテスト用の合成アカウントだけを置きます。本番環境の担当者は、その環境で「Configure approval participants」権限を持つユーザーが選びます。
- インポート時、ユーザーファイルのユーザー名は対象環境のユーザー ID に変換されます。インポートログの `unknownUsers` には見つからなかったユーザー名、`missing` には担当者が欠けているステップが列挙されます。担当者が欠けているバージョンは使用できないため、先に補う必要があります。

デプロイ後、バージョンを使用する前に、環境ごとに担当者を確認します。

1. その環境のアプリ CLI にログインし、`approvals people list --q <名前>` と `approvals versions get <key> <バージョン番号> --json` でユーザー名とユーザー ID を照合します。名前が同じであることを判断の根拠にしてはいけません。
2. インポートログを確認し、`unknownUsers` でスキップされたユーザー名を 1 つずつ調べます。`missing` が空でも、一部のユーザーしか一致していない可能性があります。
3. `missing` に列挙されたステップに担当者を補います。フローが「指定ユーザー」のままリストを空にすると、そのバージョンは使用できなくなります。
4. `check` が `ENV_UNUSED` を報告した場合は、示されたファイルとフィールドに従い、フローから参照されなくなったユーザーや範囲を削除します。たとえば、ステップをロールによる処理に変えた後に残ったリストです。

ユーザー設定は「既存の選択を優先し、配信は空きだけを埋める」ルールで統合されます。オンラインで選択済みのユーザーは Git のユーザーファイルで上書きされず、配信はまだ空いているステップだけを埋めます。現在の定義が Git と異なる場合は、ユーザーファイルだけを変更しても Git の定義がもう一度配信されます。

## テストケース

`tests/` の各 `*.test.json` が 1 つのケースで、その ID は相対パス（例: `route/large`）です。`tests/fixtures/people.json` ではテスト用ユーザー、そのロール、`env.json` の代わりに使うユーザーを定義し、`tests/fixtures/documents.json` では再利用するフォームの値を定義できます。各ケースは一時的な SQLite データベースで実行され、アプリのデータには触れません。

```json
{
  "actors": {
    "alice": { "roles": ["member"] },
    "mike": { "roles": ["member"] },
    "fiona": { "roles": ["member"] },
    "carol": { "roles": ["member"] }
  },
  "defaultApplicant": "alice",
  "env": {
    "nodes": {
      "mgr": { "users": ["mike"] },
      "fin": { "users": ["fiona"] },
      "cc": { "users": ["carol"] }
    }
  }
}
```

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

**操作**（`action`。`as` で操作するユーザーを指定し、省略すると申請者）: `submit`、`save`、`resubmit`、`withdraw`、`cancel`、`terminate`、および ToDo に対する `approve`、`reject`、`complete`、`return`（`target` は `applicant` またはノードのキー）、`markRead`、`executeAction`（[カスタム操作](actions.md#カスタム操作をテストする)）。プロフェッショナル版では `transfer`、`assign`、`addSigners`、`opine` が加わります。操作に `expectError` を付けると失敗を期待することを示します。例: `{ "reason": "FIELD_NOT_WRITABLE", "field": "amount" }`。`withdraw` の後、承認申請の `status` は `returned` になり、続けて `resubmit` か `cancel` ができます。`cancel` の後は `withdrawn` です。

**アサーション**（`expect`）:

| `expect` | チェックする内容 |
| --- | --- |
| `path` | 承認申請を作成せず、指定した値で申請できるか（`startable`）、通過するノード（`nodes`）、処理者（`assignees`）を計算する |
| `pendingExactly` | 現在のすべての ToDo。ノードごとに処理者を列挙する。`{}` はなしを示す |
| `document` | 承認申請の `status`、`title`、`refKey`、`data`、`revision` など |
| `visible` | ある列または参加者が閲覧できる、読み取り専用の、編集できるフィールド |
| `copies` | あるユーザーが受け取った CC の件数と既読状態 |
| `notices` | 記録済みの通知。イベント、受信者、チャネル、文面で照合する |
| `calls`、`writes` | フックが呼び出したサーバー側の関数と、業務テーブルへの書き込み |
| `precheck` | 下書き保存時や事前チェック時にフックが返した結果 |

`pnpm nocobase approvals test approvals/expense-claim` ですべてのケースを実行し、`--only <id>`、`--tag <tag>` でケースを選びます。失敗したケースがあると終了コードは 1 です。失敗時のレポートには、失敗したステップ、期待値、実際の値が示されます。
