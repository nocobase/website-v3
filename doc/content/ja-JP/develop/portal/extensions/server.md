---
title: サーバー拡張
metaDescription: defineServerPlugin を軸に NocoBase 3 ポータルのサーバー入口を構成し、PortalProvider によるポータルと業務リソースの登録、definePortalApiRoutes による /api/portals/<key> 配下の業務 API 実装、ServiceToken と依存関係を用いたポータル間連携を解説します。
---

ポータルのサーバー層は NocoBase 3 の標準サーバープラグインと同じコンテナ、ルート、非同期ランタイムを再利用しつつ、ポータルセンター登録、`/api/portals/<key>` ディスパッチ名前空間、認可サーフェス、ポータル間サービス連携の規約を備えます。共通のサーバープラグイン仕様は[サーバー拡張](../../plugins/extensions/server.md)、[ルートと API](../../app/server/routes.md)、[HTTP API リファレンス](../../reference/http-api.md)を、権限、データベースタスク、クライアント呼び出しはそれぞれ[権限と境界](../permissions-and-isolation.md)、[データベース拡張](database.md)、[クライアント拡張](client.md)を参照してください。

## ポータルのサーバー入口と登録

### `server/plugin.ts` のエントリー定義

ポータルの `server/plugin.ts` で `defineServerPlugin` を使ってサーバー側の提供内容を静的に宣言し、`server/index.ts` から既定エクスポートします。

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  serviceProviders,
  routes: [routes],
  database: {
    connections: {
      main: {},
    },
  },
});

export default plugin;
```

- `packageName` は `package.json` の `name` と一致させ、ポータル ID およびランタイムリソースの所有パッケージを示します。
- `baseDir` は常に `path.resolve(import.meta.dirname, '..')` とし、ソース実行時はパッケージルート、ビルド後の `dist/server/plugin.js` では `dist/` を指します。
- ポータル登録とポータルルート以外にも、DI コンテナ、`serviceProviders` 経由のバックグラウンドジョブやキュー購読、サーバー側 `locales`、設定セクション宣言など、標準サーバープラグインの仕組みをそのまま再利用できます（詳細は[サーバー拡張](../../plugins/extensions/server.md)、[データベース拡張](database.md)、[設定拡張](configuration.md)、[多言語拡張](i18n.md)を参照）。
- ホストアプリの `server/plugins.ts` では、すべてのポータルパッケージを必ず `@nocobase/app-plugin-multi-portal/server` の**後ろ**に登録します。順序が逆になると起動時に `portalCenterServiceToken` の解決に失敗します。

### `PortalProvider` でのポータルと業務リソースの登録

`server/providers/portal-provider.ts` の `PortalProvider` では、`register()` でポータル定義を同期登録し、`boot()` でポータル固有の業務リソースを宣言します。

```ts
// server/providers/portal-provider.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalFromPackage,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS_RESOURCE, PORTAL_ID } from '../access.js';

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      // 任意：dependencies: ['@nocobase/app-portal-shared'],
      // 任意：async start(onStop) { ... },
    });
  }

  public override async boot(): Promise<void> {
    this.app.container.resolve(authorizationToken).resources.define({
      id: MATERIALS_RESOURCE,
      surface: portalSurface(PORTAL_ID),
      title: { key: 'operations.materials', ns: PORTAL_ID },
      collection: 'invMaterials',
      recordAccess: ['allRecords', 'customFilter'],
      usedOn: [`portal:${PORTAL_ID}/materials`],
      actions: {
        view: {
          title: { key: 'actions.view', ns: PORTAL_ID },
          agentDefault: true,
        },
        create: {
          title: { key: 'actions.create', ns: PORTAL_ID },
          requires: ['view'],
        },
        update: {
          title: { key: 'actions.update', ns: PORTAL_ID },
          requires: ['view'],
        },
      },
    });
  }
}
```

- **`register()` でポータルと認可サーフェスを同期登録する**：`portalCenterServiceToken.register(...)` を呼び出すと、`package.json` のメタデータ検証と同時にポータルの認可サーフェス `portalSurface(PORTAL_ID)`（`portal:<portalId>`）が自動登録されます。`register()` 内ではネットワーク通信、データベース書き込み、タイマーや購読の開始を行いません。
- **`boot()` で業務リソースを宣言する**：すべての業務リソースを `authz.resources.define(...)` で `portalSurface(PORTAL_ID)` 配下に登録します。これにより、ポータルルート、API キー、アプリ内 Agent のいずれから評価されても、インストール状態、有効化状態、ホストポリシー、ポータル総スイッチが自動的に検証されます（詳細は[権限と境界](../permissions-and-isolation.md)を参照）。
- **`dependencies` と `start(onStop)`**：前提ポータルへの依存関係や常駐バックグラウンドリソースの管理が必要な場合は、`register(...)` の引数に `dependencies` や `start(onStop)` を渡します。ライフサイクルロックと終了処理の順序は[ライフサイクルとホスト](../lifecycle-and-host.md)を参照してください。

## `/api/portals/<key>` 配下の業務 API

### `/api/portals/<key>` ディスパッチ名前空間

マルチポータルプラグインは `/api/portals/*` ディスパッチ名前空間（`portalApiPrefix = '/api/portals'`）を専有し、プラグイン自身の管理 API（カタログ、インストールとアンインストール、有効化切替、マイポータル一覧など）は `/api/portalCenter/*` 配下に分離しています。

- **他プラグインによる占有を禁止**：起動時にすべてのルート登録が検査され、`definePortalApiRoutes` 以外から `/api/portals` または `/api/portals/*` にルートを登録したプラグインがある場合は、そのプラグイン名を示して起動に失敗します。
- **裸のプレフィックスは応答しない**：`/api/portals` および `/api/portals/<key>` 自体は `404` を返します。エンドポイントは必ず `/api/portals/<key>/...` のサブパスに配置してください。
- **`nocobase.portal.key` を安定維持する**：`package.json` の `nocobase.portal.key` がページ URL `/portals/<key>`、API プレフィックス `/api/portals/<key>`、さらに `operationId` の camelCase プレフィックスを決定します。公開後に変更すると既存 API パスとブックマークがすべて移動するため、変更しないでください。

### `definePortalApiRoutes` によるポータルルートの定義

`server/routes.ts` で `@nocobase/app-plugin-multi-portal/server/http` から `definePortalApiRoutes` をインポートしてルートを定義し、`server/plugin.ts` に `routes: [routes]` として登録します。パスは `/api/portals/<key>` からの相対パスで記述し、`Hono<PortalApiEnv>()` を用いることでディスパッチャが注入した `c.var.portal`（`PortalDefinition`）と `c.var.authz` に型安全にアクセスできます。

```ts
// server/routes.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  definePortalApiRoutes,
  type PortalApiEnv,
} from '@nocobase/app-plugin-multi-portal/server/http';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import manifest from '../package.json' with { type: 'json' };
import { MATERIALS } from './access.js';

interface MaterialRow {
  id: string;
  code: string;
  name: string;
  stock: number;
}

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

const materialSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  stock: z.number(),
});

const routes: AppApiRouteContribution<AppPluginApplication> =
  definePortalApiRoutes({
    manifest,
    createRouter: ({ container }) => {
      const authz = container.resolve(authorizationToken);
      const db = container.resolve(databaseManagerToken);

      return new Hono<PortalApiEnv>().get(
        '/materials', // 最終パスは GET /api/portals/inventory/materials
        authz.guard(MATERIALS.view),
        describeRoute({
          tags: ['Inventory'],
          operationId: 'inventoryListMaterials',
          summary: 'List materials',
          description: 'Requires the inventory.materials view action.',
          responses: {
            200: listResponse(materialSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', listQuery),
        async (c) => {
          // 呼び出し主体（ロール、API キー、Agent）のデータルールを反映したポリシーを取得
          const policy = await c.var.authz.policy(MATERIALS.view);
          const repository = db
            .repository<MaterialRow>('invMaterials')
            .withPolicy(policy);
          const { page, pageSize } = c.req.valid('query');
          const [data, total] = await Promise.all([
            repository.findMany({
              limit: pageSize,
              offset: (page - 1) * pageSize,
            }),
            repository.count({}),
          ]);
          return c.json({
            data,
            meta: { total, portalId: c.var.portal.id },
          });
        },
      );
    },
  });

export default routes;
```

### 起動時のルート検証と OpenAPI 契約

`/api/portals/<key>` の内側はポータル専用の `/api` ルートとして扱い、アプリ共通の[HTTP API リファレンス](../../reference/http-api.md)に従います。

- **名前空間を重複させない**：`/inventory/materials` ではなく `/materials` と記述します。
- **命名と順序**：パスセグメントは camelCase、リソース名は複数形とし、固定パスは `:id` より先に登録します。レコードに対する業務アクションは `POST /materials/:id/approve`、リソース外の計算処理は `/calculateStock` とします。
- **レスポンス形式とバリデーション**：単一レスポンスは `{ data }`、一覧は `{ data, meta }`、入力検証は `apiValidator`、エラー送出は `ApiError` を使用します。
- **OpenAPI と `operationId` プレフィックス**：全ルートに `describeRoute` を付与し、`tags` にポータル名、`description` に必要権限を記載します。`operationId` はポータルキーの camelCase 表現に続いて大文字始まりの動詞を付ける必要があり（正規表現 `^<camelCaseKey>[A-Z][a-zA-Z0-9]*$`、例：`inventory` -> `inventoryListMaterials`、`sales-crm` -> `salesCrmGetOrder`）、アプリ全体で一意でなければなりません。
- **OpenAPI 自動登録**：`definePortalApiRoutes` は `apiDocsToken.addApiRouter(...)` を呼び出すため、Swagger と OpenAPI ドキュメントに自動反映され、`pnpm nocobase openapi check --all` およびテストの `findUndeclaredApiRoutes(app)` で検証できます。

次のいずれかに違反すると、対象のポータルパッケージ名を示して起動時に即座に失敗します。

1. ホストにマルチポータルのサーバープラグイン（`portalCenterServiceToken`）が登録されていない。
2. 複数のポータルで API キーが重複している、または異なるキーが同一の camelCase `operationId` プレフィックスに衝突している（例：`sales-1` と `sales1`）。
3. 裸のプレフィックス `/api/portals/<key>` に直接ルートを登録している。
4. 宣言済みかつ非表示でないルートの `operationId` が規定プレフィックスに一致しない、またはアプリ内の別ルートと重複している。
5. 同一ポータル内で同じ HTTP メソッドとパス構造が重複登録されている（パラメータ名が異なっていても不可）。

## ディスパッチャの事前検証とエラー領域

### 4 段階の事前検証順序

`/api/portals/:key/*` ディスパッチャは、URL エンコードされたパスパラメータと `X-Request-Id` ヘッダーを保持したまま、ポータルのルーターへ転送する前に次の 4 段階を順に実行します。

| 順序 | 検証内容 | 失敗時のレスポンス（ステータス、`domain`、`reason`） |
| --- | --- | --- |
| 1 | 認証検証（`authenticationToken.required({ scopedKeys: true })`。セッション、スコープ付き API キー、Agent トークン対応） | `401`、`portalCenter`、`PORTAL_AUTHENTICATION_REQUIRED` |
| 2 | ポータルルーターの存在、定義一致、インストール完了状態（`requireInstalled`） | `404`、`portalCenter`、`PORTAL_NOT_AVAILABLE` |
| 3 | 呼び出し主体がポータル総スイッチ `portalAccess(portal.id)` を保持しているか（制限付き API キーのスコープも含む） | `403`、`portalCenter`、`PORTAL_ACCESS_DENIED` |
| 4 | ポータルの有効化状態（`installation.enabled !== false`）およびホストポリシーの利用資格（`getPolicy(portal.id).entitled`） | `403`、`portalCenter`、`PORTAL_ACCESS_DENIED` |

ディスパッチャ通過後、各ルート内で次を実施します。

1. **入力検証より前に `authz.guard(...)` を配置する**：権限のない呼び出し元がバリデーションエラーからスキーマを推測できないようにします。
2. **`c.var.authz.policy(...)` をリポジトリに適用する**：`db.repository(...).withPolicy(policy)` で行やフィールド単位のデータ規則を強制します。サーバー API ではページ権限（`pageAccess`）を検証しません（ページ権限はブラウザ上の自然人専用です）。

### エラー領域と業務エラーの規約

- **ディスパッチャ予約理由コード**：`portalCenter` ドメイン内の `PORTAL_AUTHENTICATION_REQUIRED`（`401`）、`PORTAL_ACCESS_DENIED`（`403`）、`PORTAL_NOT_AVAILABLE`（`404`）はディスパッチャのポータル全体拒否シグナルとして予約されています。
- **ポータル独自の業務エラー**：ポータル自身のルートで投げる `ApiError` は `domain: 'portalCenter'` を使用し、`reason` にはポータル固有の一意なプレフィックス（例：`INVENTORY_MATERIAL_NOT_FOUND`、`INVENTORY_STOCK_INSUFFICIENT`）を付けて予約コードや他ポータルと衝突しないようにします。
- **他プラグインからの透過エラー**：別プラグインや外部連携から伝播したエラーは元の `domain` と `reason` をそのまま保持します（他プラグイン由来の `401` を含むため、ポータルのセッション切れと誤判定されません）。

## 汎用コレクション API とルートルートの境界

- **汎用コレクション API（`defineRepositoryApiRoutes`）**：標準コレクションへの汎用 CRUD はフレームワークの `defineRepositoryApiRoutes`（`/api/<collection>/...`）で公開します（[リポジトリ](../../app/database/repositories.md)を参照）。ただし汎用コレクション API はコレクション側の権限で保護され、**ポータル総スイッチの対象外**です。ポータル総スイッチとポータル業務操作の配下に置きたいエンドポイントは `definePortalApiRoutes` で `/api/portals/<key>` 配下に実装してください。
- **ルートルートで `/portals/<key>` を使わない**：`defineRootRoutes` で `/api` 以外のルートを登録する際、`/portals/<key>` とその配下はポータルのクライアントページ専用のため宣言できません。

## ポータルサービスとポータル間連携

### `ServiceToken` と `ServiceProvider` によるドメインサービスの構成

複雑な業務ロジックや永続化処理を扱う場合は、ルートハンドラーに直接書かず、標準のサービス層へ分離します（コンテナとライフサイクルは[サービスとコンテナ](../../app/server/services-and-container.md)を参照）。

```text
packages/app-portal-inventory/
└── server/
    ├── index.ts                    # サーバープラグイン定義と公開 ServiceToken のエクスポート
    ├── plugin.ts                   # defineServerPlugin エントリー
    ├── access.ts                   # PORTAL_ID と業務アクションチェック定数
    ├── routes.ts                   # ポータル業務 API（definePortalApiRoutes）
    ├── services/
    │   └── materials.ts            # ドメインロジックとリポジトリアクセス（HTTP 非依存）
    └── providers/
        ├── index.ts                # 全 ServiceProvider コンストラクタの集約エクスポート
        ├── portal-provider.ts      # ポータル登録と業務リソース定義
        └── materials.ts            # 業務サービスと ServiceToken の登録
```

- `server/services/` のドメインサービスは Hono コンテキストから分離し、`databaseManagerToken` 経由でリポジトリを取得して、呼び出し元の権限ポリシーやトランザクションをメソッド引数で受け取ります。
- 他モジュールから再利用するサービスは `server/providers/` または `server/tokens.ts` で元の `ServiceToken` を定義して `server/index.ts` から公開し、`server/providers/index.ts` から `ServiceProvider` コンストラクタ配列をエクスポートします。
- タイマー、購読、常駐接続などのバックグラウンドリソースは `register()` ではなくポータル登録時の `start(onStop)` で管理します（詳細は[ライフサイクルとホスト](../lifecycle-and-host.md)を参照）。

### ポータル間のサービス連携とライフサイクル依存関係

同一ホスト内で動く複数ポータルが共通のマスタデータを参照するケース（例：注文ポータルが在庫ポータルの品目マスタを参照する）では、データ所有権と認可境界の両方を守る必要があります。

- **共有テーブルの単一所有原則を守る**：共有テーブルとそのマイグレーションは 1 つの提供側ポータルが単独で所有します（詳細は[データベース拡張](database.md)を参照）。利用側ポータルでマイグレーションを重複作成したり、提供側の内部ファイルを直接インポートしたりしてはいけません。
- **公開契約経由で利用する**：利用側ポータルは、提供側が公開エクスポートした元の `ServiceToken` を解決して呼び出すか、認証および認可された HTTP API 経由でデータへアクセスします。
- **npm パッケージ依存を別途宣言する**：実行時に提供側パッケージから `ServiceToken` や共有型をインポートする場合、`package.json` の `peerDependencies` または `dependencies` にも必ず依存関係を宣言します。
- **同一プロセスや同一 DB でも認可は省略しない**：同じプロセスやデータベースを共有していても、共有サービスや API は呼び出し元の権限、ポータルの稼働状態、データ範囲を毎回検証する必要があります。

利用側ポータルの `PortalProvider.register()` で、前提となるポータル ID（完全なパッケージ名）を `dependencies` に指定します。

```ts
// packages/app-portal-orders/server/providers/portal-provider.ts
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      dependencies: ['@nocobase/app-portal-inventory'],
    });
  }
}
```

`dependencies` の宣言によって保証されるライフサイクル制御は次のとおりです。

| 保証内容 | 動作 |
| --- | --- |
| インストール順序の強制 | 前提ポータルがすべて `installed` になっていない限り、依存側ポータルのインストールは拒否されます |
| アンインストール保護 | 依存側ポータルがインストール済みの間は前提ポータルをアンインストールできません。先に依存側をアンインストールする必要があります |
| 循環依存の禁止 | ポータル間の循環依存はライフサイクル検証で拒否されます |

一方で、`dependencies` は次のことを行いません。

- 前提ポータルやその業務データへのアクセス権限を自動付与しません。
- 利用側ポータルのデータベース接続設定やマイグレーションの共有を行いません。
- `package.json` における npm パッケージ依存宣言の代わりにはなりません。

`createAppTest()` を用いた匿名、未インストール、総スイッチなし、業務権限なし、許可済みのテスト作成や `findUndeclaredApiRoutes(app)` の検証手順は[テスト](../delivery/testing.md)を参照してください。

## 関連ドキュメント

- ポータル画面、ナビゲーション、`usePortalApi()` 呼び出しの実装：[クライアント拡張](client.md)
- ポータル DB マイグレーション、ライフサイクル実行仕様、共有テーブル所有原則：[データベース拡張](database.md)
- ポータル権限境界、レコードポリシー、ホストライフサイクル状態機械：[権限と境界](../permissions-and-isolation.md)、[ライフサイクルとホスト](../lifecycle-and-host.md)
- ポータル権限マトリクステストと未宣言ルート検証：[テスト](../delivery/testing.md)
