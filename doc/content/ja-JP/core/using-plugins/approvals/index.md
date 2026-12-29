---
title: 承認開発リファレンス
description: アプリ開発者向けの承認リファレンスです。プラグインパッケージと登録、承認センターの入口、公開されている拡張 API、承認ディレクトリのファイル、フック、カスタム操作、カスタムフォームページ、コマンドラインへの入口をまとめています。
deprecated: true
---

承認の使い方と管理はユーザーガイドの[承認](../../../manual/foundation/approvals/overview.md)を参照してください。このセクションは、アプリリポジトリで承認を記述する開発者や、プラグインのコードで承認を拡張する開発者向けです。

## プラグインパッケージと登録

| パッケージ | エディション | 説明 |
| --- | --- | --- |
| `@nocobase/app-plugin-approvals` | コミュニティ版 | 承認のコア: エンジン、承認センター、承認管理、ローカルコマンド。デフォルトのアプリテンプレートに含まれており、登録が必要 |
| `@nocobase/app-plugin-approvals-pro` | プロフェッショナル版 | 商用拡張。コミュニティ版と一緒に登録する: デザイナー、オンラインエージェント、同期コマンド、カスタムフォームページなど |

`pnpm nocobase plugin register approvals`（プロフェッショナル版は `approvals approvals-pro`）は `server/plugins.ts`、`client/plugins.ts`、`cli/plugins.ts` の 3 か所に登録を書き込みます。さらに `server/config/approvals.ts` を作成し、`server/config/index.ts` に `approvals` 設定セクションを登録します。プロフェッショナル版も登録する場合、設定ファイルは `defineApprovalsProConfig()` を使います。コマンドラインの登録ではビルドフックも同時に登録されます。これが欠けているとビルドは成功しますが、成果物に承認定義が含まれません。登録手順は[手動でインストールして登録する](#手動でインストールして登録する)を参照してください。

承認プラグインは、非推奨の `@nocobase/app-plugin-approval`、`@nocobase/app-plugin-task-center` とデータテーブル、ルート、グローバル名を共有しないため、同じアプリにインストールできます。この 2 つのプラグインのデータを読み込んだり移行したりはしません。

## 手動でインストールして登録する

通常はエージェントに任せます。[クイックスタート](../../../manual/foundation/approvals/quickstart.md)を参照してください。自分で行う場合は次の手順に従います。

デフォルトのアプリテンプレートにはコミュニティ版の承認パッケージが含まれていますが、自動では有効になりません。アプリのルートディレクトリで次を実行します。

```bash
pnpm nocobase plugin register approvals
```

このコマンドはサーバー、クライアント、コマンドラインの 3 か所に登録を書き込み、承認の設定ファイル `server/config/approvals.ts` を作成して `server/config/index.ts` に登録し、承認のスキルをアプリリポジトリに同期します。どのファイルが変更されるかを先に確認したい場合は `--dry-run` を付けます。

<span class="edition-badge professional" title="プロフェッショナル版およびエンタープライズ版で利用可能">プロフェッショナル版+</span>

デザイナーやオンラインエージェントなどのプロフェッショナル版の機能を使う場合は、次の 2 ステップで登録します。プロフェッショナル版のパッケージは NocoBase の商用パッケージ用認証済みレジストリーからインストールされるため、コマンドを実行するマシンで先に[認証済みレジストリーを設定](../../developing-apps/overview.md#商用パッケージの認証済みレジストリーを設定する)してください。

1. デザイナーのコードエディターが使うパッケージをインストールします。これらはアプリ自身のクライアントで動作するため、アプリの依存関係に記載しておきます。pnpm は不足している peer 依存関係をデフォルトで自動インストールしますが、自動インストールを無効にしている場合、記載がないとクライアントのビルドが失敗します。

   ```bash
   pnpm add @codemirror/commands @codemirror/lang-javascript @codemirror/lang-json @codemirror/language @codemirror/merge @codemirror/search @codemirror/state @codemirror/view @lezer/highlight
   ```

2. 2 つのプラグインを 1 つのコマンドで登録し、コミュニティ版を先に書きます。

   ```bash
   pnpm nocobase plugin register approvals approvals-pro
   ```

   コミュニティ版をすでに登録しているアプリでも同じコマンドを使います。`server/config/approvals.ts` がプロフェッショナル版の設定に切り替わります。このファイルを変更している場合、コマンドはファイルを残して通知します。[コマンドラインと設定](cli.md#設定項目と環境変数)に従って、手動で `defineApprovalsProConfig()` に変更してください。

登録すると、アプリには次の内容が入ります。足りないものがあれば、登録コマンドをもう一度実行します。

| 場所 | 確認すべき内容 | 欠けている場合 |
| --- | --- | --- |
| `package.json` | `dependencies` に `@nocobase/app-plugin-approvals` がある（プロフェッショナル版は `@nocobase/app-plugin-approvals-pro` も） | デプロイ時にプラグインがインストールされない |
| `server/plugins.ts`、`client/plugins.ts` | 両方に承認プラグインが登録されている。プロフェッショナル版は両方にプロフェッショナル版プラグインも登録されている | 承認センター、承認管理、承認 API がない。プロフェッショナル版の機能が片側でしか有効にならない |
| `cli/plugins.ts` | `@nocobase/app-plugin-approvals/cli` が登録されている（プロフェッショナル版は `@nocobase/app-plugin-approvals-pro/cli` も） | `approvals` コマンドがない。ビルドは成功するが、成果物に承認定義が含まれない |
| `server/config/approvals.ts`、`server/config/index.ts` | 前者が `defineApprovalsConfig()`（プロフェッショナル版は `defineApprovalsProConfig()`）をエクスポートし、後者に `approvals` が登録されている | `config check` が `approvals` の設定を認識しない。プロフェッショナル版は起動時に不足している設定項目を報告する。上の登録コマンドをもう一度実行すると補われる |

アプリを再起動すると反映されます。

## 承認センターの入口

承認センター（`/approvals`）はデフォルトでメインメニューに表示され、未処理の件数が付きます。調整が必要な場合は、アプリのクライアント設定で変更します。

- `appMenu` で `hide('@nocobase/app-plugin-approvals:approvals')` を使うと、メインメニューの入口を非表示にできます。
- `client/config/header-menu.ts` に `headerAction('approval-flows-todo')` を追加すると、ヘッダーに ToDo ボタンが表示されます。数字は未処理のタスク数です。

承認管理は `/settings/approvals` にあり、ロールにこのページを開く権限が必要です。さらに、**Flows** タブ（`/settings/approvals/flows`）とデザイナーには「View approval flows」、**Items** タブ（`/settings/approvals/items`）には「View all approvals」が必要です。

## 拡張 API

| エントリー | エクスポート | 用途 |
| --- | --- | --- |
| `@nocobase/app-plugin-approvals/hooks` | `defineHook` | 承認ディレクトリの `hooks/*.ts` でフックを宣言する。[フックと通知イベント](hooks.md)を参照 |
| `@nocobase/app-plugin-approvals/server` | `registerApprovalAction` | カスタム承認操作を登録する。[承認操作](actions.md#カスタム承認操作を追加する)を参照 |
| | `registerApprovalNoticeEvent` | カスタム通知イベントを登録する。[カスタム通知イベント](hooks.md#カスタム通知イベント)を参照 |
| | `defineApprovalFunction`、`approvalFunctionsToken` | フックから呼び出せるサーバー側の関数を定義して登録する。[サーバー側の関数を呼び出す](hooks.md#サーバー側の関数を呼び出す)と[外部サービスを呼び出す](hooks.md#外部サービスを呼び出す)を参照 |
| | `defineApprovalsConfig` | `server/config/approvals.ts` で `approvals` 設定セクションを定義する。プラグインの登録時に自動生成される。[設定項目と環境変数](cli.md#設定項目と環境変数)を参照 |
| `@nocobase/app-plugin-approvals/client` | `registerApprovalActionButton` | カスタム操作のボタンを登録する |
| | `ApprovalTaskBoxView`、`useTaskCounts` | 拡張ページで承認センターのリストと件数を再利用する |

拡張はプラグインの Provider で登録します。ボタン、操作、通知イベントの登録関数は登録解除用の関数またはハンドルを返すので、終了時に呼び出します。サーバー側の関数はアプリのコンテナーとともに解放されるため、登録解除は不要です。承認のページや API を上書きする必要はありません。

## このセクションの内容

| ページ | 内容 |
| --- | --- |
| [承認ディレクトリのファイル](files.md) | `approvals/<key>/` の各ファイルの形式とテストケース |
| [フックと通知イベント](hooks.md) | フックのタイミングと書き方、業務データの読み書き、外部サービスの呼び出し、組み込みの通知イベント、カスタム通知イベント |
| [承認操作](actions.md) | 立場ごとに使える組み込みの操作と設定項目、カスタム承認操作の追加とテスト |
| [カスタムフォームページ](form-pages.md) | プロフェッショナル版: `steps/*.tsx` でステップのフォームページを書く |
| [コマンドラインと設定](cli.md) | ローカルコマンドとアプリ CLI コマンド、`config.yml` の設定項目、権限、エラーコード |
