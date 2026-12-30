---
title: NocoSupport とは
description: NocoSupport は NocoBase 3 で開発されたオープンソースの顧客サポートのチケットシステムで、顧客が企業である会社向けです。チケットはメール、顧客ポータル、Web フォーム、API、顧客が使っているチャットツールから届き、Agent がトリアージ、調査、返信の下書きを担当し、何を送るかはあなたのチームが決めます。
---

<figure class="crm-banner support-banner">
<div class="cb-text">
<img src="https://static-docs.nocobase.com/v3/apps/support/nocosupport-logo.svg" alt="NocoSupport" width="167" height="22">
<p><span><b>人とエージェント</b>が協働する</span><span>サポートチケットシステム</span></p>
</div>
<img class="cb-art" src="https://static-docs.nocobase.com/v3/apps/support/nocosupport-banner.svg" alt="" width="640" height="340">
</figure>

NocoSupport は NocoBase 3 で開発された**オープンソースの顧客サポートのチケットシステム**で、顧客が企業である会社向けです。チケットはメール、顧客ポータル、Web フォーム、顧客自身のシステム、そして顧客がもともと使っているチャットツールから届きます。チケットごとに、顧客が購入したサービスに基づいて目標時間を計算し、返信は届いたチャネルにそのまま返します。

## Agent と人の役割分担

| Agent | あなたのチーム |
| --- | --- |
| 新しいチケットが届いたときにタグと優先度を付け、過去 30 日間に同じ問題を報告したチケットを見つける | 必要に応じて変更する、または類似ではないとマークする |
| 同じ会社の最近のチケット、類似チケット、ナレッジベース、関連タスク、許可された GitHub リポジトリを調べ、出典を明記した調査メモを書く | 調査の結論を読み、対応方法を決める |
| 顧客が何を求めているか、誰を待っているか、次に何をすべきかを 2 文で書く | 次のステップに沿って対応する |
| ナレッジベース、内部メモ、調査の結論をもとに返信を下書きし、何を参考にしたかを明記する | そのまま採用する、修正して送信する、または却下する |
| ナレッジベースですでに答えられる質問に回答し、それ以外はサポート担当者に引き継ぐ | まず試行し、基準を満たしたら直接送信をオンにする |
| 顧客のメッセージをあなたの言語に、あなたの返信を顧客の言語に翻訳する | 送信前に訳文を確認する |
| 顧客が何を尋ねているかを毎週まとめ、答えられなかった質問を記録する | ナレッジベースを補う |

Agent は、あなたが許可した資料だけを読みます。顧客に向けた内容は、基準を満たしてからオンにする自動返信を除き、人が送信をクリックしない限り送られません。

## NocoSupport でできること

- **チケット**：[チケット一覧とステータス](tickets.md)、[チケットの対応](ticket-page.md)、サービスごとに計算する [SLA](services-and-sla.md)、自動割り当て。
- **顧客**：[会社と連絡先](customers.md)、顧客が購入したサービス、顧客がチケットを送信してフォローするための [顧客ポータル](customer-portal.md)。
- **コラボレーション**：[タスク](tasks-and-approvals.md)、[承認](approvals.md)、[GitHub、Linear、Jira、NocoBase Studio の項目のフォロー](tasks-and-approvals.md#外部の項目をフォローする)、[受信箱](inbox.md)。
- **ナレッジ**：[ナレッジベース](knowledge.md)、[ナレッジギャップ](knowledge-gaps.md)、[インサイト](insights.md)。
- **AI と Agent**：[Agent ページ](agents.md)、[トリアージと類似チケット](triage-and-grouping.md)、[チケットの調査](investigation.md)、[要約と返信の下書き](summary-and-drafts.md)、[自動返信](auto-reply.md)、[チケットアシスタント](ticket-assistant.md)、[多言語翻訳](translation.md)、[評価](evaluations.md)。
- **コミュニケーションチャネル**：[メール](mail.md)、[Web フォーム](web-form.md)、[Slack、Discord、Teams、Feishu、WhatsApp、WeChat カスタマーサービス](chat-platforms.md)、[API アクセス](api.md)、そして新しいチケットと期限切れのチケットをチームのグループにプッシュする [チケットのプッシュ](ticket-push.md)。概要は [チャネルとグループの紐付け](channels.md) を参照してください。
- **管理**：[ロールと権限](roles-and-permissions.md)、[業務設定](settings.md)、[チケットルール](ticket-rules.md)、[デモデータ](demo-data.md)。

どのページでも ⌘K（Windows では Ctrl+K）を押すと、番号、タイトル、名前でチケット、タスク、承認、会社、連絡先を検索できます。

NocoSupport は自社のサーバーで動作し、選んだ AI モデルを使い、インターフェースは 12 の言語に対応しています。NocoBase のアプリケーションなので、ほかの NocoBase アプリケーションと同じように、[Studio](../../studio/index.md) やコーディングエージェントで変更できます。[二次開発の概要](development.md) を参照してください。

## オンラインで試す

[オンラインデモ](https://solutions.nocobase.com/support/) のサイトでは、デモデータ入りの NocoSupport が動いています。開くと自動でログインし、データは読み取り専用で、毎日リセットされます。

自分の NocoSupport をデプロイするには、[はじめる](get-started.md) を参照してください。
