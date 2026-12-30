---
title: 拡張開発
description: NocoReach のソースの構成、データモデル、よく使うコマンド、カスタマイズの入口、API ドキュメントを紹介します。
---

NocoReach は完全な NocoBase 3 アプリケーションで、アプリケーションテンプレートの上に独自のテーブル、サービス、API、ページを備えています。ソースはすべて [GitHub リポジトリ](https://github.com/nocobase/NocoReach)にあり、データソース、ページ、ルール、レポートを追加できます。

コードの変更は、Claude Code や Codex などのコーディングエージェントに任せることをおすすめします。リポジトリ直下の `AGENTS.md` に開発の規約があり、`pnpm install` を実行すると、NocoBase 3 の開発用スキルも `.agents/skills/` に同期されます。コードを取得して手元で起動する方法は、[はじめる](get-started.md#run-from-the-source-code)を参照してください。

## コードの構成

NocoReach 独自のコードは、主に次の場所にあります。

```text
client/
  nocoreach-routes.ts          業務ページのルートとメニュー
  pages/                       業務ページ：インサイト、改善機会、タスク、データページ、設定
server/
  nocoreach/                   業務の中核：データソース、日次分析、キーワード、タスクの実行と公開
  nocoreach/demo-data/         デモデータ
  providers/                   業務サービスを NocoBase に接続
  routes/                      HTTP API
  access/                      ロール、権限、招待、API キー
shared/                        クライアントとサーバーで共有するコード
  playbook-catalog.ts          組み込みのプレイブック
  analysis-rule-categories.ts  分析ルールの分類
  event-taxonomy.ts            GA4 イベントを段階に分ける方法
  i18n/                        画面と AI の文章の翻訳
database/main/migrations/      データベースのマイグレーション
collectors/                    Bilibili と Xiaohongshu のコレクター
tests/                         テスト
```

その他のディレクトリは、NocoBase 3 アプリケーションの共通の構成に従います。[プロジェクト構成](../../develop/app/start/project-structure.md)を参照してください。

## データモデル

業務用のテーブルは、コードでは `nr`、データベースでは `nr_` で始まります。主なテーブルは次のとおりです。

| テーブル | 内容 |
| --- | --- |
| `nrTasks` | タスク |
| `nrSnapshots` | 各データソースから同期したデータと分析結果 |
| `nrSyncJobs`、`nrSyncPartitions` | 同期ジョブとその進み具合 |
| `nrKeywordRuns`、`nrKeywordCandidates` | キーワード調査とその結果 |
| `nrPageDays` | ページごとの日別のトラフィックと検索のデータ |
| `nrProjectMembers`、`nrMemberInvitations` | プロジェクトのメンバーと招待 |
| `nrVariables` | 設定と暗号化した認証情報 |

テーブルを変更するには、マイグレーションを追加し、公開済みのものは変更しません。[データベースのマイグレーション](../../develop/app/database/migrations.md)を参照してください。これらのテーブルのデータには独自の構造と検証があるため、データベースに直接書き込まず、サービスまたは API を通じて書き込みます。

## よく使うコマンド

| コマンド | 内容 |
| --- | --- |
| `pnpm dev` | サーバーとクライアントをホットリロード付きで起動する。未実行のマイグレーションは起動時に実行される |
| `pnpm build` | `dist/` にビルドする |
| `pnpm start` | ビルドしたものを起動する |
| `pnpm test` | `tests/` のテストを実行する |
| `pnpm typecheck` | クライアントとサーバーの型をチェックする |
| `pnpm lint` | コードを静的に検査する |
| `pnpm check` | すべてのチェック、テスト、ビルドを実行する。リリース前に適している |
| `pnpm nocobase db apply` | アプリケーションを起動せずに、未実行のマイグレーションとシードを実行する |

日常の変更では、関係するテストだけを実行すれば十分です。たとえば `pnpm exec vitest related --run server/nocoreach/signals.ts` のように実行します。

## よくあるカスタマイズ

多くの調整にコードは必要ありません。[分析ルール](daily-analysis.md)、[プレイブック](playbooks.md)、[スキル](skills.md)、[プロジェクトナレッジ](project-knowledge.md)、[ロール](members-and-keys.md#custom-roles)、[公開先](publishing-targets.md)は、どれも画面上で変更できます。

コードの変更が必要な場合は、次の場所から始めます。

| やりたいこと | 始める場所 |
| --- | --- |
| ページを追加する | `client/pages/` に作成し、`client/nocoreach-routes.ts` でルートとメニューを宣言する。[ページとメニュー](../../develop/app/client/pages-and-menus.md)を参照 |
| データソースを追加する | `hackernews-source.ts` など、`server/nocoreach/` にある既存の `*-source.ts` を参考にする |
| 組み込みの分析ルールを追加する | `server/nocoreach/` のシグナルのコードと `shared/analysis-rule-categories.ts` |
| 組み込みのプレイブックを変更する | `shared/playbook-catalog.ts` |
| イベントの段階の分け方を変更する | `shared/event-taxonomy.ts` |
| API を追加する | `server/routes/`。ログインと権限のチェックは自分で行う。[ルート](../../develop/app/server/routes.md)と[認可](../../develop/app/server/authorization.md)を参照 |
| 画面の文言を変更する | `shared/i18n/`。[国際化](../../develop/app/client/i18n.md)を参照 |

その他の規約は、リポジトリの [`docs/DEVELOPMENT.md`](https://github.com/nocobase/NocoReach/blob/main/docs/DEVELOPMENT.md) を参照してください。

## API ドキュメント

ログインすると、アプリケーション内で API ドキュメントを読めます。

- OpenAPI ドキュメント：`<アプリケーションの URL>/api/swagger`
- 対話型の Swagger ページ：`<アプリケーションの URL>/api/swagger/docs`（ローカル開発では通常 `http://127.0.0.1:13000/main/api/swagger/docs`）

業務用の API は `/api/nocoreach/<resource>/<action>` にあります。リクエストにはログイン済みのセッションを使うか、`x-api-key` ヘッダーを付けます。[個人キーと組織キー](members-and-keys.md#personal-and-organization-keys)を参照してください。
