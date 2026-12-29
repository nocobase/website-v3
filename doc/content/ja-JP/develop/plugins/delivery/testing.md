---
title: テスト
metaDescription: "@nocobase/app-testing を用いて NocoBase 3 プラグインのデータベース、サーバー、クライアント、CLI テストを階層的に実装し、マルチ方言切り替え、イジェクト可能マニフェスト検証、対象アプリのビルド確認まで一貫して実施します。"
---

プラグイン自身の単体テスト通過、アプリへの登録完了、実際のユーザーフロー動作は、それぞれ独立した 3 つの検証レイヤーです。検証は変更の影響範囲に沿って段階的に進めます。まずプラグイン自身の単体テストと結合テストを実行し、次に対象アプリの実行時動作と全体ビルドを確認します。外部へ公開する場合は、さらにパッケージ構成と利用側アプリでのインストール検証まで完了させます。

## テストディレクトリと `@nocobase/app-testing` のエントリ

プラグインの `devDependencies` に `@nocobase/app-testing` を宣言し、テストディレクトリに応じて `/server`、`/client`、`/cli` の各サブパスからフィクスチャーをインポートします（`/database` や `/playwright` のエクスポートはありません）。テストフィクスチャーは `tests/fixtures/`、共通ヘルパー関数は `tests/helpers/` に配置し、ひな形生成時の `vitest.config.ts` における環境分離を維持します（Node スイートは `createNodeVitestConfig()`、`tests/client/**/*.test.{ts,tsx}` は `createReactVitestConfig()`）。

| ディレクトリ | 環境とテストエントリ | カバー範囲 |
| --- | --- | --- |
| `tests/database/` | Node、`@nocobase/app-testing/server` | `describeMigration()` によるマイグレーションの適用、ロールバック、再適用、`createDatabaseTest()` によるリポジトリと Seed の検証 |
| `tests/server/` | Node、`@nocobase/app-testing/server` | `createRouter()`、`testEjectableRoutes()`、`createAppTest()` / `createTestApp()` による API、サービス、権限の検証 |
| `tests/client/` | jsdom、`@nocobase/app-testing/client` | `renderWithApp()` と `answerApi()` によるコンポーネント、多言語、操作、リクエスト契約の検証 |
| `tests/cli/` | Node、`@nocobase/app-testing/cli` | `bindAppCommand()`、`runAppCommand()`、`bindTestAppCommand()`、`validateEjectableManifest()` |
| 対象アプリ `tests/playwright/` | 実ブラウザー、`@playwright/test` | 実サインイン、ページ間遷移、再読み込み、フォーカス、エンドツーエンドの画面フロー |

アプリルートから対象テストを実行します（データベース、サーバー、CLI のテストは状態の相互干渉を避けるため直列実行を推奨します）。

```bash
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/client/page.test.tsx --project client
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/cli/info.test.ts --project node --no-file-parallelism
```

## 本番実装を直接テストする

テストはプラグインの実際の宣言と実装を直接駆動する必要があります。テスト内で簡易版のルート、サービス、モデルを書き直さないでください。

### データベースとマルチ方言マイグレーションのテスト

`@nocobase/app-testing/server` の `describeMigration()` と `createDatabaseTest({ migrations })` を使って実データベースに対して検証し、プラグインテスト内に SQLite 接続をハードコードしないでください。

```ts
// tests/database/migrations.test.ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

const migrationsDir = path.resolve(import.meta.dirname, '../../database/migrations');

describeMigration('202611040020_announcements_create_table', {
  sources: [
    {
      packageName: '@my-company/app-plugin-announcements',
      directory: migrationsDir,
    },
  ],
  async up({ expectCollection }) {
    await expectCollection('announcements').toHaveField('title', {
      type: 'string',
      nullable: false,
    });
  },
  async down({ expectCollection }) {
    await expectCollection('announcements').not.toExist();
  },
});
```

既定では隔離された SQLite データベースで実行されます。PostgreSQL や MySQL などの対象方言を検証する場合は、環境変数で直接切り替えます。

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @my-company/app-plugin-announcements test
```

マイグレーションと Seed テストの詳細は、[テーブル作成とマイグレーション](../../app/database/migrations.md)および[初期データとサンプルデータ](../../app/database/seeds.md)を参照してください。

### サーバールート、権限、OpenAPI チェック

- **軽量なルート単体テスト**：本番定義の `apiRoutes.createRouter({ container })` を直接呼び出して実 `Request` を送信し、パラメーター検証、ステータスコード、エラー応答を確認します。
- **完全なアプリ結合テスト**：認証、権限、トランザクション、プラグイン間連携が関わる場合は、`tests/fixtures/app/` に最小限のフィクスチャーアプリを用意し、本番プラグインを登録する実 `createStandaloneServer` を `createAppTest({ createServer: createStandaloneServer })` に渡します。`@nocobase/app-plugin-authentication/testing` の `signIn()` でサインインし、**匿名アクセス**（`401`）、**サインイン済みで権限なし**（`403`）、**権限ありで許可**の 3 経路をそれぞれ検証します。
- **OpenAPI とイジェクト可能ルートのチェック**：結合テストで `findUndeclaredApiRoutes()` と `findApiDocumentSchemaProblems()` が空であることをアサートします。プラグインが `nocobase.ejectable` を宣言している場合は、`validateEjectableManifest()` と `testEjectableRoutes()` を組み合わせてマニフェストおよび単一エンドポイントの匿名セキュリティポリシーを検証します（詳細は[ソースコードカスタマイズ](source-customization.md)を参照してください）。

### クライアントコンポーネントと `answerApi()`

`renderWithApp()` は実際のクライアントプラグイン、サービスコンテナ、ルーター、多言語ランタイムをマウントします（手動で `MemoryRouter` をラップする必要はありません）。リクエストのモック作成時は次の 3 点を守ります。

- `answerApi()` では `call.method` と相対パス `call.path` の両方を照合し、想定外のリクエストには 404 またはエラー応答を返す。
- アサーションの例外が HTTP 500 応答に変換されて隠れないよう、`expect(...)` はコールバックの外側に記述する。
- ローディング状態や二重送信防止をテストする際は固定の `sleep` を使わず、`Promise.withResolvers<Response>()` でリクエストを保留し、`finally` 内の `act()` で解放する。

```tsx
// tests/client/announcements-page.test.tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import plugin from '../../client/index.js';
import AnnouncementsPage from '../../client/pages/announcements.js';

test('renders empty state in Chinese', async () => {
  const calls: { method: string; path: string }[] = [];

  await renderWithApp(<AnnouncementsPage />, {
    plugins: [plugin()],
    namespace: '@my-company/app-plugin-announcements',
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
});
```

### CLI コマンドのテスト

`@nocobase/app-testing/cli` の `bindAppCommand()` / `runAppCommand()` で本番のコマンドクラスをバインドし、`--json` 出力と終了コードを検証します。データベース付きの完全なアプリを開く必要があるコマンドでは、`createTestAppConfig()` と `bindTestAppCommand()` を併用します（`finally` で設定ディレクトリと一時データベースを解放します）。詳細は[CLI 拡張](../extensions/cli.md)を参照してください。

## テストを簡潔に保つための原則と納品前チェック

- **最も低コストなレイヤーで振る舞いを証明する**：文言、操作、空状態、エラー状態、ローディング状態はコンポーネント単体テストで検証します。バリデーション、権限、データ境界はルートテストやアプリ結合テストに置き、ページ間遷移、ブラウザー再読み込み、実サインインは対象アプリの Playwright テストで確認します。
- **実時間の待機に依存しない**：ポーリング間隔、バックオフ時間、キャッシュ TTL には設定から短い値を注入するかフェイクタイマーを使い、「何も起きなかった」ことを示すために遅延待機を使わないでください。
- **機能の削除と同時にテストを整理する**：ルート、オプション、エクスポートを削除した際は対応するテストも同時に削除または更新し、ドキュメントの文言や削除済み機能のための冗長なテストを残さないでください。
- **テストケースが実際に実行されたことを確認する**：空のスイートが `--passWithNoTests` で通過した結果をテスト成功とみなさないでください。

コミットや納品の前に、アプリルートからプラグインチェック、認可チェック、OpenAPI チェック、アプリ全体ビルドを順に実行します。

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm nocobase authorization check   # プラグインが権限リソースとアクションを宣言している場合
pnpm nocobase openapi check         # ルートの OpenAPI 宣言を検証
pnpm build
```

| 変更範囲 | 納品前の追加確認 |
| --- | --- |
| クライアント画面 | サインイン後のアクセス、直リンク URL、再読み込み、戻る進む、ライトとダークテーマ、言語切り替え |
| サーバー API | 実デプロイ時のプレフィックス、匿名および権限なしと権限ありの応答、エラー構造、`/api/swagger/docs` |
| マイグレーションと Seed | 空データベースへの新規インストール、既存データのアップグレード、ロールバックと再適用、コンパイル済み `dist/database/` と `.manifest.json` |
| CLI コマンド | 登録後の開発時コマンドおよびビルド済み本番 CLI の実実行 |
| 公開エクスポートまたは外部公開 | `pnpm pack` でエクスポート定義、依存分類、tarball の中身を確認し、独立した別アプリでのインストールを検証 |

> `pnpm nocobase plugin inspect` は静的な登録情報を読み取るだけであり、テストや実行時検証の代わりにはなりません。次は[ビルドと公開](build-and-publish.md)を参照してください。

## 関連ドキュメント

- tarball の公開内容を確認し、プライベートレジストリへ公開する：[ビルドと公開](build-and-publish.md)
- プラグインのディレクトリ構造、公開入口、依存関係の配置ルール：[プラグイン構成](../start/plugin-structure.md)
- `nocobase.ejectable` マニフェストとエジェクト対象ルートの互換性検証：[ソースコードカスタマイズ](source-customization.md)
- ホストアプリ側の Vitest 隔離テストと Playwright E2E テスト基盤：[テスト](../../app/testing.md)
