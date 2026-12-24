---
title: テストと品質チェック
metaDescription: database、server、client、cli、project、playwright ディレクトリで NocoBase 3 テストを設計し、describeMigration、createAppTest、renderWithApp と pnpm check、check:packages、openapi check、authorization check、locales check を実行します。
---

機能を実装したら、正常系、権限境界、エラー時の回復、さらにプロジェクト全体の契約を検証します。NocoBase 3 は階層化された自動テスト（`Vitest`、`@nocobase/app-testing`、`Playwright`）と組み込みの CLI 品質ゲート（`pnpm check`、`pnpm check:packages`、`openapi check`、`authorization check`、`locales check`）を組み合わせています。

## テストディレクトリ構成と品質ゲート

### テストディレクトリ構成（`tests/`）

テストファイルは実行環境ごとに `tests/` 配下へ整理します（ソースファイルの横に `*.test.ts` を置いたり、ファイル単位で `@vitest-environment` を上書きしたりしないでください）。

```text
tests/
├── database/     # マイグレーション、シード、制約、トランザクション（Node）
├── server/       # HTTP ルート、サービス、認証、権限、OpenAPI（Node）
├── client/       # ページ、コンポーネント、クライアントサービス、多言語（jsdom）
├── cli/          # アプリ CLI コマンド（Node）
├── project/      # ルート設定、パッケージメタデータ、上書き、ビルド成果物検証（Node）
├── fixtures/     # 共有テストデータとフィクスチャーアプリ（テストファイルなし）
├── helpers/      # 共有テストヘルパー（テストファイルなし）
├── setup/        # Vitest セットアップモジュール
└── playwright/   # 実ブラウザーでの E2E テスト（Playwright）
```

`vitest.config.ts` は Vitest を 2 つのプロジェクトに分け、React プリセットが jsdom で `tests/client/**/*.test.{ts,tsx}` を実行し、Node プリセットが `tests/{server,database,cli,project}/**/*.test.{ts,tsx}` を順次実行します。`playwright.config.ts` は稼働中アプリに対して `tests/playwright/` を別実行します。

`tests/project/` は `config.example.yml` の整合性、プラグイン上書き、Tailwind ソース設定、内部ワークスペースパッケージ構成、ビルド成果物などアプリ全体の契約を守ります。

### 組み込み品質ゲートとスクリプト

既定テンプレートでは `package.json` と `pnpm nocobase` に品質ゲートが組み込まれています。

| コマンド | 検証内容 |
| --- | --- |
| `pnpm check` | 一括ゲート：`pnpm check:packages && pnpm nocobase openapi check && pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build` |
| `pnpm check:packages` | `packages/**` 配下の全内部パッケージに空でない `check` スクリプトがあるか検証し `pnpm --filter './packages/**' check` を実行 |
| `pnpm nocobase openapi check` | 一時 SQLite 上でアプリを起動し、`describeRoute()` 網羅、`$ref` スキーマ、CLI コマンド分類、組み込みエージェント読み取り宣言を検証（`--all` でプラグイン含む） |
| `pnpm nocobase authorization check` | 認可リソース登録、ルートガード、多言語ラベル、ポリシー結び付けを静的検証 |
| `pnpm nocobase locales check` | クライアントとサーバーで宣言された対応ロケールと翻訳リソースの整合性を検証 |
| `pnpm lint` と `pnpm format:check` | `oxlint --disable-nested-config --type-aware --deny-warnings`、UI ルール検査（`scripts/lint-ui.mjs`）、Prettier を実行 |
| `pnpm typecheck` | TypeScript 7 のインクリメンタルプロジェクト参照でルート、Node、サーバーを型チェック |
| `pnpm test`、`pnpm test:watch`、`pnpm test:coverage` | Vitest 実行、ウォッチモード、カバレッジ計測 |
| `pnpm test:e2e` | 起動済みテストインスタンスに対する Playwright テスト実行 |

開発中は影響範囲のテストに絞って実行し（`pnpm exec vitest run <対象ファイル>`）、境界をまたぐ変更やマージ前には `pnpm check`、`pnpm nocobase authorization check`、`pnpm nocobase locales check` を実行します。

## テストツールと `@nocobase/app-testing` ヘルパー

`@nocobase/app-testing` は実行環境に対応した 3 つのエントリーを提供します（`/database` や `/playwright` はなく、データベース系ヘルパーは `/server` から再エクスポートされます）。

| エントリー | 主なヘルパー | 検証対象 |
| --- | --- | --- |
| `@nocobase/app-testing/server` | `createDatabaseTest()`、`createTestDatabase()`、`describeMigration()` | 分離データベース上のリポジトリ、制約、トランザクション、マイグレーションの `up` と `down` |
| `@nocobase/app-testing/server` | `createAppTest()`、`createTestApp()` | プロセス内で実サーバーと分離データベースを起動し、認証、ルート、プロバイダーを検証 |
| `@nocobase/app-testing/client` | `renderWithApp()`、`answerApi()` | 実際のクライアントランタイム、ルーティング、サービス、翻訳環境で React コンポーネントを検証 |
| `@nocobase/app-testing/cli` | `bindAppCommand()`、`createTestAppConfig()`、`bindTestAppCommand()`、`runAppCommand()` | アプリ CLI の引数、JSON エンベロープ、ファイル出力、DB 連携コマンドを検証 |

すべてのデータベース、サーバー、DB 連携 CLI ヘルパーは環境変数 `NOCOBASE_TEST_DB_DIALECT`（未設定時は SQLite）を参照します。テストコードで `@nocobase/db-*` を直接インポートしたり `PRAGMA` などのダイアレクト固有 SQL を書いたりしないでください。

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm test --project node tests/database/catalog-data.test.ts
```

## Vitest と `@nocobase/app-testing` でテストを書く

以下のコード抜粋は商品管理テストサンプルからの引用です。全体構成は [サンプルのソースとセットアップ](#サンプルのソースとセットアップ) を参照してください。

### データベーステスト：`createDatabaseTest` と `describeMigration`

サーバー全体を起動せずにリポジトリ、制約、トランザクションを検証するには `createDatabaseTest()` を使います。既定の `isolation: 'schema'` ではケースごとにスキーマを初期化して指定マイグレーションとシードを適用します。

```ts
import path from 'node:path';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import metadata from '../../package.json' with { type: 'json' };

const test = createDatabaseTest({
  migrations: [{
    packageName: metadata.name,
    directory: path.resolve(import.meta.dirname, '../../database/main/migrations'),
  }],
});

test('rolls back every product write when the transaction fails', async ({
  connection,
}) => {
  await expect(
    connection.transaction(async (transaction) => {
      await transaction.repository('catalogProducts').createOne({
        values: {
          id: 'rollback',
          name: 'Uncommitted',
          priceCents: 100,
          published: false,
        },
      });
      throw new Error('Simulated downstream failure');
    }),
  ).rejects.toThrow('Simulated downstream failure');
  expect(await connection.repository('catalogProducts').count()).toBe(0);
});
```

マイグレーションは `describeMigration()` で実際のデータベースに対して検証します。先行マイグレーション適用後に `up`、`down`、再度の `up` を実行し（`up` の検証は 2 回走ります）、`expectCollection()` でメタデータと物理テーブルの一致を確認します。

```ts
describeMigration('202610310001_create_catalog', {
  sources: [
    {
      packageName: 'testing-acceptance',
      directory: path.resolve(
        import.meta.dirname,
        '../../database/main/migrations',
      ),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('catalogProducts').toHaveField('published', {
      nullable: false,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('catalogProducts').not.toExist();
    await expectCollection('catalogCategories').not.toExist();
  },
});
```

```bash
pnpm test --project node tests/database/catalog.test.ts tests/database/catalog-data.test.ts
```

出典：[データ操作テスト](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/database/catalog-data.test.ts) と [マイグレーションテスト](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/database/catalog.test.ts)。接続設定は [データベーステスト環境セットアップ](https://github.com/nocobase/nocobase/blob/6cc8acf0c9062e99c759ed0a9ca1d038c4145705/packages/app/app-skills/skills/nocobase-app-development/references/testing/database/repository.md) を参照してください。

### サーバーテスト：`createAppTest`、権限、OpenAPI 検証

`createAppTest()` は分離データベース付きで実サーバーをプロセス内起動し（既定は `main` を分離、複数接続は `connections` に列挙）、`request`、`testApp`、`app`、`connection` を提供します。既定ではファイル内で共有し、ケースごとに分離したい場合は `scope: 'test'` を指定します。

```ts
import { createAppTest } from '@nocobase/app-testing/server';
import { DEFAULT_ADMIN_CREDENTIALS, signIn } from '@nocobase/app-plugin-authentication/testing';
import { expect } from 'vitest';
import { createStandaloneServer } from '../../server/standalone.js';

const test = createAppTest({
  createServer: createStandaloneServer,
  server: { basePath: '/shop' },
  config: {
    app: { publicOrigin: 'http://localhost' },
    auth: {
      secret: 'catalog-test-secret-at-least-32-characters',
      trustedOrigins: ['http://localhost'],
      emailAndPassword: { disableSignUp: false },
    },
  },
});

test('creates a draft without duplicating retries', async ({ testApp, connection, request }) => {
  expect((await request('/products')).status).toBe(401);
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const values = { name: 'Catalog test lamp', priceCents: 3500 };
  const operation = key();
  const created = await admin.fetch('/products', post(values, operation));
  expect(created.status).toBe(201);
  const { data } = await created.json();
  expect(data).toMatchObject({ ...values, published: false });
  const repeated = await admin.fetch('/products', post(values, operation));
  expect(repeated.headers.get('Idempotency-Replayed')).toBe('true');
  expect(await connection.repository('catalogProducts').count({
    filter: { name: values.name },
  })).toBe(1);
});
```

同じ起動済みアプリで `@nocobase/app-server/router` の `findUndeclaredApiRoutes` と `findApiDocumentSchemaProblems` を呼び、OpenAPI 宣言の欠落やスキーマ不整合がないことも検証できます。

```ts
import {
  apiDocsToken,
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
} from '@nocobase/app-server/router';

test('declares its routes in the API document', async ({ testApp }) => {
  expect(findUndeclaredApiRoutes(testApp.application)).toEqual([]);
  const document = await testApp.application.container
    .resolve(apiDocsToken)
    .getDocument();
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
});
```

テンプレートの `tests/server/authorization-assignment-safety.test.ts` は必ず残して実行し、意図しないワイルドカードや `member` への業務権限付与を防ぎます。匿名（`401`）、権限なし（`403`）、範囲制限あり、許可済みの各ユーザーで検証し、一覧や統計エンドポイントでは経過時間ではなくデータ件数に依存しないクエリー回数上限を検証してください。

出典：[完全なサーバーテスト](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/server/catalog.test.ts)。

### クライアントテスト：`renderWithApp` と `answerApi`

`@nocobase/app-testing/client` の `renderWithApp()` は、実際のクライアントランタイム、ルーティング、サービス、実翻訳（`@nocobase/i18n/client` をモックすると誤ったキーや名前空間を見逃すためモックしない）のもとでコンポーネントを描画します。API 応答は `fetch: answerApi(handler)` で制御します。

```tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';

const requests = vi.fn((call: ApiCall) =>
  call.method === 'POST' && call.path === 'products'
    ? respond()
    : new Response(null, { status: 404 }),
);

await renderWithApp(<ProductForm onCreated={onCreated} />, {
  namespace: metadata.name,
  namespaces: { [metadata.name]: locales },
  locale: 'en-US',
  fetch: answerApi(requests),
});
```

送信中の二重送信防止、成功時の更新とクリア、失敗時の入力保持と再試行を検証します。

```bash
pnpm test --project client tests/client/product-form.test.tsx
```

出典：[完全なクライアントテスト](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/client/product-form.test.tsx)。

![商品の下書きを作成した後の画面。](https://static-docs.nocobase.com/v3/core/testing-acceptance/testing-products-draft.png)

![保存に失敗しても入力を保持し、再試行を案内する。](https://static-docs.nocobase.com/v3/core/testing-acceptance/testing-products-failure.png)

![リクエストの待機中はボタンが無効になる。](https://static-docs.nocobase.com/v3/core/testing-acceptance/testing-products-pending.png)

### CLI テスト：`bindTestAppCommand` と `runAppCommand`

ファイルや引数のみのコマンドには `bindAppCommand()` と `runAppCommand()` を、データベースを使うコマンドには `createTestAppConfig()` と `bindTestAppCommand()` を使います（`finally` で必ず `config.dispose()` を呼び、`consoleLogStream: 'stderr'` でログが JSON の stdout に混ざるのを防ぎます）。

```ts
const Command = bindTestAppCommand(ExportProducts, {
  rootDir, config, id: 'app:products:export', createApp,
  loadRuntime: () => resolveStandaloneAppRuntime(runtime, {
    rootDir,
    configPath: config.path,
    consoleLogStream: 'stderr',
    env: { APP_STORAGE_DIR: path.join(config.directory, 'storage') },
  }),
});

const run = await runAppCommand(Command, ['--output', file, '--json']);
expect(run.exitCode ?? 0).toBe(0);
expect(run.json()).toMatchObject({
  ok: true,
  result: { count: 1, written: true },
});
```

```bash
pnpm test --project node tests/cli/export.test.ts
```

出典：[完全なコマンドテスト](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/cli/export.test.ts)、[エクスポートコマンド実装](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/cli/commands/products/export.ts)、[ファイル操作コマンドの例](https://github.com/nocobase/nocobase/blob/6cc8acf0c9062e99c759ed0a9ca1d038c4145705/packages/app/app-skills/skills/nocobase-app-development/references/testing/cli/files.md)。

## UI テストと受け入れ検証

| 方法 | 適した用途 | 記録と成果物 |
| --- | --- | --- |
| Playwright | 安定した業務フローの反復回帰テスト | テストスペック、HTML レポート、失敗トレース |
| Agent による自律検証 | 開発中の画面変更の即時確認、修正、再検証 | 訪問ページ、ロール、操作、修正と再確認の記録 |
| 手動検証 | 使いやすさ、業務用語、実務観点での受け入れ判断 | ロール別シナリオ、期待結果と実測結果、フィードバック |

### Playwright による自動ブラウザーテスト

Playwright は起動済みの独立テストインスタンスに対して実ブラウザーを操作します（初回は `pnpm exec playwright install chromium` でブラウザーを導入します）。

```bash
APP_URL='http://<host>:13320/main' pnpm test:e2e tests/playwright/products.test.ts
pnpm test:e2e --reporter=html --trace=retain-on-failure
```

ロール、ラベル、アクセシブル名で要素を取得し、`page.reload()` で永続化を検証します。

```ts
await page.getByLabel('Product name', { exact: true }).fill(name);
await page.getByLabel('Price in cents', { exact: true }).fill('2400');
await page.getByRole('button', { name: 'Create draft', exact: true }).click();
await expect(page.getByText('Draft created.', { exact: true })).toBeVisible();
await page.reload();
const row = page.getByRole('row').filter({ hasText: name });
await expect(row).toContainText('Draft');
await row.getByRole('button', { name: 'Publish', exact: true }).click();
await expect(row).toContainText('Published');
await page.reload();
await expect(row).toContainText('Published');
```

![公開後に再読み込みしても Published のままになる。](https://static-docs.nocobase.com/v3/core/testing-acceptance/testing-products-published.png)

![読み取り専用アカウントは商品を閲覧できるが、作成や公開はできない。](https://static-docs.nocobase.com/v3/core/testing-acceptance/testing-products-viewer.png)

出典：[完全なブラウザーテスト](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/playwright/products.test.ts)。[Playwright レポーター](https://playwright.dev/docs/test-reporters) と [Trace Viewer](https://playwright.dev/docs/trace-viewer-intro) も参照してください。

### Agent 自律検証と手動受け入れ確認

- **Agent による自律検証**：アプリ開発 Skill の [フロントエンドワークフロー](https://github.com/nocobase/nocobase/blob/139e754fd526313ec36b8a31c5f99ee45a06467f/packages/app/app-skills/skills/nocobase-app-development/references/frontend/ui-workflow.md) に沿って、変更した UI を実ブラウザーと実ロールで操作し、再読み込み後の永続化、コンソールエラー、ネットワーク、サーバーログを確認します。検証内容と未検証ブロッカーは明示的に報告します。
- **手動受け入れ確認**：管理者だけでなく実業務ロールで一連のフローを通し、入力検証メッセージ、キャンセルや戻る操作、連打と遅延時の重複防止、失敗後の再試行、画面サイズとキーボード操作性を確認します。

## テストを高速、独立、かつ信頼性高く保つ

- **動作を証明できる最小レイヤーでテストする**：読み込み中、エラー、文言、ロケールやロールの組み合わせはコンポーネントテスト（`renderWithApp`）に任せ、Playwright は実ブラウザー遷移、フォーカス、ページをまたぐ永続化に集中させます。
- **可能な限りマイグレーションを 1 回にまとめる**：多数のケースが同じスキーマを必要とする場合は `createTestDatabase()` に `template: true` を渡し、1 回マイグレーションしたテンプレートを複製します。
- **実時間スリープを避ける**：設定可能な短い間隔、フェイクタイマー（`vi.useFakeTimers()`、Playwright の `page.clock`）、または制御された Promise で待機します。
- **自動検証では厳格起動を有効にする**：自動化で `pnpm dev` や `pnpm start` を実行する際は `NOCOBASE_STRICT_STARTUP=true` を設定し、起動失敗がウォッチモードの裏に隠れず即座に非ゼロ終了するようにします。
- **補助 Vite サーバーのキャッシュを分離する**：テストや補助ツールで別の Vite サーバーを起動する場合は専用の一時 `cacheDir` を指定して終了時に削除し、稼働中開発サーバーの `.vite` キャッシュを壊さないようにします。
- **実装詳細ではなく振る舞いを検証する**：機能削除やリファクタリング時は不要になったテストを同時に整理し、削除済み項目のスタブ検証を残さないようにします。

## サンプルのソースとセットアップ

[商品管理サンプル App](https://github.com/nocobase/docs-examples-v3/tree/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance) には全 5 領域のテストとセットアップスクリプトが含まれます（詳細は [README](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/README.md) を参照）。

```bash
git clone https://github.com/nocobase/docs-examples-v3.git
cd docs-examples-v3
git checkout 3e886903c7965530dd6ca50c7840d6ae991f2799
cd apps/testing-acceptance
npm pkg set packageManager=pnpm@11.11.0
pnpm install --frozen-lockfile
pnpm run setup
pnpm dev
```

表示された URL から **Products** を開き、`storage/demo.json` の編集者または読み取り専用アカウントでサインインして確認します。
