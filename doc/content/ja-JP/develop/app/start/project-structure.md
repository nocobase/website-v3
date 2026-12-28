---
title: プロジェクト構成
metaDescription: NocoBase 3 アプリのディレクトリ構成、業務コードの配置先、主要な組み立てエントリ、Git や依存関係の境界、日常の開発コマンドを解説します。
---

[アプリの作成と起動](../../../manual/start/create-and-start.md) に沿って `my-app/` を作成して起動したら、このページでは生成されたソースコードの全体像を確認します。ディレクトリ構成、業務コードの配置先、主要な組み立てエントリ、Git や依存関係の境界、日常の開発コマンドを順に整理します。

生成された NocoBase 3 アプリは標準的な ESM TypeScript プロジェクト（`"type": "module"`、Node.js `>= 24.0.0` 必須）であり、フロントエンド、サーバー、データベース、CLI のコードを単一リポジトリにまとめています。リポジトリ内の全ソースコードは自分の所有物であり、業務テーブル、API、画面、コマンドをそのまま記述できます。

## ディレクトリ概要

```text
my-app/
├── client/                     # React フロントエンドアプリ
│   ├── pages/                  # 業務ページコンポーネント
│   ├── routes.ts               # フロントエンドのページルート登録
│   ├── components/             # 業務コンポーネント（data-table を含む）と ui/ 配下の shadcn プリミティブ
│   ├── config/                 # フロントエンド実行時設定とメニュー構成
│   ├── layouts/ / routing/     # アプリレイアウトシェル、ルート描画、アクセス制御
│   ├── extensions/ / theme/    # 業務拡張ブロックとテーマスタイル
│   ├── overrides/              # イジェクトしてカスタマイズしたプラグインページ（index.ts は CLI が生成）
│   ├── locales/                # フロントエンドの多言語リソース
│   ├── plugins.ts              # クライアントプラグイン一覧
│   └── runtime.ts              # クライアントのコンポジションルート
├── server/                     # Node.js サーバーアプリ
│   ├── routes/                 # カスタム HTTP / Repository API ルート
│   ├── providers/              # 業務 ServiceProvider とライフサイクル
│   ├── config/                 # アプリ設定セクションの宣言
│   ├── overrides/              # イジェクトしてカスタマイズしたプラグイン API ルート（index.ts は CLI が生成）
│   ├── locales/                # サーバーの多言語リソース
│   ├── plugins.ts              # サーバープラグイン一覧
│   ├── runtime.ts              # サーバーのコンポジションルート
│   └── standalone.ts / embedded.ts  # 独立プロセス起動とホスト組み込みエントリ
├── database/
│   └── main/
│       ├── migrations/         # データベースマイグレーション（スキーマ変更とアップグレード時のバックフィル）
│       ├── seeds/              # 初期データとサンプルデータ
│       ├── metadata/           # 任意、外部読み取り専用テーブルの手書きメタデータ
│       └── collections/        # 開発時に自動更新される論理コレクションキャッシュ（Git 除外）
├── cli/
│   ├── plugins.ts              # CLI プラグイン一覧
│   └── commands/               # カスタムアプリコマンド（必要に応じて作成、自動検出）
├── tests/                      # Vitest の単体/結合テストおよび Playwright E2E テスト
├── public/                     # 静的アセット（favicon、カスタムロゴなど）
├── config.example.yml          # コメント付き設定サンプルテンプレート（Git 管理対象）
├── config.yml                  # ローカル実行設定（config init で生成、Git 除外）
└── storage/                    # ローカル SQLite、ログ、アップロードおよびエクスポートファイル（Git 除外）
```

- **コンポジションルートからアプリを把握する**：アプリがどのモジュールをどの順序で読み込んでいるかを素早く確認するには、まず `server/runtime.ts`、`client/runtime.ts`、およびクライアントとサーバー双方の `plugins.ts` と `routes.ts` を参照してください。
- **商用版テンプレートの差分**：Professional 版と Enterprise 版も同じディレクトリ構造を踏襲しており、違いは各エディションに応じた商用プラグインとドライバーがプリインストールされている点です。Enterprise 版にはさらに `presets/` ディレクトリと `pnpm app:enable` コマンドが同梱されており、マルチアプリ、サブアプリ、マルチポータル、マルチテナント機能を必要に応じて有効化できます。
- **任意の `packages/` ディレクトリ**：新規作成したアプリには既定で `packages/` が含まれません。アプリローカルのプラグインを切り出したくなった時点で作成し、`pnpm-workspace.yaml` と組み合わせてチェック対象に含めます。

## 開発時のコード配置先

| 開発タスク | 記述場所 | 関連ドキュメント |
| --- | --- | --- |
| テーブルの作成や変更、インデックス追加、既存データのバックフィル | `database/main/migrations/` | [コレクションとフィールド](../database/collections.md)、[テーブル作成とマイグレーション](../database/migrations.md) |
| 既定マスタ、組み込みロール、デモデータの投入 | `database/main/seeds/` と `sampleDataToken` | [初期データとサンプルデータ](../database/seeds.md) |
| バックエンドの業務サービスと起動ライフサイクルの実装 | `server/providers/` | [サービスとコンテナ](../server/services-and-container.md) |
| カスタム API やデータ API の実装 | `server/routes/` | [ルート](../server/routes.md) |
| フロントエンド画面、メニュー、再利用コンポーネントの実装 | `client/pages/`、`client/routes.ts`、`client/components/` | [ページとメニュー](../client/pages-and-menus.md)、[フロントエンドコンポーネント](../client/components.md) |
| 設定セクションと環境変数マッピングの追加 | `server/config/` と `config.example.yml` | [サーバー設定](../server/configuration.md)、[クライアント設定](../client/configuration.md) |
| フロントエンドとサーバーの多言語リソース追加 | `client/locales/` と `server/locales/` | [クライアントの多言語対応](../client/i18n.md)、[サーバーの多言語対応](../server/i18n.md) |
| カスタム CLI コマンドとテストの作成 | `cli/commands/`、`tests/` | [アプリコマンドの作成](../cli/app-commands.md)、[テスト](../testing.md) |

実際に開発を始める準備ができたら、[最初の業務機能を解剖する](first-feature.md) でフロントエンドからバックエンドまでの一連の開発フローを確認できます。

## 押さえておきたい境界ルール

- **ローカルの機密情報と実行時生成物は Git にコミットしない**：`config.yml`（暗号化マスターキーを含む）、`.env`、`storage/`、`dist/`、`database/*/collections/`、および同期生成される `.agents/skills/` は `.gitignore` に登録済みです。強制的にコミットしないでください。
- **自動生成ファイルは手で編集しない**：`client/overrides/index.ts` と `server/overrides/index.ts` は `pnpm nocobase plugin eject` が管理します。`.agents/skills/` と `.claude/skills/` は `pnpm install` の後に自動同期されます（アプリ独自の AI 規約は `.agents/rules/` と `AGENTS.md` に記述して通常どおりコミットします）。
- **テンプレート既定のエントリを残す**：`server/providers/index.ts`、`server/routes/index.ts`、`database/main/migrations/` に業務コードを追加する際、テンプレートに最初から含まれている基準エントリは削除しないでください。
- **プラグイン管理は CLI を使う**：プラグインの有効化、無効化、アンインストールには `pnpm nocobase plugin register`、`unregister`、`remove` を使用し、`package.json` とクライアントおよびサーバーの `plugins.ts` をツールで一括更新します。
- **依存関係は実行環境に応じて配置する**：サーバー、データベース、CLI のコードは本番の `dist/` 内で Node.js から直接読み込まれるため、実行時にインポートするパッケージと有効なデータベースドライバーは `dependencies` に配置する必要があります。フロントエンド専用コンポーネントや開発テストツールは `devDependencies` に置きます（詳細は [ビルド](../build.md) を参照）。クライアントコードでは `#components/*`、`#components/data-table`、`#hooks/*`、`#lib/*`、`#extensions/*`、`#pages/*` のパスエイリアスをそのまま利用できます。

## 日常コマンド

| コマンド | 用途 |
| --- | --- |
| `pnpm dev` | ローカルのフロントエンドとバックエンドのホットリロード開発サーバーを起動（`PROXY_TARGET_URL` を設定するとフロントエンドのみ起動しリモートバックエンドへプロキシ） |
| `pnpm check` | コミット前の全品質ゲート。パッケージ検査、OpenAPI 検査、Lint、フォーマット検証、型検査、テスト、ビルドを順に実行 |
| `pnpm fix` | Lint の問題を自動修正しコードをフォーマット |
| `pnpm test` / `pnpm test:e2e` | Vitest の単体テストおよび結合テスト、または Playwright の E2E テストを実行 |
| `pnpm build` / `pnpm start` | 再配置可能な本番成果物 `dist/` をビルドしてサービスを起動（詳細は [ビルド](../build.md)、[デプロイ](../deployment.md) を参照） |
| `pnpm nocobase <command>` | データベースマイグレーション、設定管理、プラグイン管理、多言語検査などのアプリ CLI コマンドを実行（一覧は `pnpm nocobase --help` で確認。詳細は [CLI リファレンス](../../reference/cli.md) を参照） |

## 次のステップ

- マイグレーション、API、権限、React ページまで 1 つの機能をたどる：[最初の業務機能を解剖する](first-feature.md)
- データモデリングとサーバー側サービス構築を始める：[コレクションとフィールド](../database/collections.md)、[サービスとコンテナ](../server/services-and-container.md)
- ディレクトリ規約、生成物、Git 管理対象を確認する：[プロジェクト規約](../../reference/project-conventions.md)
