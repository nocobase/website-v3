---
title: NocoBase とは
metaDescription: NocoBase は AI で業務システムを開発するためのオープンソース基盤です。認証、権限、組織構造、承認など 30 以上の企業向け共通機能を備え、Coding Agent による開発をより速く、より確実なものにします。
---

NocoBase は、AI で業務システムを開発するためのオープンソース基盤です。認証、権限、組織構造、承認など 30 以上の企業向け共通機能を標準搭載し、Coding Agent が業務ロジックの実装に専念できるようにすることで、より速く信頼性の高いシステム構築を実現します。

![NocoBase のシステム設定画面。左メニューに組み込みの企業向け機能が並び、右側でロール・操作・行レベルデータ範囲を設定できる](/assets/manual/start/first-feature-roles.webp)

## なぜ NocoBase から始めるのか

AI は高速にコードを書けますが、信頼できる業務システムを毎回ゼロから作り直す必要はありません。

- **検証済みの共通機能がすぐ使える**：認証、きめ細かな権限、組織構造、承認、ファイル、通知、監査ログといった高リスクな基盤機能と管理画面を標準で備えています。プロジェクトごとに AI へ再実装させる必要がなく、稼働後も管理者が画面から直接設定を変更できます。
- **統一された規約でアーキテクチャの崩れを防ぐ**：標準のディレクトリ構成、API 規約、Skills を同梱し、担当者・コーディングツール・モデルが変わっても一貫した構造を保てます。
- **自社管理と将来への拡張性**：業務ソースコードは自社リポジトリに残り、特定のツール・モデル・データベースに縛られません。標準機能はページや API 単位で個別カスタマイズ（`eject`）でき、デプロイ後は独立稼働します。業務拡大時にはマルチポータル、マルチアプリ、マルチテナント、高可用性クラスターへ拡張できます。

## 主な機能

NocoBase アプリを作成すると、以下の企業向けモジュールをそのまま利用・有効化できます。

| 領域 | 主な機能 |
| --- | --- |
| **ID と権限** | [ユーザー](foundation/users.md)、[組織構造](foundation/organization.md)、[ロールと権限](foundation/roles-and-permissions.md)（画面・操作・行レベル・フィールド権限）、[認証](foundation/authentication.md)（SSO / LDAP / 2FA / パスキー）、[API キー](foundation/api-keys.md)、[監査ログ](foundation/audit-logs.md) |
| **フローと協働** | [承認](foundation/approvals/overview.md)、[レコードライフサイクル](foundation/lifecycles.md)、[通知](foundation/notifications.md)、[メール](foundation/mail.md)、[スケジュール実行](foundation/schedules.md) |
| **データとファイル** | [データベース](foundation/database.md)（8 種類の DB と外部 DB 接続、マイグレーション、読み取り専用ブラウザー）、[ファイルストレージ](foundation/file-storage.md)（ローカル・S3/OSS、プレビュー）、[テンプレート印刷](foundation/template-print.md) |
| **AI** | [業務エージェント](foundation/business-agents.md)（ユーザー権限継承・重要操作の人間確認）、[モデルサービス](foundation/models.md)、[実行環境](foundation/runtimes.md)、[スキル](foundation/skills.md)、[ナレッジベース](foundation/knowledge.md)、[利用量](foundation/usage.md)、[アプリ CLI と MCP](foundation/cli-and-mcp.md) |
| **画面と拡張** | [UI コンポーネント](foundation/ui-components.md)、[ページとメニュー](foundation/pages-and-menus.md)、[外観](foundation/appearance.md)、[プラグイン](foundation/plugins.md)と部分カスタマイズ |
| **運用とプラットフォーム** | [設定管理](operations/configuration.md)、[本番デプロイ](operations/deployment/overview.md)、[アップグレード](operations/upgrade.md)、[クラスター](operations/cluster/overview.md)、[マルチポータル／マルチアプリ／マルチテナント](platform/overview.md) |

## マニュアルの構成

- **クイックスタート**：[アプリの作成と起動](start/create-and-start.md)、[アプリ画面を知る](start/app-interface.md)、[最初の業務機能を開発する](start/first-feature.md)で一連の流れを確認し、疑問が出たら[困ったらまず Coding Agent に聞く](agent/ask-coding-agent.md)を活用できます。
- **AI で開発する**：HTML プロトタイプ確認、組み込み機能の再利用チェック、部分カスタマイズ、クロスモデルレビューの方法をまとめています。
- **組み込み機能**：左メニューから ID・権限、フロー・協働、データ、AI、画面の各機能について設定と境界を確認できます。
- **運用とプラットフォーム**：[本番デプロイ](operations/deployment/overview.md)で単一サーバーやクラスター構成を進め、複数アプリや複数顧客への展開時は[プラットフォーム](platform/overview.md)を参照します。
- **ソースコード開発**：フレームワーク API、プロジェクト構造、プラグイン開発は[開発](../core/index.md)を参照してください。

## 次のステップ

- [アプリの作成と起動](start/create-and-start.md)
- [アプリ画面を知る](start/app-interface.md)
- [FAQ](../guides/faq/index.md)
