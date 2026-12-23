---
title: "二次開発の概要"
description: NocoITAM のソース構成、開発の進め方、よく使うコマンドと API ドキュメント、そして NocoBase 3 の基盤から得ている機能を説明します。
---

NocoITAM は完全な NocoBase 3 アプリです。NocoBase のアプリテンプレートから生成され、基盤の上に独自のデータモデル、サービス、API、ページを持っています。ソースはすべて [GitHub リポジトリ](https://github.com/nocobase/NocoITAM) にあり、直接変更して、自社の業務に合わせたフィールド、ページ、レポート、Agent の機能を追加できます。コードを取得してローカルで起動する方法は、[はじめる](get-started.md#ソースコードから動かす) を参照してください。

**NocoITAM が使う基盤の機能**

権限、Agent、通知、スケジュールタスクといった汎用的な機能は NocoBase 3 から提供されており、NocoITAM で作り直してはいません。これらの部分を変更する前に、対応するプラグインのドキュメントを読んでください。

| NocoBase 3 から | NocoITAM での用途 |
| --- | --- |
| アプリのサーバー、データベース層、コマンドライン | サーバー、マイグレーションとシードデータ、設定、ビルドとデプロイ |
| アプリテンプレートと UI コンポーネントライブラリ | レイアウト、ルート、テーマ、ログインページ、各ページで使うコンポーネント |
| 認証、ユーザー、API キー | ログイン、IT チームのアカウント、個人の API キー |
| 認可（権限セット、レコードのアクセスルール） | 2 つの業務ロール、レコードとフィールドの権限、ページの付与、ロールの設定ページ |
| Agents プラグイン | 資産管理エージェント、会話、スキル、モデルサービス、使用量、NocoITAM が Agent に提供するコマンド |
| Approvals プラグイン | 発注書と廃棄の承認と、承認管理のページ |
| 通知プラグイン | 受信箱、ほかの通知チャネル、通知の設定 |
| テーブル設定プラグイン | 主な一覧での、各自の列、並べ替え、既定の絞り込み |
| ライフサイクルライブラリ | デバイス、発注書、修理、棚卸、廃棄のステータスと遷移 |
| スケジュールタスク | 毎晩の MDM 同期、在籍状況の更新、毎日のメンテナンス、毎月の減価償却 |
| ファイルと多言語のプラグイン | 添付ファイル、モデルの画像、AI が読み取る書類、12 のインターフェース言語 |
| データベースエクスプローラー | アプリのテーブルの読み取り専用の閲覧 |

**コーディングエージェントで開発する**

コードの変更は、Claude Code や Codex のようなコーディングエージェントに任せることをおすすめします。リポジトリのルートにある `AGENTS.md` は、コーディングエージェント向けに書かれた開発ガイドです。コードの置き場所、マイグレーションの書き方、API と権限のルール、変更後に行うチェックを説明しています。`.agents/rules/itam-*.md` には、デバイス、購買、MDM 同期、資産管理エージェント、権限など、NocoITAM 独自の規約とこれまでの決定をテーマ別にまとめています。どの部分を変えるときにどのファイルを読むかは、`AGENTS.md` の索引に書かれています。さらに `pnpm install` で、NocoBase 3 の開発スキルが `.agents/skills/` に同期されます。

コーディングエージェントに渡す要件は、業務の目的を明確にするだけで十分です。たとえば「デバイスに資産ラベルの色のフィールドを追加し、一覧と詳細ページの両方に表示してほしい」と伝えます。コーディングエージェントはこれらのガイドに従って、変更すべき場所を見つけます。

**コード構成**

NocoITAM 独自のコードは主に次の場所にあります。

```text
client/
  routes.ts                    すべてのページのルートとメニュー
  pages/itam/                  ページ：ワークベンチ、判断待ち、各レコードの一覧と詳細、レポート、エージェント、業務ガイド、設定
  components/itam/             NocoITAM のコンポーネント：ページヘッダー、データテーブル、詳細ページ、フォーム、AI カードなど
  components/ui/               shadcn/ui の基本コンポーネント。コマンドラインでのみ追加する
  lib/itam/                    API 呼び出し、フィールドのメタデータ、フォーマットなど
  layouts/agent-chat.tsx       資産管理エージェントの会話パネルとヘッダーのボタン
  locales/                     画面の文言。12 言語でそれぞれ 1 ファイル
server/
  providers/itam/              業務の中核：設定、採番、履歴、マスタデータ、デバイス、購買、MDM 同期、バックグラウンド AI などのサービス
  providers/itam/collections.ts  認可から見たテーブル：操作、フィールド、コストのフィールド
  providers/itam-agents/       Agents プラグインにつなぐ部分：資産管理エージェントのツール、ルール、スキル、バックグラウンドの Agent
  routes/itam/                 /api/itam/* の API。http.ts は共通の認証とエラー処理
  routes/itam/agent-commands.ts  Agent が呼び出す itam コマンド（/api/assistant/*）
  lifecycles/                  デバイス、発注書、修理、棚卸、廃棄のステータス遷移の定義
approvals/                     発注書と廃棄の承認フロー
ai/skills/                     7 つの組み込みメソッドスキルの SKILL.md
database/main/migrations/      データベースのマイグレーション
database/main/seeds/           初期データ：設定、カテゴリ、モデル、ソフトウェア製品、場所、部署、入社キット、2 つのロール
tests/                         ロジックテスト、コンポーネントテスト、ブラウザーテスト
```

これらのディレクトリは NocoBase 3 アプリの共通の構成です。[プロジェクト構成](../../core/developing-apps/project-structure.md) を参照してください。ページ、API、権限、テストの一般的な書き方は [アプリ開発の概要](../../core/developing-apps/overview.md) を参照してください。

**よく使うコマンド**

| コマンド | 役割 |
| --- | --- |
| `pnpm dev` | サーバーとクライアントをホットリロード付きで起動します。起動時に未実行のマイグレーションを自動で実行します |
| `pnpm build` | `dist/` にビルドします |
| `pnpm start` | ビルド結果を実行します |
| `pnpm test` | `tests/` のテストを実行します |
| `pnpm typecheck` | クライアントとサーバーの型チェックを行います |
| `pnpm lint` | コードをチェックします |
| `pnpm nocobase db apply` | 再起動せずに、未実行のマイグレーションとシードデータを実行します |
| `pnpm --silent data:reset --demo` | ローカル開発用：NocoITAM のデータを消去し、シードデータを再実行してデモデータを生成します（デモアカウントは作成しません） |
| `pnpm nocobase --help` | ほかのすべてのコマンドを一覧表示します |

日常の変更では、影響を受けるファイルだけをチェックすれば十分です。たとえば `pnpm exec vitest run tests/logic/devices.test.ts` です。`pnpm check` はすべてのチェックとビルドを実行するため、リリース前に使うのに向いています。

**PostgreSQL または MySQL でテストを実行する**

テストはデフォルトで SQLite 上で実行されます。データベースのテストを PostgreSQL または MySQL サーバーで実行するには、`NOCOBASE_TEST_DB_DIALECT` を設定します。

| 値 | 接続情報の読み取り元 | 各テストの実行先 |
| --- | --- | --- |
| `postgres` | `PGHOST`、`PGPORT`、`PGUSER`、`PGPASSWORD`、`PGDATABASE` | それぞれのスキーマ |
| `mysql` | `MYSQL_HOST`、`MYSQL_PORT`、`MYSQL_ADMIN_USER`、`MYSQL_ADMIN_PASSWORD` | それぞれのデータベース |

例：`NOCOBASE_TEST_DB_DIALECT=postgres pnpm exec vitest run tests/logic/approver-range.test.ts`

**API ドキュメントと API キー**

NocoITAM のすべての API は API ドキュメントに宣言されています。

- OpenAPI ドキュメント：`<アプリのアドレス>/api/swagger`
- 操作できる Swagger ページ：`<アプリのアドレス>/api/swagger/docs`。ローカル開発では通常 `http://127.0.0.1:13000/main/api/swagger/docs` です

リクエストには、ログイン後のセッションを使うことも、リクエストヘッダーに `x-api-key` を付けることもできます。各メンバーは **システム設定 › API keys** で自分のキーを管理し、キーは作成者の名前と権限で API にアクセスします。

NocoITAM の API は `/api/itam/` の下にあります。たとえば `/api/itam/devices` です。成功すると `{ data }` を返し、エラーのときは共通のエラー構造を返します。
