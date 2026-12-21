---
title: プラグイン設定とシステム設定
metaDescription: defineAppConfig による NocoBase 3 プラグイン設定の宣言、config.public での安全な公開、実行時データベースストアとバックエンドバリアント連携、システム設定と個人設定ページの登録方法を解説します。
---

NocoBase 3 では、設定ファイルと構成の所有権はアプリにあり、プラグインは型付きで副作用のない設定ファクトリーを公開し、必要な設定セクションを宣言し、実行時編集が必要な場合は独自の設定ページと API を提供します。アプリ側の 5 層優先順位と CLI 運用手順は [設定とシークレット](../../app/engineering/configuration-and-secrets.md) を参照してください。

## `defineAppConfig` でプラグイン設定を宣言する

`@nocobase/app-server/config` の `defineAppConfig()` を使った設定ファクトリーを、`@example/app-plugin-reading-list/config` のような専用サブパスからエクスポートします。このモジュールをインポートしただけでサービスを起動したり `process.env` を直接読んだりしてはいけません。

### デフォルト値、環境変数マッピング、フィールド定義、シークレット

`env`、`public`、`fields`、`writable`、`secret`、`apply`、`validate` の各パスは**セクション相対**で記述します（`readingList.pageSize` ではなく `pageSize`）。セクション名は利用側アプリが登録時に指定します。

```ts
// server/config.ts
import {
  defineAppConfig,
  envInteger,
  envString,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface ReadingListConfig {
  readonly pageSize: number;
  readonly integrationKey?: string;
}

export function defineReadingListConfig(): AppConfigFactory<ReadingListConfig> {
  return defineAppConfig<ReadingListConfig>({
    defaults: { pageSize: 20 },
    env: {
      READING_LIST_PAGE_SIZE: envInteger('pageSize', {
        description: 'Default items per page, from 1 to 100.',
      }),
      READING_LIST_INTEGRATION_KEY: envString('integrationKey', {
        secret: true,
        required: false,
      }),
    },
    fields: {
      pageSize: {
        type: 'number',
        description: 'Items per page.',
        examples: [10, 20, 50],
      },
    },
    writable: ['pageSize'],
    apply: { pageSize: 'live' },
    liveMode: 'read-on-use',
    public: ['pageSize'],
    validate(value, context) {
      if (
        !Number.isInteger(value.pageSize) ||
        value.pageSize < 1 ||
        value.pageSize > 100
      ) {
        context.error('pageSize', 'must be an integer from 1 to 100.');
      }
      if (
        value.integrationKey !== undefined &&
        typeof value.integrationKey !== 'string'
      ) {
        context.error('integrationKey', 'must be a string.');
      }
    },
  });
}
```

`defineAppConfig()` の主なオプション：

| オプション | 役割 |
| --- | --- |
| `defaults` | 静的なデフォルトオブジェクト、または `runtime`（`paths` やルーティング情報を含む）を受け取るファクトリー関数 |
| `env` | 明示的な環境変数マッピング（`envString`、`envInteger`、`envBoolean`）。コードデフォルトのない任意項目は `required: false` を指定し、`dist/variables.json` がデプロイ時に必須扱いしないようにします |
| `fields` | セクション相対パスのマニフェスト補助情報（`type`、`types`、`description`、`enum`、`examples`、`required`、`default`、`advanced`、`references`、`secret: false`）。検証本体は引き続き `validate` に置きます |
| `secret` | シークレットとして扱うセクション相対パターン（`secret: true` の `env` マッピングも自動合流）。配下のリーフもマスクされ、データベースストア保存時に暗号化されます |
| `public` | `app.config.public` 経由でブラウザーへ送信を許可するセクション相対リーフパスのホワイトリスト |
| `writable` / `readonly` | `true` または実行時ストアへ書き込み可能なパターン（`readonly` で例外除外、`bootstrap: true` はセクション全体のストア書き込みを禁止） |
| `apply` / `liveMode` | 実行時変更の適用方法（即時 `'live'`、自インスタンス再起動 `'restart'`（既定）、全インスタンス再起動 `'restart-all'`）。`liveMode` は `'subscribe'`（既定）または `'read-on-use'` |
| `validate` | マージ後の最終値（信頼できない入力）を検証し、`context.error()` または `context.warning()` で報告。ネットワーク通信、書き込み、シークレット値の出力は禁止 |

実運用で注意すべき 2 点：

- **名前だけでシークレット扱いされる非機密スカラーの除外**：キー名や親名により自動マスクされる項目（例：`emailAndPassword.autoSignIn`）は、`fields` の該当パスに `secret: false` を指定すると管理者が値とパスを確認できます。明示的な `secret` ルールや接続文字列内の認証情報は引き続き保護され、`secret: false` だけではブラウザーに公開されません。
- **バージョン間の型変更**：ストア書き込みは既存値のスカラー型を維持します（不一致時は `CONFIG_TYPE_MISMATCH`）。バージョン間で型が変わったフィールド（例：真偽値スイッチから画像 URL へ）は、`fields.<path>.types` に受け入れるすべてのスカラー型を列挙します（例：`{ type: 'string', types: ['string', 'boolean'] }`）。デフォルト値のない任意スカラーへの初回書き込みを許可するには、`writable` に正確なパスを挙げ、`fields` に `type` を指定し、マージ結果を検証します。

### 必須セクションの宣言とアプリ側登録

設定ファクトリーが必須のプラグインでは、`defineServerPlugin()` に `requiredConfigSections` を指定します（`ServiceProvider` クラスの `static readonly requiredConfigSections = ['readingList']` も可）。

```ts
// server/plugin.ts
import path from 'node:path';
import { defineServerPlugin } from '@nocobase/app-server/plugins';

export default defineServerPlugin({
  packageName: '@example/app-plugin-reading-list',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['readingList'],
  serviceProviders,
  routes,
});
```

利用側アプリでは `server/config/reading-list.ts` にファクトリーを配置し、`server/config/index.ts` の `defaultAppConfigs({ ..., readingList })` に組み込みます。`config.yml` に値が既に存在してもファクトリー登録は必要です。Server プラグインを登録しただけでは設定ファクトリーは導入されず、未登録の場合は起動前の `pnpm nocobase config check --json` が `config-section-missing` を報告します。

## 安全な公開設定をクライアントへ渡す

Client プラグインには専用の `config` 宣言枠がありません。ブラウザーから参照する設定は 2 系統に分かれます。

- **`client.*`（`app.config.get()`）**：アプリ自身が持つ UI 設定（`client.app.title`、`client.systemSettings.entry`、`client.personalSettings.openMode` など）。システム設定の外観ページで編集し、`app.config.get('app.title')` で読み取ります（[設定、外観、多言語](../../app/capabilities/config-appearance-and-i18n.md)）。
- **サーバー公開フィールド（`app.config.public.get()`）**：Server 設定セクションの `public` ホワイトリストに明記されたリーフパスのみ。`secret: true` はメタデータであり、`public` から除外する代わりにはなりません。API からセクション全体を丸ごと返してはいけません。

プラグインの Client エントリから読み込まれるモジュールで `PublicAppConfig` を拡張すると、アプリ側で型付きアクセスができます。

```ts
// client/public-config.ts
import type { ClientApplication } from '@nocobase/app-client';

declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    readingList: { pageSize?: number };
  }
}

export function readingListPageSize(
  app: Pick<ClientApplication, 'config'>,
): number {
  return app.config.public.get('readingList.pageSize', 20);
}
```

デプロイ構成によっては値が公開されない場合があるため、`PublicAppConfig` の各プロパティは省略可能にします。公開値はブラウザーから閲覧可能なため認可の根拠にはならず、サーバー側で必ず認証と権限を独立して検証してください。

## 実行時設定ストア（`@nocobase/app-plugin-config`）との連携

`@nocobase/app-plugin-config` が登録され、アプリに既定のデータベース接続がある場合、実行時ストアは既定で `database` になります（無効化するには `config.store.type: none` または `APP_CONFIG_STORE=none` を指定）。機密値は `secrets.keys` で暗号化され、内部テーブル（`configEntries`、`configMeta`、`configNodes`）に保存されます。これらのテーブルを直接読み書きしてはいけません。

### `boot()` 以降での読み取りと購読

データベースの起動マイグレーションとストア読み込みは、業務 Provider の `boot()` より前に完了します。

- 書き込み可能な設定は `boot()` 以降で読み取り、`register()` では読み取りません。`register()` で読むとストア適用前の値が固定され、起動警告が出力されます。
- `apply: 'live'` かつ `liveMode: 'subscribe'`（既定）の場合は `boot()` で `app.config.subscribe('readingList', listener)` を登録し、`shutdown()` で解除します。リスナーは直列化された設定キュー内で動作するため、内部から `reload()`、`update()`、`attachStore()` を呼び出せません。
- `liveMode: 'read-on-use'` の場合は処理実行ごとに `app.config.get()` を呼び出し、`update()` 後に実際の動作が変わることをテストで確認します。

### プラグイン自身のルートから実行時設定を提供する

`@nocobase/app-plugin-config` が提供する共通ページ（**System settings → Appearance**）が扱うのは `client` と `i18n` のみです。それ以外のプラグインは自身の設定ルート、ページ、権限を用意し、`app.config` を通じて更新します。

| `app.config` メソッド | 用途 |
| --- | --- |
| `items()`、`namedEntries()`、`status()`、`revisions()` | マスク済みの項目、由来、書き込み可否、再起動待ちパス、現在のストアリビジョンを取得 |
| `update(changes, { expectedRevision, dryRun, actor })` | 検証、永続化、ライブ反映、他ノード通知、値を含まない監査イベント記録を一括実行 |
| `toApiError(error)` | `update()` や `requestRestart()` の例外を標準 `/api` エラーへ変換（対象外は `undefined`） |
| `requestRestart({ scope, force, actor })` | 登録済みの `restartOrchestratorToken` を通じて単一または全インスタンスの再起動を要求 |

```ts
// server/routes/settings/update.ts
import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorHandler,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import { actionAccess } from '@nocobase/authorization/core';
import { Hono } from 'hono';
import { z } from 'zod';

const UpdateBody = z.strictObject({
  revision: z.string(),
  pageSize: z.number().int().min(1).max(100),
});

export default defineApiRoutes<AppPluginApplication>(({ config, container }) => {
  const authentication = container.resolve(authenticationToken);
  const authorization = container.resolve(authorizationToken);
  const path = 'readingList.pageSize';

  return new Hono<AuthorizationEnv>()
    .onError(async (error, context) =>
      apiErrorHandler((await config.toApiError!(error)) ?? error, context),
    )
    .patch(
      '/readingList/settings',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      authorization.guard(actionAccess('readingList.settings', 'manage')),
      describeAudit(false),
      describeRoute({
        tags: ['Reading list'],
        summary: 'Update reading list settings',
        operationId: 'readingListUpdateSettings',
        responses: {
          200: dataResponse(z.object({ takesEffect: z.string(), hint: z.string() })),
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', UpdateBody),
      async (context) => {
        const { revision, pageSize } = context.req.valid('json');
        const { takesEffect, hint } = await config.update!(
          [{ op: 'set', path, value: pageSize }],
          {
            expectedRevision: revision,
            actor: context.get('authz').identity.principal.id,
          },
        );
        return context.json({ data: { takesEffect, hint } });
      },
    );
});
```

設定ルートの実装では以下を守ってください。

- **固定パスと楽観ロック**：リクエストから任意の設定パスを受け取ってはいけません。読み取り時に `config.status!().revision` を返し、更新時に `expectedRevision` として送り返します。`409 CONFIG_REVISION_CONFLICT` が返ったら最新状態を再取得して調整します。
- **書き込み可否、環境変数による上書き、シークレット**：`item.storeWritable` が `true` の項目だけ編集可能にし、不可なら `item.readonlyReason` を表示します。シークレットは `[redacted]` で返され、そのまま `[redacted]` を送り返すと保存値を維持します。`{ op: 'unset', path }` はストア上書きを削除しデプロイ値または既定値へ戻します。
- **反映状態とドライラン**：`dryRun: true` で保存や監査を伴わずに検証できます。即時反映されたと判断できるのは `takesEffect === 'now'` のときのみです。`'restart'`、`'restartAll'`、`'shadowed'`（上位の環境変数や実行時上書きが優先）は `hint` に従って案内します。
- **セッションと監査**：更新ルートでは `requireSignInSession()` で対話セッションを必須にし、`app.config.update()` 自身の値なし監査ログと重複しないよう `describeAudit(false)` を付けます。管理用設定を返す `GET` ルートには `'x-agent-read-opt-out'` を付けて理由を明記します。
- **動的名前付きエントリ**：`delivery.providers.*` のような動的プロバイダーマップを編集する場合は、`@nocobase/app-server/config` の `namedEntryConfig()`、`planLeafPatch()`、`commitNamedEntryChanges()` を利用します。既存エントリの判別子（`type` など）を切り替える際は、`{ op: 'set', path: entryPath, value: fullEntry }` でエントリ全体を置き換え、新しいバリアントのシークレット暗号化を再計算させます。

### マルチインスタンス同期、通知、再起動連携

各インスタンスは `config.node.id`（`APP_CONFIG_NODE_ID`、未指定時は自動生成）で自身を識別し、定期的にハートビートを送信します。あるノードがストアを更新すると次の仕組みで伝播します。

- **変更通知**：`@nocobase/app-server/config` は `configNotifierRegistryToken` から `configNotifierToken` を解決します。既定の `inProcess` アダプターは同一プロセス内にしか届かないため、複数ノード稼働時は `pnpm nocobase config status` に `CONFIG_NOTIFIER_LOCAL` が出ます。クラスタープラグインは `register()` で `registry.register(name, factory, { sharing: 'shared' })` を登録し（値は含めず通知のみ）、`config.notifier.adapter` で選択します。
- **ポーリング補完**：`config.sync.pollIntervalMs` ミリ秒（`APP_CONFIG_SYNC_POLL_MS`、既定 `30000`、`0` で無効）ごとにストアリビジョンをポーリングします。
- **再起動オーケストレーション**：Host またはクラスタープラグインが `@nocobase/app-server/config` の `restartOrchestratorToken` を登録すると、`app.config.requestRestart({ scope: 'auto' })` で対象ノードを再起動できます。未登録の場合は `CONFIG_RESTART_UNAVAILABLE` となるため、管理者へ手動再起動を案内します。
- **外部ストアバックエンド**：`register()` で `configStoreRegistryToken` に別ストアを登録し（暗号化非対応なら `supportsSecrets: false`）、`config.store.type` で切り替えることもできます。

### 書き込み可能フィールドのリネームや削除に伴うマイグレーション

実行時上書きはフルパス（例：`readingList.pageSize`）でストアに保存されます。`writable` フィールドをリネームまたは削除したまま放置すると、旧データが孤立して `pnpm nocobase config check` で `CONFIG_STORE_ORPHAN` と報告されます。

同じ変更内にデータベースマイグレーションを含め、`peerDependencies` に `@nocobase/app-plugin-config` を宣言し、`@nocobase/app-plugin-config/server/migration` のヘルパーを既定トランザクションのまま（`transaction: false` にしない）呼び出します。

```ts
// database/migrations/202701150001_rename_reading_list_page_size.ts
import {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
} from '@nocobase/app-plugin-config/server/migration';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202701150001_rename_reading_list_page_size',

  async up(context) {
    if (
      (await renameConfigStoreEntry(
        context,
        'readingList.pageSize',
        'readingList.defaultPageSize',
      )) === 'skipped'
    ) {
      await removeConfigStoreEntry(context, 'readingList.pageSize');
    }
    await removeConfigStoreEntry(context, 'readingList.legacyMode');
  },

  async down(context) {
    await renameConfigStoreEntry(
      context,
      'readingList.defaultPageSize',
      'readingList.pageSize',
    );
  },
});

export default migration;
```

- `renameConfigStoreEntry()` は `'renamed'`、`'skipped'`（移行先に既存値があり `{ overwrite: true }` 未指定）、`'missing'`（対象なしまたはストアテーブル未作成）を返します。暗号化済み値は `secrets.keys` で復号し新パス向けに再暗号化されます。平文フィールドをシークレットパスへ移すと起動時に `CONFIG_STORE_UNSEALABLE` として無視されるため避けてください。
- `removeConfigStoreEntry()` は不要なエントリを削除します（暗号化済みエントリも復号せずに削除可能）。
- `seedConfigStoreEntries(context, entries, { overwrite })` は旧プラグインテーブルの平文かつ非 `null` の設定値をデータベースストアへ移行します。シークレットパスには使えません。

マイグレーションのテストとチェックサム管理は [データベースリソース、マイグレーション、シード](../server/database-and-migrations.md) を参照してください。

## バックエンドアダプタープラグインと設定バリアントの接続

### 厳格な `default` と `backends` 構造

アプリ所有の `concurrency`、`jobs`、`queue` セクションは `default` と `backends` のみを受け付けます。組み込みのローカルアダプター名は固定（Concurrency は `mutex`、Jobs は `memory`、Queue は `inMemory`）で、名前付きエントリはすべて `backends` 配下に置きます。

```yaml
concurrency:
  default: local
  backends:
    local:
      adapter: mutex
jobs:
  default: distributed
  backends:
    local:
      adapter: memory
    distributed:
      adapter: redis
      connection:
        host: redis.internal
        port: 6379
queue:
  default: local
  backends:
    local:
      adapter: inMemory
```

バックエンドアダプタープラグイン（`@nocobase/app-plugin-concurrency-redis`、`@nocobase/app-plugin-jobs-redis`、`@nocobase/app-plugin-queue-redis` など）を実装する際の要点：

1. 独自トークンを新設せず、所有元パッケージの `ServiceToken`（例：`@nocobase/app-plugin-concurrency/server` の `concurrencyServiceToken`、`@nocobase/app-server/jobs` の `jobExecutorServiceToken`）をインポートし、所有元を `peerDependencies` に置きます。
2. `ServiceProvider.register()` 内で `registerImplementation('redis', ...)` を呼び出して実装を登録します。
3. 未登録バックエンドが選択された場合は必ず明示的に失敗させ、ローカル実装へ暗黙フォールバックしないでください。
4. カスタムプロバイダーには独自のドライバー名を使い、組み込みバリアント（`caching.providers.*` の `memory` など）とフィールド定義が衝突しないようにします。

### `defineConfigVariant` で名前付きバリアントグループを拡張する

ホスト側のセクションがすでに `variants` と `dynamicEntries` を宣言している場合（例：`delivery` が `variants: { 'providers.*': { by: 'type', fields: {} } }` と `dynamicEntries: { 'providers.*': { keyPattern: '^[a-z][a-z0-9-]*$' } }` を宣言）、アダプタープラグインは `defineConfigVariant()` と `defineServerPlugin()` の `configVariants` で静的にバリアントを追加します。

```ts
import { defineConfigVariant } from '@nocobase/app-server/config';
import { defineServerPlugin } from '@nocobase/app-server/plugins';

const relay = defineConfigVariant({
  section: 'delivery',
  group: 'providers.*',
  variant: 'relay',
  fields: {
    'server.host': { type: 'string', required: true, writable: true },
    'server.pin': { type: 'string', required: true, secret: true, writable: true },
    mode: { type: 'string', enum: ['test', 'live'], writable: true },
  },
  validate(entry, context) {
    if (entry.mode === 'live' && !entry.server) {
      context.error('server.host', 'A live relay needs a server.');
    }
  },
});

export default defineServerPlugin({
  packageName: '@example/app-plugin-relay',
  baseDir: import.meta.dirname,
  requiredConfigSections: ['delivery'],
  configVariants: [relay],
});
```

ランタイムは環境変数マッピングの読み込みやストア接続より前に静的な `configVariants` を収集します。新しいバリアントプラグインでは `register()` や `boot()` から `defineSections()` を呼ばないでください。グループ不在、判別子の再定義、バリアント定義の衝突は設定検証エラーになります。

## システム設定ページと個人設定ページの登録

プラグインは Client の `routes` フィールドで設定画面を宣言します。アプリ全体の管理画面は `/settings` 配下の `defineSystemSettingsRoutes()`、ユーザー個人の設定画面は `/me` 配下の `definePersonalSettingsRoutes()` を使います。一般的なルート設計は [ページ、ルート、メニュー](../client/pages-and-menus.md) を参照してください。

### `defineSystemSettingsRoutes` によるシステム設定

`defineSystemSettingsRoutes()` の `path` は `/settings` からの相対パスであり、URL にカテゴリ名は含まれません。最上位ページは `@nocobase/app-client/plugins` の `SYSTEM_SETTINGS_CATEGORIES` で所属カテゴリを指定します。

| 定数（`SYSTEM_SETTINGS_CATEGORIES`） | 順序 | 主な対象 |
| --- | --- | --- |
| `account` | 100 | ユーザー、ロールと権限、認証、API キー |
| `ai` | 200 | エージェント、モデル、ランタイム、Skills、MCP、利用状況、ナレッジ（既定は折りたたみサブメニュー） |
| `messages` | 300 | 通知、メールボックス |
| `automation` | 400 | ワークフロー、承認、スケジュールジョブ |
| `data` | 500 | ファイルストレージ、データベース |
| `application` | 600 | アプリ名、ロゴ、テーマ、レイアウト、既定言語 |
| `system` | 700 | プラグイン、設定、クラスター、ログ、デプロイ |
| `other` | 900 | 他カテゴリに該当しないページの受け皿（非表示不可） |

```ts
// client/routes.ts
import {
  defineSystemSettingsRoutes,
  pageAccess,
  SYSTEM_SETTINGS_CATEGORIES,
} from '@nocobase/app-client/plugins';
import { BookOpen } from 'lucide-react';

export default defineSystemSettingsRoutes([
  {
    parent: SYSTEM_SETTINGS_CATEGORIES.system,
    name: 'readingListSettings',
    path: '/reading-list', // /settings/reading-list にマウント
    authz: pageAccess('settings.readingList'),
    navigation: {
      title: 'settings.title',
      description: 'settings.description',
      icon: BookOpen,
    },
    breadcrumb: { title: 'settings.title' },
    componentLoader: () => import('./pages/reading-list-settings.js'),
  },
]);
```

- 保護が必要な設定ページには必ず `authz: pageAccess('settings.<key>')` を宣言します。省略すると無制限管理者のみアクセス可能（`'unrestricted'`）になります。
- 複数ビューを持つ設定モジュールは `kind: 'module'` の親グループ配下にタブ用子ルートを定義します。独自カテゴリを追加したい場合は `category: true`（折りたたむ場合は `submenu: true`）を付けたルートグループを定義し、`navigation.order` を組み込みカテゴリの間に配置します。
- `path` に `/main` などのデプロイベースパスを含めないでください。

### `definePersonalSettingsRoutes` による個人設定

サインイン済みユーザーが自身の設定、個人 API キー、連携アカウントを管理する画面は `definePersonalSettingsRoutes()` で `/me` 配下に登録します。

```ts
import {
  definePersonalSettingsRoutes,
  PERSONAL_SETTINGS_CATEGORIES,
} from '@nocobase/app-client/plugins';

export default definePersonalSettingsRoutes([
  {
    parent: PERSONAL_SETTINGS_CATEGORIES.integrations,
    name: 'myMailAccounts',
    path: '/mail-accounts', // /me/mail-accounts にマウント
    navigation: { title: 'me.mailAccounts' },
    breadcrumb: { title: 'me.mailAccounts' },
    componentLoader: () => import('./pages/me/mail-accounts.js'),
  },
]);
```

組み込みの個人カテゴリは `PERSONAL_SETTINGS_CATEGORIES.account`（100）と `PERSONAL_SETTINGS_CATEGORIES.integrations`（200）です。`authz` を省略するとすべてのサインイン済みユーザーに許可され（`auth: 'required'`、`authz: 'skip'`）、ロール権限マトリクスには表示されません。対応するサーバー API はリクエストパラメータのユーザー ID ではなく、必ずセッション上の本人データのみを読み書きしてください。

### 設定 API と権限リソースの保護

クライアントの `authz` はメニュー表示とルート読み込みの制御にとどまります。サーバー Provider の `boot()` で設定用権限リソースを登録し、すべての HTTP エンドポイントを個別に保護してください。

```ts
import { label } from '@nocobase/i18n';

authz.resources.define({
  id: 'readingList.settings',
  surface: 'settings',
  title: label('readingList.title'),
  usedOn: ['settings.readingList'],
  actions: {
    read: { title: label('readingList.read'), defaultFor: ['settings.readingList'] },
    manage: {
      title: label('readingList.manage'),
      requires: ['read'],
      humanOnly: label('readingList.manageHumanOnly'),
    },
  },
});
```

編集画面では保存済みベースラインと編集ドラフトを分離し、更新ボタンを `useCan()` で制御して未保存離脱を防止します。また実際の `createRouter()` に対して匿名（`401`）、読み取り専用からの更新拒否（`403`）、権限ありの保存、不正ペイロードのテストを実行します。上書き可能な設定画面と API の設計は [上書き可能ユニットの宣言](ejectable-units.md) と [ルートと HTTP API](../server/routes-and-apis.md) を参照してください。

## `config manifest` と `config check` による検証

利用側アプリのルートで、宣言したメタデータと最終設定を起動前やリリース前に検証します。

```bash
# セクションのルール、knownPaths、バリアント、namedEntries を確認
pnpm nocobase config manifest --section readingList

# ファイル、環境変数、ストア上書き、requiredConfigSections を検証
pnpm nocobase config check --json
pnpm nocobase config check --no-connect --strict

# 単一キーの優先順位、ロック状態、有効な由来を追跡
pnpm nocobase config get readingList.pageSize --explain --json

# 書き込みをドライランし、環境変数に覆われている場合は失敗終了
pnpm nocobase config set readingList.pageSize=30 --target auto --dry-run --fail-on-shadowed

# 稼働ノードのリビジョン、通知アダプター状態、再起動待ちパスを確認
pnpm nocobase config status --json
```

`pnpm build` は同じメタデータをシークレット値なしで `dist/config-manifest.json` と `dist/variables.json` に書き出します。CLI 検証に加え、環境変数がファイルより優先されること、`app.config.publicValues()` にシークレットが含まれないこと、不正値が拒否されること、`app.config.update()` 後に動作が変わることを自動テストで確認してください（[テストと検証](testing-and-verification.md)）。
