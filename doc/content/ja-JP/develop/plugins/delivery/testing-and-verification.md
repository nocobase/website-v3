---
title: テストと検証
metaDescription: "@nocobase/app-testing でプラグインテストを構成し、@nocobase/db-testkit で複数 DB 方言の統合テストを実行し、plugins:check、peers:check、pack:check でマニフェスト、依存関係、配布物を検証します。"
---

プラグインのチェック通過、アプリへの登録成功、実際のユーザーフロー動作はそれぞれ別の事実です。変更の影響範囲に沿って、まずプラグインの単体テストと結合テスト、次にアプリでの動作とビルド、公開や製品プラグインの場合はマニフェスト、peer 依存、パッケージ検証の順で確認します。

## エージェントを使う場合

```text
このプラグインに正常系、不正入力、権限境界を網羅する動作テストを追加してください。
本番実装と実プラグイン宣言を使い、コンポーネント、API、データベース、アプリの検証を区別してください。
プラグインチェックとアプリビルドを実行し、検証済みと未検証の範囲を報告してください。
```

## テスト配置と Vitest 環境

プラグインの `devDependencies` に `@nocobase/app-testing` を宣言し、`/server`、`/client`、`/cli` エントリ経由でフィクスチャーをインポートします（`/database` や `/playwright` エクスポートはありません）。フィクスチャーは `tests/fixtures/`、共通ヘルパーは `tests/helpers/` に置き、`vitest.config.ts` の Node と jsdom のプロジェクト分離を維持します（Server、データベース、CLI は `createNodeVitestConfig()`、`tests/client/**/*.test.{ts,tsx}` は `createReactVitestConfig()`）。

| ディレクトリ | 環境とエントリ | 検証対象 |
| --- | --- | --- |
| `tests/database/` | Node、`@nocobase/app-testing/server` | `describeMigration()` の適用、ロールバック、再適用、`createDatabaseTest()` のリポジトリとシード |
| `tests/server/` | Node、`@nocobase/app-testing/server` | `createAppTest()` / `createTestApp()`、`createRouter()` による API、サービス、認証と認可 |
| `tests/client/` | jsdom、`@nocobase/app-testing/client` | `renderWithApp()` と `answerApi()` によるコンポーネント、翻訳、操作、リクエスト契約 |
| `tests/cli/` | Node、`@nocobase/app-testing/cli` | `bindAppCommand()`、`runAppCommand()`、`bindTestAppCommand()` によるコマンド出力とエラー |
| 対象アプリ `tests/playwright/` | 実ブラウザー、`@playwright/test` | 実サインイン、ページ間遷移、再読み込み、フォーカス、実 API 連携 |

アプリルートまたは workspace ルートから対象テストを実行します（データベース、Server、CLI テストは直列実行します）。

```bash
pnpm --filter <plugin-package> exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter <plugin-package> exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter <plugin-package> exec vitest run tests/client/page.test.tsx --project client
pnpm --filter <plugin-package> exec vitest run tests/cli/info.test.ts --project node --no-file-parallelism
```

## 本番実装をそのままテストする

テスト内でルート、サービス、モデルを作り直さず、実際のプラグイン宣言と本番実装を動かします。

- **Server ルートとアプリフィクスチャー**：軽量な確認には `apiRoutes.createRouter({ container })` を直接呼びます（[ルートと HTTP API](../server/routes-and-apis.md)）。認証、認可、DB トランザクション、ライフサイクルの検証では `tests/fixtures/app/` に本番プラグインを登録する小さな `createStandaloneServer` を用意して `createAppTest({ createServer: createStandaloneServer })` に渡し、実サインアップ API と `@nocobase/app-plugin-authentication/testing` の `signIn()` を使います。匿名（`401`）、サインイン済みだが権限なし（`403`、`AUTHORIZATION_DENIED`）、許可済みの 3 経路に加え、`findUndeclaredApiRoutes()` と `findApiDocumentSchemaProblems()` が空であることを確認します。
- **Client コンポーネントと `answerApi()`**：`renderWithApp()` は実 Client プラグイン、サービス、ルーター、i18n ランタイムを提供します（追加の `MemoryRouter` は不要）。`answerApi()` では HTTP メソッドと API 相対パスを厳密に照合し、想定外パスにはエラー応答を返し、アサーションはハンドラー外に置きます（ハンドラー内例外は HTTP 500 応答へ変換されます）。読み込み状態のテストには固定スリープではなく `Promise.withResolvers<Response>()`（`finally` 内の `act()` で解放）を使います。

```tsx
const calls: { method: string; path: string }[] = [];
await renderWithApp(<Page />, {
  plugins: [plugin()],
  namespace: '@nocobase/app-plugin-announcements',
  locale: 'zh-CN',
  fetch: answerApi((call) => {
    calls.push({ method: call.method, path: call.path });
    if (call.method === 'GET' && call.path === 'announcements') {
      return { data: [], meta: { total: 0 } };
    }
    return new Response(null, { status: 404 });
  }),
});
expect(await screen.findByText('暂无公告。')).toBeInTheDocument();
expect(calls).toEqual([{ method: 'GET', path: 'announcements' }]);
```

- **CLI コマンド**：本番コマンドクラスを `bindAppCommand()` / `runAppCommand()` に渡し、データベース付きアプリを起動するコマンドでは `bindTestAppCommand()` と `createTestAppConfig()`（`finally` で破棄）を使います。詳細は [CLI 拡張](cli-extensions.md) と [ページ、ルート、メニュー](../client/pages-and-menus.md) を参照してください。

## `@nocobase/db-testkit` によるマルチ方言 DB 統合テスト

データベースとマイグレーションのテストは SQLite 接続を固定せず、全対応方言で移植可能に保ちます。

- `@nocobase/app-testing/server` の `describeMigration()` と `createDatabaseTest({ migrations })` を使用します（詳細は [データベースリソース、マイグレーション、シード](../server/database-and-migrations.md)）。どちらも `NOCOBASE_TEST_DB_DIALECT` に従って接続を切り替え、物理スキーマとメタデータを検証して終了時にクリーンアップします。
- NocoBase ソース workspace では、`@nocobase/db-testkit` が各方言パッケージの `integration-service.ts` を通じて Docker データベースを起動します。`pnpm test:db` で任意の方言に対してプラグインのテストを実行できます。

```bash
pnpm test:db postgres --filter @nocobase/app-plugin-scheduler -- tests/database.test.ts
pnpm test:db mysql --filter @nocobase/app-plugin-scheduler -- tests/database.test.ts
```

- 共有データベースアダプターや契約を変更した場合は、各方言の統合スイートを 1 つずつ順に実行します（`pnpm --filter @nocobase/db test:integration` は実行せず、`--test-file` の前には単独の `--` を必ず置きます）。

```bash
pnpm --filter @nocobase/db-postgres test:integration
pnpm --filter @nocobase/db-mysql test:integration -- \
  --test-file tests/integration/schema/inspector.test.ts
```

対話的な調査時のみ `KEEP_TEST_DB=1` や `--pause-on-failure` を利用します。商用方言スイート（`@nocobase/db-kingbase`、`@nocobase/db-dameng`、`@nocobase/db-oceanbase`）も商用リポジトリ内で同じパッケージ指定コマンドにより `@nocobase/db-testkit` の共有契約を実行します。

## マニフェスト、イジェクト、peer 依存、パッケージ検証

機能テストに加え、公開や統合の不整合を事前に検出する専用チェッカーを実行します。

### マニフェストとイジェクト検証（`plugins:check`）

製品リポジトリルートで `pnpm plugins:check` を実行すると次を検証します。

- `packages/plugins/` 配下の製品プラグインが `nocobase.title` と `nocobase.description` に空でない `en-US` と `zh-CN` の値を持つこと。
- 各プラグインの `nocobase.edition` と `nocobase.pluginPolicy`（`preinstall-and-enable`、`preinstall-only`、`do-not-preinstall`、`deprecated`）がテンプレートの `dependencies`、`devDependencies`、登録配列（`client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts`）と一致すること。
- `nocobase.ejectable` に記載した全ページルート名と Server エンドポイントの `operationId` が、`@nocobase/app-testing/cli` の `validateEjectableManifest(packageDirectory)` を通過すること。

認可リソースを変更した場合はアプリで `pnpm nocobase authorization check`（workspace では `--dir <plugin-directory>` 付き）も実行します。詳細は [マニフェストと公開エントリ](../start/manifest-and-exports.md) と [イジェクト可能なページと API ルート](ejectable-units.md) を参照してください。

### Peer 依存チェック（`peers:check`）

モノレポ内の `workspace:^` は開発時に重複パッケージ問題を隠してしまい、公開後にパッケージマネージャーが同一性依存ランタイムの 2 つ目のコピーをインストールして初めて実行時障害が発生します。`pnpm peers:check`（`scripts/check-peer-deps.mjs`）は次の 2 点を強制検証します。

- **同一性依存パッケージは `dependencies` ではなく `peerDependencies` に置く**：`@nocobase/service-provider`、`@nocobase/db`、`@nocobase/app-server`、`@nocobase/audit`、`@nocobase/app-client`、`@nocobase/app-cli`、`@nocobase/i18n`、`@tanstack/react-query`、`@nocobase/queue`、`@nocobase/message-broker`、`@nocobase/jobs`、`@nocobase/lifecycle`、`@nocobase/concurrency`、および兄弟プラグイン `@nocobase/app-plugin-*`。
- **ホスト専用パッケージをどの依存フィールドにも書かない**：`hono-openapi` は `@nocobase/app-server` 専有であり、プラグインは `@nocobase/app-server/router` から `describeRoute`、`apiValidator`、レスポンスヘルパーをインポートします。

### 配布物とエクスポート検証（`pack:check`）

`pnpm pack:check`（`scripts/pack-check.mjs`）または `pnpm --filter <plugin> pack` で配布アーカイブを検証します。

- `name`、`version`、`private` が `true` でないこと、`publishConfig`、空でない `files` が正しいこと。
- パック後の `package.json` に未解決の `workspace:` や `catalog:` プロトコルが残っていないこと。
- 公開エクスポートごとに `.js` と `.d.ts` が揃い、`publint` と `@arethetypeswrong/cli` を通過すること。
- `CHANGELOG.md` を `files` に含めていないこと（リポジトリのみに保持）。
- **成果物を覆い隠すソースディレクトリを含めない**：`database/` ソースは `dist/` と並べて公開禁止（マイグレーションとシードは `baseDir` 経由で `dist/` から解決）。`server/` ソースも通常は `dist/` と同時公開禁止ですが、`nocobase.ejectable` を宣言するプラグインに限り `nocobase plugin eject` 用に `server/` ソースの同梱が許可されます（その場合でも `database/` は引き続き禁止）。

## テストを簡潔に保ち、引き渡し前に確認する

- 動作を証明できる最も低コストな層でテストする（文言や状態はコンポーネントテストや単体テスト、API 契約はルーターやアプリテスト、実ログインや画面遷移は Playwright）。
- ケースごとに不要なマイグレーションやアプリ起動を繰り返さず、起きないことを示すために固定スリープを使わない。
- ルート、オプション、エクスポートを削除したらテストも同時に整理し、不在確認やドキュメント文言だけのテストを残さない。
- `--passWithNoTests` による空成功をカバレッジと見なさず、実際に実行されたテスト件数を確認する。

引き渡し前にアプリルートから対象チェックと全体ビルドを実行します。

```bash
pnpm --filter @nocobase/app-plugin-notice-api check
pnpm build
```

| 変更面 | 引き渡し前の追加確認 |
| --- | --- |
| Client ページ | サインイン後の遷移、直リンク、再読み込み、戻る進む、ライトダークテーマ、言語切り替え |
| Server API | 実アプリのマウント接頭辞、認証と認可（`401`/`403`/許可）、エラー形式、`/api/swagger/docs` |
| マイグレーションとシード | 新規インストール、既存データからのアップグレード、ロールバック再適用、`.manifest.json` |
| CLI コマンド | 登録後のアプリ CLI 実行およびビルド済み本番 CLI 実行 |
| 公開エクスポートと公開 | 公開エントリからの利用、`pack:check` / `peers:check`、別アプリでのインストール確認 |

実行したコマンド、結果、未検証の境界を正確に報告してください。`pnpm nocobase plugin inspect` は静的な登録確認のみで、動作検証の代わりにはなりません。次は [ビルドと公開](build-and-publish.md) に進んでください。
