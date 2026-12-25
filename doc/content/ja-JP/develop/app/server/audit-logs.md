---
title: 監査ログ
metaDescription: "NocoBase 3 サーバーでコミュニティ版 @nocobase/audit（describeAudit・マスキングと切り詰め・バックプレッシャー・JSONL ファイル出力・カスタムドライバー）と Enterprise 版 @nocobase/app-plugin-audit（DB 保存・risk: high 管理権限・スコープ付き API キー・非公開ディスク非同期 Excel エクスポート）を用いて業務監査ログを構築します。"
---

NocoBase 3 の監査ログは、重要な変更操作や管理アクションについて操作者・時刻・対象レコードおよび結果（`success`・`failure`・`denied`）を記録します。

管理画面 **システム設定 › 監査ログ** での検索・保持期間設定・エクスポート手順は [監査ログ](../../../manual/foundation/audit-logs.md) を参照してください。

## コミュニティ版と Enterprise 版の機能分担

| パッケージ | エディションとポリシー | 主な機能 |
| --- | --- | --- |
| `@nocobase/audit`（`.`・`./runtime`・`./locales`） | コミュニティ版（`server/app.ts` で `AuditProvider`、`server/config/index.ts` で `defineAuditConfig()` を組み込み済み） | `describeAudit`、`auditRecordKey`、`auditServiceToken`、内蔵 `file` JSON Lines ローテーション出力、マスキング・切り詰め上限、バックプレッシャー保護、カスタムトランスポート拡張 |
| `@nocobase/app-plugin-audit` | **Enterprise 版**（`edition: "enterprise"`、`pluginPolicy: "do-not-preinstall"`） | DB 保存ドライバー（`driver: 'database'`）、`auditStoreToken` / `auditExportsToken`、イジェクト可能な 8 管理ルート、日次保持期限クリーンアップ、非公開ディスク非同期 Excel エクスポート、`audit.storage` クラスタ検査 |

`@nocobase/audit` は独立ライブラリであり、`@nocobase/app-server/audit` サブパスは存在しません。

## 業務監査イベントの記録（@nocobase/audit）

### describeAudit によるルート監査と対象解決の宣言

カスタム HTTP ルートに `describeAudit()` ミドルウェアを装着して構造化 `AuditEvent` を記録します。静的オブジェクトのほか動的関数 `(ctx) => AuditRouteOptions` も渡せます。

```ts
import { Hono } from 'hono';
import { auditRecordKey, describeAudit } from '@nocobase/audit';
import { defineApiRoutes } from '@nocobase/app-server/router';

export default defineApiRoutes(() =>
  new Hono().post(
    '/orders/:id/refund',
    describeAudit({
      resource: 'orders',
      action: 'refund',
      operationName: 'Refund order',
      operationNameI18n: { ns: 'orders', key: 'audit.refundOrder' },
      resolveTargets: (c, result) => [
        {
          collection: 'orders',
          key: auditRecordKey(c.req.param('id') ?? result.body?.data?.id),
        },
      ],
      captureBody: false,
    }),
    async (c) => {
      // 返金処理を実行
      return c.json({ data: { id: c.req.param('id'), status: 'refunded' } });
    },
  ),
);
```

- 作成系ルート（実行前に ID がない操作）では `resolveTargets(c, result)` でレスポンスから対象キーを抽出します。
- 操作名の多言語表示には `operationNameI18n: { ns, key }` を指定し、`server/locales/` と `client/locales/` に対訳を用意します。
- クライアント IP の解決は `auth.advanced.ipAddress.trustedProxies` と `auth.advanced.ipAddress.ipAddressHeaders` の設定に従います。

### 自動監査対象、認証試行フラグ、冪等リプレイのスキップ

明示的な `describeAudit()` に加え、フレームワークは次の 3 ケースを自動処理します。

- **自動監査対象**：Repository から生成される変更ルート（`createOne`・`updateOne`・`deleteOne`、既定 `captureBody: false`）および動的設定ストアへの書き込みは自動監査されます。通常の読み取りクエリは監査しません。
- **冪等リプレイのスキップ**：冪等キャッシュから応答されたリクエスト（`Idempotency-Replayed: true`）は重複監査を防ぐため自動でスキップされます。
- **認証試行の専用扱い**：ログインや認証検証ルートに `authenticationAttempt: true` を指定すると、失敗時は `'denied'` ではなく `outcome: 'failure'` として記録され、認証情報やスナップショットの露出を防ぐためアクター詳細と本文スナップショットが除外されます。

### マスキング規則、ペイロード切り詰め、バックプレッシャー上限

監査処理が主系トラフィックを阻害したり機密を漏洩したりしないよう、次の保護上限が組み込まれています。

- **組み込み文字列クレンジングとカスタム規則**：`Bearer` / `Basic` トークン、JWT、URL の認証情報・クエリ・フラグメント・Webhook トークンを自動除去し、加えて `audit.redact` でカスタム規則を追加できます。
- **JSON 本文キャプチャの制約**：`captureBody: true` 指定時かつ JSON コンテンツタイプのみキャプチャします。生データ上限 `256 KiB`・スナップショット上限 `16 KiB`・読み取りタイムアウト `1` 秒・最大深度 `32`（超過時は `$auditTruncated: true` を付与）。不要な場合は既定の `captureBody: false` を維持してください。
- **対象・ロール数上限**：1 イベントあたり最大 `64` ターゲット、`256` ロール。
- **配信バックプレッシャー**：宛先ごとに書き込みタイムアウト `1` 秒、待機キュー上限 `64` 件。溢れたイベントは 60 秒間隔でレート制限された警告ログを出しつつ破棄され、業務 API を停止させません。

### ファイルトランスポート設定とカスタムドライバー

コミュニティ版内蔵の `file` ドライバーは、`config/config.yaml` で単体または複数宛先と併用できます。

```yaml
audit:
  retentionDays: 180 # 既定 180 日（範囲 7..3650。ファイル出力は起動時に読み込み）
  transports:
    - name: localArchive
      driver: file
      options:
        path: storage/audit/audit.jsonl
        maxFileSizeMB: 50
        retentionDays: 180
```

- **ローテーションと権限**：UTC 日付と `maxFileSizeMB`（既定 `50`）で `<stem>.<YYYY-MM-DD>.<000000>.jsonl` へローテーションし、ディレクトリ `0o700`・ファイル `0o600` を強制します。相対パスは `storage/` 配下に制限されます。
- **カスタムドライバーとアクター解決**：`@nocobase/audit` の `auditServiceToken` から `registerDriver(driver)` や `registerActorResolver(resolver)` を登録して外部 SIEM 等へ連携できます。

## Enterprise 版 DB 監査とエクスポート（@nocobase/app-plugin-audit）

### database ドライバーの有効化、保持期間、定期削除

DB 上での検索・絞り込み・オンライン保持期間変更・Excel エクスポートには、Enterprise 版プラグイン **`@nocobase/app-plugin-audit`**（`edition: "enterprise"`、`pluginPolicy: "do-not-preinstall"`）を使用します。

`server/plugins.ts` に登録し、`config/config.yaml` に `driver: database` を追加します（`driver: file` との併用可）。

```ts
// server/plugins.ts
import auditPlugin from '@nocobase/app-plugin-audit/server';

export default [
  // ...他のプラグイン
  auditPlugin,
];
```

```yaml
audit:
  retentionDays: 180
  transports:
    - name: primaryDb
      driver: database
    - name: localArchive
      driver: file
      options:
        path: storage/audit/audit.jsonl
```

- **`driver: database` に `options` は指定不可**：任意の `options` を渡すと起動時にエラーになります。
- **日次クリーンアップ**：UTC `0 3 * * *` の定期ジョブで期限切れの DB 行とエクスポートファイルを削除します。
- **トークン**：`@nocobase/app-plugin-audit/server/tokens` が `auditStoreToken` と `auditExportsToken` を公開します。

### 管理 API、risk: high 権限、スコープ付き API キー

ページ権限 `pageAccess('settings.auditLogs')` と設定リソース `audit.logs`（`surface: 'settings'`）の 3 アクション（`read`、`export`（`risk: 'sensitive'`）、**`manage`（`risk: 'high'`）**）を登録します。

全 8 ルートがイジェクト可能（`pnpm nocobase plugin eject audit`）で、`Cache-Control: private, no-store` と `authenticationToken.required({ scopedKeys: true })` を適用します。

| 権限アクション | エンドポイント | 挙動 |
| --- | --- | --- |
| `audit.logs/read` | `GET /api/audit/logs`、`GET /api/audit/logs/:id`、`GET /api/audit/filterOptions` | ページング上限 `page × pageSize <= 10_000`（`AUDIT_LIST_WINDOW`）、`pageSize` は `1..100`（既定 `20`） |
| `audit.logs/manage`（`risk: 'high'`） | `GET /api/audit/settings`、`PATCH /api/audit/settings` | 両ルートとも `manage` 権限＋`credentialRouteSecurity` を要求。`PATCH` は `retentionDays` 更新または `restore: true` を受け付け、現在の `revision` が必須（競合時は `409 CONFIG_REVISION_CONFLICT`） |
| `audit.logs/export`（`risk: 'sensitive'`） | `POST /api/audit/exports`、`GET /api/audit/exports/:id/meta`、`GET /api/audit/exports/:id` | 非同期エクスポート開始・状態確認・ダウンロード |

> **API キーと Agent の境界**：実行時の `audit.logs/manage` は `humanOnly` ではなく `risk: 'high'` です。`audit.logs/manage` を明示付与したスコープ付き API キーおよび「自分と同じ」個人キーは許可されますが、呼び出し元に従う Agent はすべての `risk: 'high'` アクションを除外します。

### 非公開ディスクによる非同期 Excel エクスポートとクラスタ検査

- **非同期エクスポートの流れ**：`POST /api/audit/exports` はレート制限付きで即座に HTTP `202` を返し、[バックグラウンドジョブ](jobs.md) で `.xlsx`（リクエスト／レスポンススナップショットは含まない）を生成し、完了時にアプリ内受信箱へ通知します。ファイル有効期限は `24` 時間で、実行した本人のみ参照・ダウンロードできます。
- **非公開ディスク必須**：エクスポート先には公開 `url` を持たない `@nocobase/drive` の **非公開ディスク** が必須です。複数インスタンス環境では共有ストレージ（S3 / OSS）を設定する必要があり、ローカルディスク構成の場合は `audit.storage` クラスタ準備チェックが警告を出します。

## 検証とテスト

監査組み込みの検証では次の 4 点をテストします。

1. `success`・`failure`・`denied` の 3 結果が正しく記録され、`Idempotency-Replayed: true` のリプレイが重複記録されないこと。
2. 権限のないユーザーが検索・設定・エクスポート API で `403` を受け取り、古い `revision` による `PATCH /api/audit/settings` が `409 CONFIG_REVISION_CONFLICT` になること。
3. 組み込みクレンジングとカスタム `redact` によりトークン・パスワード・`authenticationAttempt` 本文が永続化されないこと。
4. Enterprise 監査ユニットをイジェクトした場合は `pnpm nocobase plugin eject --check` で整合性を確認すること。
