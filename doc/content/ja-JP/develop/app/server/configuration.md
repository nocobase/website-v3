---
title: 設定
metaDescription: "NocoBase 3 のサーバー設定を段階的に習得します。設定システムと業務テーブルの使い分け、server/config/ でのフィールド集約型の静的設定宣言、public によるブラウザーへの安全な公開、writable オンラインライブ更新と sectionSettings() 設定 API の実装まで解説します。"
---

アプリのサーバー側を開発していると、コードにハードコードするべきではないものの業務テーブルを作るほどでもないパラメーターが必ず出てきます。外部サービスのタイムアウトと署名シークレット、モジュールの機能フラグ、既定のページ件数、サードパーティのコールバック URL などです。コード各所で `process.env` を直接読むと、リリース前に不足項目を洗い出しにくく、ログやエラー応答にシークレットが漏えいするリスクも高まります。

NocoBase 3 の設定システム（`AppConfig`）はこうしたパラメーターを単一の宣言に集約します。`server/config/` で**設定セクションを 1 度宣言するだけ**で、既定値、`config.yml` と環境変数の明示マッピング、起動前検証（`config check`）、機密項目の自動マスキングがまとめて備わります。さらに必要になれば、1 行足すだけで安全な項目をブラウザーへ公開したり、管理画面からのオンライン編集とマルチインスタンスのライブ同期を有効化したりできます。

> [!TIP]
> デプロイ時に `config.yml` や `.env` を編集したいだけの場合は [マニュアル › アプリ設定](../../../manual/operations/configuration.md) を参照してください。再利用可能なプラグインを開発する場合は [プラグイン開発 › 設定拡張](../../plugins/extensions/configuration.md)、5 層マージ、リコンサイルエンジン、暗号化ストアの仕組みを詳しく知りたい場合は [設定読み込みの仕組み](../../framework/configuration-loading.md) を参照してください。

## まず配置先を選ぶ：設定システムに入れるべきもの

「調整できるデータ」のすべてが `AppConfig` に向くわけではありません。宣言を始める前に、データの性質で配置先を確認します。

| データの性質 | 推奨される配置先 | 代表例 |
| --- | --- | --- |
| 環境ごとに変わり、DB 接続前に必要、または運用者が `config.yml` / 環境変数で管理 | **静的設定（読み取り専用 `AppConfig`）** | 外部サービスのタイムアウト、読み取り専用スイッチ、デプロイ時の接続パラメーター |
| アプリ全体で使うパラメーターで、運用基準値を持ちつつ管理者が随時オンライン調整し複数インスタンスへ同期 | **書き込み可能設定（`writable` `AppConfig`）** | モジュールスイッチ、既定ページ件数、外部連携の認証情報、複数の名前付きサービス（`dynamicEntries`） |
| 頻繁に追加・削除され、部門 / ユーザー / プロジェクトごとの分離やページング検索・外部キー連携が必要 | **業務テーブル（`@nocobase/db`）** | コードマスタ、承認フローテンプレート、料金プラン、複数出力テンプレート |
| エンドユーザー個人の好み | **ユーザー設定（`userPreferences`）** | 個人言語、配色モード、テーマプリセット、テーブル列幅の好み |

実行時設定ストアは低頻度のアプリ全体パラメーター向け（総エントリ上限 `2000` 件、1 値の上限 `64 KiB`）です。ページング検索や業務テーブルとの関連付けが必要な場合、あるいは業務成長に伴って数百件を超える可能性がある場合は、直接業務テーブルを作成してください。

## ステップ 1：読み取り専用の静的設定を宣言して読み取る

ここでは中立的なアプリセクション **`feature`** を例に、もっともよく使う静的読み取り専用設定を実装します（`config.yml`、環境変数の明示マッピング、起動前検証、自動マスキングに対応し、実行時ドリフトも発生しません）。

### 1. `server/config/` にセクションファイルを作成する

`server/config/feature.ts` を作成し、`fields` 内に各フィールドの型、既定値、環境変数、マスキング設定をまとめて記述します。

```ts
// server/config/feature.ts
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface FeatureConfig {
  readonly timeoutMs?: number;
  readonly enabled?: boolean;
  readonly pageSize?: number;
  readonly apiSecret?: string;
}

const feature: AppConfigFactory<FeatureConfig> = defineAppConfig<FeatureConfig>(
  {
    fields: {
      timeoutMs: {
        type: 'number',
        default: 3_000,
        env: { name: 'FEATURE_TIMEOUT_MS', integer: true },
        description:
          'Request timeout in milliseconds (100-30000). Changing it requires a restart.',
        examples: [1500, 3000, 5000],
      },
      enabled: {
        type: 'boolean',
        default: true,
        env: 'FEATURE_ENABLED',
        description: 'Enable or disable the application feature.',
      },
      pageSize: {
        type: 'number',
        default: 20,
        env: { name: 'FEATURE_PAGE_SIZE', integer: true },
        description: 'Default number of items returned per page (1-100).',
        examples: [10, 20, 50],
      },
      apiSecret: {
        type: 'string',
        secret: true, // 自動で [redacted] にマスクされ、型レベルで public: true との併用を禁止
        env: 'FEATURE_API_SECRET',
        description: 'Server-only shared secret sealed in the config store.',
      },
    },
    // 起動前の純粋関数検証（ネットワーク通信や DB アクセスを行わず、エラー文に機密値を含めない）
    validate(value, context) {
      if (
        value.timeoutMs !== undefined &&
        (!Number.isInteger(value.timeoutMs) ||
          value.timeoutMs < 100 ||
          value.timeoutMs > 30_000)
      ) {
        context.error(
          'timeoutMs',
          'must be an integer between 100 and 30000 milliseconds.',
        );
      }
      if (
        value.pageSize !== undefined &&
        (!Number.isInteger(value.pageSize) ||
          value.pageSize < 1 ||
          value.pageSize > 100)
      ) {
        context.error('pageSize', 'must be an integer from 1 through 100.');
      }
    },
  },
);

export default feature;
```

- フィールド内の `env` は `type` から環境変数のパース方法を自動推論し、`secret: true` も引き継ぎます。既定値を持つフィールドは既定で任意項目になります。厳密に整数のみを受け付けたい数値フィールドには `{ name: '...', integer: true }` を渡すことで、パース段階で小数を弾けます。
- `config.yml` や `config.example.yml` に `${VAR}` と書かないでください。YAML は環境変数を展開しないため、必ず `env` でマッピングを宣言します。

### 2. `server/config/index.ts` に登録する

テンプレート既存の組み込みセクションをすべて残したまま、`defaultAppConfigs({ ... })` に新しいセクションを追加します（プロパティ名が `config.yml` のトップレベルキーに対応します）。あわせて `config.example.yml` にもコメント付きの記述例を追記してください（実シークレットは書かないこと）。

```ts
// server/config/index.ts
import { defaultAppConfigs } from '@nocobase/app-server/config';
import feature from './feature.js';
// ... テンプレート既存のインポートを保持

export default defaultAppConfigs({
  // ... テンプレート既存のセクションを保持
  feature,
});
```

必要に応じて `config.yml` でデプロイ基準値を設定します。

```yaml
# config.yml
feature:
  timeoutMs: 4500
  pageSize: 30
```

### 3. サーバー側で読み取る

`ServiceProvider`、ドメインサービス、ルートハンドラーでは `process.env` を直接読まず、常に `app.config.get()` で読み取ります。

```ts
import type { FeatureConfig } from '../config/feature.js';

const timeoutMs = app.config.get<number>('feature.timeoutMs') ?? 3_000;
const feature = app.config.get<FeatureConfig>('feature');
```

静的読み取り専用設定は `register()` と `boot()` のどちらでも参照できます。組み込み設定（`app.publicOrigin` や `i18n.defaultLocale` など）も同じインターフェースで取得できます（詳細は [設定リファレンス](../../reference/configuration.md)）。CLI コマンドで起動深度に応じて設定を読み取る方法は [アプリコマンドの作成](../cli/app-commands.md) を参照してください。

## ステップ 2：ブラウザーへ安全に公開する

ブラウザー側から特定のサーバー設定（機能スイッチ `enabled` や既定ページ件数 `pageSize` など）を読み取りたい場合は、該当フィールドへ `public: true` を追記するだけです。

```ts
// server/config/feature.ts（追加変更するフィールドのみ抜粋）
fields: {
  timeoutMs: { /* バックエンド専用のため public は付けない */ },
  enabled: {
    type: 'boolean',
    default: true,
    public: true, // 初期 HTML に埋め込まれ、ブラウザーの app.config.public から参照可能
    env: 'FEATURE_ENABLED',
  },
  pageSize: {
    type: 'number',
    default: 20,
    public: true,
    env: { name: 'FEATURE_PAGE_SIZE', integer: true },
  },
  apiSecret: { /* secret: true のため、型レベルと起動時検証の双方で public の併用を禁止 */ },
}
```

ブラウザーでの公開設定の読み取りとフロントエンド専用コードフックの記述方法は [クライアント › 設定](../client/configuration.md) を参照してください。

## ステップ 3：必要に応じてオンライン編集とライブ更新を有効にする

管理者が管理画面から直接保存し、クラスター内の複数インスタンスへ自動同期したい場合にだけ書き込み可能モードを有効にします。このとき設定は優先度の低い方から順に 5 層で上書きされます：**コード既定値 < `config.yml` < データベースオンラインストア < 環境変数 < 単一プロセス内メモリ上書き**（階層とリコンサイル機構の詳細は [設定読み込みの仕組み](../../framework/configuration-loading.md) を参照）。

### `writable`、`apply` の宣言とライブ更新の購読

`server/config/feature.ts` でオンライン編集を許可するフィールドに `writable: true` と `apply: 'live'` を追記します（`apply` を省略するか `apply: 'restart'` を明示した場合、変更後は再起動で反映されます）。

```ts
// server/config/feature.ts（元の宣言にオンライン書き込みを追記）
defineAppConfig<FeatureConfig>({
  // 既定の liveMode は 'read-on-use'。メモリに常駐接続やクライアントをキャッシュする場合のみ指定：
  // liveMode: 'subscribe',
  fields: {
    timeoutMs: {
      /* 静的デプロイパラメーターのまま維持し、writable は付けない */
      apply: 'restart',
    },
    enabled: { /* ...元のフィールド宣言 */, writable: true, apply: 'live' },
    pageSize: { /* ...元のフィールド宣言 */, writable: true, apply: 'live' },
    apiSecret: {
      /* ...元のフィールド宣言（secret: true を含む）*/,
      writable: true, // アプリの secrets.keys で自動暗号化して DB に保存
      apply: 'live',
    },
  },
  validate(value, context) { /* 既存の検証ロジックを保持 */ },
});
```

書き込み可能設定を利用する際は次の 2 つの制約を守ってください。

1. **`ServiceProvider.register()` で書き込み可能セクションを読まない**：この段階ではデータベース設定ストアが未接続のため、`CONFIG_READ_BEFORE_STORE` 警告が出て古い値を取得してしまいます。必ず `boot()` またはリクエスト処理時に読み取ってください。
2. **`liveMode` の既定値は `'read-on-use'`**：利用時に都度 `app.config.get()` を呼ぶ実装であれば、購読コードを書かなくてもライブ更新が自動的に反映されます。メモリ上に常駐接続、クライアントインスタンス、タイマーなどを保持するサービスに限り、セクション最上位で `liveMode: 'subscribe'` を明示し、`boot()` で購読、`shutdown()` で解除します（コールバック内で `update()` や `reload()` を逆呼び出ししないでください）。

```ts
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import type { FeatureConfig } from '../config/feature.js';

export class FeatureClientProvider extends ServiceProvider<Application> {
  readonly name = 'app/feature-client';
  private unsubscribe?: () => void;

  override async boot(): Promise<void> {
    this.applyRuntimeConfig(this.app.config.get<FeatureConfig>('feature'));
    this.unsubscribe = this.app.config.subscribe<FeatureConfig>(
      'feature',
      ({ current }) => {
        this.applyRuntimeConfig(current);
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private applyRuntimeConfig(_config: FeatureConfig | undefined): void {
    // メモリ上のクライアントやキャッシュポリシーを更新
  }
}
```

> [!NOTE]
> 同じセクションに `bootstrap: true` と `writable` を同時に宣言しないでください。ブートストラップ設定はデータベース接続前に読み込まれるため、常に読み取り専用です。

### `sectionSettings()` で保護された設定 API を実装する

NocoBase 3 はアプリ全体の設定を一括で書き換える汎用 `/api/config` エンドポイントを提供していません。編集を開放する設定は業務独自のルート（例：`/api/feature/settings`）とシステム設定画面に配置し、認証と管理者認可ガードを設定します（詳細は [ルート](routes.md) および [認可](authorization.md)）。

`@nocobase/app-server/config` の `sectionSettings()` ヘルパーを使うと、マスク済み読み取り、`config.store.type: none` 時の読み取り専用フォールバック、フィールド許可リストによる絞り込み、`[redacted]` プレースホルダーのスキップ、`null` や基準値の `unset` 変換、楽観ロック `expectedRevision` の検証、標準 `ApiError` 変換（内部で `app.config.toApiError()` を自動実行するため手動の `onError` 変換は不要）を一括で行えます。

```ts
// server/routes/feature-settings.ts
import type { Application } from '@nocobase/app-server/application';
import { sectionSettings } from '@nocobase/app-server/config';
import { apiValidator, defineApiRoutes } from '@nocobase/app-server/router';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { Hono } from 'hono';
import { z } from 'zod';

const READ_FIELDS = ['timeoutMs', 'enabled', 'pageSize', 'apiSecret'] as const;
const WRITE_FIELDS = ['enabled', 'pageSize', 'apiSecret'] as const;

const PatchInput = z.object({
  revision: z.string().min(1),
  enabled: z.boolean().optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
  apiSecret: z.string().nullable().optional(),
});

// FEATURE_SETTINGS_READ / FEATURE_SETTINGS_MANAGE は認可モジュールで宣言した機能権限アクション
export const featureSettingsRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const readFacade = sectionSettings(app.config, 'feature', {
    fields: READ_FIELDS,
  });
  const writeFacade = sectionSettings(app.config, 'feature', {
    fields: WRITE_FIELDS,
  });

  const router = new Hono();

  router.get(
    '/feature/settings',
    auth.required(),
    authz.guard(FEATURE_SETTINGS_READ),
    async (c) => {
      const canManage = await c.var.authz.can(FEATURE_SETTINGS_MANAGE);
      return c.json({ data: readFacade.read({ canUpdate: canManage }) });
    },
  );

  router.patch(
    '/feature/settings',
    auth.required(),
    authz.guard(FEATURE_SETTINGS_MANAGE),
    apiValidator('json', PatchInput),
    async (c) => {
      const { revision, ...values } = c.req.valid('json');
      const result = await writeFacade.update(values, {
        expectedRevision: revision,
        actor: c.var.authz.identity.principal.id,
      });
      return c.json({
        data: {
          ...readFacade.read({ canUpdate: true }),
          takesEffect: result.takesEffect,
          hint: result.hint,
        },
      });
    },
  );

  return router;
});
```

最後に `featureSettingsRoutes` を `server/routes/index.ts` のエクスポート配列へ追加すれば `/api/feature/settings` が公開されます。管理画面の「システム設定 › 機能設定」に接続して保存すると、各フィールドの反映元（`deployment`、`defaults`、`store`）、再起動バッジ、シークレットの `[redacted]` 表示、即時反映の案内が自動で表示されます。

![システム設定 › 機能設定：左側では静的再起動パラメーター（反映元 deployment）、オンライン編集可能なスイッチとページ件数（反映元 store）、マスク済み API シークレット（[redacted]）を表示し、右側では app.config.public と client/config/feature.ts フックを同時に参照する画面](/assets/develop/configuration/app-server-feature-settings-zh.png)

- `apply: 'restart'` の項目を変更した場合は、応答の `takesEffect`（`'restart'` / `'restartAll'`）に応じて運用者へ再起動を案内するか、再起動権限とオーケストレーターが揃っている場合に `app.config.requestRestart({ scope: 'auto', reason, actor })` を呼び出せます。
- より細かい書き込み制御が必要な場合は、低レベルの `planLeafPatch()`、`commitNamedEntryChanges()`、`app.config.toApiError()` を直接使用してください。

### 動的名前付きエントリ（`providers.*` 等）を管理する

複数の外部サービス接続のように動的に追加・削除できる名前付きエントリ群を扱う場合は、`defineAppConfig()` で `dynamicEntries`、`variants`、`references` を宣言し、ルートで `namedEntryConfig()` と `findConfigReferences()` を利用します。完全な宣言例と動作画面は [プラグイン開発 › 設定拡張](../../plugins/extensions/configuration.md) を参照してください。

## 開発時の検証と CLI による切り分け

`server/config/*.ts` を追加・変更した後は、組み込み CLI で宣言の妥当性、公開項目一覧、環境変数、階層ごとの上書き状況を確認できます。

### 1. 設定宣言と公開リストを検証する

```bash
pnpm nocobase config check --strict
```

出力例（`feature.enabled` と `feature.pageSize` が安全に `config.public` へ公開され、`feature.timeoutMs` と `feature.apiSecret` はサーバーに留まっていることが確認できます）：

```text
Checked /path/to/app/config.yml
Published to the browser (config.public):
  auth.emailAndPassword.enabled = true
  feature.enabled = true
  feature.pageSize = 30
No problems found.
```

### 2. 単一パスの階層別上書きを追跡する（`--explain`）

たとえばコード既定値 `20`、`config.yml` が `30`、管理画面の保存値が `25` の状態で、一時的に `FEATURE_PAGE_SIZE=15` を渡して優先順位を確認します。

```bash
FEATURE_PAGE_SIZE=15 pnpm nocobase config get feature.pageSize --explain
```

4 層の値、最終採用値、環境変数によって読み取り専用になっている理由（`lockedByEnv`）がすべて出力されます。

```text
feature.pageSize = 15 (FEATURE_PAGE_SIZE)
feature.pageSize:
  defaults: 20
  deployment (config.yml): 30
  store: 25
  env (FEATURE_PAGE_SIZE): 15
  effective: 15 from FEATURE_PAGE_SIZE (lockedByEnv)
  policy: editable=false, apply=live, recommendedTarget=env
Revisions: file=d7b78bebd9c5083c, store=5
```

### 3. 宣言済み環境変数と設定マニフェストを確認する

```bash
# アプリで宣言されたすべての環境変数を一覧表示（[secret] 項目は自動マスク）
pnpm nocobase config env

# 単一セクションの完全な設定メタデータ（writable、public、secret、apply、liveMode 等）を出力
pnpm nocobase config manifest --section feature
```

`config env` の出力から `feature` 関連の抜粋：

```text
○ FEATURE_API_SECRET   feature.apiSecret — Server-only shared secret sealed in the config store.  [secret]
○ FEATURE_ENABLED      feature.enabled — Enable or disable the application feature.
○ FEATURE_PAGE_SIZE    feature.pageSize — Default number of items returned per page (1-100).
○ FEATURE_TIMEOUT_MS   feature.timeoutMs — Request timeout in milliseconds (100-30000). Changing it requires a restart.
```

`pnpm build` 実行時にはデプロイ基盤向けに `dist/config-manifest.json` と `dist/variables.json` が自動生成され、ローカルの `.env` や `config.yml` は成果物へ含まれません。

### 注意点チェックリスト

- **既定値に戻すときは空文字 `""` ではなく `null` を渡す**：空文字を渡すと `store` に上書き値が残って `config.yml` を覆い隠してしまいます。`null` またはデプロイ基準値と同じ値を渡せば、`sectionSettings()` や `planLeafPatch()` が自動で `unset` に変換します。
- **`config.yml` や `.env` を絶対に Git へコミットしない**：コミットするのは `config.example.yml` のみとし、サンプルファイルに実パスワードやシークレットを書かないでください。
- **すべての環境変数は `defineAppConfig()` で宣言する**：`app.config.get()` を迂回して `process.env` を直接読むと、`config env`、`dist/variables.json`、マスキング、型検証から外れてしまいます。

## 関連ドキュメント

- ブラウザー側の 2 系統読み取りとフロントエンド専用コード設定：[クライアント › 設定](../client/configuration.md)
- 運用向けの `config.yml` 設定とマスターキーローテーション：[マニュアル › アプリ設定](../../../manual/operations/configuration.md)
- プラグイン両端のゼロテンプレート設定、動的変種、アップグレード移行：[プラグイン開発 › 設定拡張](../../plugins/extensions/configuration.md)
- ポータルの設定境界とアンインストール時の保持仕様：[ポータル開発 › 設定拡張](../../portal/extensions/configuration.md)
- 5 層読み込み、リコンサイルエンジン、暗号化ストア、マルチインスタンス同期：[設定読み込みの仕組み](../../framework/configuration-loading.md)
- 既定テンプレートの組み込みセクション、環境変数、エラーコード：[設定リファレンス](../../reference/configuration.md)
- CLI オプション一覧：[CLI リファレンス](../../reference/cli.md)
