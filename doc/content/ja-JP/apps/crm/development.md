---
title: 二次開発の概要
description: NocoCRM のソース構成、開発の進め方、よく使うコマンドと API ドキュメント、そして NocoBase 3 の基盤から得ている機能を説明します。
---

NocoCRM は完全な NocoBase 3 アプリです。NocoBase のアプリテンプレートから生成され、基盤の上に独自のデータモデル、サービス、API、ページを持っています。ソースはすべて [GitHub リポジトリ](https://github.com/nocobase/NocoCRM) にあり、直接変更して、自社の業務に合わせたフィールド、ページ、レポート、Agent の機能を追加できます。

このセクションは開発者向けです。コードを取得してローカルで起動する方法は、[はじめる](get-started.md#ソースコードから動かす) を参照してください。

## NocoCRM が使う基盤の機能

権限、Agent、メール、通知、スケジュールタスクといった汎用的な機能は NocoBase 3 から提供されており、NocoCRM で作り直してはいません。これらの部分を変更する前に、対応するプラグインのドキュメントを読んでください。

| NocoBase 3 から | NocoCRM での用途 |
| --- | --- |
| アプリのサーバー、データベース層、コマンドライン | サーバー、マイグレーションとシードデータ、設定、ビルドとデプロイ |
| アプリテンプレートと UI コンポーネントライブラリ | レイアウト、ルート、テーマ、ログインページ、各ページで使うコンポーネント |
| 認証、ユーザー、API キー | ログイン、ユーザーアカウント、個人の API キー |
| 認可（権限セット、レコードのアクセスルール） | 3 つのロール、各レコードの閲覧・編集できる範囲、ページの付与、ロールの設定ページ |
| Agents プラグイン | Agent、会話、スキル、モデルサービス、使用量、CRM が Agent に提供するコマンド |
| 通知プラグイン | 受信箱、ほかの通知チャネル、送信ログ |
| Approvals プラグイン | 商談の承認の申請と取り下げ、承認タスクと通知、システム設定の承認管理 |
| スケジュールタスク | 毎日のチェック、タスク準備、会社のシグナルのチェック |
| メールプラグイン | 各メンバーのメールボックス：同期、閲覧、作成、送信 |
| ファイルと多言語のプラグイン | 添付ファイルとそのプレビュー、12 のインターフェース言語 |
| データベースエクスプローラー | アプリのテーブルの読み取り専用の閲覧 |

## コーディングエージェントで開発する

コードの変更は、Claude Code や Codex のようなコーディングエージェントに任せることをおすすめします。リポジトリのルートにある `AGENTS.md` は、コーディングエージェント向けに書かれた開発ガイドです。コードの置き場所、マイグレーションの書き方、API と権限のルール、変更後に行うチェックを説明しています。`.agents/rules/crm-*.md` には、レコードページ、承認、Agent、権限など、CRM 独自の規約をテーマ別にまとめています。さらに `pnpm install` で、NocoBase 3 の開発スキルが `.agents/skills/` に同期されます。

コーディングエージェントに渡す要件は、業務の目的を明確にするだけで十分です。たとえば「商談に契約番号のフィールドを追加し、一覧と詳細ページの両方に表示してほしい」と伝えます。コーディングエージェントはこれらのガイドに従って、変更すべき場所を見つけます。

## コード構成

CRM 独自のコードは主に次の場所にあります。

```text
client/
  routes.ts                 すべての業務ページのルートとメニュー
  pages/                    ページ：ワークスペース、各レコードの一覧と詳細、判断待ち、レポート、Agents、WhatsApp、設定
  components/crm/           CRM のコンポーネント：レコードフォーム、タイムライン、AI カード、インポートとエクスポート、レポートのグラフなど
  components/ui/            shadcn/ui の基本コンポーネント。コマンドラインでのみ追加する
  locales/crm/              CRM の画面の文言。index.ts は英語と中国語、ほかの 10 言語はそれぞれ 1 ファイル
server/
  providers/crm/            CRM の業務の中核：CrmService、フィールド定義、権限、コンバート、統合、バックグラウンド AI、レポート、通知
  providers/crm-agents/     CRM を Agents プラグインにつなぐ部分：営業エキスパート、バックグラウンドの Agent、スキル、会話のルール
  routes/                   HTTP API
  config/                   各プラグインの設定
  locales/crm-ai/texts/     AI が書く文章。12 言語でそれぞれ 1 ファイル
approvals/deal/             商談の承認フローの定義
ai/skills/                  6 つの組み込みメソッドスキルの SKILL.md
database/main/migrations/   データベースのマイグレーション
database/main/seeds/        初期データ：2 つの営業用権限セット
tests/                      ロジックテスト、コンポーネントテスト、ブラウザーテスト
```

なかでも最も中心となるファイルは次の 2 つです。

- `server/providers/crm/schema.ts`：6 種類の業務オブジェクトのフィールド定義です。サーバーでの検証、API ドキュメント、フォーム、一覧の列、インポートとエクスポート、Agent 向けのコマンド説明は、すべてここから生成されます。[データモデル](data-model.md) を参照してください。
- `server/providers/crm/service.ts`：`CrmService` です。すべてのレコードの読み書きはここを経由し、レコードの権限、フィールドのルール、システムが管理するフィールドをここで処理します。

これらのディレクトリは NocoBase 3 アプリ共通の構成です。[プロジェクト構成](../../core/developing-apps/project-structure.md) を参照してください。ページ、API、権限、テストの一般的な書き方は [アプリ開発の概要](../../core/developing-apps/overview.md) を参照してください。

## よく使うコマンド

| コマンド | 用途 |
| --- | --- |
| `pnpm dev` | サーバーとクライアントをホットリロード付きで起動します。起動時に未実行のマイグレーションを自動で実行します |
| `pnpm build` | `dist/` にビルドします |
| `pnpm start` | ビルド結果を実行します |
| `pnpm test` | `tests/` のテストを実行します |
| `pnpm typecheck` | クライアントとサーバーの型チェックを行います |
| `pnpm lint` | コードをチェックします |
| `pnpm nocobase db apply` | 再起動せずに、未実行のマイグレーションとシードデータを実行します |
| `pnpm nocobase --help` | ほかのすべてのコマンドを一覧表示します |

日常の変更では、影響を受けるファイルだけをチェックすれば十分です。たとえば `pnpm exec vitest run tests/logic/crm/records.test.ts` を実行します。`pnpm check` はすべてのチェックとビルドを実行するので、リリース前に使うのに向いています。

## PostgreSQL または MySQL でテストを実行する

テストは SQLite で実行され、リポジトリの CI では PostgreSQL 16 でも実行されます。データベースのテストを PostgreSQL または MySQL のサーバーで実行するには、`NOCOBASE_TEST_DB_DIALECT` を設定します。

| 値 | 接続情報の読み取り元 | 各テストの実行先 |
| --- | --- | --- |
| `postgres` | `PGHOST`、`PGPORT`、`PGUSER`、`PGPASSWORD`、`PGDATABASE` | それぞれ専用のスキーマ |
| `mysql` | `MYSQL_HOST`、`MYSQL_PORT`、`MYSQL_ADMIN_USER`、`MYSQL_ADMIN_PASSWORD` | それぞれ専用のデータベース |

たとえば `NOCOBASE_TEST_DB_DIALECT=postgres pnpm exec vitest run tests/logic/crm/records.test.ts` です。

## API ドキュメントと API キー

CRM のすべての API は API ドキュメントで宣言されており、テストでこれを確認しています。

- OpenAPI ドキュメント：`<アプリの URL>/api/swagger`
- 操作できる Swagger ページ：`<アプリの URL>/api/swagger/docs`。ローカル開発では通常 `http://127.0.0.1:13000/main/api/swagger/docs` です

リクエストには、ログイン後のセッションを使うことも、リクエストヘッダーに `x-api-key` を付けることもできます。管理者は **システム設定 › API keys** でキーを管理し、各メンバーも個人設定で自分のキーを作成できます。キーは作成者の ID と権限で API にアクセスします。

CRM の API は `/api` の直下にあります。たとえば `/api/leads`、`/api/opportunities` です。成功すると `{ data }` を返し、一覧ではさらに `meta` を返します。エラー時は共通のエラー構造を返します。
