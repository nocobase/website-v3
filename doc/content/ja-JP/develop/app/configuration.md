---
title: カスタム設定
metaDescription: NocoBase 3 アプリで AppConfig と業務テーブルを使い分け、カスタム設定セクションの宣言、サーバー／クライアント／CLI での読み取り、writable ライブ更新、保護された設定 API の実装と検証方法を解説します。
---

NocoBase 3 アプリを開発していると、外部 API キー、レート上限、機能フラグ、承認ルール、採番テンプレート、マスタ辞書といった「設定系データ」を扱う場面が頻出します。このページでは、設定系データの適切な保存先選び、カスタム設定セクションの宣言と各ランタイムからの読み取り、および管理者向け実行時編集機能の実装方法を解説します。

デプロイ時の `config.yml` 設定のみ確認したい場合は[アプリ設定](../../manual/operations/configuration.md)、5 層マージとリコンサイルエンジンの内部動作は[設定読み込みの仕組み](../framework/configuration-loading.md)、既定テンプレートの組み込み設定一覧は[設定リファレンス](../reference/configuration.md)を参照してください。

## 保存先の選択：AppConfig か業務テーブルか

すべてのパラメーターを `AppConfig` に入れるべきではありません。実行時設定ストアは低頻度のアプリ全体設定向け（上限 `2000` エントリ、1 値 `64 KiB`）です。まず次の基準で切り分けてください。

| データの特性 | 推奨される保存先 | 代表例 |
| --- | --- | --- |
| 環境ごとに変わり DB 接続前に必要、または運用担当者が `config.yml`／環境変数で管理 | **静的読み取り専用 `AppConfig`** | 外部サービス URL とタイムアウト、静的機能フラグ、固定 Webhook シークレット |
| アプリ全体で単一の値、運用基準値を持ち管理者が時々オンライン変更して全ノードへ同期 | **書き込み可能 `AppConfig`（`writable`）** | お知らせページ件数、外部連携資格情報、通知しきい値、名前付き接続（`dynamicEntries`） |
| 頻繁に増減し部署／ユーザー／案件単位で管理、結合検索や承認履歴が必要 | **業務データベーステーブル（`@nocobase/db`）** | マスタ辞書、承認フロー定義、料金プラン、出力テンプレート、チーム別ルール |
| エンドユーザー個人の表示設定 | **ユーザー設定（`userPreferences`）** | 個人言語、配色モード、テーマプリセット、テーブル列設定 |

ページネーション検索、業務テーブルとの外部キー結合、あるいは数百件を超える拡張が見込まれるデータは、`AppConfig` ではなく通常の業務テーブルとして設計してください。

## 静的・デプロイ時設定

管理画面から変更させないパラメーターは、読み取り専用の `AppConfig` セクションに定義します。`config.yml`・環境変数マッピング・起動前検証・自動マスキングが揃い、実行時の設定ドリフトも発生しません。

### カスタムセクションの宣言と登録

`server/config/` にセクションファイルを作成し、`defineAppConfig()` で既定値・フィールド定義・環境変数マッピング・機密／公開ホワイトリスト・純粋な検証関数を宣言します。以下は `server/config/announcements.ts` の例です。

```ts
import {
  defineAppConfig,
  envBoolean,
  envInteger,
  envString,
} from '@nocobase/app-server/config';

export interface AnnouncementsConfig {
  readonly enabled: boolean;
  readonly pageSize: number;
  readonly webhookSecret?: string;
}

export default defineAppConfig<AnnouncementsConfig>({
  defaults: {
    enabled: true,
    pageSize: 20,
  },
  fields: {
    enabled: {
      type: 'boolean',
      description: 'Whether the announcements banner is enabled.',
    },
    pageSize: {
      type: 'number',
      description: 'Default announcements per page (1 to 100).',
      examples: [10, 20, 50],
    },
    webhookSecret: {
      type: 'string',
      description: 'Shared secret for verifying outbound announcement webhooks.',
    },
  },
  secret: ['webhookSecret'],
  public: ['enabled', 'pageSize'],
  env: {
    ANNOUNCEMENTS_ENABLED: envBoolean('enabled'),
    ANNOUNCEMENTS_PAGE_SIZE: envInteger('pageSize'),
    ANNOUNCEMENTS_WEBHOOK_SECRET: envString('webhookSecret', {
      secret: true,
      required: false,
    }),
  },
  validate(value, context) {
    if (!Number.isInteger(value.pageSize) || value.pageSize < 1 || value.pageSize > 100) {
      context.error('pageSize', 'Expected an integer between 1 and 100.');
    }
  },
});
```

続いて `server/config/index.ts` の `defaultAppConfigs({ ... })` に登録し、`config.example.yml` へコメント付きのサンプルキーを追記します（実際のシークレットは記載しないでください）。

```ts
// server/config/index.ts（テンプレート既存の組み込みセクションはすべて維持）
import { defaultAppConfigs } from '@nocobase/app-server/config';
import announcements from './announcements.js';
// ... 既存の組み込みインポート

export default defaultAppConfigs({
  // ... 既存の組み込みセクション
  announcements,
});
```

宣言時は次の 3 点を守ってください。

- 同じパスを `public` と `secret` の両方に指定しないでください（起動検証でエラーになります）。
- `validate()` は純粋関数に保ち、ネットワーク通信・DB 書き込み・エラー文への機密値埋め込みを行わないでください。
- YAML 内に `${VAR}` を書かないでください。YAML は変数を展開しないため、必ず `env` オプションでマッピングを宣言します。

### サーバー側での読み取り

サーバーの `ServiceProvider`・業務サービス・ルートハンドラーでは `process.env` を直接読まず、常に `app.config.get<T>(path)` 経由でマージ済みの値を取得します。

```ts
import type { AnnouncementsConfig } from '../config/announcements.js';

const pageSize = this.app.config.get<number>('announcements.pageSize') ?? 20;
const announcements = this.app.config.get<AnnouncementsConfig>('announcements');
```

静的読み取り専用セクションは `register()` または `boot()` で参照できますが、後述の書き込み可能セクションは必ず `boot()` 以降またはリクエスト処理時に読み取ってください。

### クライアント側での 2 系統読み取り

ブラウザーへ渡される設定は、明確に分離された 2 つのチャネルから読み取ります。

- **`app.config.get(path)`（アプリ UI 設定）**：`client/config/` の既定値（既定テンプレートには `auth`・`app`・`api`・`systemSettings`・`layout` の 5 セクションが含まれます。`app-menu.ts`・`settings-menu.ts`・`header-menu.ts`・`menu-icons.ts` はコードレベルのナビゲーション定義であり `config.yml` の管理対象外です）とサーバーの `server/config/client.ts` を統合して取得します。
- **`app.config.public.get(path)`（サーバー公開設定）**：各サーバーセクションの `public` で明示公開されたパス（例：`announcements.enabled`・`announcements.pageSize`）およびランタイム付与の `i18n.defaultLocale`・`app.displayName`・`app.version` を取得します。

まずクライアント側で `PublicAppConfig` を型拡張します（例：`client/config/public.ts`）。

```ts
declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    announcements?: {
      readonly enabled?: boolean;
      readonly pageSize?: number;
    };
  }
}

export {};
```

コンポーネントやクライアントサービスでは用途に応じて使い分けます。

```ts
import { useClientApplication } from '@nocobase/app-client';

export function useAnnouncementConfig() {
  const app = useClientApplication();
  const appTitle = app.config.get<string>('app.title');
  const enabled = app.config.public.get('announcements.enabled') ?? true;
  const pageSize = app.config.public.get('announcements.pageSize') ?? 20;
  return { appTitle, enabled, pageSize };
}
```

2 系統を混用しないでください。開発モードでは、サーバーの `public` キーを `app.config.get()` で読むと例外が投げられ、未宣言キーを `app.config.public.get()` で読むと警告が出力されます。詳細は[クライアントサービスとコンテナ](client/services-and-container.md)を参照してください。

### カスタム CLI コマンドでの読み取り

`cli/commands/` に独自コマンドを作る場合は `AppCommand` を継承し、`this.withApp()` を利用します（[アプリコマンドの作成](cli/app-commands.md)）。`withApp()` は**生成済み・未起動**の `app` を渡し、終了時・例外時ともに自動クリーンアップを行います。目的に応じて 3 段階の起動深度を選べます。

| 起動深度 | 呼び出し方 | 取得できる範囲 |
| --- | --- | --- |
| **1. 静的設定のみ（最速）** | 直接 `app.config.get(...)` を呼ぶ | `defaults` + `deployment`（`config.yml`）+ `env`（DB 接続なし、`store` 上書きは**含まれない**） |
| **2. サービス登録のみ** | 先に `app.registerProviders()` を呼ぶ | コンテナ登録サービスが利用可能（DB・`store` は未接続） |
| **3. 実行時ストアを含む完全構成** | 先に `await app.start()` を呼ぶ | マイグレーション・`store` 接続・全ライフサイクル完了後の最終値 |

```ts
import { AppCommand } from '@nocobase/app-cli';

export default class ShowAnnouncementsConfigCommand extends AppCommand {
  static override description = 'Inspect effective announcements configuration';

  override async run(): Promise<unknown> {
    return this.withApp(async ({ app }) => {
      // DB ストアの上書きを含む最終有効値が必要なときだけ start() を呼ぶ
      await app.start();
      const pageSize = app.config.get<number>('announcements.pageSize');
      this.log(`announcements.pageSize = ${pageSize}`);
      return { pageSize };
    });
  }
}
```

## 実行時に編集可能な設定

再デプロイなしで管理者がオンライン編集でき、複数インスタンスへ自動同期したい項目は、`defineAppConfig()` に書き込みルールを宣言し、アプリ独自の設定 API と画面から操作します。

### writable・反映モードと動的エントリの宣言

`writable`・`apply`・`liveMode` を使って、実行時ストアへ保存できるリーフと反映方式を指定します。

```ts
export default defineAppConfig<AnnouncementsConfig>({
  defaults: { enabled: true, pageSize: 20 },
  fields: {
    enabled: { type: 'boolean' },
    pageSize: { type: 'number' },
    webhookSecret: { type: 'string' },
  },
  secret: ['webhookSecret'],
  public: ['enabled', 'pageSize'],
  writable: ['enabled', 'pageSize', 'webhookSecret'],
  // 単一指定（'live' | 'restart' | 'restart-all'）またはパス別指定：
  // apply: { enabled: 'live', pageSize: 'live', webhookSecret: 'live' }
  apply: 'live',
  // 既定は 'read-on-use'（利用時に都度 app.config.get を読む）。
  // メモリキャッシュや常駐接続を更新する必要がある場合は 'subscribe' を指定。
  liveMode: 'read-on-use',
  validate(value, context) {
    if (!Number.isInteger(value.pageSize) || value.pageSize < 1 || value.pageSize > 100) {
      context.error('pageSize', 'Expected an integer between 1 and 100.');
    }
  },
});
```

- **`writable` にはリーフパスを指定**：オブジェクト全体に対して通常の `writable` を指定すると検証警告が出ます。
- **動的な名前付きエントリ（複数の Webhook や外部連携など）**：`variants` と `dynamicEntries` を組み合わせ、必要に応じて `isolated: true` を有効にすると既存の破損エントリが起動や他エントリ編集を阻害しなくなります。
- **`bootstrap: true` と `writable` は併用不可**：ブートストラップ設定は DB 接続前に使われるため常に読み取り専用です。

### boot での読み取りと subscribe によるライブ更新

実行時ストアはデータベースプロバイダーのマイグレーション後に接続されるため、次の原則を守ってください。

1. **`ServiceProvider.register()` で書き込み可能セクションを読まない**：ストア接続前のため `CONFIG_READ_BEFORE_STORE` 警告が記録されます。
2. リクエストごとに `app.config.get()` を呼ぶ処理は既定の `liveMode: 'read-on-use'` のままで最新値を得られます。
3. クライアントインスタンスやキャッシュを常駐保持するサービスは `liveMode: 'subscribe'` とし、`boot()` で初期読み込みと購読を行い、`shutdown()` で解除します。

```ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AnnouncementsConfig } from '../config/announcements.js';

export class AnnouncementsProvider extends ServiceProvider {
  private unsubscribe?: () => void;

  override async boot(): Promise<void> {
    const initial = this.app.config.get<AnnouncementsConfig>('announcements');
    this.applyRuntimeConfig(initial);

    this.unsubscribe = this.app.config.subscribe<AnnouncementsConfig>(
      'announcements',
      ({ current }) => {
        this.applyRuntimeConfig(current);
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private applyRuntimeConfig(_config: AnnouncementsConfig | undefined): void {
    // メモリ内クライアントやキャッシュを更新。ここで app.config.reload() や update() は呼ばない
  }
}
```

### 保護されたアプリ設定 API と画面の実装

NocoBase 3 には全設定を束ねる単一画面や汎用 `/api/config` エンドポイントはありません。管理画面から編集したいアプリ独自設定は、業務側の設定ルート（例：`/api/announcements/settings`）とシステム設定画面（`defineSystemSettingsRoutes`）で提供し、次の規約に従います。

- **権限保護と OpenAPI 宣言**：`requirePermission` と `describeRoute` で読み書きルートを保護します（[ルート](server/routes.md)・[認可](server/authorization.md)）。
- **読み取り時に `revision` とメタ情報を返す**：`app.config.items()` と `app.config.revisions().store` から、マスク済み `value`・`source`・`editable`・`readonlyReason`・`stored`・`baseValue` を返却します。
- **書き込みは `planLeafPatch` + `commitNamedEntryChanges` を使用**：未変更値や `[redacted]` プレースホルダーを自動スキップし、`null` やデプロイ基準値と一致する値を `unset` へ変換して `CONFIG_STORE_EQUALS_BASE` を防ぎつつ、`expectedRevision` で楽観ロックを検証します。
- **`app.config.toApiError()` でエラー変換**：`(await app.config.toApiError(error)) ?? error` を `apiErrorHandler` へ渡し、競合・ロック・検証エラーを標準 `ApiError` として返します。

```ts
import {
  commitNamedEntryChanges,
  planLeafPatch,
} from '@nocobase/app-server/config';
import { apiErrorHandler, ApiError } from '@nocobase/app-server/router';

// 権限保護された PATCH /api/announcements/settings ハンドラー内：
try {
  const plan = planLeafPatch(app.config, 'announcements', {
    enabled: body.enabled,
    pageSize: body.pageSize,
    webhookSecret: body.webhookSecret, // UI から '[redacted]' が返されても自動スキップ
  });

  const result = await commitNamedEntryChanges(app.config, plan, {
    expectedRevision: body.revision,
    actor: currentUser.id,
    dryRun: body.dryRun,
  });

  return c.json({
    revision: result.revision,
    takesEffect: result.takesEffect,
    hint: result.hint,
    shadowed: result.shadowed,
  });
} catch (error) {
  const mapped = (await app.config.toApiError?.(error)) ?? error;
  return apiErrorHandler(c, mapped instanceof Error ? mapped : new ApiError({ status: 'INTERNAL', reason: 'INTERNAL_ERROR', message: 'Failed to update settings.' }));
}
```

`apply: 'restart'` の項目を更新した場合は `result.takesEffect`（`'restart'` / `'restartAll'`）を見て運用者へ再起動を案内するか、オーケストレーター登録済みであれば `app.config.requestRestart({ scope: 'auto', reason, actor })` を呼び出します。

### 動的名前付きエントリの編集と参照保護

`integrations.webhooks.<name>` のような動的エントリ群を編集する場合は、手動で `ConfigChange` を組み立てず `@nocobase/app-server/config` の `namedEntryConfig()` と `findConfigReferences()` を使います。

```ts
import {
  findConfigReferences,
  namedEntryConfig,
} from '@nocobase/app-server/config';

const webhooks = namedEntryConfig(app.config, 'integrations.webhooks');

// 1. 全エントリの編集可否・削除可否・再起動待ち状態を取得
const entries = webhooks.inspect();

// 2. 新規作成（全体書き込み）または差分更新（識別キー type の切替時は planCreate で全体置換）
const createPlan = webhooks.planCreate('crm', { type: 'http', url: 'https://crm.example.com/hook', secret: '...' });
await webhooks.commit(createPlan, { expectedRevision, actor: currentUser.id });

// 3. 削除前に他セクションからの参照を確認（fields.<path>.references 宣言を走査）
const refs = findConfigReferences(app.config, 'integrations.webhooks', 'crm');
if (refs.length > 0) {
  throw new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: 'ENTRY_IN_USE',
    message: `Referenced by: ${refs.map((ref) => ref.path).join(', ')}`,
  });
}

const deletePlan = webhooks.planDelete('crm');
if (!deletePlan.ok) {
  // reason は 'notFound' | 'protected' | 'inDeployment' | 'readonly'
  // config.yml や既定値にあるエントリはストアから削除できず、上書きリセットのみ可能
  throw new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: `CANNOT_DELETE_${deletePlan.reason.toUpperCase()}`,
    message: `Cannot delete entry (${deletePlan.reason}).`,
  });
}
await webhooks.commit(deletePlan, { expectedRevision, actor: currentUser.id });
```

## 開発時の検証とよくある落とし穴

### 検証・プレビュー・環境変数一覧コマンド

`server/config/*.ts` を追加・更新したら、次のコマンドで宣言整合性を検証してください。

```bash
# 全セクション規約・config.yml・環境変数・DB 接続をまとめて検査
pnpm nocobase config check --strict

# アプリ全体の完全な設定メタデータ（セクション・型・書き込み可否・反映方式）を出力
pnpm nocobase config manifest --json

# 宣言済み環境変数一覧と未設定の必須項目を確認
pnpm nocobase config env --missing-required
pnpm nocobase config variables --json

# 単一パスの各層上書き値と最終反映元を確認
pnpm nocobase config get announcements.pageSize --explain
```

`pnpm build` 実行時には `dist/config-manifest.json` と `dist/variables.json` が自動生成され、ローカルの `.env` や `config.yml` は成果物に含まれません。

### 落とし穴チェックリスト

- **`register()` で書き込み可能セクションを読む**：`CONFIG_READ_BEFORE_STORE` が発生し、ストア反映前の値を取得してしまいます。必ず `boot()` または利用時に読んでください。
- **`apply: 'live'` + `liveMode: 'subscribe'` なのに `subscribe()` 未登録**：起動完了時に購読漏れ警告が出ます。リスナー不要なら既定の `liveMode: 'read-on-use'` を使います。
- **既定値へ戻すのに空文字 `""` を書き込む**：空文字が `store` に残って `config.yml` を隠し続けます。必ず `{ op: 'unset', path }`（または `planLeafPatch` への `null` / 基準値渡し）で解除してください。
- **`config.yml` や `.env` を Git へコミットする**：リポジトリにはプレースホルダー入りの `config.example.yml` のみをコミットします。
- **業務コードから `process.env` を直接読む**：`config env`・`dist/variables.json`・マスキング・型検証をすり抜けてしまうため、必ず `defineAppConfig({ env })` で宣言して `app.config.get()` 経由で読み取ってください。

## 関連ドキュメント

- 運用向けの `config.yml` 設定とキーローテーション：[アプリ設定](../../manual/operations/configuration.md)
- プラグインでの設定ファクトリ・自動配線・ストア移行：[設定拡張](../plugins/extensions/configuration.md)
- 5 層読み込み・リコンサイルエンジン・暗号化・外部設定センター拡張：[設定読み込みの仕組み](../framework/configuration-loading.md)
- 既定テンプレートの全セクション・環境変数・エラーコード：[設定リファレンス](../reference/configuration.md)
- CLI オプション全体：[CLI リファレンス](../reference/cli.md)
