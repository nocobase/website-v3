---
title: "カスタマイズ"
description: 自社の業務に合わせて NocoITAM を調整します。画面で変えられること、ページ、権限、フロー、Agent を変えるときに触るコードを説明します。
---

多くの調整は画面で行え、コードを変える必要はありません。コードを変える必要がある場合は、コーディングエージェントに任せることをおすすめします。リポジトリの `AGENTS.md` に従って、細部とチェックまで仕上げてくれます。フィールドの変更やテーブルの追加は [データモデル](data-model.md#データモデルを変更する) を参照してください。

**画面で変えられること**

| 変えたいこと | 変更する場所 |
| --- | --- |
| ある種類の資産に記録する項目を増やす | **マスタデータ › カテゴリ**：カテゴリの **拡張フィールド** を編集します |
| 新入社員の標準構成 | **マスタデータ › 部署**：部署と役職ごとの **入社キット** |
| 番号の形式、通知の日数、通貨、タイムゾーン | **システム設定 › 資産管理の設定 › 一般**。[業務設定](settings.md) を参照してください |
| 発注書と廃棄を誰が承認できるか | **システム設定 › 資産管理の設定 › フロー** |
| MDM の接続と照合ルール | **システム設定 › 資産管理の設定 › MDM**。[Intune と Jamf の接続](device-sync.md) を参照してください |
| 各メンバーのロールと、各ロールでできること | **システム設定 › ユーザー管理** と **システム設定 › Roles & permissions**。[ロールと権限](roles-and-permissions.md) を参照してください |
| 自社のルール、標準構成、予算、更新サイクル | **エージェントチーム › 業務ガイド**。すべての Agent がこれに従います |
| AI の作業方法 | **システム設定 › AI › スキル**。変更するとすぐに反映されます |
| バックグラウンドの Agent をいつ自動実行するか | **エージェントチーム › エージェントの作業** のスイッチ |
| どのモデルを使うか | **システム設定 › AI › モデル** で一覧の最初にある有効な対話モデル |
| AI が書く言語 | **システム設定 › 資産管理の設定 › 一般** の **AI の作業言語** |

変更した組み込みスキルは、アップグレードしても更新されなくなります。変更していないスキルは、新しいバージョンの起動時に新しい内容に更新されます。

**コードを変える前のルール**

- **文言は翻訳を通す**：画面のすべての文字列は `client/locales/` に置き、12 言語でそれぞれ 1 ファイルです。[多言語化](../../core/developing-apps/localization.md) を参照してください。
- **API は自分で安全性を確保する**：新しく追加する `/api` の API は、ログインと権限のチェックを自分で行い、API ドキュメントに宣言し、共通のエラー構造を使います。業務ロジックは `server/providers/itam/` のサービスに置きます。[HTTP ルートと API](../../core/developing-apps/apis-and-services.md) と [認証、権限、データ範囲](../../core/developing-apps/authentication-and-permissions.md) を参照してください。
- **テストは `tests/` に置く**：API は、ログイン済み、未ログイン、権限なしの 3 つのケースをテストします。

**ページを追加する**

1. `client/pages/itam/` にページのコンポーネントを作成し、default export します。書き方は [ページ、ルート、ナビゲーション](../../core/developing-apps/pages-routes-and-navigation.md) を参照してください。
2. `client/routes.ts` でルートと、メニューでの位置を宣言します。メニュー項目のあるページは自動的にページの付与の対象になり、ルート名で識別されます。
3. サーバーのデータが必要な場合は、`server/routes/itam/` に API を追加し、業務ロジックはサービスに置きます。
4. IT のロールにページを見せる：既存のシステムのロールの付与は書き換えられません。ページを `server/providers/itam/reconcile-grants.ts` の `ADDED_PAGES` に追加すると、起動時に自動で補われます。管理者が **システム設定 › Roles & permissions** でチェックを入れることもできます。

**権限とフローを調整する**

- **新しい業務操作**：`server/providers/itam/collections.ts` のこのテーブルの `actions` に追加し、ロールの設定ページの一覧（`client/pages/settings/permission-workspace.ts`）と付与のタイトルの文言にも追加します。そうしないと、誰もその操作を付与できません。
- **ステータスと遷移**：`server/lifecycles/` で定義されています。既存のレコードは第 1 版の定義を参照しているため、ステータス、遷移、条件を変えるには新しいバージョンを追加し、第 1 版は変更しないでください。
- **2 つの業務ロールの既定の権限**：初回のインストール時にシードデータが一度だけ書き込み、以後の起動では書き換えません。権限を変更したら `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts` を実行します。業務の権限をすべてのログインユーザーに付与したり、組み込みのメンバーロールを広げたりしないでください。

**Agent を変更する**

| 変えたいこと | 場所 |
| --- | --- |
| 組み込みスキルの初期内容 | `ai/skills/<名前>/SKILL.md`。公開済みのスキルを変更したときは、置き換えられたバージョンのハッシュを `server/providers/itam-agents/shipped-skills.ts` に追加します。こうすると、変更されていないインストール済みのスキルだけが自動で更新されます |
| 資産管理エージェントの指示とツール | `server/providers/itam-agents/`：基本の指示は `preset.ts`、作業方法は `skill.ts`、ツールは `assistant.ts`、照会は `reads.ts` |
| バックグラウンドの Agent の指示 | 共通のルールは `server/providers/itam-agents/work-agents.ts`。承認アシスタントは `server/providers/itam/approval-review.ts`、MDM 差異のフォローアップは `device-sync-followup.ts` |
| 「AI で整理」、診断、書類の読み取り | `server/providers/itam/ai-reading.ts` |
| 計画に含められる操作 | `server/providers/itam/ai-writes.ts` と `server/routes/itam/ai-records.ts` |

承認アシスタントと MDM 差異のフォローアップには、それぞれ評価用のテストケースがあります（`server/providers/itam/evals/`）。スキルや指示を変更したりモデルを替えたりする前に、資産管理の設定の権限を持つアカウントで `POST /api/itam/ai/evals/approval-review` または `POST /api/itam/ai/evals/device-sync` を呼び出します。現在の既定の対話モデルですべてのケースを実行し、合格した数と各ケースの問題点を返します。

どのように変更しても、Agent によるデータの書き込みは必ず計画か提案を経て、人が確認してから実行されます。Agent が見られるデータも、現在のユーザーと同じです。詳しくは [Agent チーム](agents.md) を参照してください。
