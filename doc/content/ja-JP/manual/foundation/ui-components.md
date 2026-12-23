---
title: UI コンポーネントライブラリ
metaDescription: "NocoBase UI Library と既定テンプレートの関係を解説：shadcn Registry でソース配布される業務コンポーネント・ブロックを Coding Agent が自動検索・導入・組み合わせて画面を構築する仕組み。"
---

**[NocoBase UI Library](https://ui.nocobase.com/)** は、業務システム向けに設計された公式フロントエンドコンポーネントおよび業務ブロック集で、**shadcn Registry** 形式で配布されます。ブラックボックスな npm 依存ではなく、**読める・編集できる React ソースコード**をプロジェクト内へ直接取り込むため、Coding Agent が画面を素早く組み立て、業務に合わせて細部まで自由に調整できます。

- **オンラインプレビュー**：**[ui.nocobase.com](https://ui.nocobase.com/)** でデスクトップ・タブレット・モバイル幅やライト／ダークテーマを切り替えながら全コンポーネントを操作確認できます。

![NocoBase UI Library プレビュー画面：左側に Agents・承認・認証・権限・Data Table などの分類、上部に shadcn インストールコマンドとマルチデバイス切替を表示](/assets/manual/foundation/ui-library-overview.webp)

## 既定テンプレートとの関係

[アプリ画面の見方](../start/app-interface.md)や[ページとメニュー](pages-and-menus.md)で紹介した「既定テンプレート」は、**この UI コンポーネントライブラリを使って組み立てられた出発点**です。新規作成したアプリには最初から以下が含まれています。

- **アプリ外枠とページ骨格**：4 領域の `AppLayout` に加え、`client/components/` に `PageContainer`、`PageHeader`、`DataTable`、`RouteDialog`、`RouteDrawer`、`RouteChildPage` を同梱。
- **よく使う業務ブロック**：認証フォーム・分割ログインレイアウト、デバイス承認、ファイルアップロード・一覧・プレビュー部品（`client/extensions/`）。
- **基本部品とテーマ変数**：shadcn 基本コンポーネント（`client/components/ui/`）と、[外観](appearance.md)に連動するライト／ダーク CSS 変数。
- **設定済み Registry と MCP**：`components.json` に `@nocobase` Registry（`https://ui.nocobase.com/r/{name}.json`）と開発スキル・shadcn MCP サーバーが設定済みのため、Coding Agent がそのまま追加ブロックを検索・導入できます。

外枠も部品も**すべて自プロジェクト内のソースコード**なので、既定レイアウトに縛られることはありません。上段ナビへの変更や独自 HTML プロトタイプからの再構築も、そのまま Coding Agent に依頼できます。

## 収録されている主な業務アセット

shadcn 基本コンポーネントに加え、[NocoBase UI Library](https://ui.nocobase.com/) では業務で頻出する高レベル部品を提供しています。

| カテゴリ | 主なコンポーネント・ブロック | 主な用途 |
| --- | --- | --- |
| **ページ骨格・データ表示** | `PageContainer`、`PageHeader`、`DataTable`、`RouteDialog`、`RouteDrawer`、レコードリンク | 統一感ある一覧画面・検索フィルター・モーダル／ドロワー編集・詳細画面 |
| **業務 Agent UI** | `Agent Chat`、`Agent Queue`、`Agent Run History`、`Agent Composer`、`Agent Picker` | チャットパネル、Agent 実行キュー、実行履歴、独自入力欄の業務画面組み込み |
| **承認・業務フロー** | `Approval UI`（進捗・タイムライン・操作バー）、`Lifecycle` ステータスバー | 申請詳細画面での承認ステップ表示・履歴・操作バー構築 |
| **認証・権限** | 認証フォーム、ログイン方式切替、中央／分割ログイン画面、デバイス承認、権限エディター、ロール一覧 | 自社ブランドに合わせたログイン画面や権限マトリクス UI の組み込み |
| **ファイル・受信箱・タスク** | ファイルアップロード／プレビュー、アプリ内受信箱、通知配信ログ、タスクセンター | 契約書や受注へのファイル添付プレビュー、通知・非同期タスク入口の統合 |

## Coding Agent による自動検索・導入と組み立て

日常の業務開発でコンポーネント名やコマンドを覚える必要はありません。Coding Agent は次の流れで活用します。

1. **既存コンポーネントを優先再利用**：まず `client/components/` のテーブル・見出し・ダイアログを再利用し、アプリ全体のデザイン・テーマ・余白を自然に統一します。
2. **必要な業務ブロックを都度追加**：承認タイムラインやファイルプレビュー、Agent キューなどが必要になると、MCP / `@nocobase` Registry からソースを `client/components/` や `client/extensions/nocobase-<名前>/` へ追加し、多言語リソースとルートを接続します。
3. **実データ接続と自由なカスタマイズ**：UI ブロック自体は表示と操作のみを担います（たとえば `Approval UI` は承認エンジンを兼ねず、ボタン非表示もサーバー側権限チェックの代わりにはなりません）。Coding Agent がバックエンド API と[ロールと権限](roles-and-permissions.md)へ接続したうえで、要望に合わせてソースを自由に調整します。

## 自然言語で Coding Agent に画面構成や調整を依頼する

```prompt
「購買契約」の詳細画面に承認進捗バー、承認タイムライン、添付ファイルのアップロード・プレビュー欄を追加してください。プロジェクト既存部品と NocoBase UI Library の承認・ファイルブロックを優先再利用し、既存の契約承認とファイルストレージ API に接続してライト／ダークテーマ両対応にしてください。
```

```prompt
高密度な運用向けテーブルにしたいので、DataTable の行高をややコンパクトにし、ヘッダーを固定して一覧画面共通の上部フィルターバーを整えてください。まず受注一覧ページに適用して確認させてください。
```

## 関連ドキュメント

- 既定テンプレートの 4 領域とメニュー構成：[ページとメニュー](pages-and-menus.md)
- ブランド・既定テーマ・サイドバー設定：[外観](appearance.md)
- HTML プロトタイプから画面を仕上げる手順：[AI で開発 › 開発フロー](../agent/workflow.md)
- 開発者向けコンポーネント規約とレイアウト詳細：[開発 › UI コンポーネントと操作](../../core/developing-apps/pages-and-interactions.md) · [開発 › ページレイアウト](../../core/developing-apps/page-layouts.md)
