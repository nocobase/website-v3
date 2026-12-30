---
title: テスト
metaDescription: "NocoBase 3 の品質ゲート（pnpm check）、Vitest デュアル環境構成、pnpm dev のローカルデバッグ・プロキシモード、サーバー・マルチ方言 DB・フロントエンド・CLI・Playwright テストを網羅解説。"
---

機能の実装後は、業務ロジック、権限境界、DB 方言互換性、プロジェクト契約をまとめて検証します。NocoBase 3 は静的ゲート（`pnpm check`）、CLI 診断コマンド、ローカルのホットリロード環境、`Vitest` / `@nocobase/app-testing` / `Playwright` による階層化テストを一貫した仕組みに統合しています。

## 品質ゲートとテスト階層

テストファイルは実行環境ごとに `tests/` 配下へ分類します。ソースコードの隣に `*.test.ts` を置いたり、ファイル先頭に `@vitest-environment` を書いたりしないでください。

```text
tests/
├── database/     # マイグレーション、シード、制約、トランザクションテスト（Node）
├── server/       # HTTP ルート、サービス、認証・認可、OpenAPI テスト（Node）
├── client/       # 画面、コンポーネント、クライアントサービス、翻訳網羅率、インプロセス結合テスト（application）
├── cli/          # アプリ CLI コマンドテスト（Node）
├── project/      # ルート設定、パッケージメタデータ、プラグイン上書き、ビルド成果物検証（Node）
├── fixtures/     # 共通フィクスチャ（テストファイルは置かない）
├── helpers/      # 共通ヘルパー（テストファイルは置かない）
├── setup/        # Vitest 環境・初期化ファイル
└── playwright/   # 実ブラウザ E2E テスト（Playwright）
```

### pnpm check の全量検証と Vitest デュアル環境構成

コミットやリリース前には `pnpm check` を実行し、全ゲートを順に通過させます。

```text
pnpm check
  = pnpm check:packages          # ./packages/** ワークスペースパッケージの check スクリプト検証
  && pnpm nocobase openapi check # describeRoute、スキーマ、cliRoute 契約の検証
  && pnpm lint                   # ESLint および scripts/lint-ui.mjs の UI 規約チェック
  && pnpm format:check           # Prettier フォーマット検証
  && pnpm typecheck              # クライアント・サーバー・テスト各 tsconfig の型チェック
  && pnpm test                   # Vitest 全量テスト
  && pnpm build                  # 本番ビルドとサーバー依存関係検証
```

なお、`pnpm nocobase authorization check` と `pnpm nocobase locales check` は `pnpm check` に含まれないため、権限や多言語ファイルを変更した際は個別に実行します。

ルートの `vitest.config.ts` はテストを 2 つの Vitest Project に分けています。

| Project | 対象パス | 実行環境と並列方針 |
| --- | --- | --- |
| **`node`** | `tests/{server,database,cli,project}/**/*.test.{ts,tsx}` | Node 環境。テストファイルは既定で**並列実行**され、`@nocobase/app-testing` が各テストアプリに独立した一時ディレクトリとテスト DB を割り当てます |
| **`client`** | `tests/client/**/*.test.{ts,tsx}` | カスタムの `./tests/setup/application-environment.ts`（`name: 'application'`、`viteEnvironment: 'ssr'`、`jsdom` 継承）と `setupFiles: ['./tests/setup/client-config.ts']`・`server.deps.inline` を使用し、モック検証と同一プロセス内の実サーバー結合テストの双方に対応します |

### 診断用 CLI コマンドと隔離スクリーンショット検証

自動テストと併せて、次の診断・画面検証コマンドが利用できます。

| コマンド | 検証内容と注意点 |
| --- | --- |
| `pnpm nocobase openapi check [--all \| --verbose \| --json]` | `describeRoute()`、名前付きスキーマ、`{ runToken: [] }` ルートの `cliRoute({ action })` を検証 |
| `pnpm nocobase authorization check [--dir \| --json]` | ページ権限、リソース定義、プリセット、ルートガードの整合性を静的検査 |
| `pnpm nocobase config check [--strict \| --connect \| --no-connect \| --json]` | 設定スキーマ、環境変数展開、任意の外部接続チェックを実施 |
| `pnpm nocobase collections doctor [--connection \| --all \| --fix \| --json]` | 物理テーブルと `database/<conn>/collections/` メタデータキャッシュの差分診断と自動修復 |
| `pnpm nocobase locales check [--json]` | `client/locales/` と `server/locales/` 配下の `*.ts` **ファイル名の一致のみ**を検査（翻訳キーの欠落は `tests/client/app-locale-coverage.test.ts` で検査） |
| `pnpm nocobase plugin eject --status \| --check` | イジェクト済みユニット一覧とアップストリーム差分を確認 |
| `pnpm nocobase commands --json` | 検出された全 CLI コマンドと提供元を出力 |
| `pnpm nocobase screenshot` | 一時的な隔離開発アプリ（`NOCOBASE_DEV_ISOLATED=true`）を起動して画面撮影を実行。`--widths`、`--locales`、`--themes`、`--serve`、`--setup`、`--script`、`--sample-data`、`--guest` に対応 |

## ローカル開発サーバーとデバッグモード

日常開発では `pnpm dev`（内部的に `pnpm nocobase dev`）でフルスタックのホットリロード環境を起動します。構造化ログの仕様は [ログ](server/logging.md) を参照してください。

### フルスタックホットリロード、LAN Origin、リモートプロキシモード

既定のフルスタックモードでは 3 つのプロセスが協調動作します。

1. **Vite クライアント開発サーバー**（既定 `127.0.0.1:5173`）：HMR を提供し、`/api` と `/ws` をバックエンド入口へ転送します。
2. **Hono コネクションプロキシ入口**（既定 `127.0.0.1:13000`）：ブラウザ向けのポートを固定しつつ、サーバー再起動中の接続をバッファリングします。
3. **`tsx watch` サーバーワーカー**（内部ポート `14000`）：`server/` や `database/` の変更で自動再起動します。`APP_SHUTDOWN_TIMEOUT_MS=4000`（`tsx watch` の 5 秒 `SIGKILL` 未満）が既定設定され、安全にリソースを解放します。

主な挙動と環境変数は次のとおりです。

- **単一インスタンスロック**：`storage/.dev-server.lock` で二重起動を防ぎます。意図的に 2 つ目を起動する場合は `NOCOBASE_DEV_ALLOW_MULTIPLE=true` を指定します。
- **設定変更による再起動**：`.env` / `.env.local` の編集は Vite とサーバー双方を再起動し、`config.yml` / `package.json` / ロックファイルの編集はサーバーのみを再起動します。キャッシュ再同期は `NOCOBASE_COLLECTIONS_REFRESH` で制御します。
- **LAN からのプレビューと Origin**：開発モードでは `localhost` と `127.0.0.1` が自動で `BETTER_AUTH_TRUSTED_ORIGINS` に追加されます。LAN 内の別端末からアクセスする場合は `APP_PUBLIC_ORIGIN` も明示しないと `403 INVALID_ORIGIN` になります。

```bash
APP_VITE_DEV_HOST=0.0.0.0 \
APP_SERVER_HOST=0.0.0.0 \
APP_PUBLIC_ORIGIN=http://192.168.50.145:13000 \
APP_VITE_HMR_HOST=192.168.50.145 \
pnpm dev
```

- **リモートプロキシモード（`PROXY_TARGET_URL`）**：`PROXY_TARGET_URL=https://staging.example.com` を設定して `pnpm dev` を起動すると、ローカルサーバーとロックをスキップして `/api` と `/ws`（WebSocket を含む）をリモートへ中継します。`Origin`、`Referer`、Cookie の `Domain`/`Path` を自動書き換えし、リモート HTML の `#nocobase-runtime-config` も取り込みます。

### 厳格起動、ポーリング監視、プロセスの安全な停止

- **厳格起動（`NOCOBASE_STRICT_STARTUP=true`）**：`.env` 監視、`tsx watch`、コネクションプロキシ、設定・依存監視をすべて無効にし、起動エラー時に即座に `process.exit(1)` で終了します。CI のスモークテストに適しています。
- **ポーリング監視（`CHOKIDAR_USEPOLLING=true` または `1`）**：コンテナのボリュームマウント等で `inotify` が効かない場合に**明示的に有効化**します（自動フォールバックはありません）。間隔は `CHOKIDAR_INTERVAL`（既定 `300` ms）で調整でき、有効化時は自動的に `AGENT_ANNOTATIONS_ENABLED='false'` が設定されます。
- **安全なプロセス停止**：フォアグラウンドは `Ctrl+C`、バックグラウンドは正確な PID を確認したうえで `SIGTERM` を送ります。別ワークツリーの開発サーバーを巻き込むため、広範囲な `pkill -f` や `killall` は使用しないでください。

## サーバー、データベース、マルチ方言テスト

`@nocobase/app-testing/server` は `@nocobase/db-testing/vitest` を再エクスポートしているため、サーバーおよび DB テストはこの 1 パッケージから必要なヘルパーをすべて取得できます。

### createAppTest と createDatabaseTest の活用

- **`createAppTest()`**：ルート、認証、認可、コンテナ、DB を含む完全なアプリインスタンスをテストごとに分離して起動し、`fetch`、`database`、`expectCollection` などを注入します。`scope: 'test' | 'file'` でライフサイクルを選べます。

```ts
// tests/server/orders.test.ts
import { createAppTest } from '@nocobase/app-testing/server';
import { describe, expect } from 'vitest';
import { createServer } from '../../server/app.js';

const test = createAppTest({
  rootDir: process.cwd(),
  createServer,
});

describe('orders API', () => {
  test('rejects anonymous requests with 401', async ({ fetch }) => {
    const res = await fetch('/api/orders');
    expect(res.status).toBe(401);
  });
});
```

- **`createDatabaseTest()`**：HTTP 層を起動せず DB や Repository のみを検証します。既定の `isolation: 'schema'` では各テスト前にクリーンな DB 上でマイグレーションとシードを再適用し、`test.concurrent` にも独立 DB を自動割り当てします。内部では `createTestDatabase({ template: true })` により SQLite テンプレートをキャッシュして高速化しています。

### マイグレーション、シード、イジェクト済みルートのテスト

- **マイグレーション検証**：`describeMigration()` と `verifyMigration()` で `up()` / `down()` とスキーマスナップショットを検証します（[テーブル作成とマイグレーション](database/migrations.md)）。
- **テストデータセット**：`APP_TEST_DATA=quality` または `APP_TEST_DATA=perf` でフィクスチャデータ規模を切り替えられます（[シードデータ](database/seeds.md)）。
- **イジェクト済みルートの回帰検証**：`nocobase plugin eject` で引き継いだ API ルートは `requestOverriddenApiRoutesAnonymously()` で未認証アクセス拒否を、`testEjectableRoutes()` で登録整合性を検証します（[ソースカスタマイズ](../plugins/delivery/source-customization.md)）。

### マルチデータベース方言と機能ゲーティング

`@nocobase/app-testing/server` / `@nocobase/db-testing` を使うテストは既定で SQLite 上で動作し、`NOCOBASE_TEST_DB_DIALECT`（`postgres`、`mysql`、`mariadb` など）と接続環境変数を設定するだけで実データベースへ切り替えられます。

方言固有の機能に依存するテストは方言名を直接比較せず、`testDatabaseCapabilities()` と `test.skipIf(...)` でゲートします。

```ts
import { testDatabaseCapabilities } from '@nocobase/app-testing/server';

const caps = testDatabaseCapabilities();
test.skipIf(!caps.supportsReturning)('returns inserted columns via RETURNING', async () => {
  // ...
});
```

方言アダプター自体の保守には `@nocobase/db-testkit` も利用できます。詳細は [データベース接続と方言](database/connections-and-dialects.md) を参照してください。

## クライアントコンポーネントと CLI コマンドのテスト

### renderWithApp によるモックおよびインプロセス結合テスト

`@nocobase/app-testing/client` の `renderWithApp()` と `answerApi()` は 2 つのモードをサポートします。

1. **フロントエンド単体モック**：`fetch: answerApi(...)` で `/api/*` を差し替え、フォーム検証、`useCan()` 表示制御、`toasts()` を高速検証します。
2. **インプロセス実サーバー結合テスト**：`application-environment.ts` 環境により、`createTestApp()` で作った実サーバーを `server: testApp` と `cookie` 付きで `renderWithApp()` に直接渡せるため、ブラウザや実ポートを開かずに React 画面から DB までの全経路を検証できます。

```tsx
// tests/client/orders-page.test.tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('OrdersPage', () => {
  it('loads orders and displays toast feedback', async () => {
    const view = await renderWithApp({
      initialPath: '/orders',
      fetch: answerApi({
        'GET /api/orders': () => ({ data: [], meta: { total: 0 } }),
      }),
    });

    expect(await screen.findByText(/orders/i)).toBeTruthy();
    expect(view.toasts()).toHaveLength(0);
  });
});
```

### bindTestAppCommand によるアプリコマンドのテスト

CLI テストは `tests/cli/` に配置し、`@nocobase/app-testing/cli` の `createTestAppConfig()`、`bindTestAppCommand()`、`runAppCommand()` を使用します。`bindTestAppCommand()` が `configPath`、`storageDir`、`consoleLogStream: 'stderr'` を自動設定するため、手動で `loadRuntime()` を組む必要はありません。完全な実装例は [アプリコマンドの作成](cli/app-commands.md) を参照してください。

## Playwright E2E テストとよくある落とし穴

実ブラウザの E2E テストは `tests/playwright/*.test.ts` に配置し、ルートの `playwright.config.ts`（既定 `workers: 1`、`timeout: 120_000` ms）で実行します。ログイン遷移、ファイル入出力、WebSocket リアルタイム更新、画面リグレッションの検証に適しています。

テスト運用上の主な落とし穴は次のとおりです。

- **`passWithNoTests` による無音通過**：設定やコマンド引数で `--pass-with-no-tests` が有効な場合、ファイルパスの打ち間違いで 0 件一致になっても終了コード `0` で通過します。単体ファイル実行時は実行件数を必ず確認してください。
- **最小構成ガード**：`tests/server/app-server.test.ts` は最小限のプラグイン構成でサーバーを起動し、`authorizationToken` などの任意サービスが無い状態でも落ちないかを検査します。任意トークンは常に `app.container.has(token)` で確認してください。
- **プロジェクト契約テスト**：`tests/project/` が `config.example.yml`、プラグイン上書き、ビルド規約を検証します。設定スキーマやビルドスクリプトを変更したら `pnpm check` または `tests/project/` と [ビルド](build.md) チェックを実行してください。

## 関連ドキュメント

- 本番 `dist/` 成果物、ネイティブ依存関係、テンプレート更新の検証：[ビルド](build.md)
- 昇降級テスト（`describeMigration`）とシードのべき等性検証：[データベースマイグレーション](database/migrations.md)、[初期データとサンプルデータ](database/seeds.md)
- カスタム API ルート、認証ガード、ロールデータ境界のテスト：[ルート](server/routes.md)、[認可](server/authorization.md)
- プラグイン固有のテスト戦略と公開前チェックリスト：[プラグイン開発 › テスト](../plugins/delivery/testing.md)
