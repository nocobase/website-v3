---
title: NocoBase とは
metaDescription: NocoBase は AI で業務システムを開発するためのオープンソース基盤です。認証、権限、組織構造、承認など 30 以上の企業向け共通機能を備え、Coding Agent による開発をより速く、より確実なものにします。
---

NocoBase は、AI で業務システムを開発するためのオープンソース基盤です。認証、きめ細かな権限、組織構造、承認、通知、メール、ファイルストレージ、スケジュール実行、監査ログ、業務エージェントなど、業務システムで最も時間とリスクがかかる共通機能を管理画面付きで標準搭載し、Coding Agent が初日から業務コードに専念できるようにします。

![NocoBase 上に構築した販売注文アプリの画面。業務ページと承認・メール・ナレッジ・システム設定が統合されている](/assets/manual/start/first-feature-orders.webp)

## NocoBase を選ぶ理由

AI は高速にコードを書けますが、本格的な業務システムで毎回インフラ基盤から作り直す必要はありません。

- **検証済みの共通機能がすぐ使える**：認証、行レベル・フィールドレベル権限、組織構造、承認、ファイルストレージ、監査ログを管理画面付きで標準搭載。AI が車輪を再発明する必要がなく、稼働後も管理者が画面からルールを調整できます。
- **統一された規約で長期開発も崩れない**：標準ディレクトリ構成、API 規約、Skills を同梱し、担当者・ツール・モデルが変わってもレビューしやすく引き継ぎやすい構造を維持します。
- **自社管理のまま大規模構成へ拡張**：ソースコードは自社リポジトリに残り、特定のツール・モデル・DB に縛られません。標準画面や API は単位ごとに個別カスタマイズ（`eject`）でき、必要に応じてマルチポータル、マルチアプリ、マルチテナント、クラスター構成へ拡張できます。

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

- **クイックスタート**：[アプリの作成と起動](start/create-and-start.md)、[アプリ画面を知る](start/app-interface.md)、[最初の業務機能を開発する](start/first-feature.md)で一連の流れを体験し、迷ったら[困ったらまず Coding Agent に聞く](agent/ask-coding-agent.md)を活用します。
- **AI で開発する**：HTML プロトタイプ確認、組み込み機能の再利用チェック、部分カスタマイズ、クロスモデルレビューの実践方法をまとめています。
- **組み込み機能**：左メニューから ID・権限、フロー・協働、データ、AI、画面の各モジュールについて設定と境界を確認できます。
- **運用とプラットフォーム**：単一サーバーの本番デプロイ・アップグレードから、高可用性クラスターやマルチテナント SaaS 展開まで扱います。
- **ソースコード開発**：フレームワーク API、プロジェクト構造、プラグイン開発は[開発](../core/index.md)を参照してください。

## 次のステップ

- [アプリの作成と起動](start/create-and-start.md)
- [アプリ画面を知る](start/app-interface.md)
- [FAQ](../faq/index.md)
