---
title: NocoBase 3 とは
metaDescription: ガイドの視点から NocoBase 3 の全体像を解説します。標準搭載のアプリ基盤、3 層の Agent 協働モデル、およびクイックスタート・アプリ基盤・デプロイ運用・プラットフォーム機能の構成を案内します。
---

NocoBase 3 は、AI 時代に企業向け業務システムを構築・運用するためのオープンソースプラットフォームです。**人が要件とルールを決め、最終判断を行い、Agent が業務コードの実装と日常業務の支援を担い、アプリ基盤が安定した共通機能と安全境界を支えます**。

すべてをゼロから手書きする開発とも、独自ランタイム上で画面をドラッグ＆ドロップするノーコードツールとも異なり、NocoBase 3 で構築するのは**標準的で独立稼働する業務アプリケーション**です。TypeScript / React / Node.js のソースコードとデータはすべて自社で保有しつつ、権限・認証・データベース・ファイル・通知・AI 制御といった共通基盤を毎回ゼロから作り直す必要がありません。

## 基本の仕組み：アプリ基盤 + 3 層の Agent

NocoBase 3 での業務システム構築・運用は、2 つの柱が噛み合って機能します。

### 1. すぐに使えるアプリ基盤

新しいアプリを作成するだけで、業務システムに共通する基盤機能が最初から揃っており、NocoBase 側で継続的に保守・アップデートされます。

- **アカウントと権限**：ユーザー、ページ／操作／行レベルデータ範囲を含むロール権限、多様なログイン認証、最小権限 API キー、監査ログ
- **業務共通モジュール**：複数データベース対応とデータベースブラウザー、ローカル／S3 ファイルストレージ、スケジュール実行、アプリ内および外部通知、メールボックス、プラグイン管理
- **組み込み AI 基盤**：モデルサービス連携、ランタイム管理、オンライン Agent、バージョン管理付きスキル（Skills）、権限連動ナレッジベース、利用量集計
- **統一された開発規約**：標準ディレクトリ構造、`AGENTS.md`、開発用 Skills を同梱し、担当者・モデル・コーディングツールが変わっても一貫した保守しやすいアーキテクチャを維持します

### 2. 3 層の Agent 協働

アプリの構築から日常運用、外部自動化まで、人と Agent は**同一のロール権限・行レベルデータ規則**のもとで 3 層に分かれて協働します（詳細は[Agent を使う › 概要](agent/overview.md)を参照）。

| 層 | 解決する課題 | 主な使い方 |
| --- | --- | --- |
| **[ローカル Agent でアプリを構築](agent/local-agent.md)** | ソースコード上で業務機能を構築・改善する | Codex、Claude Code、Antigravity、DeepSeek Harness、OpenCode などでテーブル・画面・API を作成し、[組み込み基盤を再利用](agent/built-in-capabilities.md)してテストを実行 |
| **[オンライン Agent](agent/online-agent.md)** | 稼働中アプリの中で日常業務を支援する | チャットパネルや詳細画面から Chat Agent / Coding Agent と協働し、データ照会、フォーム下書き作成、原因調査、チーム規約に沿った返信作成を実行 |
| **[アプリ CLI](agent/app-cli.md)** | 端末・CI・外部 Agent から稼働中アプリを安全に操作する | アカウントメニューから専用 CLI と同梱 Skill を導入し、ログインユーザーまたはスコープ付き API キーの権限で業務コマンドを実行 |

画面操作・オンライン Agent・アプリ CLI のいずれを経由しても、バックエンドでは同じ認証・ロール権限・行レベルルールが適用されます。リスクの高い操作には `humanOnly` を指定し、必ず画面上で人が直接確認するよう制限できます。

## 対象読者と始め方

- **初めて試す・個人で素早く立ち上げる**：[環境と Agent の準備](start/prepare-environment.md)から始め、数分で[アプリを作成して起動](start/create-and-start.md)し、[アプリ画面の構成](start/app-interface.md)を確認したうえで最初の業務モジュールを作成します。
- **構築した業務に AI 協働を組み込む**：[Agent を使う](agent/overview.md)を読み、[基盤機能の再利用方法](agent/built-in-capabilities.md)や[オンライン Agent](agent/online-agent.md)・[アプリ CLI](agent/app-cli.md)の活用へ進みます。
- **システム管理者・運用担当者**：[アプリ基盤](foundation/users.md)でアカウント・権限・認証・AI・ストレージを管理し、[デプロイ・運用](operations/deployment.md)や[プラットフォーム機能](platform/multi-portal.md)で本番運用・拡張を行います。

## 本ガイドの構成

左メニューは「立ち上げ → Agent 活用 → アプリ基盤の設定 → 業務コラボレーション → デプロイ運用 → 企業向けプラットフォーム機能」の順で構成されています。

| セクション | 主な内容 | 代表ページ |
| --- | --- | --- |
| **クイックスタート** | Node.js 24+ とツール準備、アプリ作成・起動、画面構成 | [環境と Agent の準備](start/prepare-environment.md) · [アプリの作成と起動](start/create-and-start.md) · [アプリ画面を知る](start/app-interface.md) |
| **Agent を使う** | 3 層 Agent の役割分担、業務構築、基盤連携、オンライン協働、CLI、プロンプト集 | [概要](agent/overview.md) · [ローカル Agent](agent/local-agent.md) · [オンライン Agent](agent/online-agent.md) · [アプリ CLI](agent/app-cli.md) · [よく使うプロンプト](agent/prompts.md) |
| **アプリ基盤** | システム設定に組み込まれた各機能の運用・設定方法 | [ユーザー](foundation/users.md) · [ロールと権限](foundation/roles-and-permissions.md) · [認証](foundation/authentication.md) · [API キー](foundation/api-keys.md) · [Agent](foundation/agents.md) · [ナレッジベース](foundation/knowledge.md) |
| **業務コラボレーション** | Agent またはデザイナーで承認フローを作成し、Git で配信して、タスクセンターで承認申請を開始・処理する（Professional 以上） | [承認の概要](collaboration/approval-flows/index.md) |
| **デプロイ・運用** | 設定管理、本番デプロイ、アップグレード、クラスター構成 | [設定管理](operations/configuration.md) · [デプロイ](operations/deployment.md) · [アップグレード](operations/upgrade.md) · [クラスター](operations/cluster.md) |
| **プラットフォーム機能** | マルチポータル・マルチアプリ・マルチテナントなどの拡張アーキテクチャ | [マルチポータル](platform/multi-portal.md) · [マルチアプリ](platform/multi-app.md) · [マルチテナント](platform/multi-tenant.md) |

## ガイドと「開発」「Studio」の役割分担

- **ガイド（本セクション）**：アプリ利用者・構築担当者・管理者向け。Agent を使った構築と業務運用、組み込み基盤の設定、デプロイ運用を扱います。
- **[開発](../core/index.md)**：ソースコードやプラグイン拡張を深く扱う開発者向け。プロジェクト構造、サーバー／クライアントフレームワーク API、プラグイン開発、技術リファレンスを解説します。
- **[Studio](../studio/index.md)**：複数人・複数プロジェクト向けの Agent 開発ワークベンチ。Agent チームの編成、レビューワークフロー、品質ゲート、コスト管理を担います。個人や小規模チームは本ガイドから単独で始められ、公開後のアプリは Studio に依存せず独立稼働します。

## 次のステップ

- ローカル環境とコーディングツールを整える：[環境と Agent の準備](start/prepare-environment.md)
- NocoBase 3 アプリを作成して起動する：[アプリの作成と起動](start/create-and-start.md)
- Vibe Coding・ノーコード・NocoBase 2 との違いを確認する：[FAQ](../faq/index.md)
