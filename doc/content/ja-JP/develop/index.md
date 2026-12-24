---
title: 開発概要
metaDescription: "NocoBase 3 開発マニュアルの入口です。技術スタックとコード所有境界を把握し、アプリ開発、プラグイン開発、ポータル開発、フレームワークとリファレンスの 4 領域へアクセスできます。"
---

NocoBase 3 アプリケーションは、標準的で独立稼働する TypeScript / React / Node.js プロジェクトです。業務コード（マイグレーション、API ルート、サービス、ページ、テスト）はすべてアプリ自身が保有し、認証、認可、ファイルストレージ、通知、定期タスクなどの共通基盤はフレームワークパッケージおよびプラグインとして提供されます。

## 技術スタック

| レイヤー | 主な技術・パッケージ |
| --- | --- |
| **データベース** | `@nocobase/db`（SQLite、PostgreSQL、MySQL / MariaDB、SQL Server、Oracle および商用方言に対応。マイグレーション、シード、Repository、Query を内蔵） |
| **サーバー** | Node.js 24+、Hono、`@nocobase/app-server`、`@nocobase/service-provider` コンテナとトークン、Zod バリデーション、OpenAPI |
| **クライアント** | React 19、React Router 7、TanStack Query、shadcn / Base UI、Tailwind CSS、`@nocobase/app-client` |
| **CLI** | `@nocobase/app-cli`（ローカル運用およびアプリ独自コマンド）、`@nocobase/app-cli-client`（ユーザーと Agent 向けのアプリ専用 CLI） |
| **ツールチェーン** | pnpm、TypeScript、Vite、Vitest、Playwright、ESLint、Prettier |

## コードの所有境界

開発時は各レイヤーの境界を意識し、業務コードはアプリ配下に記述します。必要な場合のみプラグインの一部をローカルへ引き継ぎ、`node_modules/` は直接編集しません。

| レイヤー | ディレクトリ | 所有権と変更方法 |
| --- | --- | --- |
| **アプリ固有コード** | `database/`、`server/`、`client/`、`cli/`、`tests/` | 業務チームが完全に所有し、直接編集・バージョン管理 |
| **部分的に引き継いだプラグインコード** | `client/overrides/`、`server/overrides/` | `pnpm nocobase plugin eject` で単一ページや API をコピーして上書き。プラグイン本体のその他の部分は通常どおりアップグレード |
| **フレームワーク・公式プラグイン** | `node_modules/@nocobase/*` | パッケージ更新で保守。直接編集せず、公開エクスポート・`ServiceToken`・設定で拡張 |

## ドキュメント構成

本マニュアルはソースコードを直接読み書きする開発者向けに、4 つの領域で構成されています。

| 領域 | 対象シーン | 主な入口 |
| --- | --- | --- |
| **アプリ開発** | 単一の業務アプリ構築（はじめに、データベース、サーバー、クライアント、CLI、設定、テスト、ビルド、デプロイ） | [プロジェクト構成](app/start/project-structure.md) · [テーブル作成とマイグレーション](app/database/migrations.md) · [サーバーサービスとコンテナ](app/server/services-and-container.md) · [ページとメニュー](app/client/pages-and-menus.md) |
| **プラグイン開発** | 再利用可能な機能を独立プラグインとしてパッケージ化（各端拡張、ソースコードカスタマイズ、Skills、テスト、公開） | [プラグインを作るべき場面](plugins/start/when-to-write.md) · [作成とパッケージ構成](plugins/start/create-and-structure.md) · [最初のプラグインを書く](plugins/start/first-plugin.md) |
| **ポータル開発**（エンタープライズ版） | 単一アプリ内で独立レイアウト、ルート名前空間、アクセス制御、インストールライフサイクルを持つ業務ポータルを構築 | [作成と登録](portal/create-and-register.md) · [ページとレイアウト](portal/pages-and-layout.md) · [業務 API とクライアント呼び出し](portal/api-and-client.md) |
| **フレームワークとリファレンス** | 内部ランタイムの仕組みの理解や、コアパッケージ・トークン・HTTP API 規約・設定・CLI コマンドの参照 | [起動ライフサイクル](framework/startup-lifecycle.md) · [コアパッケージとプラグイン一覧](reference/packages-and-plugins.md) · [サービストークン一覧](reference/service-tokens.md) · [HTTP API 規約](reference/http-api.md) |

## 次のステップ

- [プロジェクト構成](app/start/project-structure.md)：アプリのディレクトリ構成、コンポジションルート、主要ファイルを把握する
- [最初の業務機能を解剖する](app/start/first-feature.md)：テーブル・API・画面から 1 つの業務機能の全体像を確認する
- [マニュアル](../manual/index.md)：自然言語と Coding Agent での構築、管理画面での設定、本番デプロイと運用
