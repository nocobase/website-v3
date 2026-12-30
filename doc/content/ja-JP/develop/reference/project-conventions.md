---
title: プロジェクト規約
metaDescription: "NocoBase 3 のアプリ、プラグイン、ポータルのディレクトリ構造、client/overrides と server/overrides、メニュー設定、ai/ と shared/、.agents のルールと Skills、#components/* サブパスインポート、.js ESM 拡張子、dependencies と devDependencies の使い分けをまとめています。"
---

入門ガイドは [プロジェクト構成](../app/start/project-structure.md) を参照してください。このページでは、既定テンプレートの NocoBase 3 アプリ、ローカルプラグイン、エンタープライズ版の業務ポータルにおける各パスの役割、インポート規約、依存関係の分類、保守責任を一覧できます。

## アプリのディレクトリ構造

```tree
my-app/
├── .agents/
│   ├── rules/                    # プロジェクト所有のエージェントルール（shell, components, workspace, build 等）
│   └── skills/                   # 依存パッケージから同期された Skills（自動生成、.claude/skills/ へミラー）
├── ai/
│   └── skills/                   # アプリ独自のブランド CLI（nocobase.cli）に同梱する自前 Skills
├── cli/
│   ├── commands/                 # `app` トピック配下のアプリ固有コマンド（任意）
│   └── plugins.ts                # CLI プラグイン登録
├── client/
│   ├── config/                   # クライアント設定とメニュー定義（app-menu.ts, settings-menu.ts, shell.ts 等）
│   ├── pages/                    # 業務ページ（子ルートや専用ファイルがある場合はディレクトリ + index.tsx）
│   ├── layouts/                  # アプリシェルとページレイアウト
│   ├── routing/                  # テンプレートのルーティング骨格
│   ├── components/               # アプリ全体で共有するコンポーネント（ui/ は shadcn/ui プリミティブ）
│   ├── hooks/                    # 機能横断の共有 Hooks
│   ├── lib/                      # クライアント補助（ブランド、エディション等）
│   ├── extensions/               # クライアント拡張ヘルパー
│   ├── locales/                  # 多言語テキスト（system/ はテンプレート標準コピー）
│   ├── theme/                    # テーマプリセットとスタイル
│   ├── overrides/                # `plugin eject` で取り込んだプラグインページ（index.ts は自動生成）
│   ├── routes.ts                 # ページルート、authz、ナビゲーション宣言
│   ├── react-providers.ts        # 階層化された React Provider（root, application, extension）
│   ├── service-provider.ts       # クライアント起動時 ServiceProvider
│   ├── plugins.ts                # クライアントプラグイン登録
│   ├── runtime.ts                # クライアントランタイムの組み立て
│   └── app.ts                    # クライアントアプリのエントリーポイント
├── database/
│   └── main/
│       ├── migrations/           # 実行可能なスキーマとメタデータのマイグレーション
│       ├── seeds/                # 初期データとサンプルシード
│       ├── metadata/             # 外部接続向けに手動管理するメタデータ（任意）
│       └── collections/          # 解決済み Collection キャッシュ（自動生成、Git 管理外）
├── server/
│   ├── routes/                   # HTTP API ルートと `index.ts` 集約登録
│   ├── services/                 # 業務ドメインサービス（任意）
│   ├── providers/                # サーバー ServiceProvider、ライフサイクル、ジョブやコンシューマー登録
│   ├── config/                   # 設定セクション既定値、環境変数マッピング、検証、`index.ts`
│   ├── overrides/                # `plugin eject` で取り込んだプラグインやフレームワーク API ルート（index.ts は自動生成）
│   ├── plugins.ts                # サーバープラグイン登録
│   ├── config.ts                 # 設定ファイルローダー
│   ├── runtime.ts                # サーバーランタイム組み立てと `AppPaths`
│   ├── app.ts                    # `createAppFromRuntime()` の組み立て
│   ├── standalone.ts             # 単体 Node HTTP リスナー入口
│   └── embedded.ts               # ホスト組み込みマウント入口
├── shared/                       # クライアントとサーバーで共有する同型コード（`access.ts` 等、任意）
├── packages/                     # ローカルプラグイン、業務ポータル、内部ワークスペースパッケージ（任意）
├── scripts/                      # ビルド、内部パッケージ検査（`check-packages.mjs`）、UI リント補助
├── public/                       # 直接配信する静的アセット
├── tests/                        # 単体、結合、Playwright テスト（ソースの隣には置かない）
├── storage/                      # 実行時データベース、アップロード、エクスポート（自動生成、永続データ）
├── dist/                         # 本番ビルド出力（自動生成）
├── node_modules/                 # インストール済み依存関係（自動生成）
├── AGENTS.md                     # 常時読み込まれるプロジェクト案内インデックス（簡潔に 32 KB 以下）
├── CLAUDE.md                     # Claude Code 向け入口
├── config.example.yml            # Git 管理可能な設定例
├── config.yml                    # ローカルおよびデプロイ設定（Git 管理外）
├── components.json               # shadcn/ui 設定
├── package.json                  # スクリプト、依存関係、`imports` マップ、`nocobase.cli`
├── pnpm-lock.yaml                # ワークスペース共通ロックファイル
└── pnpm-workspace.yaml           # ワークスペースパターン（`packages/*`）
```

任意ディレクトリ（`shared/`、`server/services/`、`cli/commands/`、`packages/`、外部接続の `database/<connection>/metadata/`）は必要なときだけ作成します。テストファイルはソースの隣に置かず、すべて `tests/` にまとめます。

## 実装場所と登録入口

| 対象 | 実装場所 | 組み込み入口 |
| --- | --- | --- |
| 業務ページ | `client/pages/` | `client/routes.ts` |
| サイドバーと設定メニュー | `client/config/app-menu.ts`, `client/config/settings-menu.ts`, `client/config/header-menu.ts` | クライアントシェルから読み込み（シェル設定は `client/config/shell.ts`） |
| 共有コンポーネントと Hooks | `client/components/`, `client/hooks/` | `#components/*` および `#hooks/*` でインポート |
| shadcn/ui プリミティブ | `client/components/ui/` | shadcn CLI で追加。手書きや直接編集は行わない |
| eject したプラグインページ | `client/overrides/` | `client/overrides/index.ts`（`pnpm nocobase plugin eject` で自動生成） |
| eject したプラグインやフレームワーク API | `server/overrides/` | `server/overrides/index.ts`（`pnpm nocobase plugin eject` で自動生成） |
| HTTP API ルート | `server/routes/` | `server/routes/index.ts` |
| 共有定数や権限 ID | `shared/`（例: `shared/access.ts`） | `client/` と `server/` の双方からインポート |
| 業務サービスとバックグラウンドジョブ | `server/providers/`, 任意の `server/services/`, `client/service-provider.ts` | 各側の `runtime.ts` / `app.ts` で明示登録 |
| サーバー設定セクション | `server/config/<section>.ts` | `server/config/index.ts`（`defaultAppConfigs`） |
| アプリ固有 CLI コマンド | `cli/commands/` | ファイルパスに基づき `pnpm nocobase app ...` へ自動登録 |
| アプリ CLI 同梱 Skills | `ai/skills/<bin>-cli/SKILL.md` | `package.json -> nocobase.cli.skills` で宣言 |
| プラグイン | インストール済みパッケージまたは `packages/app-plugin-<name>/` | 提供する入口に応じて `client/plugins.ts`, `server/plugins.ts`, `cli/plugins.ts` へ登録 |
| 業務ポータル（エンタープライズ版） | `packages/app-portal-<name>/`（`@nocobase/create-portal` で作成） | `workspace:*` で参照し、`client/plugins.ts` と `server/plugins.ts` で `@nocobase/app-plugin-multi-portal` の後に登録（必要に応じ `cli/plugins.ts` にも登録） |

## ランタイム組み立て、メニュー構成、プラグインの eject

- **クライアントの組み立て:** `client/runtime.ts` がブラウザーアプリを構成します。`client/react-providers.ts` は外側から内側へ `root`、`application`、`extension` の 3 層で React Provider を宣言します（アプリは前 2 層、プラグインは `extension` を使用し、`before`/`after` は同一層内のみ並び替えます）。
- **メニュー設定（`client/config/`）:**
  - `client/config/app-menu.ts` は `appMenu`（`item`、`group`、`divider`、`hide`、`remaining` でメインサイドバーを構成し、業務ページ、任意のプラグインページ、昇格させたシステム設定ページを混在可能）と `sidebarMenus`（独立サイドバーの構成、または `false` でメインサイドバー内へ残す指定）をエクスポートします。`undefined` のままにするとルート宣言に基づく既定ナビゲーションが使われます。
  - `client/config/settings-menu.ts` はシステム設定と個人設定のメニュー構成（`systemSettingsMenu`、`personalSettingsMenu`）を定義します。
- **サーバーの組み立て:** `server/runtime.ts` が設定、プラグイン、プロバイダー、ルートを統合し、`server/app.ts` が `createAppFromRuntime(runtime)` を呼び出し、`startApplicationInScope` が起動と終了を管理します。`server/standalone.ts` は単体サーバー起動、`server/embedded.ts` はホストへの組み込みマウントを担います。`runtime.paths`、設定コンテキストの `paths`、`app.paths` は単一の `AppPaths` オブジェクトを共有します（`paths.storage(...)`、`paths.database(...)`）。キューコンシューマーとバックグラウンドジョブはディレクトリ自動検出ではなく `ServiceProvider` で明示的に登録します。
- **プラグインの上書き（`client/overrides/`、`server/overrides/`）:** `pnpm nocobase plugin eject` で生成および検証します。取り込んだファイル先頭には上流プラグインのバージョンとハッシュが記録され、両ディレクトリの `index.ts` は自動生成されます。詳細は [ソースコードカスタマイズ](../plugins/delivery/source-customization.md) を参照してください。
- **業務コードとテンプレート骨格の境界:** `client/routing/`、`client/layouts/`、`client/theme/`、サーバー入口、ビルドスクリプト、tsconfig もアプリ所有のソースですが、テンプレート更新時に統合対象となります。標準の仕組みで表現できないために変更する場合は、理由をコメントに残し、`.agents/rules/` にアプリ固有ルールとして記録してください。

## インポート規約、`.js` ESM 拡張子、`dependencies` と `devDependencies`

### サブパスインポート（`#components/*`）

既定テンプレートの `package.json` には `imports` マップが定義されており、深い相対パスを避けられます。

```json
{
  "imports": {
    "#components/*": "./client/components/*.js",
    "#components/data-table": "./client/components/data-table/index.js",
    "#hooks/*": "./client/hooks/*.js",
    "#lib/*": "./client/lib/*.js",
    "#extensions/*": "./client/extensions/*.js",
    "#pages/*": "./client/pages/*.js"
  }
}
```

クライアントコードでは `#components/...`、`#hooks/...`、`#lib/...`、`#extensions/...`、`#pages/...` を使用します。ページ固有の補助コンポーネントは該当ページフォルダ（`client/pages/<feature>/`）内に置き、`client/components/` にはアプリ全体で再利用するコンポーネントだけを配置します。

### `.js` ESM 拡張子

プロジェクトは `"type": "module"` を使用します。サーバー、データベース、CLI、共有 TypeScript モジュール内の相対インポートには `.js` 拡張子を明示し（例: `import { orders } from './orders.js'`）、コンパイル後の `dist/` で Node ESM が正しく解決できるようにします（`tsconfig.server.json` でも `tsc-alias` の `resolveFullPaths: true` が有効です）。外部パッケージは必ず `package.json` の公開 `exports` からインポートし、内部の `src/` や `dist/` は参照しないでください。

### `dependencies` と `devDependencies` の使い分け

Vite は `client/` を `dist/client` にバンドルする一方、`dist/server` はバンドルされず本番環境で `dependencies` のみから生成される `dist/package.json` に対して解決を行います。したがって配置先は「どちら側からインポートされるか」で決まります。

| インポート元 | 配置先 |
| --- | --- |
| `server/`、`database/`、`cli/` からの実行時の値インポート（動的 `import()` を含む） | `dependencies` |
| 登録して有効化するランタイムプラグイン（`preinstall-and-enable` または `plugin register` 済み） | `dependencies` |
| `@nocobase/db` およびデータベースドライバー | `dependencies` |
| `client/` 専用パッケージ、ビルドツール、リンター、テストツール | `devDependencies` |
| `import type` のみの参照（場所を問わない） | `devDependencies` |
| プリインストール済みで未登録の任意プラグイン（`preinstall-only`） | `devDependencies` |

- `pnpm build` は `server/`、`database/`、`cli/` の静的な値インポートがすべて `dist/package.json` に含まれているか検証します（``import(`${name}/index.js`)`` のような動的組み立ては静的検証できないため、手動で `dependencies` に追加してください）。
- shadcn CLI が追加するクライアント専用パッケージ（`react-day-picker` など）は `dependencies` から `devDependencies` へ移し、本番サーバーの `node_modules` 肥大化を防ぎます。`@nocobase/i18n` はサーバーでも使うため `^` 範囲を保ったまま `dependencies` に残します。

## データベースリソース

データベース関連ファイルは接続ごとに `database/<connection>/` 配下へ整理します。

- `migrations/`: 追記専用の実行可能なスキーマとメタデータのマイグレーション。適用済みマイグレーションは書き換えず、新規追加します。
- `seeds/`: 必須の初期データと任意のサンプルデータ（`sample: true`）。
- `metadata/`: 外部データベース向けにタイトル、説明、リレーションを手動定義し Git 管理する `<name>.json`（任意）。
- `collections/`: 解決済みモデルの検査キャッシュ（`collection.json`, `metadata.json`, `schema.json`, `_manifest.json`）。Git 管理外で手動編集は不可。`db apply` や `pnpm dev` で自動更新され、`pnpm nocobase collections generate` でも再生成できます。

既定接続向けのプラグインはデータベースリソースをパッケージ内の `database/migrations/` と `database/seeds/` に配置します。`database.connections` で名前付き接続を宣言する場合（エンタープライズ版の業務ポータルで既定の `main: {}` やマルチ接続プラグインなど）は、`database/<connection>/migrations/` と `database/<connection>/seeds/` に配置します。詳細は [データベース拡張](../plugins/extensions/database.md) を参照してください。

## ローカルプラグイン、ポータル、内部ワークスペースパッケージ

アプリはワークスペースルートに置いたまま、`pnpm-workspace.yaml` に `packages: ['packages/*']` を宣言し、ルートの `pnpm-lock.yaml` を 1 つ共有します。

```tree
packages/
├── app-plugin-orders/            # ローカルのランタイムプラグイン
│   ├── client/
│   ├── server/
│   ├── cli/
│   ├── database/
│   ├── skills/
│   ├── tests/
│   ├── AGENTS.md
│   └── package.json
├── app-portal-inventory/         # エンタープライズ版の業務ポータル（`@nocobase/create-portal` で作成、任意）
│   ├── client/
│   ├── server/
│   ├── database/
│   │   └── main/
│   ├── AGENTS.md
│   └── package.json
├── orders-ui/                    # 独立した UI Registry パッケージ（任意）
│   ├── registry/
│   ├── registry.json
│   └── package.json
└── shared-domain/                # 通常の内部共有パッケージ（任意）
    ├── src/
    └── package.json
```

- 通常の内部パッケージは `"private": true` のままでよく、`"workspace:*"` で参照します（サーバーや CLI から使う場合は `dependencies`、クライアント専用なら `devDependencies`）。兄弟パッケージを相対ファイルパスで直接インポートしないでください。
- 開発時の `exports` は `./src/...`（型は `./dist/*.d.ts`）に向け、`publishConfig.exports` を `./dist/*.js` に向けることで、`pnpm build` がコンパイル済みパッケージを `dist/vendor` へ組み込めます。
- `packages/**` 配下のすべての内部パッケージは空でない `check` スクリプトを定義する必要があります（`pnpm check:packages` がアプリ本体の検査前に検証と実行を行い、ルートの Oxlint と Prettier は `packages/` を除外します）。詳細は [プラグイン構成](../plugins/start/plugin-structure.md) と [ポータル構成](../portal/start/portal-structure.md) を参照してください。

## エージェント向け案内の所有権

| パス | 対象と保守責任 |
| --- | --- |
| `AGENTS.md` | 常時読み込まれる簡潔なインデックス（32 KB 以下）。`.agents/rules/` を参照し、アプリ側で保守 |
| `.agents/rules/` | アプリ固有のルール（`workspace.md`, `components.md`, `shell.md`, `build-and-deploy.md`, `notification-templates.md`）。アプリ側で保守 |
| `.agents/skills/`（および `.claude/skills/`） | インストール済み NocoBase パッケージやプラグインから同期された読み取り専用コピー。`pnpm nocobase skills sync` で更新し、直接編集しない |
| `ai/skills/` | アプリ独自のブランド CLI（`nocobase.cli`）に同梱して配布するアプリ所有の Skills |
| プラグインやポータルの `AGENTS.md` と `skills/<name>/SKILL.md` | プラグインやポータルの保守向け案内と利用側向け Skill。各パッケージソース内で保守 |

## 生成ファイルとバージョン管理

- **Git に含めない:** `dist/`、`node_modules/`、`storage/`（永続的な実行時データであり、自動生成でも安易に削除不可）、`database/<connection>/collections/`、`.agents/skills/`、`.claude/skills/`、`config.yml`。
- **Git に含める:** `config.example.yml`（実際の機密値を含まないこと）、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`.agents/rules/`、`AGENTS.md`、`ai/skills/`、`client/overrides/`、`server/overrides/`、外部 DB 用の `database/<connection>/metadata/`。

## 関連ドキュメント

- アプリソース構成、パスエイリアス、日常の開発コマンド：[プロジェクト構成](../app/start/project-structure.md)
- 組み込み設定セクション、環境変数、エラーコード一覧：[設定リファレンス](configuration.md)
- `pnpm nocobase` コマンド一覧と JSON 出力仕様：[CLI リファレンス](cli.md)
- コアパッケージと公式プリインストールプラグイン一覧：[コアパッケージとプラグイン一覧](packages-and-plugins.md)
