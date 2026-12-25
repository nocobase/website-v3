---
title: トランザクション
metaDescription: NocoBase 3 業務サービスでのトランザクション境界設計、afterCommit と afterRollback、一意制約・楽観的ロック 409 競合処理、executeIdempotentMutation による冪等書き込み、各種ロックとの役割分担。
---

トランザクションは同一データベース接続上の一連の操作をまとめてコミットまたはロールバックします。同時書き込み競合やネットワーク再送への耐性まで確保するには、一意制約、楽観的ロック、冪等レシートと組み合わせて整合性を保ちます。

## サービスでトランザクション接続を使う

同時に成功・失敗させるべき読み書きは 1 つのトランザクションにまとめ、すべての操作でコールバック引数の `connection` を使います。

```ts
await database.transaction(async (connection) => {
  const orders = connection.repository('orders').withPolicy(orderPolicy);
  const customers = connection
    .repository('customers')
    .withPolicy(customerPolicy);

  const order = await orders.findOne({ filter: { id: orderId } });
  if (!order) throw new Error('Order unavailable.');
  const customer = await customers.findOne({ filter: { id: customerId } });
  if (!customer) throw new Error('Customer unavailable.');

  await orders.updateOne({
    filter: { id: orderId },
    values: { customerId, updatedAt: new Date() },
  });
});
```

- **外側の接続を混在させない**：コールバック内で外側の `database.repository()` を呼ぶとトランザクション外で実行されます。また、エラーを握りつぶして正常終了すると部分コミットになります。
- **接続を引数で引き回す**：処理を複数メソッドへ分割する場合は `connection` を引数で渡し、シングルトンフィールドへ保存したりトランザクション終了後にバックグラウンド処理へ渡したりしないでください。
- **名前付き接続と接続間の境界**：別接続では `database.connection('analytics').transaction(...)` を使います。複数接続間は**分散トランザクションになりません**（詳細は [外部データベースの接続](external-databases.md)）。
- **Collection キャッシュの分離**：トランザクション内でスキーマやメタデータを変更する場合は `{ collectionCache: 'isolated' }`（`DatabaseTransactionOptions`）を指定し、共有キャッシュへの影響を防ぎます。

## コミット後・ロールバック後コールバック

`DatabaseConnection` は 2 つのライフサイクルコールバックを提供します。

- **`connection.afterCommit(callback)`**：最外層トランザクションがコミットされメタデータ反映が完了した後に実行されます。ネストされたセーブポイント内で登録したコールバックは最外層コミットを待ち、セーブポイントがロールバックされると破棄されます。`transaction()` は全 `afterCommit` 完了後に resolve します。コールバック内の例外はコミットを取り消さず、`onTransactionCallbackError` へ渡されます（未設定時は `TRANSACTION_CALLBACK_FAILED` 警告）。実行時点で元のトランザクション接続は終了しているため、追加の書き込みはルート接続で新しいトランザクションを開始します。
- **`connection.afterRollback(callback)`**：所属トランザクションまたはセーブポイントがロールバック（コミット失敗を含む）された際にエラーを受け取って実行されます。トランザクション外では無視されます。

**`afterCommit` は確実な配信を保証しません**：メール送信や外部 HTTP 呼び出しは DB ロールバックに連動せず、プロセス障害で欠落する可能性があります。確実な配送が必要な場合は、同一トランザクション内に Outbox レコードを保存し、[バックグラウンドジョブ](../server/jobs.md) や [ステートマシン](../server/state-machine.md) で非同期配信してください。

## トランザクションは業務制約の代替にならない

| 要件 | トランザクション以外に必要な仕組み |
| --- | --- |
| 業務キーの重複防止 | データベース一意制約と `409` 変換 |
| 参照整合性の保証 | 業務仕様に合った外部キー制約と削除ルール |
| 後勝ち上書きの防止 | 楽観的ロック `ifVersion`（`VERSION_CONFLICT`）または同時実行ロック |
| 再送による重複書き込み防止 | 同一接続上の `Idempotency-Key` 冪等レシート |
| 認可済みレコードのみの更新 | トランザクション内 Repository への `withPolicy()` バインド |

### 一意制約とバージョン競合の処理

事前検索からの挿入では同時実行時に競合ウィンドウが残ります。データベース一意制約を最終防衛線とし、`@nocobase/db` の `isUniqueConstraintViolation()` で HTTP `409` へ変換します。

```ts
import { isUniqueConstraintViolation } from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

try {
  await connection.repository('orders').withPolicy(policy).createOne({
    values: { orderNo, amount },
  });
} catch (error) {
  if (isUniqueConstraintViolation(error)) {
    throw new ApiError({
      status: 'ALREADY_EXISTS',
      reason: 'ORDER_NO_TAKEN',
      domain: 'orders',
      message: 'An order with this number already exists.',
    });
  }
  throw error;
}
```

`isUniqueConstraintViolation()` は全 8 種の公式方言（PostgreSQL・KingbaseES の `23505`、MySQL・MariaDB・OceanBase の `ER_DUP_ENTRY`/`1062`、SQLite の `SQLITE_CONSTRAINT_UNIQUE`/`SQLITE_CONSTRAINT_PRIMARYKEY`、Oracle の `1`、SQL Server の `2601`/`2627`、Dameng の `-6602`）をネストされた `cause` まで自動判定します。

楽観的ロック競合時は Repository が `VERSION_CONFLICT` を送出し、HTTP `409`（`ABORTED`）へマッピングされます。ルートではそのままエラーハンドラへ伝搬させてください（[ルート](../server/routes.md) 参照）。

### 冪等書き込みと重複送信防止

既定アプリは `SubmissionProvider` を登録しており、標準 Repository 書き込みルート（`createOne`/`updateOne`/`deleteOne`）と組み込み管理書き込みで `Idempotency-Key` を要求します。キー形式は `<13桁 Unix ミリ秒>.<UUIDv4>`（既定再送ウィンドウ 24 時間、時刻進み許容 1 分）で、同一接続の `mutationReceipts` に保存され `pruneMutationReceipts(connection, limit)` により定期削除されます。

カスタム書き込みルートは `@nocobase/app-server/router` の `executeIdempotentMutation` で保護できます。

```ts
import { executeIdempotentMutation } from '@nocobase/app-server/router';

const { data, replayed } = await executeIdempotentMutation({
  connection: database.connection('main'),
  key: idempotencyKey,
  principal: `user:${actor.id}`,
  operation: `orders:approve:${orderId}`,
  input: body,
  authorize: async () => {
    await ensureCanApproveOrder(actor, orderId);
  },
  authorizeReplay: async (result) => {
    await ensureCanReadOrder(actor, result.id);
  },
  execute: async (tx) => {
    return approveOrderInTransaction(tx, actor, orderId, body);
  },
});
```

主な契約事項：

- **単一トランザクション原子性**：初回実行は同一トランザクション内で一意レシートキー確保、`execute(tx)` 実行、結果保存を行います。必ず `tx` 経由で書き込み、ロールバック時にレシートが残らないようにします。
- **同時競合とリプレイ**：同一キーの同時実行では敗れたトランザクションがロールバックして勝者のレシートを読み出します。一致リプレイは `{ data, replayed: true }` を返し、入力不一致は `OPERATION_CONFLICT`（`409 ALREADY_EXISTS`）、期限切れ・形式不正・時刻ずれは `OPERATION_EXPIRED` / `INVALID_OPERATION_KEY` / `OPERATION_CLOCK_SKEW`（`400 FAILED_PRECONDITION`）になります。
- **リプレイ時の現在権限チェック**：`authorizeReplay` は毎回現在の閲覧権限を検証し、過去の状態前提条件は再実行しません。閲覧不可の拒否は呼び出し側の `authorizeReplay` が送出します（標準 Repository ルートでは `REPLAY_FORBIDDEN`）。
- **クライアント連携**：フォーム送信では `@nocobase/app-client` の `useSubmission({ scope })`（複数ステップは `deriveSubmissionKey()` 併用）を使用します。

### 同時実行ロック・マイグレーションロックとの役割分担

| 仕組み | 保護対象 | スコープと参照先 |
| --- | --- | --- |
| **DB トランザクション** | 単一接続内 SQL 群の原子的コミット・ロールバック | `database.transaction()`（単一接続） |
| **一意制約・楽観的ロック** | 重複業務キーや同時更新ロストの防止 | スキーマ制約 + `ifVersion` |
| **冪等レシート** | ネットワーク再送・連打による二重実行防止 | `executeIdempotentMutation` + `Idempotency-Key` |
| **同時実行ロック** | 外部同期や採番などクリティカルセクションの直列化 | `@nocobase/app-plugin-concurrency`（Enterprise Redis はスタンドアロン Redis 対応）。詳細は [同時実行ロック](../server/concurrency.md) |
| **マイグレーション／Seed ロック** | 複数プロセス間のスキーマ変更・初期化競合防止 | `__nocobase_migration_lock` / `__nocobase_seed_lock`（30 秒無応答で自動引き継ぎ）。詳細は [マイグレーション](migrations.md) |

## 検証ポイント

隔離データベース上で、正常コミット、途中エラー後の再読み込みによるロールバック確認、`afterCommit`/`afterRollback`、一意制約競合（`409 ALREADY_EXISTS`）、バージョン競合（`409 ABORTED`）、冪等リプレイと `OPERATION_CONFLICT` を検証してください。分離レベルやロック挙動は本番対象方言で確認します（[テスト](../testing.md) 参照）。
