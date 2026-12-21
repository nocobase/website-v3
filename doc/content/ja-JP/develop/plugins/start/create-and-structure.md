---
title: プラグインの作成とディレクトリ構成
metaDescription: 既存の NocoBase 3 アプリで @nocobase/create-plugin を使ってローカルプラグインを作成し、機能の選択、ディレクトリ構成、実行時エントリの接続方法を理解します。
---

まず [最初のアプリを開発する](../../../getting-started/develop-your-first-app.md) に従ってアプリを作成し、依存関係をインストールします。ローカルプラグインはアプリの `packages/` ディレクトリ配下に生成され、アプリと一緒に開発、テスト、ビルドされます。

Coding Agent に作成を依頼することも、自分で `pnpm create @nocobase/plugin@beta` を実行することもできます。どちらも `@nocobase/create-plugin` を使い、NocoBase のソースリポジトリを事前にクローンする必要はありません。

## エージェントでプラグインを作成する

プラグイン開発のガイダンスはアプリの `@nocobase/app-skills` に同梱され、`.agents/skills/nocobase-app-plugin-development/SKILL.md` に同期されます。グローバルインストールは不要です。ファイルが見つからない場合は、インストール済みのパッケージにその Skill が含まれているかを確認してください。含まれている場合は `pnpm nocobase skills sync` を実行し、含まれていない場合はフレームワークパッケージを単体更新せず [ビルドとアップグレード](../../app/engineering/build-and-upgrade.md) に従って互換性のあるリリースへ更新します。

アプリのディレクトリでエージェントを開き、プラグイン名と目的を伝えます。

```text
このアプリのコマンドラインツールを拡張する demo-tools というプラグインを作成してください。
まずは基本構成から始め、ビルドが成功することを確認してください。
```

エージェントは `@nocobase/create-plugin` を実行して要件に合った機能を選び、アプリにインストール済みのパッケージから依存関係を解決して、生成結果を検証します。例の名前や目的は実際の要件に置き換えてください。すべてのコマンドオプションやファイル変更を細かく指示する必要はありません。

## 手動でプラグインを作成する

以下のコマンドは、アプリが要求する Node.js と pnpm のバージョンを使ってアプリのルートから実行します。ジェネレーターとアプリ CLI はアプリ workspace に対応している必要があります。`@beta` はジェネレーターのベータ版リリースチャネルを指定します。この手順では `cli` 機能のみを持つ `demo-tools` を例にするため、起動中のデータベースや Web サーバーは不要です。

### ジェネレーターが行うこと

`@nocobase/create-plugin` は選択した機能に応じたプラグインパッケージのひな形を生成し、現在のアプリの pnpm workspace に組み込みます。

| 作業 | 生成または更新される内容 |
| --- | --- |
| パッケージの土台 | マニフェスト（`package.json`）、`package.ts` マーカー、開発ガイダンス（`AGENTS.md`、`CLAUDE.md`）、TypeScript、リント、ビルド設定 |
| 機能コード | `--with` で選んだディレクトリ、静的宣言、サンプルや下書き、対応するテスト |
| 公開エントリ | ソースとコンパイル済み成果物で対になった Client、Server、CLI、コンポーネントのエクスポート |
| 依存関係 | 選択した機能に応じた依存関係の分類と、アプリにインストール済みのパッケージから解決したバージョン |
| workspace 統合 | `packages/app-plugin-<name>/` の作成、必要な workspace 設定、アプリの `workspace:*` 依存関係 |
| インストール | 既定で依存関係のインストールとロックファイル更新を実行。`--no-install` で延期可能 |

生成後は、機能を実装してテストを仕上げ、提供する実行時エントリをアプリに登録します。ジェネレーターは検証可能な配線構造を作るだけで、業務ページ、API エンドポイント、権限ルールの自動実装や、パッケージ公開、データベースマイグレーション実行は行いません。

### 機能を明示的に選択する

基本的な使い方：

```bash
pnpm create @nocobase/plugin@beta <name> --with <capability>
```

`--with` は**生成するコード機能**を選択します。既存プラグインのインストールや完成済み機能の有効化ではありません。少なくとも 1 つの機能を指定するか、パッケージの土台のみなら `--empty` を指定します。複数機能を組み合わせるときは `--with` を繰り返します（重複は自動統合されます）。カンマ区切りでは指定しません。`--with` と `--empty` の両方を省略するとエラーになります。

| 分類 | `--with` の値 | 生成される内容 | 自分で実装すること |
| --- | --- | --- | --- |
| Client | `client.routes` | `client/routes.ts` のルート宣言ひな形とテスト | ページコンポーネント、パス、ナビゲーション、アクセス条件 |
| Client | `client.components` | サンプル `client/components/plugin-component.tsx`、公開エクスポート、テスト | 再利用コンポーネントの UI、Props、操作 |
| Client | `client.service-providers` | `client/providers/` 配下の ServiceProvider ひな形とテスト | ブラウザー側のサービス登録とライフサイクル処理 |
| Client | `client.react-providers` | `client/contexts.ts`、Provider コンポーネント、`client/react-providers/` 宣言、テスト | React Context のデータ、状態、コンポーネントツリー構成 |
| Client | `client.locales` | `client/locales/` 配下の言語ファイルと集約エントリ | 実際の翻訳とコンポーネントでの利用 |
| Server | `server.service-providers` | `server/services/`、`server/providers/`、`server/tokens.ts`、テスト | サービス契約、業務ロジック、サービス登録 |
| Server | `server.routes` | `server/routes/index.ts` のルート宣言ひな形とテスト | API や Root Route のメソッド、パス、検証、認証、認可、レスポンス |
| Server | `server.jobs` | `server/jobs/` 配下のサンプル `JobExecutor` ジョブ、実行器を所有する Provider、テスト | ジョブの処理、投入箇所、再試行と冪等性要件 |
| Server | `server.locales` | `server/locales/` 配下の言語ファイルと集約エントリ | サーバー側で使う実際の翻訳 |
| Database | `database` | `database/migrations/` と `database/seeds/` の `.ts.example` 下書き、Server リソース宣言、テスト、ビルド時マニフェスト生成 | スキーマ、マイグレーション、シード。下書きを完成させて `.ts` に改名して有効化 |
| CLI | `cli` | `cli/index.ts`、サンプル `info` コマンド、`./cli` エクスポート、テスト | 実際のコマンド、オプション、出力、エラー処理 |
| Skills | `skills` | パッケージ配布に含まれる `skills/<plugin-skill-name>/SKILL.md` 下書き | プラグインを使うアプリのエージェント向け統合ガイダンス |

機能を選ぶ際は次の境界を押さえておきます。

- Client の `ServiceProvider` はアプリサービスとライフサイクルを管理し、React Provider はコンポーネントツリーに Context を供給します。必要に応じて個別に選びます。Client 機能を含む場合は shadcn 設定とスタイル入口として `components.json` と `client/styles.css` も生成されます。
- `server.routes` は CRUD エンドポイントを生成せず、`server.service-providers` も必須ではありません。独立した業務サービスが必要なときに組み合わせます。`server.jobs` には実行器を管理する Provider が含まれており、ジョブバックエンドはアプリ側で設定します。
- ロケール機能は明示指定です。ルートや Provider を選んでも言語リソースは自動生成されません。
- `skills` はプラグインを利用するアプリのエージェント向けです。プラグインルートの `AGENTS.md` はプラグインソースを保守する開発者とエージェント向けの基本ファイルであり、`skills` を選ばなくても生成されます。

### 実行時エントリの導出ルール

実行時エントリは選択した機能から自動導出されます。`--with client` や `--with server` といった指定はありません。

| 選択した機能 | 生成される実行時エントリ |
| --- | --- |
| `client.routes`、`client.service-providers`、`client.react-providers`、`client.locales` のいずれか | `client/index.ts`、`client/plugin.ts`、`./client` エクスポート |
| いずれかの `server.*` 機能、または `database` | `server/index.ts`、`server/plugin.ts`、`./server` エクスポート |
| `cli` | `cli/index.ts`、`./cli` エクスポート |
| `client.components` のみ | コンポーネントの公開エクスポートのみ（Client プラグイン登録エントリなし） |
| `skills` のみ、または `--empty` | 実行時エントリなし |

よく使われる組み合わせ：

```bash
# 再利用可能なコンポーネントのみ
pnpm create @nocobase/plugin@beta feature-card --with client.components

# ページ、サービス、API、独自テーブルを持つ業務モジュール
pnpm create @nocobase/plugin@beta orders \
  --with client.routes \
  --with server.service-providers \
  --with server.routes \
  --with database

# CLI コマンドとエージェント向け統合ガイダンス
pnpm create @nocobase/plugin@beta audit-tools --with cli --with skills

# パッケージの土台のみ
pnpm create @nocobase/plugin@beta shared-tools --empty
```

`--empty` は `--with` と併用できません。`--with all` はそのバージョンが対応する全機能を選択して全体像を確認できますが、実開発では必要な機能だけを明示してください。

### プレビュー、生成、ひな形の検証

まず生成計画をプレビューします。

```bash
pnpm create @nocobase/plugin@beta demo-tools --with cli --dry-run --json
```

ドライランではプラグインのファイルは生成されず、アプリのファイル編集や依存インストールも行われません（`pnpm create` 自体がジェネレーターをダウンロードしてキャッシュする場合はあります）。JSON 出力は標準の `nocobase` エンベロープ（`schemaVersion: 1`、`ok`、`command`、`status`、`result`、`warnings`）に従い、ドライラン成功時は `ok: true`、`status: "success-noop"` が返ります。書き込み前に次を確認します。

| フィールド | 期待される内容 |
| --- | --- |
| `result.project` | `kind` が `application`、`root` がアプリのルートディレクトリ |
| `result.plugin` | パッケージ名（`@nocobase/app-plugin-demo-tools`）と出力先（`packages/app-plugin-demo-tools/`） |
| `result.requestedCapabilities`、`result.capabilities` | 指定した機能と正規化後の選択結果 |
| `result.derivedStructure` | Client や Server のプラグインエントリが生成されるか（この例では両方 `false`） |
| `result.files` | 生成予定のパスと理由（`cli/index.ts`、`cli/info.ts`、テストを含む） |
| `result.projectEdits` | 変更予定のルートファイル（`package.json`、必要なら `pnpm-workspace.yaml`）とその内容 |
| `result.dependencies` | アプリにインストール済みのパッケージから解決したプラグイン依存関係 |
| `result.nextSteps` | 推奨されるインストール、検証、登録の手順 |

ジェネレーターは `package.json` の `nocobase.templateKind: "app"` でアプリを識別し、書き込み前にパス、名前、依存バージョンの整合性を検査します。失敗時は 0 以外の終了コードで `error.code` と `error.suggestions` を返すため、スクリプトではメッセージ文言ではなく `error.code` で分岐してください。

`--dry-run` を外して生成を実行します。

```bash
pnpm create @nocobase/plugin@beta demo-tools --with cli
```

ジェネレーターは `packages/app-plugin-demo-tools/`（既定で `private: true`）を作成し、既存設定を保ったまま `pnpm-workspace.yaml` にプラグインディレクトリを含め、アプリの `dependencies` に `"@nocobase/app-plugin-demo-tools": "workspace:*"` を追加し、インストール済みアプリから外部依存バージョンを解決してロックファイルを更新します。このアプリ内にローカル実体がないパッケージに、ソースリポジトリ用の `catalog:` や `workspace:` 範囲をコピーしないでください。

生成されたひな形を検証します。

```bash
pnpm --filter @nocobase/app-plugin-demo-tools check
```

依存関係のインストールでパッケージが解決可能になり、実行時登録でアプリが読み込む機能が決まります。準備ができたらアプリのルートから実行時エントリをプレビューして登録します。

```bash
pnpm nocobase plugin register @nocobase/app-plugin-demo-tools --no-install --dry-run --json
pnpm nocobase plugin register @nocobase/app-plugin-demo-tools --no-install --json
```

### 命名、よく使うオプション、トラブルシューティング

短い名前 `demo-tools` は既定で `@nocobase/app-plugin-demo-tools` になります。組織スコープを保つには完全なパッケージ名を指定します。

```bash
pnpm create @nocobase/plugin@beta @my-company/app-plugin-audit-tools --with cli
```

ディレクトリは `packages/app-plugin-audit-tools/` のままで、登録時は完全なパッケージ名を使います。名前の機能部分は小文字で始め、小文字、数字、単独のハイフンのみ使用できます。既存ディレクトリや重複パッケージ名は拒否されます。

| オプション | 役割 |
| --- | --- |
| `--dir <directory>` | 対象アプリを明示指定する（例：`--dir ./my-app`） |
| `--dry-run --json` | 書き込まずに生成ファイル、アプリ編集、依存バージョンをプレビューする |
| `--json` | stdout に単一の構造化 JSON を出力し、インストールログは stderr へ送る |
| `--no-install` | ファイルを生成するがインストールは保留する（登録前にアプリルートで `pnpm install` を実行） |
| `--display-name <name>`、`--description <text>` | 表示名と説明を設定する（空白を含む場合は引用符で囲む） |
| `--help`、`-h` | そのバージョンが対応する機能とオプションを表示する |
| `--version` | ジェネレーターのバージョンを表示する |

| 症状 | 対処方法 |
| --- | --- |
| アプリが見つからない | create-app で生成したアプリルートから実行するか `--dir` を指定し、依存インストール済みかつアプリ workspace 対応のジェネレーターであることを確認する |
| エラーが `packages/plugins` を探している | ソースリポジトリ専用の古いジェネレーターが解決された可能性が高い。`pnpm create @nocobase/plugin@beta --version` で確認し、キャッシュやリリース経過期間設定を見直して対応バージョンで再実行する。アプリに `packages/plugins` を作成して回避しない |
| 依存関係が不足または非互換 | アプリルートで `pnpm install` を完了させ、報告されたバージョン問題を解消してから再プレビューする |
| ディレクトリ、パッケージ名、アプリ依存がすでに存在する | 既存実装を確認するか衝突しない名前を選び、既存プラグインを保持する |
| workspace ルールが出力先を除外している | `pnpm-workspace.yaml` の除外設定を見直して調整し、再プレビューする |
| ファイルは生成されたがインストールに失敗した | 生成結果は残し、インストールエラーを解消してアプリルートで `pnpm install` を再実行する（再生成しない） |
| 既存プラグインに機能を追加したい | ジェネレーターは新規パッケージ専用。以下の構成に従って実装、宣言、エクスポート、依存関係、テストを追加し、登録を更新する |
| ルートやデータベース機能を選んだが動く機能がない | 宣言ひな形や `.ts.example` 下書きのみが生成される。ページ、エンドポイント、マイグレーションを実装して検証する |
| パッケージはあるのに CLI コマンドが見つからない | `./cli` エクスポートと `cli/plugins.ts` 登録を確認し、アプリルートから呼び出す。不整合が疑われる場合は `pnpm nocobase plugin inspect <name> --json` で診断する |

## アプリ内でのプラグインの配置

お知らせを読み取るページと API を提供するお知らせプラグイン（実装手順は [最初のプラグインを書く](write-your-first-plugin.md) を参照）を例にすると、実装と登録後の主なファイル配置は次のようになります。

```text
my-app/
├── client/plugins.ts                          # アプリが Client エントリを登録
├── server/plugins.ts                          # アプリが Server エントリを登録
├── packages/
│   └── app-plugin-announcements/
│       ├── client/
│       │   ├── components/                    # ページコンテナとヘッダーのコンポーネント
│       │   ├── pages/announcements.tsx        # ページ：API を呼び出し一覧を表示
│       │   ├── locales/                       # メニューとページの翻訳
│       │   ├── routes.ts                      # ページルートとナビゲーション
│       │   ├── plugin.ts                      # Client 提供内容を統合
│       │   └── index.ts                       # 公開 Client エントリ
│       ├── server/
│       │   ├── routes/index.ts                # お知らせ API
│       │   ├── routes/schemas.ts              # API レスポンススキーマ
│       │   ├── plugin.ts                      # Server 提供内容を統合
│       │   └── index.ts                       # 公開 Server エントリ
│       ├── shared/announcement.ts             # 共有データ型
│       ├── tests/                             # API、ページ、ルートのテスト
│       ├── package.json                       # 依存関係、エクスポート、スクリプト
│       └── AGENTS.md                          # プラグイン開発ガイダンス
├── package.json                               # workspace:* でプラグインを参照
└── pnpm-workspace.yaml                        # プラグインディレクトリを含む
```

プラグインの `package.json` が `./client` と `./server` をエクスポートし、アプリが `client/plugins.ts` と `server/plugins.ts` で登録します。固定サンプルデータを返す例のため、`database/` や `cli/` は不要です。

## 完全なディレクトリ構成

次の `demo-full` はアプリ内ローカルプラグインの全機能を統合した構成例です。実際には選択した機能に対応するディレクトリのみが生成され、`client/pages/` は開発時に必要に応じて追加し、`dist/` はビルドで生成されます。

```text
packages/app-plugin-demo-full/
├── client/                                     # Client（任意）
│   ├── components/                             # プラグイン所有コンポーネント
│   │   ├── plugin-component.tsx
│   │   └── provider.tsx
│   ├── contexts.ts                             # React Context 定義
│   ├── index.ts                                # 公開 Client エントリ
│   ├── locales/                                # 遅延読み込みの Client 翻訳
│   │   ├── en-US.ts
│   │   ├── index.ts
│   │   ├── zh-CN.ts
│   │   └── …
│   ├── pages/                                  # 必要に応じて追加：遅延読み込みページ
│   ├── plugin.ts                               # 静的 Client 宣言
│   ├── providers/                              # Client サービスとライフサイクル
│   │   ├── demo-full.ts
│   │   └── index.ts
│   ├── react-providers/                        # React Provider 登録宣言
│   │   └── index.ts
│   ├── routes.ts                               # アプリルート宣言
│   └── styles.css                              # Client スタイル入口
├── server/                                     # Server（任意）
│   ├── index.ts                                # 公開 Server エントリと意図的な名前付きエクスポート
│   ├── jobs/                                   # JobExecutor ジョブと所有 Provider
│   │   ├── demo-full.ts
│   │   └── provider.ts
│   ├── locales/                                # 遅延読み込みの Server 翻訳
│   │   ├── en-US.ts
│   │   ├── index.ts
│   │   ├── zh-CN.ts
│   │   └── …
│   ├── plugin.ts                               # 静的 Server 構成と絶対パス baseDir
│   ├── providers/                              # サービス登録とライフサイクル
│   │   ├── demo-full.ts
│   │   └── index.ts
│   ├── routes/                                 # 直接 HTTP ルート提供
│   │   └── index.ts
│   ├── services/                               # ドメイン実装
│   │   └── demo-full.ts
│   └── tokens.ts                               # 公開サービス契約と元の Token
├── database/                                   # プラグインデータ（任意）
│   ├── README.md
│   ├── migrations/                             # マイグレーション下書き（.ts に改名して有効化）
│   │   └── 202610260001_demo_full_create_records.ts.example
│   └── seeds/                                  # シード下書き（.ts に改名して有効化）
│       └── 202610260002_demo_full_create_welcome_record.ts.example
├── cli/                                        # CLI（任意）
│   ├── index.ts                                # CLI 宣言
│   └── info.ts                                 # サンプルコマンド実装
├── skills/                                     # アプリエージェント向け統合ガイダンス（任意）
│   └── nocobase-app-plugin-demo-full/
│       └── SKILL.md
├── tests/                                      # 機能別の動作テストと結合テスト
│   ├── cli/
│   │   └── info.test.ts
│   ├── client/
│   │   ├── component.test.tsx
│   │   ├── react-provider.test.tsx
│   │   ├── routes.test.ts
│   │   └── service-provider.test.ts
│   ├── database/
│   │   └── migrations.test.ts
│   └── server/
│       ├── jobs.test.ts
│       ├── plugin.test.ts
│       ├── routes.test.ts
│       └── service-provider.test.ts
├── dist/                                       # ビルド出力：コンパイル済み成果物
├── components.json                             # Client コード用 shadcn 設定
├── package.json                                # メタデータ、依存関係、エクスポート、スクリプト
├── package.ts                                  # 土台マーカー（空プラグインでもビルド可能に保つ）
├── tsconfig.json                               # 型チェックとコンパイル設定
├── eslint.config.js                            # リント設定
├── vitest.config.ts                            # テスト設定
├── .gitignore                                  # Git 無視ルール
├── .prettierignore                             # フォーマット無視ルール
├── AGENTS.md                                   # プラグインソース開発ガイダンス
├── CLAUDE.md                                   # AGENTS.md を参照するエージェント入口
├── README.md                                   # プラグインドキュメント
└── CHANGELOG.md                                # リリース履歴
```

`client/pages/` を作っただけではルートは登録されず、`client/routes.ts` 経由で接続します。同様に `server/jobs/` のファイルも自動検出されないため、所有する ServiceProvider から実行器を登録します。

## エントリがアプリに接続される流れ

実装モジュール、プラグイン宣言、公開エクスポート、アプリの構成ルートは役割が分かれています。宣言とエクスポート契約の詳細は [マニフェストと公開エントリ](manifest-and-exports.md) を参照してください。

| 場所 | 役割 |
| --- | --- |
| プラグインのコンポーネント、ルート、サービス、コマンド | 機能を実装する |
| プラグインの `client/plugin.ts`、`server/plugin.ts` | 各ランタイムの静的提供内容をまとめる |
| プラグインの `client/index.ts`、`server/index.ts` | プラグイン定義と意図的な名前付きエクスポートを公開する |
| プラグインの `cli/index.ts` | 別の `cli/plugin.ts` を置かず CLI プラグインを直接宣言して公開する |
| プラグインの `package.json` | `exports` と `publishConfig.exports` で実行時エントリと公開サブパスを宣言する |
| アプリの `client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts` | アプリが読み込むプラグインエントリを明示登録する |

各ランタイムの接続経路は次のとおりです。

```text
Client：pages/announcements.tsx → client/routes.ts → client/plugin.ts
        → client/index.ts → package.json ./client → アプリの client/plugins.ts

Server：server/routes/index.ts → server/plugin.ts
        → server/index.ts → package.json ./server → アプリの server/plugins.ts

CLI：   cli/info.ts → cli/index.ts → package.json ./cli → アプリの cli/plugins.ts
```

プラグインの `client/plugin.ts` とアプリの `client/plugins.ts` は別パッケージに属します。前者はプラグインが提供できる内容を定義し、後者はアプリが読み込むプラグインを選択します。ページやエンドポイントを追加しても、対応する実行時エントリがアプリに登録済みであればプラグインを再登録する必要はありません。

## 主要ファイルと所有境界

### パッケージマニフェストと依存関係

各プラグインはアプリルートとは別に自身の `package.json` を管理します。

| フィールド | プラグインでの役割 |
| --- | --- |
| `name`、`version` | プラグインパッケージ名とバージョンを識別する |
| `private` | ローカルプラグインでは既定で `true`。npm 公開なしでアプリ内利用できる |
| `exports` | 利用側がインポートできるパス。workspace 開発時はソースエントリを指す |
| `publishConfig.exports` | コンパイル済み成果物へのエクスポート対応付け。アプリビルドでローカルパッケージを収集する際にも参照される |
| `files` | 配布対象ファイル（`dist/`、Skills を含む場合は `skills/` など） |
| `scripts` | プラグイン単位の `check`、`typecheck`、`test`、`format`、`build` コマンド |

依存関係はそれをインポートするパッケージ自身で宣言し、ひな形の分類を維持します。通常の Server、データベース、CLI の実行時依存は `dependencies` に、共有ホストランタイム、Token、React Context、Client の値インポートは `peerDependencies` に、テストとビルドのツールは `devDependencies` に置きます。

### データベースリソース

`database/migrations/` は履歴のあるスキーマ変更を、`database/seeds/` は初期レコードを保持します。生成される `.ts.example` は無効な下書きです。内容を仕上げて `.ts` に改名し、ファイル名とエクスポートするタスク名を一致させてください。

`server/plugin.ts` は絶対パス `baseDir` からの相対パスでこれらのディレクトリを宣言します。

| 読み込まれるコード | `baseDir` の指す先 | データベースリソースの位置 |
| --- | --- | --- |
| ソース `server/plugin.ts` | プラグインルート | `database/migrations/`、`database/seeds/` |
| コンパイル済み `dist/server/plugin.js` | プラグインの `dist/` | `dist/database/migrations/`、`dist/database/seeds/` |

生成された `baseDir` の計算と、コンパイル済みマイグレーションやシードの横に `.manifest.json` を出力するビルドスクリプトを保持してください。ビルドはリソースを準備するだけで、マイグレーションは実行しません。

### UI コンポーネントとソース所有権

`client/components/` はプラグインが保守するコンポーネントを置き、`client/pages/` には `client/routes.ts` から遅延読み込みする業務ページを配置します。Client コードを持つプラグインには shadcn 設定とスタイル入口として `components.json` と `client/styles.css` が含まれます。`#components/*` のようなパッケージ内エイリアスはプラグイン自身の `package.json` で定義し、アプリの非公開エイリアスから独立させます。

アプリもプラグインも shadcn プリミティブを使ってコンポーネントを作成し、モジュール化された画面を組む際はまず [NocoBase UI Library](https://ui.nocobase.com/) を確認します。アプリへインストールしたソースはアプリが所有し、プラグインへインストールしたソースはプラグインが所有します。プラグインの公開エクスポート経由で使われるコンポーネントはプラグイン側が保守し続け、shadcn UI Registry で編集可能なソースアセットを配布する場合は `packages/` 配下の独立した Registry パッケージで管理します。詳細は [コンポーネント、スタイル、テーマトークン](../client/components-and-tokens.md) を参照してください。

### AGENTS.md と skills/

| ファイル | 対象 | 目的 |
| --- | --- | --- |
| プラグインルート `AGENTS.md` | プラグインソースを保守する開発者とエージェント | 内部の開発規約と制約を伝える |
| プラグインルート `CLAUDE.md` | プラグイン内で作業する Claude Code | 同じ `AGENTS.md` を参照する |
| プラグイン `skills/*/SKILL.md` | プラグインを利用するアプリのエージェント | 公開機能、前提条件、統合手順、検証方法を説明する |
| アプリ `.agents/skills/` | アプリを開発するエージェント | 自動生成され Git 管理外となる同期コピー |

統合ガイダンスはプラグインの `skills/` で作成し、`pnpm nocobase skills sync` でアプリへ同期します。アプリの `.agents/skills/` コピーを直接編集しないでください。詳細は [プラグイン Skill と開発ガイド](../delivery/plugin-skills.md) を参照してください。

### テストと共有開発設定

`tests/` は機能別にテストを整理します。`@nocobase/create-plugin` が出力する `@nocobase/dev-config` ベースの `tsconfig.json`、`eslint.config.js`、`vitest.config.ts` を維持してください。ブラウザー専用プラグインは Node 要件なしの `client-library`、Server プラグインは `server-library`、フルスタックプラグインはローカルで DOM と JSX 設定を追加します。機能を追加するときは、実装、宣言、公開エクスポート、依存関係、テストをまとめて更新します。

## ソース、プラグインビルド、アプリビルド

プラグインの `dist/` とアプリの `dist/` は異なる階層のビルド成果物です。

| 場所 | 内容 |
| --- | --- |
| `packages/app-plugin-<name>/client/`、`server/` | プラグインの Client と Server のソース |
| `packages/app-plugin-<name>/dist/` | コンパイル済み JavaScript、型宣言、データベースマニフェスト |
| アプリルートの `dist/` | アプリ本体とバンドルされた実行時依存関係を含むアプリビルド出力 |

アプリルートからプラグイン単体をビルドする場合：

```bash
pnpm --filter @nocobase/app-plugin-announcements build
```

開発時は workspace 依存関係とソースエクスポート経由でローカルプラグインを使用します。配布用にアプリ全体をビルドするときはアプリルートで次を実行します。

```bash
pnpm build
```

アプリビルドは依存順にローカルパッケージをビルドし、コンパイル済みエクスポート対応付けを使って必要な workspace パッケージを `dist/vendor/` に収集します。**ローカルプラグインは事前に npm 公開しなくてもアプリと一緒にビルドして出荷できます。**`dist/` を直接編集せず、ソースを修正して再ビルドしたうえで、プラグイン単体とアプリ全体のビルドを検証してください。

## 次のステップ

- [最初のプラグインを書く](write-your-first-plugin.md) に従って、フルスタックのお知らせプラグインの実装、テスト、登録、検証を行います。
- [マニフェストと公開エントリ](manifest-and-exports.md) で、パッケージメタデータ、宣言、公開エクスポート契約、プラグイン間連携を確認します。
- アプリでのインストール、更新、無効化、削除は [プラグイン管理](../../app/capabilities/plugin-management.md) を参照してください。
- 複数アプリ間で独立したバージョン管理のもと配布する場合は [ビルドと公開](../delivery/build-and-publish.md) に進んでください。
