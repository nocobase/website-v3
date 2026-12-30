---
title: プラグイン構成
metaDescription: NocoBase 3 プラグインの App ワークスペース内配置、全 12 種類の --with 能力とディレクトリ対応、3 ランタイムの配線経路、package.json メタデータとエクスポート対、依存分類、ビルド境界を解説します。
---

[最初のプラグインを書く](first-plugin.md)を終えたら、このページで NocoBase 3 プラグインの全体像（ディレクトリ構成、`--with` 能力とランタイムエントリーの対応、パッケージ規約、依存分類、ビルド境界）を整理してください。

## App 内でのプラグイン配置

ローカルプラグインは App ルートの `packages/app-plugin-<name>/` に配置され、pnpm ワークスペースとして App と一体開発されます。依存宣言と実行時登録は App 側が所有します。

```text
my-app/
├── client/plugins.ts                          # プラグインの ./client エントリーを登録
├── server/plugins.ts                          # プラグインの ./server エントリーを登録
├── cli/plugins.ts                             # プラグインの ./cli エントリーを登録（任意）
├── packages/
│   └── app-plugin-announcements/
│       ├── client/                            # 画面・ルート・コンポーネント・翻訳
│       ├── server/                            # ルート・サービス・ジョブ・翻訳
│       ├── shared/                            # 前後共通の型と純粋ユーティリティ
│       ├── tests/                             # 能力別テスト
│       ├── package.json                       # 独立マニフェスト・エクスポート・スクリプト
│       └── AGENTS.md                          # プラグインソース開発ガイド
├── package.json                               # workspace:* でローカルプラグインを参照
└── pnpm-workspace.yaml                        # packages/* をワークスペースに含める
```

App 側の `client/plugins.ts`・`server/plugins.ts`・`cli/plugins.ts` が読み込むプラグインを決め、プラグイン内の `client/plugin.ts`・`server/plugin.ts`・`cli/index.ts` が提供する能力を宣言します。

## ディレクトリ構成と能力マッピング

以下は `@nocobase/create-plugin` が対応する全能力の和集合です。実際には選択した `--with` 能力分のみ生成され、`client/pages/` と `templates/` は開発中に必要に応じて追加、`dist/` はビルド時に出力されます。

```text
packages/app-plugin-demo/
├── client/                                     # クライアント（任意）
│   ├── components/                             # プラグイン所有コンポーネント（shadcn ソース含む）
│   ├── contexts.ts                             # React コンテキスト定義
│   ├── index.ts                                # 公開 ./client エントリー（ファクトリ出力）
│   ├── locales/                                # 12 言語の遅延読み込みクライアント翻訳
│   ├── pages/                                  # 必要時に追加：遅延読み込みページ
│   ├── plugin.ts                               # 静的クライアント宣言（defineClientPlugin）
│   ├── providers/                              # クライアント ServiceProvider とライフサイクル
│   ├── react-providers/                        # React Provider 宣言
│   ├── routes.ts                               # ルート・メニュー宣言
│   └── styles.css                              # shadcn 生成用スタイルエントリー
├── server/                                     # サーバー（任意）
│   ├── config.ts                               # 必要時に追加：副作用のない設定ファクトリ
│   ├── index.ts                                # 公開 ./server エントリーと意図的な名前付きエクスポート
│   ├── jobs/                                   # JobExecutor ジョブと所有 Provider
│   ├── locales/                                # 12 言語の遅延読み込みサーバー翻訳
│   ├── plugin.ts                               # 静的サーバー組み立てと絶対パス baseDir
│   ├── providers/                              # ServiceProvider 登録とライフサイクル
│   ├── routes/                                 # HTTP ルート（defineApiRoutes / defineRootRoutes）
│   ├── services/                               # ドメイン業務実装
│   └── tokens.ts                               # 公開サービス契約と元の ServiceToken
├── database/                                   # DB リソース（任意）
│   ├── migrations/                             # 下書き（.ts.example を .ts に改名して有効化）
│   └── seeds/                                  # 下書き（.ts.example を .ts に改名して有効化）
├── cli/                                        # CLI（任意）
│   ├── index.ts                                # 公開 ./cli プラグイン宣言
│   └── info.ts                                 # コマンド実装
├── templates/                                  # 必要時に追加：nocobase.appConfig 自動配線テンプレート
├── skills/                                     # App Agent 向け統合ガイド（任意）
│   └── nocobase-app-plugin-demo/SKILL.md
├── tests/                                      # client / server / database / cli 別テスト
├── dist/                                       # ビルド成果物（JS・.d.ts・DB .manifest.json）
├── components.json                             # クライアント用 shadcn（base-nova）設定
├── package.json                                # マニフェスト・nocobase メタ・エクスポート・スクリプト
├── package.ts                                  # 空パッケージでもビルド可能にするマーカー
├── tsconfig.json                               # TypeScript ビルド／型検査設定
├── oxlint.config.ts                            # @nocobase/dev-config/oxlint ベースの Lint 設定
├── vitest.config.ts                            # テスト設定
├── AGENTS.md / CLAUDE.md                       # プラグインソース保守ガイド
└── README.md / CHANGELOG.md                    # 説明書と変更履歴
```

各 `--with` 能力で生成されるファイルと自動導出されるランタイムエントリーは次のとおりです（`--empty` はランタイムエントリーなしの基盤のみ生成、`--with all` は全 12 能力を選択）。

| 区分 | `--with` 値 | 生成ディレクトリ / ファイル | 自動導出されるランタイムエントリー |
| --- | --- | --- | --- |
| クライアント | `client.routes` | `client/routes.ts` とテスト | `./client`（`client/index.ts`・`client/plugin.ts`） |
| クライアント | `client.service-providers` | `client/providers/` とテスト | `./client` |
| クライアント | `client.react-providers` | `client/contexts.ts`・`client/react-providers/`・`client/components/provider.tsx` | `./client` |
| クライアント | `client.locales` | `client/locales/`（12 言語ひな形） | `./client` |
| クライアント | `client.components` | `client/components/plugin-component.tsx` と公開エクスポート | コンポーネント公開のみ（`./client` プラグイン入口なし） |
| サーバー | `server.service-providers` | `server/services/`・`server/providers/`・`server/tokens.ts` | `./server`（`server/index.ts`・`server/plugin.ts`） |
| サーバー | `server.routes` | `server/routes/index.ts` とテスト | `./server` |
| サーバー | `server.jobs` | `server/jobs/`（`JobExecutor` と所有 Provider） | `./server` |
| サーバー | `server.locales` | `server/locales/`（12 言語ひな形） | `./server` |
| DB | `database` | `database/migrations/`・`database/seeds/`（`.ts.example`）とマニフェスト生成 | `./server` |
| CLI | `cli` | `cli/index.ts`・`cli/info.ts` とテスト | `./cli`（`cli/index.ts`） |
| Skills | `skills` | `skills/<plugin-skill-name>/SKILL.md` 下書き | ランタイムエントリーなし |

見落としやすい 2 つの規約：
- `client/pages/` を作ってもルートは自動登録されず `client/routes.ts` での宣言が必要です。`server/jobs/` も自動検出されないため所有 `ServiceProvider` から登録します。
- 翻訳ディレクトリは `client.locales` / `server.locales` を明示指定したときのみ生成されます。

## 3 ランタイム宣言とエントリー配線経路

各ランタイムの配線経路は独立しています。

```text
クライアント：client/pages/*.tsx → client/routes.ts → client/plugin.ts
            → client/index.ts → package.json (./client) → App client/plugins.ts

サーバー：   server/routes/index.ts → server/plugin.ts
            → server/index.ts → package.json (./server) → App server/plugins.ts

CLI：       cli/info.ts → cli/index.ts → package.json (./cli) → App cli/plugins.ts
```

- **クライアント入口（`defineClientPlugin()`）**：型付きオプションを受け取るファクトリをエクスポートし、`serviceProviders`・`reactProviders`・`routes`・`locales`・任意の `routeComponentOverrides` を宣言します（クライアント専用の `config` 項目はありません）。
- **サーバー入口（`defineServerPlugin()`）**：プラグイン定義を直接エクスポートし、DB リソース有無にかかわらず絶対パス `baseDir: path.resolve(import.meta.dirname, '..')` を宣言します。
- **静的宣言・トップレベル副作用禁止**：宣言モジュールのインポート時に接続開始・リスナー登録・タイマー起動・DOM 参照を行わないでください。ページ・翻訳・大型 SDK は末端で遅延読み込みします。既に App 登録済みのプラグイン内で画面やルートを追加しても再登録は不要です。

## パッケージマニフェスト・依存分類・リソース所有権

### `package.json` メタデータとエクスポート対

各プラグインは独立した `package.json` を持ちます（NocoBase 3 系列の `3.0.0-beta.0` から開始、`>= 3.0.0` を維持、App ローカルは既定 `private: true`）。

- **`exports` と `publishConfig.exports` を必ず対で維持**：開発時は `exports` が `./client/index.ts`・`./server/index.ts` 等のソースを指し、`publishConfig.exports` が `./dist/.../*.js`・`.d.ts` を指します。App ビルドはローカルプラグインでも `publishConfig.exports` を参照するため、両方の一致が必須です。
- **`nocobase` メタデータ**：
  - `title`・`description`（単一文字列または 12 言語マップ）・任意の `docs`：**システム設定 › システム › プラグイン** 画面の表示名と説明に使われます（開発者向け `package.json#description` は表示されません）。
  - `appConfig`：独自設定セクションの自動配線テンプレートを宣言します（[設定拡張](../extensions/configuration.md)）。
  - `ejectable`：`nocobase plugin eject` でホスト側へ取り込み可能な画面・API を宣言します（[ソースコードカスタマイズ](../delivery/source-customization.md)）。
  - `deprecatedEntries`：既存登録を壊さずに一部エントリー（例：`["cli"]`）を段階廃止します。
- **`scripts.check`**：`packages/**` 配下の各パッケージは App ルートの `pnpm check:packages` から呼ばれる非空の `check` スクリプトを定義する必要があります。

### 依存分類ルール

| インポート用途 | 宣言先 |
| --- | --- |
| ホストランタイム・共有 ServiceToken・React コンテキスト・シングルトン・すべてのクライアント値インポート（動的含む） | `peerDependencies` |
| 通常のサーバー／DB／CLI 実行時依存（共有ホスト peer を除く） | `dependencies` |
| テスト・ビルド・Lint ツール、およびコンパイル時に消去される型専用依存 | `devDependencies` |

App ローカルプラグインではワークスペース内パッケージに `workspace:*`、外部パッケージには App から解決された具体バージョンを使い、NocoBase ソースリポジトリ固有の `catalog:` はコピーしないでください。プラグイン画面は `peerDependencies` の `app-plugin-*` から前提プラグインも案内します。

### DB `baseDir`・UI コンポーネント・Skills の所有境界

- **DB リソースと `baseDir`**：`database/migrations/` と `database/seeds/` の `.ts.example` は無効下書きであり、実装後に `.ts` へ改名してファイル名とエクスポート名を一致させます。ソース実行時はプラグインルート、ビルド後 `dist/server/plugin.js` では `dist/` を `baseDir` として参照し、ビルド時に `.manifest.json` チェックサムを生成します。公開アーカイブには `dist/` を上書きし得る生の `database/` ソースを含めないでください。
- **UI コンポーネントと `#imports`**：クライアント機能を持つプラグインは `components.json`（`base-nova` スタイルと `@nocobase` レジストリ）と `client/styles.css` を備えます。プラグインへ追加した shadcn / UI Library ソースはプラグイン所有となり、`package.json#imports` と `publishConfig.imports`（`#components/*`・`#hooks/*`・`#lib/*`・`#extensions/*`）で解決します。生成プリミティブは `cn` パッケージを使い、`clsx` や `tailwind-merge` は追加しません。
- **`AGENTS.md` と `skills/`**：ルートの `AGENTS.md`（および参照する `CLAUDE.md`）はプラグイン開発者向け、`skills/*/SKILL.md` は利用側 App の Agent 向けで、`pnpm nocobase skills sync` により App の `.agents/skills/` へ同期されます（同期先は直接編集禁止）。
- **共有開発設定**：`@nocobase/dev-config` ベースの `oxlint.config.ts`・`tsconfig.json`・`vitest.config.ts` をそのまま維持してください。

## プラグインビルドと App ビルド

プラグインの `dist/` と App の `dist/` は異なるレイヤーの成果物です。

| ディレクトリ | 内容 |
| --- | --- |
| `packages/app-plugin-<name>/dist/` | 単体プラグインのコンパイル済み JS・`.d.ts`・DB マニフェスト |
| App ルートの `dist/` | デプロイ可能なアプリ全体。ローカルプラグインはコンパイルされ `dist/vendor/` へ収集 |

プラグイン単体ビルドは `pnpm --filter <パッケージ名> build`、アプリ全体ビルドは `pnpm build` を実行します。**ローカルプラグインは npm 公開なしでそのまま App と一緒にビルド・デプロイできます。** `dist/` の直接編集は避けてください。

## 次のステップ

- プラグインのサーバー、クライアント、データベース拡張を実装する：[サーバー拡張](../extensions/server.md)、[クライアント拡張](../extensions/client.md)、[データベース拡張](../extensions/database.md)
- ゼロテンプレート設定、12 言語対応、CLI コマンド拡張を追加する：[設定拡張](../extensions/configuration.md)、[多言語拡張](../extensions/i18n.md)、[CLI 拡張](../extensions/cli.md)
- ソースコードカスタマイズ対応、プラグイン Skills 作成、テスト、公開を進める：[ソースコードカスタマイズ](../delivery/source-customization.md)、[プラグイン Skills](../delivery/plugin-skills.md)、[テスト](../delivery/testing.md)、[ビルドと公開](../delivery/build-and-publish.md)
- プラグイン作成や管理コマンドの全オプション一覧：[CLI リファレンス](../../reference/cli.md)
