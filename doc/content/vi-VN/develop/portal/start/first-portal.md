---
title: Viết portal đầu tiên
metaDescription: "Xây dựng hoàn chỉnh portal Inventory trong một ứng dụng NocoBase 3 Enterprise hiện có: khởi tạo khung với @nocobase/create-portal, khai báo tài nguyên nghiệp vụ trên bề mặt portal, thêm route API có kiểm tra quyền và trang TanStack Query, cài đặt, phân quyền và chạy kiểm tra."
---

Bài hướng dẫn này xây dựng một portal `inventory` từ đầu ngay bên trong một ứng dụng NocoBase 3 Enterprise hiện có. Bạn sẽ khởi tạo khung mã nguồn portal, khai báo tài nguyên nghiệp vụ trên bề mặt phân quyền của portal, thêm một route API được bảo vệ, tạo trang Materials dùng TanStack Query và bản dịch đa ngôn ngữ, sau đó xác minh quy trình cài đặt, phân quyền và các bước kiểm tra tĩnh.

Để tập trung vào các hợp đồng của portal, API ban đầu sẽ trả về danh sách vật tư mẫu tĩnh. Khi bạn sẵn sàng lưu trữ bản ghi vào một collection trong cơ sở dữ liệu, hãy tiếp tục với [Mở rộng cơ sở dữ liệu](../extensions/database.md).

## 1. Kiểm tra điều kiện tiên quyết và khởi tạo khung portal

Đảm bảo dự án mục tiêu là một ứng dụng NocoBase 3 Enterprise đã cài đặt, trong đó `@nocobase/app-plugin-multi-portal` đã được khai báo tại `dependencies` của `package.json` gốc và đăng ký ở cả `client/plugins.ts` lẫn `server/plugins.ts`. Nếu bạn chưa có sẵn ứng dụng Enterprise, hãy bắt đầu từ [Tạo và khởi chạy ứng dụng](../../../manual/start/create-and-start.md) và [hướng dẫn Multi-portal](../../../manual/platform/multi-portal.md).

**Hãy chạy toàn bộ các lệnh bên dưới từ thư mục gốc của ứng dụng; mọi đường dẫn tệp đều tính tương đối từ thư mục gốc ứng dụng.** Xem trước manifest, các tệp sẽ tạo và những thay đổi ở thư mục gốc bằng `--dry-run --json` trước, sau đó bỏ `--dry-run` để tạo portal:

```bash
# Xem trước kế hoạch khởi tạo mà không ghi ra đĩa
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存管理' \
  --description 'en-US=Manage materials and stock.' \
  --description 'zh-CN=管理物料与库存。' \
  --icon Warehouse --tone 1 \
  --dry-run --json

# Tạo tệp, cài đặt phụ thuộc và đăng ký điểm vào Client/Server
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存管理' \
  --description 'en-US=Manage materials and stock.' \
  --description 'zh-CN=管理物料与库存。' \
  --icon Warehouse --tone 1
```

Mặc định, `@nocobase/create-portal` tự động thực hiện năm bước:

- Khởi tạo khung `packages/app-portal-inventory/` (`@nocobase/app-portal-inventory`) từ mẫu `minimal`, bao gồm trang khởi đầu Overview (`client/pages/overview.tsx`), một route ví dụ chạy sẵn (`GET /api/portals/inventory/summary`) và tệp seed cài đặt chạy một lần `database/main/seeds/portal_inventory_installation.ts` (gọi `seedPortalInstallation(context, manifest, false)` để portal bắt đầu ở trạng thái chưa cài đặt).
- Thêm `packages/*` vào `pnpm-workspace.yaml` và `"@nocobase/app-portal-inventory": "workspace:*"` vào `package.json` gốc của ứng dụng.
- Chạy `pnpm install` tại thư mục gốc ứng dụng.
- Chạy `pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install --json`, tự động nối `./client` vào `client/plugins.ts` và `./server` vào `server/plugins.ts` (đặt sau `@nocobase/app-plugin-multi-portal`).
- Định dạng gói vừa tạo bằng `pnpm --filter @nocobase/app-portal-inventory format`.

Truyền thêm `--no-install` nếu bạn chỉ muốn sinh mã nguồn và tự chạy các lệnh `pnpm install`, `plugin register` và `check` được in ra. Xem [Tham chiếu CLI](../../reference/cli.md) để biết toàn bộ cờ của trình khởi tạo.

## 2. Khai báo tài nguyên nghiệp vụ trên bề mặt portal

Chỉnh sửa `packages/app-portal-inventory/server/access.ts` để giữ nguyên hai hằng số `PORTAL_ID` và `OVERVIEW` đã được tạo sẵn, đồng thời bổ sung `MATERIALS_RESOURCE` và `MATERIALS`:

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

Tiếp theo, cập nhật `packages/app-portal-inventory/server/providers/portal-provider.ts` để định nghĩa `MATERIALS_RESOURCE` trên `portalSurface(PORTAL_ID)` trong `boot()`:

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

- Gọi `register({ ...portalFromPackage(manifest), defaultInstalled: false })` trên `portalCenterServiceToken` bên trong `register()` sẽ tự động đăng ký bề mặt phân quyền của portal là `portalSurface(PORTAL_ID)` (`portal:@nocobase/app-portal-inventory`).
- Mọi thao tác được định nghĩa trên bề mặt này đều tự động xác minh rằng portal có quyền sử dụng (entitled), đã được cài đặt, đang được bật và bên gọi sở hữu công tắc tổng `portalAccess(PORTAL_ID)` — áp dụng đồng nhất cho cả người dùng tương tác, API key và agent.
- `usedOn` liên kết tài nguyên với mã định danh trang đầy đủ `` `portal:${PORTAL_ID}/materials` `` để thẻ **Portals** trong trình chỉnh sửa vai trò cảnh báo khi vai trò được mở trang nhưng thiếu quyền xem tương ứng.

## 3. Thêm route API nghiệp vụ được bảo vệ

Cập nhật `packages/app-portal-inventory/server/routes.ts` để thêm `GET /materials` vào bên trong `definePortalApiRoutes` (phục vụ tại `/api/portals/inventory/materials`):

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

- Viết đường dẫn tương đối theo `/api/portals/inventory` (`/materials`, tuyệt đối không viết `/inventory/materials` hay `/api/...`).
- Trước khi chuyển tiếp yêu cầu, bộ điều phối Multi-portal kiểm tra xác thực (`401`), trạng thái cài đặt portal (`404`), trạng thái bật, quyền sử dụng từ ứng dụng chủ và công tắc tổng của portal (`403`), đồng thời gán mô tả portal hiện tại vào `c.var.portal`.
- Mỗi endpoint nghiệp vụ vẫn phải tự bảo vệ thao tác nghiệp vụ của mình bằng `authz.guard(...)` thay vì kiểm tra quyền trang. Khi đọc dữ liệu từ một collection trong cơ sở dữ liệu, hãy áp dụng chính sách bản ghi qua `const policy = await c.var.authz.policy(MATERIALS.view)` và `repository.withPolicy(policy)`.
- Khi khởi động, hệ thống xác thực rằng mọi `operationId` đều bắt đầu bằng khóa portal dạng camelCase theo sau bởi một động từ viết hoa chữ cái đầu (`inventoryListMaterials`).

## 4. Thêm trang Materials, route và bản dịch

Danh sách trên trang này dùng `DataTable`, thành phần mà bước kiểm tra cổng yêu cầu cho danh sách bản ghi. Cổng chỉ import thành phần từ chính gói của mình, vì vậy hãy sao chép `DataTable` và các thành phần liên quan từ ứng dụng:

```bash
mkdir -p packages/app-portal-inventory/client/components/ui
cp -R client/components/data-table packages/app-portal-inventory/client/components/
cp client/components/{brand-loading-mark.tsx,brand-mark-geometry.ts,list-feedback.tsx,loading.tsx,pending-button.tsx} \
  packages/app-portal-inventory/client/components/
cp client/components/ui/{alert,button,drawer,dropdown-menu,empty,input-group,input,popover,select,table,textarea}.tsx \
  packages/app-portal-inventory/client/components/ui/
```

Các thành phần vừa sao chép là mã nguồn shadcn/ui: chúng export biến thể cùng tệp với thành phần và không ghi rõ kiểu trả về. Hãy cho phép cả hai điều này trong gói cổng. Thay nội dung `packages/app-portal-inventory/oxlint.config.ts` bằng đoạn sau để áp dụng cùng các ngoại lệ mà ứng dụng đang dùng:

```ts
import {
  createClientLibraryConfig,
  createShadcnRegistryConfig,
} from '@nocobase/dev-config/oxlint';

export default createClientLibraryConfig({
  overrides: createShadcnRegistryConfig(),
});
```

Sau đó thêm `isolatedDeclarations` vào `compilerOptions` trong `packages/app-portal-inventory/tsconfig.json` và giữ nguyên các tùy chọn khác:

```json
{
  "compilerOptions": {
    "isolatedDeclarations": false
  }
}
```

Tiếp theo, khai báo các gói client mà trang và những thành phần này import. Trong `packages/app-portal-inventory/package.json`, thêm `@base-ui/react`, `@tanstack/react-query`, `@tanstack/react-table`, `class-variance-authority`, `cn`, `lucide-react`, `react` và `react-router` vào `peerDependencies`, lấy đúng khoảng phiên bản từ `package.json` ở thư mục gốc ứng dụng. Rồi chạy `pnpm install` từ thư mục gốc ứng dụng.

Tạo `packages/app-portal-inventory/client/pages/materials.tsx`, sử dụng `usePortalApi()` và `api.portalQueryKey('materials')` cùng TanStack Query:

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

Gắn route mới trong `packages/app-portal-inventory/client/routes.ts` bằng `definePortalRoutes` và `pageAccess('materials')`:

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

Cập nhật `packages/app-portal-inventory/client/locales/index.ts` để bổ sung bản dịch cho tiêu đề trang, trạng thái tải và tiêu đề cột, đồng thời giữ đủ toàn bộ 12 khóa ngôn ngữ được hỗ trợ cho lệnh `locales check` (nhớ bổ sung các ngôn ngữ còn lại trước khi phát hành production):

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

## 5. Cài đặt, phân quyền và xác minh

Áp dụng các tác vụ cơ sở dữ liệu đang chờ (để `portal_inventory_installation` ghi nhận trạng thái ban đầu chưa cài đặt của portal mới) rồi khởi động hoặc khởi động lại máy chủ phát triển:

```bash
pnpm nocobase db apply
pnpm dev
```

Tiếp theo, xác minh portal trực tiếp trên trình duyệt:

1. **Cài đặt portal**: Đăng nhập bằng tài khoản quản trị viên, mở **System settings › Portals**, tìm **Inventory** (portal mới luôn bắt đầu ở trạng thái chưa cài đặt) và nhấn **Install** trong menu thao tác.
2. **Cấp quyền cho vai trò**: Mở **System settings › Roles & permissions**, chọn một vai trò, chuyển sang thẻ **Portals** rồi chọn **Inventory**:
   - Bật **công tắc tổng của portal**;
   - Tại **Page access**, cấp quyền **Overview** và **Materials** (hoặc bật **All pages**);
   - Tại **Business operations**, cấp quyền **Materials › View** (và **Overview › View** nếu có gọi `/summary`).
3. **Mở portal**: Truy cập **Inventory** từ **My portals** hoặc mở `/portals/inventory`, chuyển sang **Materials** trên thanh bên của portal và xác nhận danh sách hiển thị dữ liệu từ `GET /api/portals/inventory/materials`.

Cuối cùng, chạy kiểm tra gói portal, kiểm tra phân quyền tĩnh và kiểm tra toàn bộ OpenAPI từ thư mục gốc ứng dụng (`--all` đưa cả các route của plugin và portal vào phạm vi kiểm tra OpenAPI):

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase authorization check
pnpm nocobase openapi check --all
```

Cả ba lệnh đều đạt yêu cầu chứng tỏ kiểm tra lint, quy tắc thành phần giao diện, định dạng mã nguồn, khai báo kiểu TypeScript, đầu ra build, liên kết phân quyền trang/tài nguyên và khai báo OpenAPI đều hợp lệ.

## Bước tiếp theo

- Xem đầy đủ cấu trúc thư mục, quy tắc siêu dữ liệu trong `package.json` và ranh giới phụ thuộc: [Cấu trúc portal](portal-structure.md)
- Tùy chỉnh bố cục portal, thanh điều hướng và các lời gọi `usePortalApi()` ở client: [Mở rộng Client](../extensions/client.md)
- Tìm hiểu quy ước API của portal, miền lỗi và các service phía server: [Mở rộng Server](../extensions/server.md)
- Nắm vững công tắc tổng của portal, chính sách bản ghi và ranh giới API key: [Phân quyền và ranh giới](../permissions-and-isolation.md)
