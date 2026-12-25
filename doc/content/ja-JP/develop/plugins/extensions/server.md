---
title: サーバー拡張
metaDescription: defineServerPlugin を中心に NocoBase 3 プラグインのサーバー入口を構成し、ServiceToken、ServiceProvider のライフサイクル所有権、独立ルートと権限カタログ、バックグラウンドジョブ・キュー・トランザクション連携メッセージと検証方法を解説します。
---

プラグインのサーバー機能は `./server` エントリーから **`defineServerPlugin()`** の静的定義として公開し、ホストアプリの `server/plugins.ts` で明示登録します。コンテナ・ルート・認可・非同期ランタイムの共通 API は「アプリ開発 › サーバー」各ページを参照し、本ページでは **`defineServerPlugin()` の契約とプラグイン固有のパッケージ境界**に絞って解説します。

## `defineServerPlugin` 入口と提供スロット一覧

`server/plugin.ts` でサーバーホストへ提供するすべてのスロットを宣言し、`server/index.ts` から既定エクスポートと意図的な公開契約を出力します。

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import routes from './routes/index.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-announcements',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['announcements'],
  serviceProviders,
  routes,
  database: {
    migrations: './database/migrations',
    seeds: './database/seeds',
  },
  locales,
});

export default plugin;
```

| フィールド | 必須 | 役割と参照先 |
| --- | --- | --- |
| `packageName` | はい | `package.json#name` と一致するスコープ付きパッケージ名（重複登録防止・既定名前空間） |
| `baseDir` | はい | 絶対基準ディレクトリ（常に `path.resolve(import.meta.dirname, '..')`）。ソースではルート、ビルド後は `dist/` を指す |
| `serviceProviders` | いいえ | サービス登録・権限カタログ・ジョブ・キュー購読・解放を担う `ServiceProvider` コンストラクター配列 |
| `routes` | いいえ | `defineApiRoutes()`・`defineRootRoutes()`・`defineRepositoryApiRoutes()` のルート配列 |
| `database` | いいえ | マイグレーション・シード宣言（既定接続および名前付き `connections`）。[データベース拡張](database.md)参照 |
| `locales` | いいえ | サーバー 12 言語の遅延読み込みマニフェスト。[多言語拡張](i18n.md)参照 |
| `requiredConfigSections` / `configVariants` | いいえ | 必須設定セクションおよび動的エントリ変種。[設定拡張](configuration.md)参照 |

> [!NOTE]
> 旧式の `queue: { jobs }` フィールドは廃止され起動時に無視されます。バックグラウンドジョブ・キュー・メッセージブローカーはすべて `serviceProviders` 内で登録してください。

## サービス契約・ServiceToken とライフサイクル

### 元の Token の公開と HTTP 非依存サービス

ホストのルート、CLI コマンド、他プラグインから再利用したい機能は、`server/tokens.ts` にインターフェースと元の `ServiceToken` を定義して `server/index.ts` から公開します（`@nocobase/service-provider` と `@nocobase/app-server` は `peerDependencies` に配置）。

```ts
// server/tokens.ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface AnnouncementPreview {
  readonly text: string;
  readonly length: number;
}

export interface AnnouncementPreviewService {
  preview(text: string): AnnouncementPreview;
}

export const announcementPreviewToken: ServiceToken<AnnouncementPreviewService> =
  createServiceToken<AnnouncementPreviewService>(
    '@nocobase/app-plugin-announcements/preview',
  );
```

利用側は必ず提供元の `./server` から元の Token オブジェクトをインポートします（同じ文字列で `createServiceToken()` を再呼び出ししても別識別子になり解決できません）。`server/services/` の実装は Hono コンテキストや HTTP ステータスから分離し、ユーザー情報・権限ポリシー・トランザクションはシングルトンのフィールドに保持せずメソッド引数として渡します。

### ServiceProvider での登録・初期化・安全な解放

`server/providers/` に `ServiceProvider<AppPluginApplication>` を実装し、`server/providers/index.ts` からコンストラクター配列を既定エクスポートします（配列内でインスタンス化しません）。

```ts
// server/providers/preview.ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { DefaultAnnouncementPreviewService } from '../services/preview.js';
import { announcementPreviewToken } from '../tokens.js';

export class AnnouncementPreviewProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-announcements/preview';

  public override register(): void {
    this.app.container.singleton(
      announcementPreviewToken,
      () => new DefaultAnnouncementPreviewService(),
    );
  }

  public override async shutdown(): Promise<void> {
    const service = this.app.container.resolveIfCreated(announcementPreviewToken);
    if (service) {
      // この Provider が自ら生成したリソースのみ解放
    }
  }
}
```

ホストのライフサイクルと所有権境界を厳守してください（全体順序は[サービスとコンテナ](../../app/server/services-and-container.md)参照）。

- **`register()` は同期バインドのみ**：`singleton()` / `instance()` やレジストリ登録のみ行い、ネットワーク I/O や `writable` 設定セクションの読み取り（`CONFIG_READ_BEFORE_STORE` 警告）を行わないでください。
- **`boot()` で初期化と宣言を実行**：書き込み可能設定の読み取り・ライブ購読、権限カタログ登録、キュー／メッセージ購読登録を行います。
- **`start()` / `ready()` で常駐ワーカーを開始**：自プラグイン所有の実行器やタイマーを起動します（`ready()` 時点で外部 HTTP ポートが開いている前提にはしないでください）。
- **`shutdown()` でホスト共有資源を閉じない**：`resolveIfCreated()` で生成済み確認してから自リソースのみ解放し、ホスト共有の `DatabaseManager`・ログ・キャッシュ・キュー・ジョブサービスは**決して閉じないでください**。

## HTTP ルートとセキュリティ境界

### `defineApiRoutes` と `defineRootRoutes` によるルート提供

`/api` 配下のルートは `defineApiRoutes()`、Webhook やファイル配信などルート直下は `defineRootRoutes()` で宣言し、`defineServerPlugin({ routes })` へ渡します（詳細は[ルート](../../app/server/routes.md)）。

- **各ルートが自身のセキュリティ境界を完結させる**：他プラグインのミドルウェアや登録順に依存せず、保護ルートでは明示的に認証（`authenticationToken`）と認可（`authorizationToken`）を適用し、公開エンドポイントは `security: []` を明記して匿名アクセスをテストします。
- **プラグイン固有の camelCase 名前空間を使用**：カスタム API は `/<namespace>/...` に配置し、`{ data }` レスポンス・安定した `reason` を持つ `ApiError`・`apiValidator()`・`describeRoute()` を揃えます。コレクション CRUD は `defineRepositoryApiRoutes()` を使用します（[データベース拡張](database.md)）。
- **ファクトリ内でコンテナから依存を解決**：`defineApiRoutes((app) => ...)` 内で `app.container.resolve()` を呼び出し、モジュールトップレベルで接続を作らないでください。
- **イジェクト対応ルートの規約**：`nocobase plugin eject` を許可するルートは `operationId` をキーとして `package.json#nocobase.ejectable.server` へ登録します（[ソースコードカスタマイズ](../delivery/source-customization.md)）。

### 権限カタログ登録とデータポリシー適用

独自権限テーブルは作らずホストの認可サービスへ統合します（[認可](../../app/server/authorization.md)）。

1. `shared/access.ts` で `@nocobase/authorization/core` の `pageAccess(...)`・`actionAccess(...)` 定数を共有エクスポートします。
2. `ServiceProvider.boot()` で `authorizationToken` を解決し、`authz.resources.define(...)` でリソースと操作を登録します（スイッチ型は `collection` 省略、単一テーブルは `collection`、複数テーブルは `collections` と `objectSlot` を指定し、`title`・`description`・`humanOnly` に `{ ns: '<packageName>', key }` を設定）。
3. ルートは `authentication` → `authz.guard(check)` → `apiValidator()` の順で適用し、ハンドラー内で `ctx.require(check)`・`ctx.policy(check)`・`ctx.policies(check)` を実行します。スコープ付き API キーを許可する場合は非 `humanOnly` ルートでのみ `authentication.required({ scopedKeys: true })` を有効にします。
4. 状態変更 API には `@nocobase/audit` の `describeAudit()` を付与し、監査メタデータへ平文シークレットを含めないでください。

## バックグラウンドジョブ・キュー・トランザクション連携メッセージ

プラグインは常にホストアプリが管理・設定する非同期基盤（開発 `memory` / `inMemory`、本番 `redis` / `rabbitmq`）を再利用し、グローバル設定を上書きしません。詳細は[バックグラウンドジョブ](../../app/server/jobs.md)・[スケジューラー](../../app/server/scheduler.md)・[キュー](../../app/server/queues.md)・[メッセージブローカー](../../app/server/message-broker.md)を参照してください。

### `JobExecutor` と `ScheduleExecutor` のライフサイクル

- **パッケージ名でジョブ名とスコープを名前空間化**：`static readonly jobName = '@acme/app-plugin-announcements/summary'` のように命名し、キュー滞留分を壊さないようリファクタリング時も安定維持します。
- **ペイロードは純粋 JSON、サービスはクロージャ注入**：業務 ID 等の JSON のみを渡し、サービスや接続を入れないでください。`context.signal.throwIfAborted()` を確認し、少なくとも 1 回配信前提で冪等に実装します。
- **`setup()` 前に全ジョブ登録、終了時は受付停止が先**：`ServiceProvider.start()` で `jobExecutorServiceToken` から実行器を取得し、`executor.setup()` より前に全ジョブクラスを登録してから受付を開始します。`shutdown()` では新規受付を止めてから `await executor.shutdown()` を待ちます（ホストの `jobExecutorServiceToken` は閉じず、永続定期ルールも削除しません）。

```ts
// server/jobs/provider.ts（基本ライフサイクル構成）
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { JobClass, JobExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export class AnnouncementJobsProvider extends ServiceProvider<AppPluginApplication> {
  private executor?: JobExecutor;
  private accepting = false;

  public override async start(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    const SummaryJob: JobClass<{ id: string }> = createSummaryJob(/* サービス注入 */);
    this.executor = jobs.getJobExecutor('@nocobase/app-plugin-announcements');
    // 再起動復旧ジョブがハンドラーを見つけられるよう setup() 前に全クラスを登録
    this.executor.registerJob(SummaryJob);
    await this.executor.setup();
    this.accepting = true;
  }

  public override async shutdown(): Promise<void> {
    this.accepting = false;
    const executor = this.executor;
    this.executor = undefined;
    await executor?.shutdown();
  }
}
```

### キューコンシューマーとトランザクション Outbox / Inbox

- **キュー（`@nocobase/queue`）**：`boot()` で `queueServiceToken`（`@nocobase/app-server/queue`）を解決し、`queue.consumer('<packageName>/...').consume(withChannel(...))` で登録、戻り値の解除関数を `shutdown()` で待機します。
- **メッセージブローカー（`@nocobase/message-broker`）**：`boot()` で `messageBrokerServiceToken`（`@nocobase/app-server/message-broker`）を解決し、`inbox: true` で冪等購読して `shutdown()` で解除します。発行時は業務トランザクション内で安定した `messageId` を添えて `publish(message, { transaction })` を呼び出します。

## 検証とテスト

`@nocobase/app-testing/server` と実際のコンテナ・ルートを使って本番エクスポートを検証します（[プラグインテスト](../delivery/testing.md)）。

- **コンテナ・Token テスト**：遅延シングルトン生成、元 Token による同一インスタンス解決、`resolveIfCreated()` による安全な解放を確認。
- **本番ルートテスト**：`apiRoutes.createRouter(app)` で未認証拒否・権限不足拒否・他者 ID 推測拒否・`humanOnly` 拒否・スコープ付き API キー制限、および `findUndeclaredApiRoutes()` / `findApiDocumentSchemaProblems()` を検証。
- **静的検査と全体チェック**：

```bash
pnpm --filter @nocobase/app-plugin-announcements check
pnpm nocobase authorization check
pnpm nocobase openapi check
```

## 関連ドキュメント

- アプリ側の共通サーバー API：[サービスとコンテナ](../../app/server/services-and-container.md)、[ルート](../../app/server/routes.md)、[認可](../../app/server/authorization.md)、[バックグラウンドジョブ](../../app/server/jobs.md)
- プラグイン個別拡張：[データベース拡張](database.md)、[設定拡張](configuration.md)、[多言語拡張](i18n.md)
- 構成とイジェクト規約：[プラグイン構成](../start/plugin-structure.md)、[ソースコードカスタマイズ](../delivery/source-customization.md)
