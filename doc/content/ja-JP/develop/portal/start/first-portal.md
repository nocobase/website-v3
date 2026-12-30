---
title: 最初のポータルを書く
metaDescription: 既存の NocoBase 3 エンタープライズ版アプリで在庫管理（inventory）ポータルを一貫して構築します。@nocobase/create-portal での生成、認可サーフェスへのリソース宣言、保護された API ルート、TanStack Query ページ、インストールと権限付与、各種チェックまでを解説します。
---

このガイドでは、既存の NocoBase 3 エンタープライズ版アプリの中で在庫管理（`inventory`）ポータルをゼロから作成します。ひな形生成、ポータル認可サーフェスでの業務リソース宣言、保護された業務 API ルートの追加、TanStack Query を使った資材ページと翻訳の実装、そしてインストール、権限付与、静的チェックまでを一通り体験します。

ポータル固有の規約に集中するため、この例では静的なサンプル配列を返します。データベースコレクションへ永続化する手順は[データベース拡張](../extensions/database.md)を参照してください。

## 1. 前提を確認してポータルひな形を作成する

作業を始める前に、対象の NocoBase 3 エンタープライズ版アプリで依存インストールが完了しており、ルート `package.json` の `dependencies` に `@nocobase/app-plugin-multi-portal` が含まれ、`client/plugins.ts` と `server/plugins.ts` の両方に登録されていることを確認してください。アプリの準備がまだの場合は、[アプリの作成と起動](../../../manual/start/create-and-start.md)と[マルチポータル](../../../manual/platform/multi-portal.md)を先に参照してください。

**以下のコマンドはすべて App ルートで実行し、ファイルパスも App ルートからの相対パスで表記します。** まず `--dry-run --json` で生成ファイル、ルート側の変更、`result.nocobase` メタデータを事前確認し、問題なければ `--dry-run` を外して実行します。

```bash
# 生成計画のプレビュー（ディスクへの書き込みなし）
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存管理' \
  --description 'en-US=Manage materials and stock.' \
  --description 'zh-CN=管理物料与库存。' \
  --icon Warehouse --tone 1 \
  --dry-run --json

# ポータル生成、依存インストール、クライアントとサーバーの登録を実行
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存管理' \
  --description 'en-US=Manage materials and stock.' \
  --description 'zh-CN=管理物料与库存。' \
  --icon Warehouse --tone 1
```

`--title` や `--description` は言語ごとに繰り返し指定できるため、必要に応じて `--title 'ja-JP=在庫管理'` なども同時に渡せます。既定モードでは `@nocobase/create-portal` が次の処理を自動実行します。

- `minimal` テンプレートから `packages/app-portal-inventory/`（`@nocobase/app-portal-inventory`）を生成します。初期の概要ページ（`client/pages/overview.tsx`）、動作するサンプルルート（`GET /api/portals/inventory/summary`）、および 1 回限りのインストールシード `database/main/seeds/portal_inventory_installation.ts`（`seedPortalInstallation(context, manifest, false)` を呼び出し、新規ポータルを未インストール状態で開始）が含まれます。
- `pnpm-workspace.yaml` に `packages/*` を追加し、App ルートの `package.json` に `"@nocobase/app-portal-inventory": "workspace:*"` を書き込みます。
- App ルートで `pnpm install` を実行します。
- `pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install --json` を実行し、`client/plugins.ts` と `server/plugins.ts` へ `./client` と `./server` のエントリーを追記します（`@nocobase/app-plugin-multi-portal` の後ろに配置）。
- `pnpm --filter @nocobase/app-portal-inventory format` で生成コードを整形します。

ソース生成だけ先に済ませたい場合は `--no-install` を指定すると、後続の `pnpm install`、`plugin register`、`check` コマンドが出力されます。すべてのオプションは[CLI リファレンス](../../reference/cli.md)を参照してください。

## 2. ポータル認可サーフェスに業務リソースを宣言する

`packages/app-portal-inventory/server/access.ts` を編集し、生成済みの `PORTAL_ID` と `OVERVIEW` を残したまま `MATERIALS_RESOURCE` と `MATERIALS` を追加します。

```ts
import { actionAccess, type AccessCheck } from '@nocobase/authorization/core';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../package.json' with { type: 'json' };

export const PORTAL_ID: string = portalFromPackage(manifest).id;

export const OVERVIEW_RESOURCE = 'inventory.overview';
export const OVERVIEW: { readonly view: AccessCheck<'resource'> } = {
  view: actionAccess(OVERVIEW_RESOURCE, 'view'),
};

export const MATERIALS_RESOURCE = 'inventory.materials';
export const MATERIALS: { readonly view: AccessCheck<'resource'> } = {
  view: actionAccess(MATERIALS_RESOURCE, 'view'),
};
```

次に `packages/app-portal-inventory/server/providers/portal-provider.ts` を更新し、`boot()` 内で `portalSurface(PORTAL_ID)` に `MATERIALS_RESOURCE` を定義します。

```ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalFromPackage,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS_RESOURCE, OVERVIEW_RESOURCE, PORTAL_ID } from '../access.js';

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-portal-inventory';

  public override register(): void {
    this.app.container
      .resolve(portalCenterServiceToken)
      .register({ ...portalFromPackage(manifest), defaultInstalled: false });
  }

  public override async boot(): Promise<void> {
    const authz = this.app.container.resolve(authorizationToken);
    const surface = portalSurface(PORTAL_ID);

    authz.resources.define({
      id: OVERVIEW_RESOURCE,
      surface,
      title: 'Overview',
      description: 'The portal summary.',
      actions: { view: { title: 'View' } },
    });

    authz.resources.define({
      id: MATERIALS_RESOURCE,
      surface,
      title: 'Materials',
      usedOn: [`portal:${PORTAL_ID}/materials`],
      actions: { view: { title: 'View' } },
    });
  }
}
```

- `register()` で `portalCenterServiceToken` の `register({ ...portalFromPackage(manifest), defaultInstalled: false })` を呼ぶと、そのポータル専用の認可サーフェス `portalSurface(PORTAL_ID)`（`portal:@nocobase/app-portal-inventory`）も自動登録されます。
- このサーフェスに定義したすべての業務アクションは、ユーザーセッション、API キー、エージェントのいずれからの呼び出しでも、ポータルの契約、インストール、有効状態と総スイッチ `portalAccess(PORTAL_ID)` を自動で前提チェックします。
- `usedOn` に修飾済みページ ID（`` `portal:${PORTAL_ID}/materials` ``）を指定しておくと、ロール編集の **ポータル** タブでページ権限と業務操作が紐付き、ページを開放して閲覧アクションを付け忘れたときに警告が表示されます。

## 3. 保護された業務 API ルートを追加する

`packages/app-portal-inventory/server/routes.ts` を更新し、`definePortalApiRoutes` に `GET /materials` を追加します（実際のエンドポイントは `/api/portals/inventory/materials` になります）。

```ts
import {
  apiErrorResponses,
  dataResponse,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  definePortalApiRoutes,
  type PortalApiEnv,
} from '@nocobase/app-plugin-multi-portal/server/http';
import { Hono } from 'hono';
import { z } from 'zod';
import manifest from '../package.json' with { type: 'json' };
import {
  MATERIALS,
  MATERIALS_RESOURCE,
  OVERVIEW,
  OVERVIEW_RESOURCE,
} from './access.js';

const summarySchema = z.object({
  portal: z.string().meta({ description: 'The portal id.' }),
});

const materialSchema = z.object({
  id: z.string().meta({ description: 'Material ID.' }),
  sku: z.string().meta({ description: 'Material SKU.' }),
  name: z.string().meta({ description: 'Material name.' }),
  quantity: z.number().int().meta({ description: 'Stock quantity.' }),
});

const sampleMaterials = [
  { id: 'mat-1', sku: 'SKU-1001', name: 'Aluminum Plate', quantity: 120 },
  { id: 'mat-2', sku: 'SKU-1002', name: 'Steel Bolt M8', quantity: 540 },
] as const;

const routes: AppApiRouteContribution<AppPluginApplication> =
  definePortalApiRoutes({
    manifest,
    createRouter: ({ container }) => {
      const authz = container.resolve(authorizationToken);
      return new Hono<PortalApiEnv>()
        .get(
          '/summary',
          authz.guard(OVERVIEW.view),
          describeRoute({
            tags: ['Inventory'],
            operationId: 'inventoryGetSummary',
            summary: 'Get the portal summary',
            description: `Requires the ${OVERVIEW_RESOURCE} view action.`,
            responses: {
              200: dataResponse(summarySchema),
              ...apiErrorResponses,
            },
          }),
          (c) => c.json({ data: { portal: c.var.portal.id } }),
        )
        .get(
          '/materials',
          authz.guard(MATERIALS.view),
          describeRoute({
            tags: ['Inventory'],
            operationId: 'inventoryListMaterials',
            summary: 'List materials',
            description: `Requires the ${MATERIALS_RESOURCE} view action.`,
            responses: {
              200: listResponse(materialSchema),
              ...apiErrorResponses,
            },
          }),
          (c) =>
            c.json({
              data: sampleMaterials,
              meta: { total: sampleMaterials.length },
            }),
        );
    },
  });

export default routes;
```

- パスは `/api/portals/inventory` からの相対パスとして `/materials` と記述し、`/inventory` や `/api` を重複させません。
- マルチポータルディスパッチャーがルーター転送前に認証（`401`）、インストール状態（`404`）、有効状態、ライセンス、総スイッチ（`403`）を検証し、現在のポータル定義を `c.var.portal` へ設定します。
- 各エンドポイント自身ではページ権限ではなく `authz.guard(...)` で業務アクションを検証します。DB コレクションから読み出す場合は `const policy = await c.var.authz.policy(MATERIALS.view)` と `repository.withPolicy(policy)` でレコード範囲を適用します。
- `operationId` はポータルキーのキャメルケースに大文字始まりの動詞を続けた形式（`inventoryListMaterials`）が起動時に強制検証されます。

## 4. 資材ページ、ルート、翻訳を追加する

このページの一覧には `DataTable` を使います。ポータルのチェックでも、レコード一覧には `DataTable` が求められます。ポータルがインポートできるのは自パッケージ内のコンポーネントだけなので、まず `DataTable` と依存コンポーネントを App からコピーします。

```bash
mkdir -p packages/app-portal-inventory/client/components/ui
cp -R client/components/data-table packages/app-portal-inventory/client/components/
cp client/components/{brand-loading-mark.tsx,brand-mark-geometry.ts,list-feedback.tsx,loading.tsx,pending-button.tsx} \
  packages/app-portal-inventory/client/components/
cp client/components/ui/{alert,button,drawer,dropdown-menu,empty,input-group,input,popover,select,table,textarea}.tsx \
  packages/app-portal-inventory/client/components/ui/
```

コピーしたコンポーネントは shadcn/ui のソースで、コンポーネントとスタイルのバリアントを同じファイルからエクスポートし、戻り値の型も明示していません。ポータルパッケージでこの 2 点を許可します。`packages/app-portal-inventory/oxlint.config.ts` を次の内容に置き換え、App と同じ例外ルールを適用します。

```ts
import {
  createClientLibraryConfig,
  createShadcnRegistryConfig,
} from '@nocobase/dev-config/oxlint';

export default createClientLibraryConfig({
  overrides: createShadcnRegistryConfig(),
});
```

続いて `packages/app-portal-inventory/tsconfig.json` の `compilerOptions` に `isolatedDeclarations` を追加します。ほかのオプションはそのまま残します。

```json
{
  "compilerOptions": {
    "isolatedDeclarations": false
  }
}
```

次に、ページとこれらのコンポーネントがインポートするクライアントパッケージを宣言します。`packages/app-portal-inventory/package.json` の `peerDependencies` に `@base-ui/react`、`@tanstack/react-query`、`@tanstack/react-table`、`class-variance-authority`、`cn`、`lucide-react`、`react`、`react-router` を追加し、バージョン範囲は App ルートの `package.json` からそのまま写します。その後、App ルートで `pnpm install` を実行してください。

`packages/app-portal-inventory/client/pages/materials.tsx` を新規作成し、`usePortalApi()` と `api.portalQueryKey('materials')` で TanStack Query から業務 API を呼び出します。

```tsx
import type { ReactElement } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@nocobase/i18n/client';
import {
  usePortal,
  usePortalApi,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { PortalPage } from '@nocobase/app-plugin-multi-portal/client/page';
import { DataTable } from '#components/data-table/data-table';

interface Material {
  readonly id: string;
  readonly sku: string;
  readonly name: string;
  readonly quantity: number;
}

export default function MaterialsPage(): ReactElement | null {
  const { t } = useTranslation('@nocobase/app-portal-inventory');
  const portal = usePortal()?.portal;
  const api = usePortalApi();

  const { data, isPending, isError } = useQuery({
    queryKey: api.portalQueryKey('materials'),
    queryFn: ({ signal }) =>
      api.request<{ data: Material[]; meta: { total: number } }>({
        path: 'materials',
        signal,
      }),
  });

  if (!portal) return null;

  const columns: ColumnDef<Material>[] = [
    { accessorKey: 'name', header: t('name') },
    { accessorKey: 'sku', header: t('sku') },
    {
      accessorKey: 'quantity',
      header: t('quantity'),
      cell: ({ row }) => (
        <span className='tabular-nums'>{row.original.quantity}</span>
      ),
    },
  ];

  return (
    <PortalPage portal={portal} title={t('materials')}>
      {isPending ? (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('loading')}
        </p>
      ) : isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t('loadFailed')}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={data.data}
          getRowId={(item) => item.id}
          pagination={false}
        />
      )}
    </PortalPage>
  );
}
```

`packages/app-portal-inventory/client/routes.ts` を更新し、`definePortalRoutes` と `pageAccess('materials')` で資材ページを登録します。

```ts
import type { AppClientRouteContribution } from '@nocobase/app-client/plugins';
import { ChartNoAxesCombined, Package } from 'lucide-react';
import {
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import manifest from '../package.json' with { type: 'json' };

const routes: AppClientRouteContribution = definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'overview', icon: ChartNoAxesCombined },
      breadcrumb: { title: 'overview' },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'materials', icon: Package },
      breadcrumb: { title: 'materials' },
      componentLoader: () => import('./pages/materials.js'),
    },
  ],
});

export default routes;
```

`packages/app-portal-inventory/client/locales/index.ts` を更新して ページタイトル、読み込み状態、列見出しの翻訳を追加します（`locales check` を満たすため 12 言語キーを維持し、本番公開前に残りの言語文言も整備してください）。

```ts
import type { LocaleLoaders } from '@nocobase/i18n';

const supportedLocales = [
  'en-US',
  'zh-CN',
  'zh-TW',
  'ja-JP',
  'de-DE',
  'es-ES',
  'fr-FR',
  'pt-BR',
  'vi-VN',
  'id-ID',
  'ko-KR',
  'ru-RU',
] as const;

const messages: Record<string, Record<string, string>> = {
  'en-US': {
    overview: 'Overview',
    addPages:
      'Add each page of this portal in client/routes.ts, starting from the matching page of the UI reference.',
    materials: 'Materials',
    loading: 'Loading materials…',
    loadFailed: 'Could not load materials. Please try again.',
    name: 'Name',
    sku: 'SKU',
    quantity: 'Quantity',
  },
  'zh-CN': {
    overview: '概览',
    addPages:
      '在 client/routes.ts 中为门户添加页面，每个页面从 UI 参考中对应类型的页面开始。',
    materials: '物料清单',
    loading: '正在加载物料…',
    loadFailed: '物料加载失败，请重试。',
    name: '名称',
    sku: 'SKU',
    quantity: '库存数量',
  },
  'ja-JP': {
    overview: '概要',
    addPages:
      'client/routes.ts でポータルのページを追加します。各ページは、UI リファレンスにある同種のページをもとに作成します。',
    materials: '資材一覧',
    loading: '資材を読み込み中…',
    loadFailed: '資材を読み込めませんでした。再試行してください。',
    name: '名称',
    sku: 'SKU',
    quantity: '在庫数',
  },
};

const locales: LocaleLoaders = Object.fromEntries(
  supportedLocales.map((locale) => [
    locale,
    async () => ({ default: messages[locale] ?? messages['en-US'] }),
  ]),
);

export default locales;
```

## 5. インストール、権限付与、検証を行う

DB 初期化タスクを適用して `portal_inventory_installation` シードを実行し、開発サーバーを起動または再起動します。

```bash
pnpm nocobase db apply
pnpm dev
```

ブラウザーで次の順に動作確認を行います。

1. **ポータルをインストールする**：管理者で **システム設定 › ポータル** を開き、未インストール状態の **Inventory**（または設定言語の表示名）のメニューから **インストール** を実行します。
2. **ロール権限を付与する**：**システム設定 › ロールと権限** で対象ロールを選び **ポータル** タブを開き、対象ポータルを選択します。
   - **ポータル総スイッチ**をオンにする
   - **ページへのアクセス**で **概要** と **資材一覧**（または **すべてのページ**）を許可する
   - **業務操作**で **Materials › View**（`/summary` も確認する場合は **Overview › View**）を許可する
3. **動作を確認する**：**マイポータル** から入るか `/portals/inventory` を開き、サイドバーの **資材一覧** に切り替えて `GET /api/portals/inventory/materials` の一覧が表示されることを確認します。

最後に App ルートでパッケージ品質ゲート、静的認可チェック、OpenAPI 全体チェック（`--all` でプラグインおよびポータルルートも含めて検証）を実行します。

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase authorization check
pnpm nocobase openapi check --all
```

3 つのチェックがすべて成功すれば、Lint、UI コンポーネント規約、フォーマット、型宣言、ビルド、ページとリソースの認可整合性、OpenAPI 定義がすべて基準を満たしています。

## 次のステップ

- ディレクトリ全体、`package.json` メタデータ規約、依存分類を確認する：[ポータル構成](portal-structure.md)
- ポータルレイアウト、ナビゲーション、クライアントの `usePortalApi()` 呼び出しを学ぶ：[クライアント拡張](../extensions/client.md)
- 業務 API 規約、エラー領域、サーバーサービス登録を詳しく見る：[サーバー拡張](../extensions/server.md)
- 総スイッチ、レコード範囲ポリシー、API キー境界を整理する：[権限と境界](../permissions-and-isolation.md)
