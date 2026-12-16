---
title: API キー
metaDescription: NocoBase 3 の API キー基盤を解説：個人キーとシステムキーの使い分け、最小権限での発行・ローテーション・失効、メンバーキー監査、および有効期限・未使用自動無効化ルールの設定方法を紹介します。
---

**API キー**基盤は標準有効な `@nocobase/app-plugin-api-keys` プラグインにより提供され、CI/CD パイプライン、定期スクリプト、BI 連携、外部システム統合、ヘッドレスな[アプリ CLI](../agent/app-cli.md) 実行など、ブラウザ対話のない呼び出しで `x-api-key` ヘッダーによる認証を行います。

- **個人キー管理**：**Personal settings › Integrations › API keys**（`/me/api-keys`）
- **システムキー・監査・ルール管理**：**System settings › Accounts & permissions › API keys**（`/settings/api-keys`）

## 個人キーとシステムキーの使い分け

NocoBase 3 では「退職で本番連携が止まる」「個人アカウントの強いキーをチームで使い回す」といった事故を防ぐため、API キーを 2 種類に明確分離しています。

| 比較項目 | 個人キー（Personal keys） | システムキー（System keys） |
| --- | --- | --- |
| **管理場所** | Personal settings › Integrations › API keys（`/me/api-keys`） | System settings › Accounts & permissions › API keys（`/settings/api-keys`） |
| **実行権限** | 本人として実行：**本人の現行権限 ∩ キーに選択した権限範囲** | 独立したシステム主体として実行。**所有者の個人権限は引き継がない** |
| **退職・無効化時の挙動** | メンバー無効化・削除で自動停止、ロール縮小にも即時追従 | 期限通知を受ける **Owner** を指定するが、**Owner が退職・無効化されても動作継続** |
| **主な用途** | 個人スクリプト、外部エージェント用の制限付き[アプリ CLI](../agent/app-cli.md) 認証、一時検証 | BI 集計同期、ERP/CRM 連携、チーム共有 CI/CD・本番自動化 |

## 個人キー：操作単位の最小権限で発行する

サインイン済みのメンバーは **Personal settings › Integrations › API keys** の **New key** から、名称・有効期限・許可操作（**Read only** プリセットやモジュール単位の操作／レコード範囲）を選んでキーを発行します。

![Personal settings › Integrations › API keys で発行済みの制限付き個人 API キー、マスクされたプレフィックス、有効期限、Rotate と Revoke 操作を確認する](/assets/manual/foundation/api-keys-personal.png)

運用上の重要なルールは次のとおりです。

- **平文シークレットの表示は 1 回限り**：発行またはローテーション直後にのみ完全なキーが表示されるため、シークレット管理ツールや CI 環境変数へ保存してください。以降はマスク済みプレフィックス（例：`FnLKSA…`）のみ表示されます。
- **発行後の権限拡大不可＆厳格な交差**：選択した権限は作成後に広げられず、所有者の現行ロール権限を超えることもありません。`humanOnly` 操作は制限付きキーから呼び出せません。
- **ローテーションと即時失効**：**Rotate** で権限設定を保ったまま新シークレットへ切り替え（旧値は即時失効）、不要になったら **Revoke** で完全に破棄できます。
- **キーでキーを管理できない**：API キーの作成・ローテーション・削除は必ず人のブラウザログインセッションが必要です。

## システムキー：本番外部連携のための長期認証情報

管理者は **System settings › Accounts & permissions › API keys** の **New system key** から、特定個人に依存しないシステムキーを作成できます。

![System settings › Accounts & permissions › API keys で外部連携用システムキーの Owner、マスク済みプレフィックス、権限サマリー、有効状態、残存期間を管理する](/assets/manual/foundation/api-keys-system.png)

- **Owner（連絡先担当者）**：期限切れ前通知やアラートの受信専用であり、キー自体は Owner の権限を継承しません。
- **細かな業務操作・管理設定の指定**：BI 同期向けに `Support tickets › View` のみ許可するなどモジュール単位で指定でき、高リスク操作には `Sensitive` が明示されます。
- **ライフサイクル管理と診断**：削除せずに **有効／無効化**、同一 ID・権限を保った **ローテーション**、イベント履歴の確認ができ、[ロールと権限 › 権限チェック](roles-and-permissions.md#権限チェックと構成ヘルス診断)から実効権限を直接診断できます。

## メンバーキー監査とグローバルルール

**System settings › API keys** 右上の `…` メニューから、組織全体向けの 2 つの統制画面へ移動できます。

### 1. Review member keys（メンバーキーの監査）

全メンバーが発行した個人キーを一覧表示し、**All**・**Same as member**・**Unused for 90 days** で絞り込めます。管理者は所有者・権限範囲サマリー・最終利用日時を確認でき（平文キーは非表示）、権限過多や長期間未使用のキーをその場で失効させられます。

### 2. Key rules（キー作成・運用ルール）

今後新規作成・ローテーションされるキーに対する全社ポリシーを定めます（既存キーはローテーションされるまで元の期限を維持）。

![System settings › Accounts & permissions › API keys › Key rules で本人同権キーの可否、最長・既定有効期限、未使用キーの自動無効化ルールを設定する](/assets/manual/foundation/api-keys-rules.png)

- **個人キー権限ポリシー**：既定で **Allow members to create keys with all their permissions** はオフになっており、新規個人キー作成時に必ず操作範囲を明示選択させます。
- **最長・既定の有効期限**：制限付き個人キーの最長日数（`30 / 90 / 180 / 365 days / No limit`）と初期選択値（既定 `90 days`）を制御します。
- **未使用キーの自動無効化**：`30 / 60 / 90 / 180 days` 未使用の個人・システムキーを自動無効化でき、無効化の 1 週間前に所有者へ通知されます。

## 呼び出し例

スクリプトや CI からは `x-api-key` ヘッダーにキーを指定します（URL プレフィックスは環境に合わせて調整）。

```bash
# 権限保護された業務 API を直接呼び出す
curl -H "x-api-key: <your-api-key>" https://your-app.example.com/main/api/support-tickets

# ヘッドレス CI でアプリ CLI と組み合わせて実行する
export NOCOBASE_APP_SERVER=https://your-app.example.com/main
export NOCOBASE_APP_API_KEY=<your-api-key>
nocobase-app support-tickets list --json
```

## エージェント協働時の活用

ローカルエージェントに外部スクリプトや連携向けの新規業務 API を追加させる際は、「制限付き API キー（scoped keys）によるアクセスを許可し、行レベルデータ範囲を適用すること。高リスク操作は `humanOnly` としてキー呼び出しを禁止すること」と伝えてください。エージェントが `nocobase-app-plugin-api-keys` と `nocobase-app-plugin-authorization` Skill に従って実装すると、該当操作が個人キー・システムキー両方の選択一覧へ自動で現れます。

## 関連ドキュメント

- ロール操作権限・行レベル範囲の設定と API キー実効権限の診断：[ロールと権限](roles-and-permissions.md)
- CI や外部端末で API キー環境変数とアプリ CLI を連携する：[アプリ CLI](../agent/app-cli.md)
- 開発者向けの設定・ルート設計ガイド：[開発 › API キー](../../core/using-plugins/authentication/api-keys.md)
