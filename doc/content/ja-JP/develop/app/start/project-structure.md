---
title: プロジェクト構成
metaDescription: NocoBase 3 アプリのディレクトリ構成、編集境界、新機能の登録エントリ、およびローカル開発と検証フローを把握します。
---

[アプリの作成と起動](../../../manual/start/create-and-start.md)に沿ってプロジェクトを初期化して起動すると、フロントエンドとバックエンドが一体の TypeScript リポジトリが用意されます。業務コードを書く前に、ディレクトリの役割、登録エントリ、変更後の反映と検証方法を整理しておきましょう。

## ディレクトリ概要

デフォルトテンプレートで初期化した直後のルート構成は次のとおりです（Pro / Enterprise テンプレートも同じ規約に従い、プリインストールされるプラグインやデータベースドライバのみ異なります）。

```text
my-app/
├── client/                # React フロントエンド（ページ、コンポーネント、ルート、テーマ、多言語）
├── server/                # Node.js / Hono サーバー（API ルート、サービス、設定定義）
├── database/main/         # デフォルト接続の migrations/、seeds/、自動生成の collections/
├── cli/                   # CLI プラグイン一覧（独自コマンドは必要に応じて cli/commands/ へ）
├── tests/                 # 自動テスト（database、server、client、playwright など）
├── public/                # そのまま配信される静的アセット
├── ai/                    # アプリ専用 CLI とともに配布する業務 Skills
├── scripts/               # ビルドおよび依存境界チェックスクリプト
├── .agents/               # rules/ はプロジェクト規約、skills/ は依存から同期された公式 Skills
├── AGENTS.md              # Coding Agent 向けプロジェクト規約インデックス
├── config.example.yml     # 共有可能な設定サンプル（Git 管理対象）
├── config.yml             # ローカル設定とシークレット（Git 管理対象外）
├── components.json        # shadcn コンポーネント設定
├── package.json           # スクリプト、依存関係、# サブパスインポート定義
├── storage/               # 実行時の永続データ（アップロード、ログ、ローカル SQLite など）
└── dist/                  # pnpm build の本番ビルド出力
```

`shared/`（フロントエンドとサーバーの共有定数・型）、`server/services/`（独立したドメインサービス）、`cli/commands/`（アプリ固有のコマンド）、`packages/`（ローカルプラグインやワークスペースパッケージ）は、必要に応じて作成します。

## 編集する領域と触らない領域

プロジェクト内のディレクトリは、編集方針に応じて 3 つに分かれます。

| 分類 | 主なパス | 扱い方 |
| --- | --- | --- |
| **業務コード領域** | `database/main/{migrations,seeds}/`、`server/{routes,providers,services,config,locales}/`、`client/{pages,components,hooks,locales}/`、`client/routes.ts`、`client/config/{app-menu,settings-menu}.ts`、`shared/`、`tests/` | 大半の業務コードをここに書きます。テンプレート更新と疎結合に反復開発できます |
| **テンプレート骨格領域** | `client/{layouts,routing,theme,runtime.ts,react-providers.ts,service-provider.ts}`、`server/{app.ts,runtime.ts,standalone.ts,embedded.ts}`、`scripts/`、`vite.config.ts`、`tsconfig*.json` | アプリ所有のソースであり必要時は変更できます。まず組み込み拡張ポイントを優先し、変更した場合は理由をコメントと `.agents/rules/` に残します |
| **自動生成物・実行データ** | `database/<conn>/collections/`、`.agents/skills/`、`client/locales/system/`、`client/overrides/index.ts`、`server/overrides/index.ts`、`dist/`、`config.yml`、`storage/` | 生成ファイルは手動編集しないでください（コマンドで上書きされます）。`storage/`、ローカル SQLite、`config.yml` は永続データと鍵を保持するためキャッシュとして削除しないでください |

> [!NOTE]
> `client/components/ui/` には shadcn CLI で追加した基本コンポーネントを置き、手書きや直接改変は避けます。プラグインやシステムの文言を上書きする場合は `client/locales/system/` を編集せず、`client/locales/en-US.ts` や `zh-CN.ts` にキーを追加します。

## 新機能の配置先と登録エントリ

ページ、ルート、サービスファイルを新規作成するだけでは有効になりません。既存エントリを上書きせず末尾に追加してアプリへ組み込みます。

| 開発タスク | 配置先 | アプリへの登録方法 |
| --- | --- | --- |
| テーブルの作成・変更 | `database/main/migrations/` | タイムスタンプ付きファイルを作成し `pnpm nocobase db apply` を実行 |
| 初期データ・サンプルデータの投入 | `database/main/seeds/` | 通常シードは `db apply` で実行、`sample: true` は `db sample` で投入 |
| HTTP API の追加 | `server/routes/` | `server/routes/index.ts` のエクスポート配列へ追加 |
| サービス・権限・ジョブの登録 | `server/providers/`（純粋ロジックは `server/services/`） | `server/providers/index.ts` のエクスポート配列へ追加 |
| 設定セクションと環境変数マッピング | `server/config/` | `server/config/index.ts` の `defaultAppConfigs` へ登録 |
| フロントエンド画面とメニューの追加 | `client/pages/<feature>/` | `client/routes.ts` の `defineAppRoutes` へ追加 |
| 多言語文言の追加 | `client/locales/`、`server/locales/` | 各言語ファイルへキーを追加（新言語は両側の `locales/index.ts` に登録） |
| プラグイン画面や API の部分カスタマイズ | `client/overrides/`、`server/overrides/` | `pnpm nocobase plugin eject` で生成・管理（詳細は[ソースコードカスタマイズ](../../plugins/delivery/source-customization.md)） |
| 自動テストの記述 | `tests/{database,server,client,playwright}/` | 業務ソースと同じディレクトリに置かず `tests/` 配下に集約 |

プラグインの有効化・無効化には `pnpm nocobase plugin register <名前>` / `unregister <名前>` を使用します。`client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts` の 3 ファイルが自動で同期されるため手動編集は不要です。

## 開発サーバーと日常の検証

`pnpm dev` の実行中は、大半の変更が自動で反映されます。

| 変更内容 | `pnpm dev` の挙動 |
| --- | --- |
| `client/` の画面・コンポーネント・文言 | Vite HMR によりブラウザへ即時反映 |
| `server/` のコードまたは `config.yml` | ポートを維持したままローカルバックエンドを自動再起動 |
| `.env` または `.env.local` | 環境変数を読み直すため開発サーバー全体を再起動 |
| `database/main/migrations/` の新規マイグレーション | デフォルト接続 `main` は起動・再起動時に自動適用（`pnpm nocobase db apply` でも随時実行可能） |

変更内容に応じて次のコマンドで検証します（その他の管理・診断コマンドはすべて `pnpm nocobase <topic> <command>` から実行でき、`pnpm dev` の起動は不要です）。

- **データベース変更**：`pnpm nocobase db apply`
- **単体・結合テスト**：`pnpm test`（ファイルパス指定で部分実行可能）
- **Lint と型チェック**：`pnpm lint`、`pnpm typecheck`
- **コミット前の全体ゲート**：`pnpm check`（依存配置、OpenAPI、Oxlint と UI チェック、フォーマット、型チェック、テスト、ビルドを順次実行）

最初にコードを書く前に、次の 2 つの基本規約を押さえておくとつまずきにくくなります（詳細は[プロジェクト規約](../../reference/project-conventions.md)）。

- **モジュールインポート**：Node ESM（`"type": "module"`）を採用しているため、相対インポートには `.js` 拡張子を付けます（例：`import { orders } from './orders.js'`）。フロントエンドの共有ディレクトリは `@/` ではなく `package.json#imports` の `#components/*`、`#hooks/*`、`#lib/*`、`#pages/*` を使用します。
- **依存の配置**：`server/`、`database/`、`cli/` が実行時にインポートするパッケージと登録済みプラグインは `dependencies` に置きます。フロントエンド専用ライブラリ、型のみのインポート、テスト・ビルドツールは `devDependencies` に置き、`pnpm check:packages` で検証します。

## 次のステップ

- [最初の業務機能を解剖する](first-feature.md)：テーブル、権限、API、画面、テストまで一連の業務機能をソースから読み解く
- [プロジェクト規約](../../reference/project-conventions.md)：完全なディレクトリ構成、メニュー編成、ワークスペース、Git 運用ルールを確認する
- [CLI リファレンス](../../reference/cli.md)：`pnpm nocobase` の全組み込みコマンドと自動化オプションを参照する
