---
title: NocoITAM について
description: NocoITAM は NocoBase 3 で開発されたオープンソースの IT 資産管理システムです。デバイス、在庫、ソフトウェアの利用権を調達から廃棄まで管理し、Agent が IT チームによる発注の承認、MDM の差異の整理、新入社員のデバイス準備を支援します。
---

<figure class="crm-banner itam-banner">
<div class="cb-text">
<img src="https://static-docs.nocobase.com/v3/apps/itam/nocoitam-logo.svg" alt="NocoITAM" width="152" height="22">
<p><span>エージェントが先回りし、</span><span>IT 資産は<b>いつも整然と</b></span></p>
</div>
<img class="cb-art" src="https://static-docs.nocobase.com/v3/apps/itam/nocoitam-banner.svg" alt="" width="640" height="340">
</figure>

NocoITAM は NocoBase 3 で開発された**オープンソースの IT 資産管理システム**です。デバイス、アクセサリ、消耗品、部品、ソフトウェアの利用権を 1 つの台帳で管理し、調達、入荷、割り当て、貸出、修理、棚卸、廃棄までをカバーします。どのレコードにも完全な履歴が残ります。

## Agent と人の役割分担

| Agent | あなたのチーム |
| --- | --- |
| 発注書や廃棄申請が承認に回ると、在庫や未使用のデバイスで間に合うかを確認し、過去の単価や同種の申請と比べて、推奨と承認コメントの下書きを用意する | 承認または却下する |
| 毎晩 Intune と Jamf から同期したあと、台帳と食い違うデバイスを対応案にまとめ、デバイスの担当者または資産管理者に振り分ける | 実行するステップを選ぶ、または保留にする |
| 貼り付けたりアップロードしたりした購入依頼、見積書、納品書を、発注書や入荷フォームに整理する | 確認して保存、入荷する |
| 新入社員のために在庫からデバイスを選び、その理由を書く | 予約、割り当てをする、または別のデバイスに変える |
| 修理や廃棄の申請を診断し、仕入先の見積をもとに修理と交換のどちらがよいかを評価し、修理報告書や引取証明書を読み取る | 修理を続けるか廃棄するかを決め、廃棄を実行する |
| 新しいモデルやソフトウェア製品を作成するとき、仕様やサポート情報を Web で補完する | 確認して保存する |
| 会話の中で質問に答え、変更案を出す | カードで変更案を確定する |

バックグラウンド Agent の提案は、[判断待ち](inbox.md#判断待ち) と関連するレコードであなたの対応を待ちます。人が決めない限り、何も変更されません。Agent があなたの会社について知っていることは、管理者が書く [業務ガイド](agents.md#業務ガイド) に基づきます。

## NocoITAM でできること

- **資産台帳**：1 台ずつ管理する [デバイス](devices.md)、数量で管理する [アクセサリ、消耗品、部品](stock.md)、永続ライセンスとサブスクリプションを含む [ソフトウェアと利用権](entitlements.md)。
- **業務フロー**：承認が必要な [調達](purchases.md)、そして [修理](repairs.md)、[棚卸](audits.md)、[廃棄](disposals.md)。
- **従業員**：従業員が保有する資産、新入社員の受け入れ準備、退職時の回収。[従業員と入退社](people.md) を参照してください。
- **ワークベンチとレポート**：注意すべきリスク、チームの ToDo、10 種類のレポート。[ワークベンチとレポート](workbench-and-reports.md) を参照してください。
- **マスタデータ**：カテゴリ、モデル、ソフトウェア製品、メーカー、仕入先、場所、部署、従業員。[マスタデータ](master-data.md) を参照してください。
- **AI と Agent**：[エージェント](agents.md)、[資産管理エージェントとの会話](assistant.md)、バックグラウンドで働く [承認アシスタント](approval-review.md)、[MDM 差異のフォローアップ](mdm-follow-up.md)、[入社時の提案](onboarding-suggestions.md)、そしてフォームで書類を読み取る [AI で整理](form-capture.md)。
- **デバイス管理プラットフォーム**：Microsoft Intune と Jamf Pro に接続し、シリアル番号で台帳と照合します。[Intune と Jamf の接続](device-sync.md) を参照してください。
- **管理**：[ロールと権限](roles-and-permissions.md)、[業務設定](settings.md)、[インポートとエクスポート](import-and-export.md)、[デモデータ](demo-data.md)。

どのページでも ⌘K（Windows では Ctrl+K）を押すと、すべてのレコードを検索できます。

NocoITAM は自社のサーバーで動作し、選んだ AI モデルを使います。NocoBase のアプリケーションなので、ほかの NocoBase アプリケーションと同じように、[Studio](../../studio/index.md) やコーディングエージェントで変更できます。[二次開発の概要](development.md) を参照してください。

## オンラインで試す

[オンラインデモ](https://solutions.nocobase.com/itam/) では、デモデータ入りの NocoITAM が動いています。開くと自動でログインし、データは読み取り専用で、毎日リセットされます。

自分の NocoITAM をデプロイするには、[はじめる](get-started.md) を参照してください。
