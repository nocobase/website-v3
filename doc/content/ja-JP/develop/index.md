---
title: 開発概要
metaDescription: "NocoBase 3 開発マニュアルの入口です。アプリ開発、プラグイン開発、承認開発、ポータル開発、フレームワークとリファレンスの 5 つの領域からフルスタックのソースコード開発ガイドを参照し、コード所有権、カスタマイズ境界、技術スタックを把握できます。"
---

NocoBase 3 アプリケーションは、標準的で独立稼働する TypeScript、React、Node.js プロジェクトです。業務コード（マイグレーション、API、サービス、ページ、テスト）はすべてアプリケーション自身が保有し、認証、権限、ファイルストレージ、通知、定期タスクなどの共通基盤はフレームワークパッケージおよび組み合わせ可能なプラグインとして提供され、バージョンアップとともに継続的に進化します。

本マニュアルは、ソースコードを読み書きするエンジニア、Coding Agent が生成したコードをレビューおよび引き継ぎする担当者、公式プラグインを部分的にカスタマイズする開発者、および独立プラグインや業務ポータルを開発するエンジニアを対象としています。インストールと起動、Coding Agent を使った自然言語でのアプリ構築、組み込み機能の設定、本番運用のみが必要な場合は、まず [マニュアル](../manual/index.md) を参照してください。

## マニュアル構成

本マニュアルは左メニューと同じく 5 つの領域で構成されています。

<div class="learn">

- [**アプリ開発**](app/start/project-structure.md)
  単一の業務アプリケーションにおけるフルスタック開発全般。プロジェクト構成、データベースのマイグレーションと読み書き、サーバー、クライアント、CLI、設定、テスト、ビルド、デプロイを扱います。
- [**プラグイン開発**](plugins/start/when-to-write.md)
  複数アプリ間で再利用できる機能を独立したプラグインパッケージとして設計および配布します。ランタイム別拡張、ソースコードカスタマイズ、Plugin Skills、テスト、ビルド、公開を網羅しています。
- [**承認開発**](approvals/index.md)
  アプリリポジトリ内の宣言的な承認定義ファイル、業務連動フック、カスタム承認アクション、カスタムフォームページ、CLI を使って承認フローを開発、テスト、配信します。
- [**ポータル開発（エンタープライズ版）**](portal/start/when-to-write.md)
  単一のエンタープライズ版アプリケーション内で、独立したレイアウト、ルート名前空間、権限分離、インストールライフサイクルを備えた業務ポータルを構築します。
- [**フレームワークとリファレンス**](framework/startup-lifecycle.md)
  起動ライフサイクル、依存性注入、プラグインのアセンブリ、設定読み込み、App Host の仕組みを理解し、コアパッケージ、トークン、HTTP API、設定項目、CLI を素早く参照できます。

</div>

## コード所有権とカスタマイズ境界

開発に着手する前に、3 種類のコードの所有権を明確にしておきましょう。原則としてアプリ配下のディレクトリで開発し、必要な場合のみプラグインの特定ページや API をローカルへ引き継ぎ、`node_modules/` は直接編集しないでください（ディレクトリ全体の構成は [プロジェクト構成](app/start/project-structure.md) を参照してください）。

| レイヤー | 主な配置場所 | 所有権と変更方法 |
| --- | --- | --- |
| **アプリ固有コード** | `database/`、`server/`、`client/`、`cli/`、`tests/` | 業務チームが完全に所有し、直接編集およびバージョン管理します。`client/components/ui/` もアプリ側が保有し、ローカルプラグインを切り出す際に必要に応じて `packages/` を作成します |
| **部分的に引き継いだプラグインコード** | `client/overrides/`、`server/overrides/` | `pnpm nocobase plugin eject` で変更したい単一のページや API のみをコピーして既定実装を上書きします。プラグインの残りの部分は通常どおりバージョンアップされます |
| **フレームワークと公式プラグイン** | `node_modules/@nocobase/*` | パッケージのバージョンで一元管理します。直接編集せず、公開エクスポート、`ServiceToken`、設定、拡張ポイント経由で連携します |

## 技術スタックと動作環境

ローカルでのソースコード開発には **Node.js 24+** と **pnpm 11** が必要です（Windows では WSL 上で実行してください）。コア技術スタックは次のとおりです（パッケージ一覧の詳細は [コアパッケージとプラグイン一覧](reference/packages-and-plugins.md) を参照してください）。

| レイヤー | コア技術と主要パッケージ |
| --- | --- |
| **データベース** | `@nocobase/db`。SQLite、PostgreSQL、MySQL / MariaDB、SQL Server、Oracle に加え、Dameng、Kingbase、OceanBase などのエンタープライズ向けデータベースに対応し、マイグレーション、初期データ、Repository、Query を内蔵 |
| **サーバー** | Node.js 24+、Hono、`@nocobase/app-server`、依存性注入コンテナと `ServiceToken`、Zod バリデーション、OpenAPI |
| **クライアント** | React 19、React Router 7、TanStack Query、Base UI / shadcn、Tailwind CSS、`@nocobase/app-client` |
| **CLI** | `@nocobase/app-cli`（運用およびカスタムアプリコマンド）、アプリ専用 CLI、MCP |
| **開発ツール** | pnpm 11、TypeScript、Vite、Vitest、Playwright、Oxlint、Prettier |

## よく使う入口

- **プロジェクト作成直後にフルスタックの骨格を把握したい**：[プロジェクト構成](app/start/project-structure.md) と [最初の業務機能を解剖する](app/start/first-feature.md) を順に読んでください。
- **公式プラグインの特定ページや API だけを変更したい**：`pnpm nocobase plugin eject` を使ってフロントエンドページやサーバー API を上書きします。詳細は [ページとメニュー](app/client/pages-and-menus.md) と [ルート](app/server/routes.md) を参照してください。
- **複数アプリで使うプラグインやエンタープライズ版ポータルを開発したい**：[最初のプラグインを書く](plugins/start/first-plugin.md) または [最初のポータルを書く](portal/start/first-portal.md) から始めてください。
- **契約やコマンドを素早く調べたい**：[サービストークン一覧](reference/service-tokens.md)、[HTTP API 規約](reference/http-api.md)、[設定リファレンス](reference/configuration.md)、[CLI リファレンス](reference/cli.md) を直接参照してください。
