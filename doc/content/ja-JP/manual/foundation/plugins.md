---
title: プラグイン
metaDescription: System settings › Plugins で有効・プリインストール済み・要注意のプラグインを確認し、CLI による有効化、依存ガードとデータ保持ルール、ローカル Agent でのプラグイン管理・カスタマイズ方法を解説します。
---

**System settings › Plugins**（`/settings/plugins`、`@nocobase/app-plugin-foundation` 提供。旧 `/settings/foundation` および `/settings/capabilities` からも自動リダイレクト）では、アプリに宣言・登録されているすべてのプラグインのバージョンと構成状態を確認し、有効化・修復・更新・無効化用のコマンドをコピーできます。

## 画面で状態確認しコマンドで切り替える理由

従来の管理画面のようにブラウザ上のスイッチだけで動的にオン／オフするのではなく、**NocoBase 3 ではプラグインをアプリのソースコードと依存パッケージの一部として管理します**。有効なプラグインは `package.json` の `dependencies` に記載され、対応する構成ルート（ブラウザ側 `client/plugins.ts`、サーバー側 `server/plugins.ts`、CLI 側 `cli/plugins.ts`）へ静的に登録されるため、Git での履歴管理・型チェック・テスト・デプロイが一貫します。

そのため **System settings › Plugins** 画面自体は直接変更を行わず、次の 2 つの役割を担います。

- **構成ヘルス一覧**：有効済み・プリインストール済み・設定不備のプラグインを一目で把握できます。
- **コマンドアシスタント**：プロジェクトのパッケージマネージャー（`pnpm` / `npm` / `yarn`）に合わせた実行コマンドを、依存順序や無効化ブロック理由とともに自動生成します。

## プラグイン一覧と状態アラートの見方

![System settings › Plugins 一覧画面。上部の要注意アラート、件数付きフィルタータブ、最上位表示の警告理由、Enterprise バッジ、Commands ボタンを表示](/assets/manual/foundation/plugins-list.webp)

### 検索・フィルター・エディションバッジ

- **検索と件数タブ**：表示名またはパッケージ名で検索でき、**All**・**Enabled**・**Not enabled**・**Needs attention** で絞り込めます。一覧は有効済み→未有効の順で並び、注意が必要なプラグインが常に最上位へ表示されます。
- **エディション／ポリシーバッジ**：商用プラグインには **Professional** または **Enterprise**、廃止予定の旧プラグインには **Deprecated** が表示されます。右上の **Refresh** でいつでも最新状態を再読込できます。

### 主な状態と「Needs attention」の修復方法

表示される状態はコマンドラインの `pnpm nocobase plugin inspect <name>` と同一です。

| 画面の状態 | 意味 |
| --- | --- |
| **Enabled** | `dependencies` に宣言され、必要な構成ルートがすべて登録済み |
| **Enabled · Skills only** | Agent Skill のみを提供するパッケージ（`dependencies` 記載で有効） |
| **Not enabled · Preinstalled** | `devDependencies` にプリインストールされ Skill も同期済み。開発時にすぐ有効化でき、本番ビルドには含まれない |
| **Not enabled** | `dependencies` に記載されているが構成ルート未登録 |
| **Enabled / Not enabled · Needs attention** | 登録漏れや必須プラグイン不足があり、行の下に平易な理由を表示 |
| **Can't tell · Rebuild** | CLI 登録情報を記録する前のビルド産物。`pnpm build` し直して再デプロイすると表示可能 |

**Needs attention** になる主な原因は、一部のみ有効（画面 `client`・データ/API `server`・`pnpm nocobase` コマンド `cli` のいずれかが未登録）、有効だが誤って `devDependencies` に入っている、`package.json` の宣言が抜けている、必須プラグインが未有効、の 4 点です。該当行の **Commands** から **Repair** コマンドを実行して再起動すると修復できます。

## プラグインの有効化・更新・無効化・削除

### 未有効・プリインストール済みプラグインを有効化する

**Not enabled** タブから対象プラグインの **How to enable** を開くと、有効化コマンドと注意点が表示されます。

![Enable Knowledge base ダイアログ。コピー可能な pnpm nocobase plugin register コマンドと、ローカル開発・本番反映・データ保持の案内を表示](/assets/manual/foundation/plugins-enable-dialog.webp)

- **必須依存の自動補完**：コマンドは `pnpm nocobase plugin register <name>`（短縮名・完全パッケージ名の両方に対応）です。未有効の必須プラグインがある場合は正しい順序で自動結合されます（例：`pnpm nocobase plugin register agents knowledge`）。任意の連携プラグインは強制有効化せず別記されます。
- **反映とテーブル作成**：ローカル開発は実行後に `pnpm dev` を再起動してページ更新すると反映されます。本番環境は変更をコミットし、`pnpm build --tar` して再デプロイします。必要なテーブルは初回起動時に自動作成されます。

### 更新と安全な無効化

有効済みプラグインの **Commands** を開くと、**Repair**（要注意時のみ）・**Update**・**Disable** がまとめて表示されます。

![Scheduled jobs のコマンドダイアログ。修復・更新コマンドと、アプリ内コードからのインポート検出による無効化ブロック理由および任意依存の注意を表示](/assets/manual/foundation/plugins-commands-dialog.webp)

- **更新**：`pnpm nocobase plugin update <name>`（事前に `--dry-run` で確認可能）を実行すると、更新後にそのプラグインの Agent Skill も自動で再同期されます。
- **データを残した無効化**：`pnpm nocobase plugin unregister <name>` は実行時登録を解除して開発依存として保持します。**既存の業務テーブルやデータは削除されません**。
- **無効化時の安全ガード**：他の有効済みプラグインが必須依存している場合は無効化コマンドを非表示にし、先に無効化すべき順序を案内します。さらにアプリ自身のソースコード（例：`server/config/scheduler.ts`）でインポートが残っている場合も具体的なファイルパスを示して先に削除するよう促します。**任意依存**のみのプラグインはブロックせず、無効化後に失われる機能だけを注意喚起します。

### 完全削除と廃止予定プラグインの保護

- **アンインストール**：開発用 Skill を含めて不要になった場合は、ソースディレクトリで `pnpm nocobase plugin remove <name>` を実行すると登録・依存宣言・`.agents/skills/` 配下の同期済み Skill をまとめて削除できます（過去データのテーブル自体は自動削除されません）。
- **Deprecated プラグインの保護**：**Deprecated** が付いた旧プラグイン（旧承認、旧タスクセンター、旧組織など）は新規プロジェクトでの誤導入を防ぐため既定で `plugin register` が拒否します。既存レガシー互換で明示的に必要な場合のみ `--allow-deprecated` を指定します。

## 権限境界と本番デプロイ時の違い

- **閲覧権限**：メニューと画面を開くにはページアクセス権限、一覧取得には **System › Plugins › View**（`foundation.plugins/read`、読み取り専用・DB クエリなし。スコープ付き API キーにも付与可能）が必要です。
- **ローカル開発 vs デプロイ済み環境**：
  - ローカル `pnpm dev` ではページ更新のたびにソースディレクトリと `package.json` を再読み込みするため、コマンド実行と再起動ですぐ最新化されます。
  - ビルド済み本番環境では「ソースプロジェクトで登録してから再デプロイする」案内が表示され、画面のコマンドをソースリポジトリへコピーして実行・検証・再デプロイします。

## 自然言語で Agent にプラグインを管理・カスタマイズさせる

日常の開発では手動でコマンドを打つ必要はほとんどありません。プリインストール済みプラグインは Skill が同期されているため、ローカル Agent にそのまま依頼できます。

```prompt
現在のアプリで有効化済み・プリインストール済みのプラグインを確認したうえで、Knowledge base プラグインを有効化して Skills を同期し、再起動後にメニューとシステム設定へ正しく表示されることを確認してください。
```

```prompt
Plugins 画面で Scheduled jobs の CLI コマンドが不足していると表示されています。修復コマンドを実行して再起動し、警告が解消されたことを確認してください。
```

組み込みプラグインの画面や API を一部改修したい場合（例：ユーザー一覧に社員番号を追加する）は、`node_modules` を編集せず `pnpm nocobase plugin eject <plugin> --list` で対象ユニットだけを `client/overrides/`・`server/overrides/` へ展開してカスタマイズします。

```prompt
users プラグインで eject 可能な画面と API を確認し、ユーザー一覧と編集ドロワーだけをアプリソースへ展開して「社員番号」項目を追加してください。その他の機能は引き続きプラグイン更新に追従させてください。
```

## 関連ドキュメント

- プラグインがアプリの 4 つの UI 拡張領域へ組み込まれる仕組み：[ページとメニュー](pages-and-menus.md)
- ローカル Agent が既存プラグインを優先再利用する流れ：[基盤機能を Agent で再利用する](../agent/built-in-capabilities.md)
- プラグイン設定画面のアクセス・操作権限：[ロールと権限](roles-and-permissions.md)
- プラグイン変更後の本番ビルドとアップグレード手順：[デプロイ](../operations/deployment/overview.md)・[アップグレード](../operations/upgrade.md)
- 開発者向けの構成ルート管理とプラグイン開発ガイド：[プラグインの管理](../../core/developing-apps/manage-plugins.md)・[最初のプラグインを書く](../../core/extension-development/write-your-first-plugin.md)
