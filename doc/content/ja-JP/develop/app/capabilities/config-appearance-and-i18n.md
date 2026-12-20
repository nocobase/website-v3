---
title: 動的設定、外観、多言語
metaDescription: NocoBase 3 アプリで @nocobase/app-plugin-config（DB 設定ストア、app.config.update、外観設定）、@nocobase/app-plugin-i18n、@nocobase/app-plugin-foundation を組み込む方法を解説します。
---

NocoBase 3 の実行時設定、ブランディング、多言語化、プラグイン状態診断は、3 つの事前導入済みサポートプラグインが担います。

- **`@nocobase/app-plugin-config`**：データベース設定ストア、複数インスタンス同期、シークレット暗号化、書き込み可能パスのマイグレーションヘルパー、**外観** 設定ページ（`/settings/appearance`）を提供します。
- **`@nocobase/app-plugin-i18n`**：実行時の言語切替、ブラウザとサーバー間のロケール同期、クライアントとサーバー共通の名前空間ベース翻訳ルールを提供します。
- **`@nocobase/app-plugin-foundation`**：読み取り専用の **システム設定 › システム › プラグイン** 画面（`GET /api/foundation/plugins`）を提供し、`pnpm nocobase plugin inspect` と同一の登録状態分類を表示します。

管理画面での外観設定とプラグイン一覧の確認手順は[外観設定](../../../manual/foundation/appearance.md)と[プラグイン管理](../../../manual/foundation/plugins.md)を、静的な設定ファイルとシークレット管理は[設定とシークレット](../engineering/configuration-and-secrets.md)を参照してください。

## 動的設定と外観設定（`@nocobase/app-plugin-config`）

### データベース設定ストアと CLI 検査

`server/plugins.ts` に `@nocobase/app-plugin-config/server` が登録されており既定のデータベース接続がある場合、設定ストアは既定で `database` になります（無効化するには `config.store.type: none` または `APP_CONFIG_STORE=none`）。`secret` 指定の値を保存する前に全インスタンスで同一の `secrets.keys` を構成し、暗号化保管と鍵ローテーション（`pnpm nocobase secrets rotate`）を有効にしてください。

CLI で設定のソース、ノード状態、書き込みプレビューを確認できます。

```bash
pnpm nocobase config check
pnpm nocobase config status --json
pnpm nocobase config get apiKeys.personalMaxDays --explain --json
pnpm nocobase config set apiKeys.idleDisableDays=60 --target store --dry-run
```

`configEntries`、`configMeta`、`configNodes` テーブルへ直接読み書きしないでください。

### プラグインや業務ルートから動的設定を公開する

`@nocobase/app-plugin-config` は設定画面の自動生成ツールではなく実行時ストア基盤です。各プラグインや機能は `defineAppConfig` で書き込み可能パスを宣言し、独自の設定画面と認可リソースを持ち、ルートから `app.config` を呼び出します。

| `app.config` メソッド | 用途 |
| --- | --- |
| `items()`、`namedEntries()`、`status()`、`revisions()` | マスク済み設定値、値の出所、再起動待ち状態、現在のストアリビジョンを取得 |
| `update(changes, { expectedRevision, dryRun, actor })` | 検証、永続化、即時反映、他インスタンス通知、値なしの監査イベント記録を一括実行 |
| `toApiError(error)` | ストアエラー（`409 CONFIG_REVISION_CONFLICT` など）を標準 `/api` エラーへ変換 |
| `requestRestart({ scope, force, actor })` | `restartOrchestratorToken` 登録時に協調再起動を要求 |

```ts
router.patch(
  '/readingList/settings',
  authentication.required(),
  requireSignInSession(),
  authorization.middleware(),
  allow('manage'),
  describeAudit(false), // config.update() 自身が値なしの監査イベントを記録する
  apiValidator('json', z.strictObject({ revision: z.string(), pageSize: z.number().int() })),
  async (context) => {
    const { revision, pageSize } = context.req.valid('json');
    const { takesEffect, hint } = await config.update!(
      [{ op: 'set', path: 'readingList.pageSize', value: pageSize }],
      {
        expectedRevision: revision,
        actor: context.get('authz').identity.principal.id,
      },
    );
    return context.json({ data: { revision: config.status!().revision, takesEffect, hint } });
  },
);
```

動的設定ルートの主なルール：

- リクエスト入力は固定の設定パスへマッピングし、クライアントから任意パスを受け取らない。
- 競合検知のため `expectedRevision` を必ず渡し（衝突時は `409 CONFIG_REVISION_CONFLICT`）、`storeWritable: true` の項目のみ編集可能とし、`takesEffect === 'now'` のときだけ即時反映済みとして案内する。
- 名前付きエントリ群（`delivery.providers.<name>` など）には `@nocobase/app-server/config` の `namedEntryConfig`、`planLeafPatch`、`commitNamedEntryChanges` を使う。
- 複数インスタンスでポーリング間隔（`config.sync.pollIntervalMs`、既定 `30000` ms）を待たず同期するには、`configNotifierRegistryToken` に共有アダプターを登録して `config.notifier.adapter` で選択する。
- `writable` フィールドを改名または削除する際は、`CONFIG_STORE_ORPHAN` 警告を防ぐため同じ変更で `@nocobase/app-plugin-config/server/migration` の `renameConfigStoreEntry`、`removeConfigStoreEntry`、`seedConfigStoreEntries` を使うマイグレーションを追加する。

### 外観設定（`/settings/appearance`）

`@nocobase/app-plugin-config` は `client`（タイトル、ロゴ、ファビコン、外観）と `i18n`（既定言語）の 2 セクション向けに `/settings/appearance` と `/api/config/appearance` を直接提供します。権限にはページ権限 `settings.appearance` と `config.appearance` の `read` / `manage` が必要です。ブランド画像は `POST /api/config/appearance/assets`（既定ディスクへ最大 2 MB の PNG、JPEG、WebP、SVG、ICO を保存）でアップロードし、`GET /api/config/appearance/assets/<name>` で公開配信されます。

## 多言語化と実行時切替（`@nocobase/app-plugin-i18n`）

### 名前空間と言語一覧のルール

NocoBase 3 の国際化は **「名前空間はパッケージ名であり、有効な名前空間はレンダーツリーに従う」** という原則に基づきます。

- アプリ自身のページはアプリの名前空間を、プラグイン自身のページはそのプラグインの名前空間を自動的に参照します。
- プラグインが公開してアプリ側ルート内で描画されるコンポーネントは、`useTranslation('@nocobase/app-plugin-scheduler')` のようにパッケージ名前空間を明示します。プラグインからアプリ側文言を参照する場合にのみ `@nocobase/i18n` の `APP_NS` を使います。
- 選択可能な言語一覧はアプリの `client/locales/index.ts` と `server/locales/index.ts` が宣言する動的ローダーで決まります（プラグイン側の翻訳だけで言語候補は増えません）。`i18n.defaultLocale`（または `APP_DEFAULT_LOCALE`）は既定言語のみ指定します。
- プラグインの文言を上書きする場合は、プラグインを編集せずアプリ側ロケールファイルにプラグインパッケージ名をキーとした `overrides` を記述します。

### クライアント切替とサーバー翻訳

```tsx
import { useAppLocale } from '@nocobase/app-plugin-i18n/client';

const { locale, locales, setLocale, switching } = useAppLocale();
```

`setLocale(next)` は名前空間リソースを読み込み、HTML の言語と方向を更新し、選択を保存（Users 有効時は `userPreferences` の `i18n.locale` へ自動保存）し、`PUT /api/i18n/locale` を呼び出します（`GET /api/i18n/locales` とあわせて `i18nListLocales`、`i18nSetSessionLocale` としてイジェクト可能）。起動時の同期には `useSyncServerLocale()` を使います。

サーバー側では次のように翻訳します。

- **HTTP リクエスト内**：`@nocobase/i18n/server` の `getRequestTranslator(context, NS)` を使うか、`AppI18nError` を送出して `serializeI18nError` で `reason`、`localizedMessage`、`metadata` 付きの `ApiError` へ変換します。
- **リクエスト外（ジョブ、メール、通知）**：`i18nToken`（`@nocobase/app-server/i18n`）を解決し、受信者の永続ロケール（Users 有効時は `resolveUserLocale`）を取得したうえで、必ず `await i18n.ensureLocaleLoaded(locale)` を呼んでから `i18n.getFixedT(NS, locale)`（名前空間が第 1 引数）を使います。

詳細なリソース構成とテスト手法は[クライアント多言語化](../client/localization.md)と[サーバー多言語化](../server/localization.md)を参照してください。

## プラグイン状態診断ページ（`@nocobase/app-plugin-foundation`）

Authentication と Authorization のあとに `@nocobase/app-plugin-foundation/client`（`foundation()`）と `@nocobase/app-plugin-foundation/server` を登録すると、**システム設定 › システム › プラグイン**（`GET /api/foundation/plugins`、権限 `foundation.plugins` の `read`。旧 `/settings/foundation` と `/settings/capabilities` はここへリダイレクト）が有効になります。

`pnpm nocobase plugin inspect` と共通の `classifyPluginRegistration` を使い、`registered`、`skillsOnly`、`unregistered`、`preinstalled`、`PARTIALLY_REGISTERED`、`REGISTERED_DEV_DEPENDENCY`、`DEPENDENCY_MISSING`、不足する必須依存、商用エディション要件（`nocobase.edition`）、`deprecated` 表示とコピー可能な CLI コマンドを提示します。独自画面から同じ情報を読むには `usePlugins()` を、ページを改修するには `pnpm nocobase plugin eject foundation plugins` を使用します（[プラグインのイジェクトと上書き](plugin-eject.md)を参照）。

## シナリオと Coding Agent プロンプト

### 例：動的変更可能なモジュール設定と多言語ラベルの追加

```text
@nocobase/app-plugin-config と @nocobase/app-plugin-i18n を使い、書き込み可能な
readingList.pageSize 設定と多言語対応の設定画面を追加してください。
defineAppConfig で書き込み可能フィールドを宣言し、GET/PATCH ルートで app.config.items()、
expectedRevision 付きの app.config.update()、requireSignInSession()、describeAudit(false)、
および readingList.settings（read と manage）認可チェックを実装してください。
client/locales/ と server/locales/ に en-US、zh-CN、ja-JP の意味ベースキーを追加し、
pnpm typecheck、pnpm nocobase locales check、pnpm nocobase config check を実行して、
CONFIG_REVISION_CONFLICT と一般ユーザーへの 403 を検証してください。
```

## 開発上の制約と検証

- **動的設定の書き込みとシークレットを保護する**：書き込みルートに `requireSignInSession()` を付け、シークレット保存前に `SECRETS_KEYS` を設定し、`pnpm nocobase config check` で `CONFIG_STORE_UNSEALABLE` や `CONFIG_STORE_ORPHAN` がないことを確認してください。
- **実際の翻訳カバレッジを検証する**：`pnpm typecheck`、`pnpm nocobase locales check`、`TestI18nProvider` と `createTestI18nRuntime` を使い、エラー分岐は翻訳文ではなく `error.reason` で判定してください。
- **プラグイン診断ページは読み取り専用として扱う**：宣言と登録状態を示す診断ビューであり、プラグイン導入や実機テストの代わりにはなりません。

関連ガイド：[プラグイン管理](plugin-management.md)、[設定とシークレット](../engineering/configuration-and-secrets.md)、[クライアント多言語化](../client/localization.md)、[サーバー多言語化](../server/localization.md)、[アプリの開発を続ける](../../../getting-started/develop-your-first-app.md#改善して開発を続ける)、[テストと検証](../engineering/testing-and-checks.md)。
