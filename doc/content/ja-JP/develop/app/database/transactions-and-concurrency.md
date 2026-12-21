---
title: トランザクションと並行制御
metaDescription: NocoBase 3 のサービスでトランザクション境界を設計し、一意制約やバージョン競合（409）、executeIdempotentMutation による冪等書き込み、@nocobase/app-plugin-concurrency の並行ロックを実装します。
---

トランザクションは、1 つのデータベース接続上の一連の操作をまとめてコミットまたはロールバックします。割り当てを保存する前に、タスクと移動先のプロジェクトが条件を満たしているかを確認するなど、業務上の結果を単位に組み立てます。複数リクエストが同じレコードで競合したり、ネットワーク障害後にクライアントが再試行したりする場合は、トランザクションに加えてデータベース制約、冪等レシート、並行ロックを組み合わせます。

このガイドは、現在の入門用の `tasks` モデルではなく、[過去のプロジェクトデータのセットアップ](https://github.com/nocobase/website-v3/blob/e7f20aeea2f9e63d396cb99a4e3775902823f3cb/doc/content/core/developing-apps/data-models-and-migrations.md) の過去の `tutorialTasks` と `tutorialProjects` モデルおよび前提条件をそのまま使います。サービスの全体は [過去のプロジェクトのサービスのソース](https://github.com/nocobase/website-v3/blob/963e7d7570b6f4b0a4bb37ba48af54bff2f219e6/doc/content/core/developing-apps/server-business-services.md) を参照してください。

## サービスでトランザクションの接続を使う

一緒に成功または失敗すべき操作にはトランザクションを使い、すべての操作をコールバックの `connection` から取得します。

```ts
await database.transaction(async (connection) => {
  const tasks = connection.repository('tutorialTasks').withPolicy(taskPolicy);
  const projects = connection
    .repository('tutorialProjects')
    .withPolicy(projectPolicy);

  const task = await tasks.findOne({ filter: { id: taskId } });
  if (!task) throw new Error('Task unavailable.');
  const project = await projects.findOne({ filter: { id: projectId } });
  if (!project) throw new Error('Project unavailable.');

  await tasks.updateOne({
    filter: { id: taskId },
    values: { projectId, updatedAt: new Date() },
  });
});
```

これはトランザクションの構造を示すものです。本番のサービスでは区別できる業務エラーを使い、ルートがそれを API エラーに変換します。[HTTP ルートと API](../server/routes-and-apis.md) を参照してください。外側の `database.repository()` を呼び出すと、このトランザクションの外で実行されます。エラーを捕捉して正常に戻ると、作業の一部がコミットされることがあります。

トランザクションは、並行した上書きを自動では防ぎません。最後に成功した書き込みが勝つことが許容できない場合は、バージョンの条件や並行ロックなどの制御を追加します。通知などの外部への影響は、コミット後に起こします。`connection.afterCommit()` はその境界に役立ちますが、失敗してもコミット済みのデータは元に戻せず、外部へのメッセージの配信も保証されません。

## 協調するメソッドに接続を渡す

ヘルパーのメソッドにはトランザクションの接続を渡し、グローバルなマネージャーに戻らせないでください。接続をシングルトンに保存したり、トランザクションの終了後にバックグラウンドの処理に渡したりしないでください。

名前付きの接続には `database.connection('analytics').transaction(...)` を使います。既定の接続のトランザクションは、analytics への書き込みを対象にしません。複数の接続は分散トランザクションではありません。[マルチ DB 接続と既存 DB 連携](multiple-and-existing-databases.md) を参照してください。

## トランザクションは業務上の制約の代わりにならない

| 要件 | 追加の仕組み |
| --- | --- |
| 業務上のキーを一意にする | データベースの一意制約と 409 競合処理 |
| 参照先が既存のレコードを指す | 適切な外部キーと削除のルール |
| ほかのユーザーの最近の変更を上書きしない | 楽観的ロックのバージョン前提条件や並行ロック |
| クライアントの再試行で書き込みを重複させない | 同じデータベース接続上の `Idempotency-Key` レシート |
| 認可されたレコードだけを変更する | トランザクションの Repository に結び付けた認可ポリシー |

更新の前に読み取っても、更新の喪失は自動では防げません。楽観的ロックが必要な場合はバージョンのフィールドと条件を定義し、対象のデータベースで並行時の動作をテストしてください。

### 一意制約とバージョンの競合（409）を処理する

挿入前に既存行を確認するだけでは、並行リクエスト間に競合ウィンドウが残ります。データベースの一意制約または一意インデックスで一意性を保証したうえで、`@nocobase/db` の `isUniqueConstraintViolation()` でドライバーの違反を検知し、`409` の `ApiError` に変換します。

```ts
import { isUniqueConstraintViolation } from '@nocobase/db';
import { ApiError } from '@nocobase/app-server/router';

try {
  await connection.repository('projects').withPolicy(policy).createOne({
    values: { code, title },
  });
} catch (error) {
  if (isUniqueConstraintViolation(error)) {
    throw new ApiError({
      status: 'ALREADY_EXISTS',
      reason: 'PROJECT_CODE_TAKEN',
      domain: 'myApp',
      message: 'A project with this code already exists.',
    });
  }
  throw error;
}
```

`isUniqueConstraintViolation()` は、対応するすべてのダイアレクトのエラーコード（PostgreSQL の `23505`、MySQL、MariaDB、OceanBase の `ER_DUP_ENTRY` や `1062`、SQLite の `SQLITE_CONSTRAINT_UNIQUE` と `SQLITE_CONSTRAINT_PRIMARYKEY`、Oracle の `1`、SQL Server の `2601` と `2627`、Dameng の `-6602`）をラップされた `cause` も含めて判定するため、エラーメッセージの文字列を解析する必要はありません。

更新時の楽観的ロックでは、Repository のバージョン不一致が `VERSION_CONFLICT` となり、HTTP `409`（`ABORTED`）にマッピングされます。ルートでは Repository エラーを握りつぶさず、そのまま伝播させてください。[リクエスト検証とエラー処理](../server/validation-and-errors.md) を参照してください。

## 冪等書き込みと重複送信の防止

ネットワークのタイムアウト、レスポンスの喪失、連続クリックなどにより、クライアントが同じ書き込みリクエストを複数回送信することがあります。既定の NocoBase 3 アプリには `SubmissionProvider` が登録されており、標準 Repository の `createOne`、`updateOne`、`deleteOne` エンドポイント（および組み込みのユーザー管理、権限セット、既定アクセスの書き込み API）では `Idempotency-Key` ヘッダーが必須です。

操作キーの形式は `<13桁の Unix ミリ秒>.<UUIDv4>` で、再試行ウィンドウは 24 時間、クライアント時刻の未来方向への許容誤差は 1 分です。レシートは業務データの書き込みと同じ管理対象接続の内部コレクション `mutationReceipts` に保存され、テンプレート標準のジョブが 1 時間ごとに `pruneMutationReceipts(connection, limit)` で上限付きバッチ削除を行います。

### `executeIdempotentMutation` でカスタム書き込み操作を対応させる

標準の Repository エンドポイントは自動でレシートを管理しますが、カスタム HTTP ルートでは `@nocobase/app-server/router` の `executeIdempotentMutation` を使って明示的に組み込みます。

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

`executeIdempotentMutation` を使う際は次の契約を守ってください。

- **単一トランザクション**：初回実行では、一意なレシートキーの確保、`execute(tx)` の実行、レスポンス結果の保存を 1 つのトランザクションで行います。すべてのデータベース書き込みには `tx` を使います。`execute(tx)` が失敗してロールバックされた場合、レシートはコミットされません。
- **並行リクエストの競合**：同じキーの並行リクエストはレシートキーで競合します。負けた側のトランザクションはロールバックし、勝者がコミットしたレシートを読み取って返すため、`execute` は二重実行されません。
- **リプレイとエラーコード**：一致するリプレイでは書き込みの副作用を再実行せずに `{ data, replayed: true }` を返し、ルートは `Idempotency-Replayed: true` ヘッダーを付与します。同じキーで正規化ペイロードが異なる場合は `OPERATION_CONFLICT`（`409` `ALREADY_EXISTS`）、期限切れは `OPERATION_EXPIRED`（`400`）、時刻誤差超過は `OPERATION_CLOCK_SKEW`（`400`）、リプレイ結果への権限がない場合は `REPLAY_FORBIDDEN` が返ります。
- **現在の権限チェック**：`authorize` と `authorizeReplay` は毎回現在の権限で評価されます。`authorizeReplay` で過去の状態遷移の前提条件を再評価せず、呼び出し元が現在その結果を閲覧できるかどうかを確認してください。
- **クライアント連携**：フロントエンドではボタン無効化だけに頼らず、`@nocobase/app-client` の `useSubmission({ scope })`（複数ステップの再試行可能な書き込みでは `deriveSubmissionKey(groupKey, fixedStepLabel)` を併用）でフォーム送信と再試行を制御します。冪等キーは認可、一意制約、楽観的バージョンチェックの代わりにはなりません。

## 並行ロックでクリティカルセクションを制御する

外部同期、採番、データベース外の副作用など、共有の論理リソースへのアクセスを直列化する必要がある場合は、`@nocobase/app-plugin-concurrency` の並行制御サービスと `@nocobase/concurrency` の共通コントラクトを使います。

既定のアプリでは `@nocobase/app-plugin-concurrency` が事前インストールおよび有効化されており、プロセス内 `memory` バックエンド（`adapter: mutex`、環境変数 `CONCURRENCY_DEFAULT` で既定バックエンドを上書き可能）を持つ `concurrencyServiceToken` を登録します。

```ts
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';

const concurrency = container.resolve(concurrencyServiceToken);
const manager = await concurrency.getManager();
const executor = await manager.createSynchronous('orders:sync', {
  ttl: 10_000,
});

const outcome = await executor.tryRun(async () => {
  await syncOrdersBatch();
  return 'synced';
}, 500);

if (!outcome.acquired) {
  // 500 ms の試行時間内に別の呼び出し元がロックを保持しています。
}
```

### ロックとエグゼキューターの仕様

- **`createLock(name, options?)`**：`lock({ signal })`（取得または中断まで待機）と `tryLock(timeoutMs?, { signal })`（取得できなければ `undefined`、成功時は `Lease` を返す）を持つ `Lock` を返します。必ず `finally` で `await lease.release()` を呼び出してください。解放は冪等で、失敗時は同じハンドルで再試行できます。
- **`createSynchronous(name, options?)`**：`run(runner, { signal })` と `tryRun(runner, timeoutMs?, { signal })`（`{ acquired: true, value }` または `{ acquired: false }`）を持つ `SynchronousExecutor` を返します。ロック取得、処理完了の待機、解放を一貫して行い、クリーンアップ失敗で業務の戻り値や例外を上書きしません。
- **同一ドメイン競合とエラー型**：同じリソース名を持つ Lock と Executor は TTL の違いにかかわらず同一ドメインで競合します。プロセス内 Mutex テーブルが際限なく増えないよう、有限で安定したリソース名を使ってください。`@nocobase/concurrency` は `ConcurrentConfigurationError`、`ConcurrentAcquireError`、`ConcurrentAbortError`、`ConcurrentReleaseError`、`ConcurrentCloseError` を公開しています。
- **単一インスタンスと複数インスタンスの境界**：組み込みの `memory` バックエンドは単一の Node.js プロセス内だけで協調し、`ttl` は検証するものの無視します。複数インスタンス間で分散ロックが必要な場合は、エンタープライズ版プラグイン `@nocobase/app-plugin-concurrency-redis` をインストールして `@nocobase/app-plugin-concurrency/server` の後に登録し、`concurrency.backends.<name>` に `adapter: redis`、自動更新される `ttl`（ミリ秒）、単独の Redis `connection` を設定します。[マルチインスタンスとクラスター対応](../engineering/cluster-adaptation.md) を参照してください。

ロックや Redis の自動更新リースはデータベースのフェンシング保証ではありません。重要な状態遷移では引き続きデータベースのトランザクション、一意制約、冪等キーを併用してください。

## コミット後の処理は確実な配信ではない

`connection.afterCommit()` のコールバックはコミット後に実行され、ロールバック時には破棄されます。コールバックが失敗しても、コミット済みのデータは元に戻らず、トランザクションの Promise も reject されません。それは `onTransactionCallbackError` が扱い、既定では警告を出します。待機とネストの意味については [データベースエンジン](../../framework/database-engine.md) を参照してください。

メール、HTTP の呼び出し、ジョブの投入は、データベースと一緒にはロールバックされません。コミット後に最終的に配信するには、同じトランザクションで配信待ちのレコードを保存し、業務上の冪等性キーを持つ、復旧可能なバックグラウンドの処理を使います。[バックグラウンドタスクとキュー](../server/background-tasks-and-queues.md) を参照してください。

レコードの状態遷移、履歴、コミット後のキュー投入をまとめて永続化する場合は、[業務ワークフローとライフサイクル](../server/workflows-and-lifecycle.md) を参照してください。外部呼び出しは依然としてコミット後に実行されるため、外部システムの冪等性と結果照合はアプリ側で設計する必要があります。

### マイグレーションとシードのロック

マイグレーションとシードの実行も、ハートビート付きのロックテーブル（`__nocobase_migration_lock` と `__nocobase_seed_lock`）で並行実行を防ぎます。実行中のプロセスが異常終了しても、ハートビート停止から 30 秒後に次の実行が自動でロックを引き継ぎます。保持状況を確認したり失効したロックを即座に解放したりする場合は、`pnpm nocobase db unlock` を実行してください（アクティブな実行が存在しないことを確信できる場合にのみ `--force` を使います）。

## 保存された結果を検証する

分離されたデータベースで、正常なコミット、最初の書き込み後の失敗、コミット後のコールバックの失敗を網羅します。失敗後にデータを読み直して、ロールバックされたかどうかを確認します。例外が起きたことを確認するだけでは不十分です。

一意キーの競合（HTTP `409` `ALREADY_EXISTS`）、楽観的バージョンの競合、`Idempotency-Key` のリプレイとペイロード競合（`OPERATION_CONFLICT`）、ロック競合と `AbortSignal` によるキャンセル、認可の範囲、接続の分離もテストします。SQLite で基本的なルールは検証できますが、ほかのデータベースの分離レベル、ロック、DDL の動作は検証できません。プロジェクトのエンドポイントのテストは [過去のプロジェクトの API の例](https://github.com/nocobase/website-v3/blob/963e7d7570b6f4b0a4bb37ba48af54bff2f219e6/doc/content/core/developing-apps/apis-and-services.md) からリンクされています。テストの構成については [テストと品質チェック](../engineering/testing-and-checks.md) を参照してください。
