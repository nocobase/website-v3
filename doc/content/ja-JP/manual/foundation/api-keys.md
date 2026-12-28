---
title: API キー
metaDescription: NocoBase の個人 API キーとシステムキーの使い分け、最小権限発行とローテーション、メンバーキー監査、全体ルール、よくある認可エラーの対処法を解説します。
---

スクリプト、CI/CD、BI 連携、外部システム、[アプリ CLI](cli-and-mcp.md)、MCP クライアントがブラウザーなしでアクセスするときは、`x-api-key` ヘッダーで **API キー** を渡します。すべてのリクエストは[ロールと権限](roles-and-permissions.md)と同じサーバー側チェックを通過します。

- **個人キー**：**Personal settings › Personal API keys**（`/main/me/api-keys`）
- **管理者画面**：**System settings › API keys**（`/main/settings/api-keys`）

## 個人キーとシステムキーの使い分け

本番の外部システム連携に個人キーを使うと退職と同時に停止し、逆に個人スクリプトへシステムキーを渡すと個人データ範囲の隔離が効かなくなります。

| 比較項目 | 個人キー | システムキー |
| --- | --- | --- |
| **実行主体** | 本人代理：**本人権限 ∩ 選択範囲** | 独立したサービスアカウントと専用権限セット |
| **人員異動の影響** | 停止・削除・権限縮小に連動して自動失効／縮小 | 責任者は期限通知のみ受信、**退職しても稼働継続** |
| **作成後の権限変更** | 不可（新規発行して旧キーを失効） | オンラインで随時変更可、変更履歴を保持 |
| **行レベル範囲** | 本人準拠（個別レコードへさらに絞り込み可） | **All** または **Specific records**（制限ルール適用） |
| **主な用途** | 個人スクリプト、ローカル検証、個人 CLI / MCP | ERP / CRM 連携、BI 同期、本番 CI/CD |

共通の制約：**画面アクセス不可**、**`humanOnly` 操作不可**、**API キーで他のキーを作成・更新・失効することは不可**です。

## 発行・ローテーション・全体ガバナンス

### 個人キー

全ログインユーザーが自分のキーを閲覧・失効でき、作成・ローテーションには **Create personal API keys** 権限が必要です。最小限の操作のみ選択し、作成・ローテーション時に 1 度だけ表示される平文を安全に保管します（紛失時は **Rotate** で再発行）。

### システムキーとメンバーキー監査

管理者は **System settings › API keys** でシステムキーを一元管理し、**Review member keys** タブで高リスクまたは長期未使用の個人キーを一覧・即時失効できます（平文は非表示）。

![System settings › API keys：外部連携向けシステムキー、責任者、変更履歴を管理](https://static-docs.nocobase.com/v3/manual/foundation/api-keys-system-v2.webp)

### 全体キー規則

**Key rules** タブで新規作成・ローテーション時の全社ベースラインを設定します（環境変数や `config.locked` で固定されている場合は読み取り専用）。

![System settings › API keys の Key rules タブ：権限範囲制限、最大／既定有効期限、未使用自動停止を設定](https://static-docs.nocobase.com/v3/manual/foundation/api-keys-rules-v2.webp)

- 既定では「自分と同じ権限」の個人キー作成を禁止し、個別選択を必須化
- 個人キーの最大・既定有効期限（既定 `90` 日）を制限
- 未使用による自動無効化（30〜180 日）を有効化し、1 週間前に通知

## API 呼び出しとエラー対処

```bash
# スコープ付き API キーで公開済みエンドポイントを呼び出す
curl -H "x-api-key: <your-api-key>" https://your-app.example.com/api/orders

# OpenAPI JSON を取得（Swagger UI は /api/swagger/docs）
curl -H "x-api-key: <your-api-key>" https://your-app.example.com/api/swagger
```

| エラー理由 | 原因と対処 |
| --- | --- |
| `401 KEY_EXPIRED` / `KEY_NOT_FOUND` | 期限切れ・失効・停止または所有者アカウント停止。ローテーションや状態を確認 |
| `403 SCOPED_KEY_FORBIDDEN` | 対象 API がスコープキーに未開放。必要なら Coding Agent へ開放を依頼 |
| `403 KEY_SCOPE` | キーに操作が付与されていないか所有者が権限喪失。[権限チェック](roles-and-permissions.md)で確認 |
| `403 KEY_HUMAN_ONLY` | ブラウザー人間限定の高リスク操作。API キーからは実行不可 |

## 自然言語で Coding Agent に業務 API を開放させる

業務エンドポイントは既定でスコープ付き API キーを拒否し、認可ガードとデータ方針を紐付けたものだけを開放します。

```prompt
受注管理の外部 API 連携を有効にしてください。受注一覧の取得と出荷ステータス更新は API キーで呼び出せるようにし、ロールや選択レコードのデータ範囲を厳守してください。「受注取消」と「返金」はブラウザー人間限定のままとし、API キーを拒否してください。
```

## 関連ドキュメント

- 実効権限の診断：[ロールと権限](roles-and-permissions.md)
- CI や端末からの CLI 連携：[CLI と MCP](cli-and-mcp.md)
- 環境変数と設定ロック：[アプリ設定](../operations/configuration.md)
- 開発者向けリファレンス：[開発マニュアル › API キーとサービスアカウント](../../develop/app/server/authentication.md#api-キーとサービスアカウント)
