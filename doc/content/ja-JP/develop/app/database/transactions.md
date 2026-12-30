---
title: トランザクション
metaDescription: NocoBase 3 でのトランザクション境界の設計、ネストされたセーブポイントと afterCommit/afterRollback コールバック、一意制約および楽観的ロックの 409 競合処理、さらにトランザクションと冪等レシート、並行制御ロック、マイグレーションロックの役割分担を解説します。
---

トランザクションは、同一データベース接続上の一連の操作をまとめてコミットまたはロールバックするために使います。同時変更やクライアントのタイムアウト再送に対応するにはトランザクションだけでは不十分であり、データベースの一意制約、楽観的ロックのバージョン検証、冪等レシートを組み合わせてデータ整合性を守る必要があります。

## トランザクション接続を使う

同時に成功または失敗させるべき読み書きは 1 つのトランザクションにまとめ、コールバック内のすべての操作で渡されたトランザクション接続 `tx` を使用してください。

```ts
await db.transaction(async (tx) => {
  const orders = tx.repository('orders').withPolicy(orderPolicy);
  const customers = tx.repository('customers').withPolicy(customerPolicy);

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

- **外側の接続を混在させない**：トランザクション内で外側の `db.repository()` や `db.query()` を呼び出すと現在のトランザクションから外れます。また、トランザクション内でエラーを握りつぶして正常終了すると部分コミットを引き起こします。
- **`tx` を引数で引き回す**：業務サービスを複数の協調メソッドへ分割する場合は `tx` を引数として渡してください。シングルトンのフィールドに保存したり、トランザクション終了後にバックグラウンド処理へ渡して再利用したりしないでください。
- **ネストトランザクションは自動でセーブポイントを作成**：トランザクション内で再び `tx.transaction(...)` を呼ぶと自動的にセーブポイントが作成されます。内側で例外が送出されてもそのセーブポイントだけがロールバックされるため、外側で捕捉すれば残りの変更を引き続きコミットできます。
- **名前付き接続と接続間の境界**：名前付き接続では `db.connection('analytics').transaction(...)` を使用します。複数のデータベース接続間は**分散トランザクションを構成しません**（詳細は [外部データベースの接続](external-databases.md) を参照してください）。
- **スキーマ変更を伴う場合のキャッシュ分離**：トランザクション内でテーブル構造やメタデータを変更する場合のみ `{ collectionCache: 'isolated' }` を指定し、未コミットのメタデータが共有キャッシュを汚染するのを防ぎます。

## コミット後とロールバック後のコールバック

トランザクションのコミット確定後にキャッシュを破棄したり下流システムへ通知したりしたい場合、あるいはロールバック時に一時リソースを解放したい場合は、トランザクション接続に `afterCommit()` と `afterRollback()` を登録します。

```ts
await db.transaction(async (tx) => {
  await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'paid' },
  });

  tx.afterCommit(async () => {
    // この時点で最外層トランザクションはコミット済みで元の tx は終了しているため、tx は再利用しない
    await invalidateOrderCache(orderId);
  });
});
```

- **`tx.afterCommit(callback)`**：最外層トランザクションがコミットされた後に実行されます。ネストされたセーブポイント内で登録したコールバックは外側と一緒にコミットされ、そのセーブポイントがロールバックされた場合は破棄されます。外側の `transaction()` はすべての `afterCommit` が完了してから resolve します。コールバック内で例外が発生してもコミット済みデータは取り消されません。コールバック内から再度データベースへ書き込む必要がある場合は、外側の `db` から新しいトランザクションを開始してください。
- **`tx.afterRollback(callback)`**：所属するトランザクションまたはセーブポイントがロールバックされた際（コミット失敗を含む）にエラーオブジェクトを受け取って実行されます。トランザクション外で呼び出した場合は無視されます。

> **コミット後コールバックは確実な配送を保証しない**
>
> メール送信、外部 HTTP 呼び出し、非同期メッセージはデータベースのロールバックに連動せず、プロセスがクラッシュした場合は `afterCommit` が実行されない可能性もあります。「データ確定後に最終的に必ず届けたい」場合は、送信対象レコードを業務変更と同一トランザクションで書き出し（Outbox パターン）、復旧可能な [バックグラウンドジョブ](../server/jobs.md) や [ステートマシン](../server/state-machine.md) によって非同期配送してください。

## トランザクションと並行整合性

### トランザクションは業務制約の代替にならない

| 要件 | トランザクションのほかに必要な仕組み |
| --- | --- |
| 業務キーを重複させない | データベース一意制約 + `409` 競合への変換 |
| 参照が有効なレコードを指すことを保証 | 業務仕様に合った外部キー制約と削除ルール |
| 後勝ち上書きを防ぐ | 楽観的ロック `ifVersion`（`VERSION_CONFLICT`）または並行制御ロック |
| タイムアウト再送による重複書き込みを防ぐ | 同一接続上の `Idempotency-Key` 冪等レシート |
| 権限のあるレコードのみ変更を許可 | トランザクション内の Repository に `withPolicy()` をバインド |

### 一意制約と楽観的ロック競合の処理

挿入前に重複検索を行う方法では同時実行時に競合ウィンドウが残ります。データベースの一意制約を最終防衛線とし、`@nocobase/db` からエクスポートされる `isUniqueConstraintViolation()` を使って HTTP `409` へ変換してください。

```ts
import { isUniqueConstraintViolation } from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

try {
  await tx.repository('orders').withPolicy(policy).createOne({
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

`isUniqueConstraintViolation()` は公式サポート対象の全データベースにおける一意制約違反を自動識別し（ネストされた `cause` も辿って検査）、データベース固有のエラーコードを手動判定する必要をなくします。

楽観的ロックによる更新競合では Repository が `VERSION_CONFLICT` を送出し、HTTP `409`（`ABORTED`）にマッピングされます。ルートではそのまま上位へ伝搬させてください（詳細は [ルート](../server/routes.md) を参照してください）。

### 冪等レシートによる重複送信防止

ネットワークタイムアウトによる再送やフロントエンドでの連打送信に対しては、トランザクションだけでは同じ業務リクエストの二重実行を防げません。標準 Repository の書き込みルートでは既定で `Idempotency-Key` 保護が有効です。カスタム書き込みルートでは `@nocobase/app-server/router` の `executeIdempotentMutation()` を使うことで、**レシート記録と業務書き込みを同一トランザクション `tx` 内で原子的にコミットまたはロールバック**できます（失敗時にレシートは残らず、同時リプレイ時は勝者の結果を自動で読み出します）。完全な導入方法、キー形式、クライアントフォームとの連携は [ルート](../server/routes.md) を参照してください。

### 並行制御ロックとマイグレーションロックの役割分担

| 仕組み | 保護対象 | 境界と入口 |
| --- | --- | --- |
| **データベーストランザクション** | 単一接続内における複数 SQL の原子的コミットとロールバック | `db.transaction()`（接続を跨がない） |
| **一意制約／楽観的ロック** | 重複業務キーと同時書き込みによる上書き防止 | テーブル定義の制約 + `ifVersion` |
| **冪等レシート** | ネットワーク再送や重複送信による二重書き込み防止 | `executeIdempotentMutation()` + `Idempotency-Key` |
| **並行制御ロック** | 外部同期や採番などクリティカルセクションの直列化 | `@nocobase/app-plugin-concurrency`（マルチインスタンスでは Redis バックエンドへ切替可能。詳細は [並行制御ロック](../server/concurrency.md)） |
| **マイグレーション／Seed ロック** | 複数プロセスによるスキーマ移行や初期化の同時実行防止 | `__nocobase_migration_lock` / `__nocobase_seed_lock`（無応答タイムアウト時に自動引き継ぎ。詳細は [データベースマイグレーション](migrations.md)） |

## 関連ドキュメント

- 権限ポリシー付き Repository の読み書きと楽観ロック（`ifVersion`）：[Repository によるデータ読み書き](repositories.md)
- トランザクション内およびコミット後のデータ変更イベント：[データ変更イベント](events.md)
- 単一トランザクション外での排他制御と分散ロック：[並行制御ロック](../server/concurrency.md)
- べき等な書き込みルート（`executeIdempotentMutation`）と競合エラー応答：[ルート](../server/routes.md)
