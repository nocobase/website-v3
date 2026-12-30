---
title: NocoCRM とは
description: NocoCRM は NocoBase 3 で開発されたオープンソースの営業 CRM です。リード、商談、顧客、承認を管理し、複数の Agent が営業担当者による顧客フォロー、商談の準備、機会の発見を支援します。
---

<figure class="crm-banner">
<div class="cb-text">
<img src="https://static-docs.nocobase.com/v3/apps/crm/nococrm-logo.svg" alt="NocoCRM" width="149" height="22">
<p>営業チームに、<span><b>24 時間</b>働くエージェントチームを</span></p>
</div>
<img class="cb-art" src="https://static-docs.nocobase.com/v3/apps/crm/nococrm-banner.svg" alt="" width="640" height="340">
</figure>

NocoCRM は NocoBase 3 で開発された**オープンソースの営業 CRM** です。リード、商談、会社、連絡先、タスク、承認を管理し、複数の Agent が営業担当者による顧客フォロー、商談の準備、機会の発見を支援します。NocoCRM はそのまま使うことも、必要に応じて拡張開発することもできます。

## Agent と人の役割分担

| Agent | あなたのチーム |
| --- | --- |
| 新しいリード、顧客からのメール、タスクの完了、承認の結果など、何か起きたときにリードや商談をフォローし、次の一手を提案する | 提案ごとに採用、無視、調整する |
| 次のメールを下書きし、次のタスクを計画する | メールを送り、タスクを完了し、やり取りの内容を記録する |
| 貼り付けたメールやメモを新規レコードのフォームに整理し、会社の情報を Web で補完する | フォームを確認してレコードを作成する |
| 承認申請ごとに分析と推奨を用意する | 承認または却下する |
| 打ち合わせの前に、要点、質問、リスクを準備する | 打ち合わせをする |
| 顧客企業の資金調達、採用、経営陣の交代、リスクを見守る | それを機にフォローするかを決める |
| 会話の中で質問に答え、変更を提案する | 変更を確定する |

提案は [判断待ち](inbox.md) とレコードのタイムラインであなたの対応を待ちます。Agent があなたの会社について知っていることは、管理者が書く [業務ガイダンス](agents.md#業務ガイダンス) に基づきます。

## NocoCRM でできること

- **営業レコード**：重複検出、統合、コンバート、プールに対応した [リード](leads.md)、ステージごとに進める [商談](opportunities.md)、Web で見つけたニュースを添えた [会社と連絡先](companies-and-contacts.md)、リマインダー付きの [タスク](tasks.md)、値引きや条件のための [承認](approvals.md)。
- **ホームとレポート**：今日対応が必要なこと、パイプライン、予測、チームの実績。[ホームとレポート](overview-and-reports.md) を参照してください。
- **AI と Agent**：[Agents の管理](agents.md)、[営業エキスパートとの会話](assistant.md)、そして 6 つのバックグラウンド Agent（[リードのフォローアップ](lead-follow-up.md)、[商談のフォローアップ](opportunity-follow-up.md)、[承認レビュー](approval-review.md)、[タスク準備](task-preparation.md)、[会社のシグナル](company-signals.md)、[フォーム整理](form-capture.md)）。
- **コミュニケーションチャネル**：[メール](mail.md) と [WhatsApp](whatsapp.md) の会話を、関連するレコードに表示します。
- **管理**：[ロールと権限](roles-and-permissions.md)、[業務設定](settings.md)、[カスタム項目](custom-fields.md)、[インポートとエクスポート](import-and-export.md)、[デモデータ](demo-data.md)。

NocoCRM は自社のサーバーで動作し、選んだ AI モデルを使います。NocoBase のアプリケーションなので、ほかの NocoBase アプリケーションと同じように、[Studio](../../studio/index.md) やコーディングエージェントで変更できます。[拡張開発の概要](development.md) を参照してください。

## オンラインで試す

[オンラインデモ](https://solutions.nocobase.com/crm/) では、デモデータ入りの NocoCRM が動いています。開くと自動でログインし、データは読み取り専用で、毎日リセットされます。

自分の NocoCRM をデプロイするには、[はじめる](get-started.md) を参照してください。
