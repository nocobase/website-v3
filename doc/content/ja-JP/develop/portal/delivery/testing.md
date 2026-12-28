---
title: テスト
metaDescription: "NocoBase 3 ポータルの階層別テストを解説します。アプリルートでの検証コマンドと対象別 Vitest 実行、createAppTest によるサーバールート、権限、OpenAPI 契約テスト、マイグレーションと初期化シード検証、usePortalApi クライアントテスト、ライフサイクルと実機検証チェックリストを網羅します。"
---

ポータルパッケージ単体のチェック通過、ホストアプリへの登録、実際のログインとデータフロー動作はそれぞれ別の検証層です。このページではポータル固有のテスト境界として、アプリルートの検証コマンド、サーバールートと 5 層アクセス制御の統合テスト、データベースマイグレーションとインストール初期化シードのテスト、`usePortalApi()` と翻訳名前空間のクライアントテスト、ライフサイクルおよびエンドツーエンド検証チェックリストをまとめます。一般的なプラグインやアプリのテストフィクスチャーは[プラグインのテスト](../../plugins/delivery/testing.md)と[アプリのテスト](../../app/testing.md)を参照してください。

## 必須の検証コマンドと対象別実行

ホストアプリのルートから次のコマンドを順に実行し、ポータルパッケージ品質、認可宣言、OpenAPI 契約、本番ビルドを一貫検証します。

```bash
pnpm --filter @nocobase/app-portal-inventory check   # lint、format:check、typecheck、test、build
pnpm nocobase authorization check                    # ポータルとアプリのリソースやアクション権限宣言を検証
pnpm nocobase openapi check --all                    # /api/portals/<key>/* の OpenAPI 契約とスキーマを検証
pnpm build                                           # 全ポータルを含むホストアプリの本番ビルドを検証
```

各コマンドの役割は次のとおりです。

- `pnpm --filter @nocobase/app-portal-<name> check`：ポータルパッケージ自身の静的解析、フォーマット、型チェック、テスト、ビルド（`nocobase-db-manifests` 生成を含む）を実行します。
- `pnpm nocobase authorization check`：`portalSurface(PORTAL_ID)` 上に定義された業務リソース、アクション依存、レコード範囲、ページ権限の整合性を検証します（[権限と境界](../permissions-and-isolation.md)）。
- `pnpm nocobase openapi check --all`：アプリと全ポータルの `describeRoute` 宣言、ルート網羅率、camelCase `operationId` 接頭辞の一意性、スキーマの妥当性を検査します（[サーバー拡張](../extensions/server.md)および[HTTP API リファレンス](../../reference/http-api.md)）。
- `pnpm build`：ポータルのクライアントバンドル、サーバーエクスポート、DB マニフェストがホストアプリの `dist/` へ正しく同梱されることを確認します。

スキャフォールドの `vitest.config.ts` にある Node と jsdom のプロジェクト分離を維持し、`@nocobase/app-testing` の `/server`、`/client`、`/cli` サブパスからフィクスチャーをインポートします。

| ディレクトリ | 環境とテスト入口 | ポータルでの主な検証対象 |
| --- | --- | --- |
| `tests/database/` | Node、`@nocobase/app-testing/server` | `database/main/migrations/` の適用とロールバック、多方言テスト、`seedPortalInstallation` の冪等性 |
| `tests/server/` | Node、`@nocobase/app-testing/server` | `createAppTest()`（`scope: 'test'`）によるインストール状態、総スイッチ、業務アクション、行ポリシー、OpenAPI |
| `tests/client/` | jsdom、`@nocobase/app-testing/client` | `renderWithApp()` と `answerApi()` による `usePortalApi()`、アクセス失敗判定、`NamespaceScope` 翻訳 |
| `tests/cli/` | Node、`@nocobase/app-testing/cli` | 任意で `./cli` を追加した場合の `bindAppCommand()` と `runAppCommand()` 検証 |
| ホストアプリ `tests/playwright/` | 実ブラウザー、`@playwright/test` | 実サインイン、ネスト URL 直アクセス、再読み込み、ベースパス、デスクトップサイドバー、モバイルドロワー |

アプリルートから対象 Vitest スイートを絞って実行します（データベース、サーバー、CLI テストは状態干渉を防ぐため直列実行します）。

```bash
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/client/materials-page.test.tsx --project client
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/cli/sync-stock.test.ts --project node --no-file-parallelism
```

## ポータルのサーバールート、権限、OpenAPI 統合テスト

### テスト依存関係とフィクスチャー分離

ポータルパッケージの `package.json` の `devDependencies` に次の 3 パッケージを追加します。

- `@nocobase/app-testing`
- `@nocobase/app-plugin-authentication`
- `@nocobase/app-plugin-authorization`

`tests/server/routes.test.ts` では `@nocobase/app-testing/server` の `createAppTest()` に `scope: 'test'` を指定してホストアプリ自身の `createStandaloneServer` を起動します。生成直後のポータルは未インストール状態であり、`scope: 'test'` によりテストケースごとに独立したテスト DB が作成されるため、あるテストでのインストール状態や権限付与が次のテストへ漏れません。テストアカウントのサインインには `@nocobase/app-plugin-authentication/testing` の `signIn` と `DEFAULT_ADMIN_CREDENTIALS` を使用します。

### ポータルのインストールと権限付与ヘルパー

ポータル統合テストでは「正規のライフサイクルロック経由でインストールする（`withLifecycleLock` → `installation` → `setInstallation` → `finishInstallation`）」「マスタースイッチ `portalAccess(id)` と任意の業務アクション権限を付与する」の 2 つのヘルパーを用意します。

```ts
// tests/server/routes.test.ts
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalAccess,
  portalFromPackage,
} from '@nocobase/app-plugin-multi-portal/shared';
import type { Application } from '@nocobase/app-server/application';
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
} from '@nocobase/app-server/router';
import { createAppTest } from '@nocobase/app-testing/server';
import type { AccessCheck } from '@nocobase/authorization/core';
import { databaseManagerToken } from '@nocobase/db';
import { expect } from 'vitest';
import { createStandaloneServer } from '../../../../server/standalone.js';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS } from '../../server/access.js';

const { id, entry } = portalFromPackage(manifest); // entry は /portals/<key>、API は /api + entry

const test = createAppTest({
  createServer: createStandaloneServer,
  scope: 'test',
});

/** 生成されたポータルは初期状態で未インストールのため、本番のライフサイクルロック経由でインストールします。 */
async function install(app: Application): Promise<void> {
  const service = app.container.resolve(portalCenterServiceToken);
  const connection = app.container.resolve(databaseManagerToken).connection();
  await service.withLifecycleLock(async () => {
    const { revision } = await service.installation(id);
    const { operationId } = await connection.transaction((tx) =>
      service.setInstallation(id, true, revision, tx),
    );
    return service.finishInstallation(operationId);
  });
}

/** 対象ユーザーにポータルのマスタースイッチと任意の業務アクション権限を付与します。 */
async function grantPortal(
  app: Application,
  userId: string,
  extraChecks: readonly AccessCheck[] = [],
): Promise<void> {
  const authorization = app.container.resolve(authorizationToken);
  const checks: AccessCheck[] = [portalAccess(id), ...extraChecks];
  await authorization.permissionSets.create({
    key: 'portal-member',
    grants: checks.map(({ resource, action }) => ({
      resource,
      actions: [{ action }],
    })),
  });
  await authorization.permissionSets.assign({
    id: 'portal-member-assignment',
    permissionSet: 'portal-member',
    subject: { type: 'user', id: userId },
  });
}

// テスト内ではマスタースイッチのみ、または業務アクションを併せて付与します
// await grantPortal(app, member.user.id);
// await grantPortal(app, member.user.id, [MATERIALS.view]);
```

> [!NOTE]
> `createAppTest` の `request()` と `signIn()` が返すクライアントの `fetch()` はいずれもアプリの `/api` ルートを基準に解決されます。そのため `${entry}/materials` は `/api/portals/<key>/materials` へ、`/swagger` は実行中の OpenAPI ドキュメントへリクエストされます。

### 必須テストケースと OpenAPI 契約のアサーション

各ポータルの `tests/server/routes.test.ts` では、最低限次の 5 つの HTTP アクセス制御ケースと OpenAPI 契約アサーションを網羅してください。

| 番号 | シナリオ | 期待ステータスとアサーション |
| --- | --- | --- |
| 1 | 未認証の呼び出し | `401`、`error.domain === 'portalCenter'` かつ `error.reason === 'PORTAL_AUTHENTICATION_REQUIRED'` |
| 2 | サインイン済みだがポータル未インストール | `404`、`error.domain === 'portalCenter'` かつ `error.reason === 'PORTAL_NOT_AVAILABLE'` |
| 3 | インストール済みだがマスタースイッチなし | `403`、`error.domain === 'portalCenter'` かつ `error.reason === 'PORTAL_ACCESS_DENIED'` |
| 4 | マスタースイッチあり、対象業務アクションなし | `403`（ルートの `authz.guard(...)` により拒否） |
| 5 | マスタースイッチと業務アクションの両方あり | `200`、かつ返却レコードが行レベルのデータ範囲（`withPolicy`）に従うこと |
| 6 | OpenAPI ルート宣言とスキーマ妥当性 | `findUndeclaredApiRoutes(app)` と `findApiDocumentSchemaProblems(document)` がどちらも空配列 `[]` を返すこと |

OpenAPI 契約テストの例（`GET /swagger` から実行中ドキュメントを取得）：

```ts
test('declares every portal route and valid OpenAPI schemas', async ({
  app,
  testApp,
}) => {
  expect(findUndeclaredApiRoutes(app)).toEqual([]);
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const response = await admin.fetch('/swagger');
  expect(response.status).toBe(200);
  const document = await response.json();
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
});
```

## データベース、クライアント、CLI テスト

### データベースマイグレーションとインストール初期化シード

`@nocobase/app-testing/server` の `describeMigration` と `createDatabaseTest` を使い、`database/main/migrations/`（および追加の名前付き接続ディレクトリ）に対して SQLite 固定でない移植可能なテストを書きます（ディレクトリ規約は[データベース拡張](../extensions/database.md)を参照）。

```ts
// tests/database/migrations.test.ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

const migrationsDir = path.resolve(
  import.meta.dirname,
  '../../database/main/migrations',
);

describeMigration('202611100001_inv_materials', {
  sources: [
    {
      packageName: '@nocobase/app-portal-inventory',
      directory: migrationsDir,
    },
  ],
  async up({ expectCollection }) {
    await expectCollection('invMaterials').toHaveField('code', {
      type: 'string',
      nullable: false,
    });
  },
  async down({ expectCollection }) {
    await expectCollection('invMaterials').not.toExist();
  },
});
```

- **マルチ方言検証**：既定では分離された SQLite で実行されます。PostgreSQL など本番方言での配信前には環境変数で方言を切り替えて検証します。

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @nocobase/app-portal-inventory test
```

- **`seedPortalInstallation` の冪等性検証**：データベーステストで `database/main/seeds/portal_<id>_installation.ts` を複数回実行し、初回のみ `installed: false` の初期レコードが作成され、既に `portalInstallations` 行（`installed: true` や `enabled: false` など）が存在する場合は既存状態を上書きしないことを確認します。

### クライアントコンポーネント、`usePortalApi()`、翻訳名前空間

`@nocobase/app-testing/client` の `renderWithApp()` と `answerApi()` を使用し、本番のポータルクライアントプラグイン、ルーター、i18n ランタイムをそのまま動かします（クライアント API は[クライアント拡張](../extensions/client.md)、名前空間規則は[多言語拡張](../extensions/i18n.md)を参照）。

- **`usePortalApi()` のパスとキャッシュキー**：`usePortalApi()` からのリクエストが `/api` 相対の `portals/<key>/...`（つまり `/api/portals/<key>/...`）へ送信され、`api.portalQueryKey(...)` が `['portal', key, userId, ...parts]` を生成することを検証します。`usePortalApi()` はサインイン中のユーザー ID を参照するため、単体コンポーネントテストでは `<AuthenticationProvider>` で包み `services` にスタブの `authenticationClientToken` を登録します。
- **`isPortalAccessFailure` によるエラー種別の切り分け**：ディスパッチャー由来の拒否（`domain: 'portalCenter'` の `401 PORTAL_AUTHENTICATION_REQUIRED`、`403 PORTAL_ACCESS_DENIED`、`404 PORTAL_NOT_AVAILABLE`）がポータルアクセス失敗として `PortalGate` に捕捉され、業務ルート固有のエラーはページ内に留まることを確認します。
- **`NamespaceScope` の翻訳検証**：`PortalLayout` 内で描画されるページは `<NamespaceScope>` により自動でポータル名前空間を参照します。`PortalLayout` 外でコンポーネント単体を検証する場合は `renderWithApp()` に `namespace: manifest.name` と対象 `locale` を渡して翻訳文言を確認します。アサーションは `answerApi()` コールバックの外に置き、例外が HTTP 500 に変換されるのを防ぎます。

```tsx
// tests/client/materials-page.test.tsx
import { ApiClientError } from '@nocobase/app-client';
import {
  AuthenticationProvider,
  authenticationClientToken,
} from '@nocobase/app-plugin-authentication/client';
import multiPortal from '@nocobase/app-plugin-multi-portal/client';
import {
  isPortalAccessFailure,
  usePortalApi,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import manifest from '../../package.json' with { type: 'json' };
import plugin from '../../client/index.js';

function MaterialsCard() {
  const { t } = useTranslation();
  const api = usePortalApi(manifest);
  const { data } = useQuery({
    queryKey: api.portalQueryKey('materials'),
    queryFn: ({ signal }) =>
      api.request<{ data: { name: string }[] }>({ path: 'materials', signal }),
  });
  return (
    <section>
      <h2>{t('overview')}</h2>
      <p>{data?.data[0]?.name}</p>
    </section>
  );
}

test('calls /api/portals/<key>, applies portal namespace, and classifies access failures', async () => {
  const calls: { method: string; path: string }[] = [];

  await renderWithApp(
    <AuthenticationProvider>
      <MaterialsCard />
    </AuthenticationProvider>,
    {
      plugins: [multiPortal(), plugin()],
      namespace: manifest.name,
      locale: 'ja-JP',
      services: (app) => {
        app.container.instance(authenticationClientToken, {
          getSession: async () => ({
            data: { user: { id: 'member-1', name: 'Lin' }, session: { id: 's1' } },
          }),
        });
      },
      fetch: answerApi((call) => {
        calls.push({ method: call.method, path: call.path });
        if (call.method === 'GET' && call.path === 'portals/inventory/materials') {
          return { data: [{ name: 'Copper' }] };
        }
        return new Response(null, { status: 404 });
      }),
    },
  );

  expect(await screen.findByText('Copper')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: '概要' })).toBeInTheDocument();
  expect(calls).toContainEqual({
    method: 'GET',
    path: 'portals/inventory/materials',
  });
  expect(
    isPortalAccessFailure(
      new ApiClientError('denied', {
        status: 403,
        domain: 'portalCenter',
        reason: 'PORTAL_ACCESS_DENIED',
        method: 'GET',
        url: '/api/portals/inventory/materials',
      }),
    ),
  ).toBe(true);
});
```

### CLI コマンドテスト

`@nocobase/create-portal` が生成する `minimal` スケルトンには既定で `./cli` が含まれません。ポータルに CLI コマンドを追加した場合（[CLI 拡張](../extensions/cli.md)）、`tests/cli/` で `@nocobase/app-testing/cli` の `bindAppCommand()` と `runAppCommand()` に本番コマンドクラスを渡して `--json` 出力、引数検証、終了コードをテストします。データベース付きアプリを開くコマンドでは `bindTestAppCommand()` と `createTestAppConfig()` を併用します。汎用フィクスチャーの詳細は[プラグインのテスト](../../plugins/delivery/testing.md)と[アプリのテスト](../../app/testing.md)を参照してください。

## ライフサイクル、永続化、エンドツーエンド検証チェックリスト

自動テストに加え、ライフサイクル、永続化、UI に変更を入れた場合は次の 3 観点で実動作を確認します。

### ライフサイクルとポータル間依存関係

使い捨て可能なテストアプリ上で一連の状態遷移を検証します（チェックリスト消化のために稼働中のユーザー用ポータルをアンインストールしないでください）。

- 「インストール → 正常利用 → 無効化またはアンインストール → 業務 API 拒否 → 再インストール」を実行し、再インストール後も業務データと設定が保持されることを確認します。
- ポータル間の `dependencies` を宣言している場合（[サーバー拡張](../extensions/server.md)）、前提ポータル未インストール時に依存側のインストールが拒否されること、および依存側がインストール済みの間は前提ポータルのアンインストールがブロックされることを確認します。
- `start(onStop)` で常駐リソースを管理している場合（[ライフサイクルとホスト](../lifecycle-and-host.md)）、アンインストールとサーバー停止時にタイマーや購読が LIFO 順で確実に解放されることを確認します。

### 永続化とデータ権限境界

テストデータベースに対してマイグレーションとシードを実行します（本番データをテストフィクスチャーに流用しないでください）。

- 「レコード作成 → ブラウザー再読み込み → 再取得」を行い、書き込みが永続化されて正しく再表示されることを確認します。
- `root` 以外の通常業務ロールおよびスコープ付き API キーで、権限外のレコードやフィールドを読み書きできないことを確認します（[権限と境界](../permissions-and-isolation.md)）。
- PostgreSQL などの本番方言を対象にする場合は、対象方言のテスト DB でマイグレーションの適用、ロールバック、主要クエリを再確認します。

### フロントエンドのルート、レイアウト、スタイル検証

実ブラウザーでポータル画面の挙動を確認します（[クライアント拡張](../extensions/client.md)）。

- **ルート直アクセスとリロード**：ネストした URL への直接アクセス、ブラウザー再読み込み、ホームと各サブページ間の遷移が、ルート以外の `APP_BASE_PATH` 配下へのデプロイ時を含めて正常に動くこと。
- **レスポンシブレイアウトとナビゲーション**：デスクトップの開閉式サイドバーとモバイルのドロワーが正常に動作し、権限のないメニューは非表示かつ URL 直接アクセスも拒否されること。
- **多言語、スイッチャー、共通ヘッダー**：多言語タイトルと説明が正しく表示され、`<PortalSwitcher />` によるポータル切替およびアプリ共通ヘッダー操作が `headerActions` 設定どおりに描画されること。
- **Tailwind クラススキャン**：新しいページやコンポーネントでスタイルが当たらない場合は、ホストアプリの Tailwind ソーススキャン対象に `packages/app-portal-*` ディレクトリが含まれているか確認します。

テストと実機確認が完了したら、[ビルドと公開](build-and-publish.md)へ進んでください。

## 関連ドキュメント

- ポータルのビルド、公開、ポータル専用 Skills 同期手順：[ビルドと公開](build-and-publish.md)
- テスト対象となるポータル権限境界と 6 状態ライフサイクル仕様：[権限と境界](../permissions-and-isolation.md)、[ライフサイクルとホスト](../lifecycle-and-host.md)
- 汎用プラグインのテスト階層と納品前チェック方針：[プラグイン開発 › テスト](../../plugins/delivery/testing.md)
