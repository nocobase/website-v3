---
title: Membuat portal pertama Anda
metaDescription: "Bangun portal Inventory dari awal hingga selesai di dalam aplikasi NocoBase 3 Enterprise yang sudah ada: scaffold dengan @nocobase/create-portal, deklarasikan sumber daya bisnis pada surface portal, tambahkan rute API yang dilindungi dan halaman TanStack Query, pasang, beri otorisasi, lalu jalankan pemeriksaan."
---

Panduan langkah demi langkah ini membangun portal `inventory` dari awal di dalam aplikasi NocoBase 3 Enterprise yang sudah ada. Anda akan men-scaffold portal, mendeklarasikan sumber daya bisnis pada surface otorisasinya, menambahkan rute API yang dilindungi, menghubungkan halaman Materials dengan TanStack Query dan terjemahan, lalu memverifikasi pemasangan, izin, dan pemeriksaan statis.

Agar tetap fokus pada kontrak portal, API mengembalikan data contoh material statis terlebih dahulu. Ketika Anda siap menyimpan rekaman di koleksi basis data, lanjutkan dengan [Ekstensi basis data](../extensions/database.md).

## 1. Periksa prasyarat dan scaffold portal

Pastikan proyek target Anda adalah aplikasi NocoBase 3 Enterprise yang sudah terpasang dengan `@nocobase/app-plugin-multi-portal` tercantum pada `dependencies` di `package.json` root serta terdaftar di `client/plugins.ts` dan `server/plugins.ts`. Jika Anda belum memiliki aplikasi Enterprise yang siap, mulailah dari [Membuat dan menjalankan aplikasi](../../../manual/start/create-and-start.md) dan [panduan Multi-portal](../../../manual/platform/multi-portal.md).

**Jalankan semua perintah di bawah ini dari direktori root aplikasi; semua jalur berkas bersifat relatif terhadap root aplikasi.** Pratinjau manifes, berkas yang dihasilkan, dan perubahan root dengan `--dry-run --json` terlebih dahulu, lalu jalankan tanpa `--dry-run` untuk membuat portal:

```bash
# Pratinjau rencana tanpa menulis ke disk
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存管理' \
  --description 'en-US=Manage materials and stock.' \
  --description 'zh-CN=管理物料与库存。' \
  --icon Warehouse --tone 1 \
  --dry-run --json

# Buat berkas, pasang dependensi, dan daftarkan entri Client/Server
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存管理' \
  --description 'en-US=Manage materials and stock.' \
  --description 'zh-CN=管理物料与库存。' \
  --icon Warehouse --tone 1
```

Secara bawaan, `@nocobase/create-portal` otomatis menjalankan lima langkah berikut:

- Men-scaffold `packages/app-portal-inventory/` (`@nocobase/app-portal-inventory`) dari templat `minimal`, termasuk halaman awal Overview (`client/pages/overview.tsx`), contoh rute yang langsung berfungsi (`GET /api/portals/inventory/summary`), dan seed instalasi satu kali `database/main/seeds/portal_inventory_installation.ts` (yang memanggil `seedPortalInstallation(context, manifest, false)` sehingga portal dimulai dalam keadaan belum terpasang).
- Menambahkan `packages/*` ke `pnpm-workspace.yaml` dan `"@nocobase/app-portal-inventory": "workspace:*"` ke `package.json` root aplikasi.
- Menjalankan `pnpm install` di root aplikasi.
- Menjalankan `pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install --json`, menambahkan `./client` ke `client/plugins.ts` dan `./server` ke `server/plugins.ts` (setelah `@nocobase/app-plugin-multi-portal`).
- Memformat paket yang dihasilkan dengan `pnpm --filter @nocobase/app-portal-inventory format`.

Sertakan `--no-install` jika Anda hanya ingin membuat berkas sumber dan menjalankan sendiri perintah `pnpm install`, `plugin register`, serta `check` yang ditampilkan. Lihat [Referensi CLI](../../reference/cli.md) untuk daftar lengkap opsi generator.

## 2. Deklarasikan sumber daya bisnis pada surface portal

Sunting `packages/app-portal-inventory/server/access.ts` dengan mempertahankan konstanta `PORTAL_ID` dan `OVERVIEW` hasil scaffold sambil menambahkan `MATERIALS_RESOURCE` dan `MATERIALS`:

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

Selanjutnya, perbarui `packages/app-portal-inventory/server/providers/portal-provider.ts` untuk mendefinisikan `MATERIALS_RESOURCE` pada `portalSurface(PORTAL_ID)` di dalam `boot()`:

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
      description: 'Ringkasan portal.',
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

- Memanggil `register({ ...portalFromPackage(manifest), defaultInstalled: false })` pada `portalCenterServiceToken` di dalam `register()` otomatis mendaftarkan surface otorisasi portal `portalSurface(PORTAL_ID)` (`portal:@nocobase/app-portal-inventory`).
- Setiap aksi yang didefinisikan pada surface tersebut secara otomatis memverifikasi bahwa portal berhak diakses (`entitled`), terpasang, aktif, dan pemanggil memegang sakelar utama portal `portalAccess(PORTAL_ID)`, baik untuk pengguna interaktif, API key, maupun agen.
- `usedOn` menautkan sumber daya ke ID halaman terkualifikasi `` `portal:${PORTAL_ID}/materials` `` sehingga tab **Portals** di editor peran menandai izin tampilan yang terlewat ketika sebuah peran membuka halaman tanpa operasi yang sesuai.

## 3. Tambahkan rute API bisnis yang dilindungi

Perbarui `packages/app-portal-inventory/server/routes.ts` untuk menambahkan `GET /materials` di dalam `definePortalApiRoutes` (melayani `/api/portals/inventory/materials`):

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
  portal: z.string().meta({ description: 'ID portal.' }),
});

const materialSchema = z.object({
  id: z.string().meta({ description: 'ID material.' }),
  sku: z.string().meta({ description: 'SKU material.' }),
  name: z.string().meta({ description: 'Nama material.' }),
  quantity: z.number().int().meta({ description: 'Jumlah stok.' }),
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
            summary: 'Ambil ringkasan portal',
            description: `Memerlukan aksi view pada ${OVERVIEW_RESOURCE}.`,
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
            summary: 'Tampilkan daftar material',
            description: `Memerlukan aksi view pada ${MATERIALS_RESOURCE}.`,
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

- Tulis jalur relatif terhadap `/api/portals/inventory` (`/materials`, jangan pernah `/inventory/materials` atau `/api/...`).
- Sebelum meneruskan permintaan, dispatcher Multi-portal menegakkan autentikasi (`401`), pemasangan portal (`404`), status aktif, entitlement aplikasi induk, dan sakelar utama portal (`403`), serta menempatkan deskriptor portal saat ini di `c.var.portal`.
- Setiap endpoint bisnis tetap harus menjaga aksi bisnisnya sendiri dengan `authz.guard(...)`, bukan memeriksa izin halaman. Saat membaca dari koleksi basis data, terapkan akses rekaman melalui `const policy = await c.var.authz.policy(MATERIALS.view)` dan `repository.withPolicy(policy)`.
- Validasi startup memeriksa bahwa setiap `operationId` diawali dengan kunci portal dalam format camelCase diikuti kata kerja berhuruf kapital (`inventoryListMaterials`).

## 4. Tambahkan halaman Materials, rute, dan terjemahan

Daftar di halaman ini menggunakan `DataTable`, komponen yang diwajibkan pemeriksaan portal untuk daftar data. Portal hanya mengimpor komponen dari paketnya sendiri, jadi salin `DataTable` beserta komponen yang dibutuhkannya dari aplikasi:

```bash
mkdir -p packages/app-portal-inventory/client/components/ui
cp -R client/components/data-table packages/app-portal-inventory/client/components/
cp client/components/{brand-loading-mark.tsx,brand-mark-geometry.ts,list-feedback.tsx,loading.tsx,pending-button.tsx} \
  packages/app-portal-inventory/client/components/
cp client/components/ui/{alert,button,drawer,dropdown-menu,empty,input-group,input,popover,select,table,textarea}.tsx \
  packages/app-portal-inventory/client/components/ui/
```

Komponen yang disalin adalah berkas sumber shadcn/ui yang mengekspor varian bersama komponen dan tidak menuliskan tipe kembalian secara eksplisit. Izinkan keduanya di paket portal. Ganti isi `packages/app-portal-inventory/oxlint.config.ts` dengan kode berikut, yang menerapkan pengecualian yang sama seperti di aplikasi:

```ts
import {
  createClientLibraryConfig,
  createShadcnRegistryConfig,
} from '@nocobase/dev-config/oxlint';

export default createClientLibraryConfig({
  overrides: createShadcnRegistryConfig(),
});
```

Lalu tambahkan `isolatedDeclarations` ke `compilerOptions` di `packages/app-portal-inventory/tsconfig.json` dan pertahankan opsi lainnya:

```json
{
  "compilerOptions": {
    "isolatedDeclarations": false
  }
}
```

Selanjutnya, deklarasikan paket klien yang diimpor oleh halaman dan komponen tersebut. Di `packages/app-portal-inventory/package.json`, tambahkan `@base-ui/react`, `@tanstack/react-query`, `@tanstack/react-table`, `class-variance-authority`, `cn`, `lucide-react`, `react`, dan `react-router` ke `peerDependencies`, dengan menyalin setiap rentang versi dari `package.json` di root aplikasi. Kemudian jalankan `pnpm install` dari root aplikasi.

Buat `packages/app-portal-inventory/client/pages/materials.tsx`, menggunakan `usePortalApi()` dan `api.portalQueryKey('materials')` bersama TanStack Query:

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

Hubungkan rute baru di `packages/app-portal-inventory/client/routes.ts` menggunakan `definePortalRoutes` dan `pageAccess('materials')`:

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

Perbarui `packages/app-portal-inventory/client/locales/index.ts` untuk menambahkan terjemahan judul halaman, status pemuatan, dan judul kolom sambil tetap mendaftarkan semua 12 kunci locale yang didukung untuk `locales check` (lengkapi locale sisanya sebelum rilis produksi):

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

## 5. Pasang, beri otorisasi, dan verifikasi

Terapkan tugas basis data yang tertunda (agar `portal_inventory_installation` mencatat status awal portal yang belum terpasang), lalu jalankan atau mulai ulang server pengembangan:

```bash
pnpm nocobase db apply
pnpm dev
```

Kemudian verifikasi portal melalui browser:

1. **Pasang portal**: Masuk sebagai administrator, buka **System settings › Portals**, temukan **Inventory** (portal baru dimulai dalam keadaan belum terpasang), lalu klik **Install** pada menu aksinya.
2. **Berikan izin peran**: Buka **System settings › Roles & permissions**, pilih sebuah peran, buka tab **Portals**, lalu pilih **Inventory**:
   - Aktifkan **sakelar utama portal**;
   - Di bawah **Page access**, berikan izin **Overview** dan **Materials** (atau aktifkan **All pages**);
   - Di bawah **Business operations**, berikan izin **Materials › View** (dan **Overview › View** jika memanggil `/summary`).
3. **Buka portal**: Masuk ke **Inventory** dari **My portals** atau buka `/portals/inventory`, beralih ke **Materials** di bilah samping portal, dan pastikan daftar berhasil ditampilkan dari `GET /api/portals/inventory/materials`.

Terakhir, jalankan pemeriksaan paket portal, pemeriksaan otorisasi statis, dan pemeriksaan OpenAPI penuh dari root aplikasi (`--all` menyertakan rute plugin dan portal dalam pemeriksaan OpenAPI):

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase authorization check
pnpm nocobase openapi check --all
```

Lolosnya ketiga pemeriksaan ini memastikan bahwa linting, aturan komponen UI, pemformatan, deklarasi TypeScript, hasil build, pengikatan otorisasi halaman/sumber daya, dan deklarasi OpenAPI seluruhnya valid.

## Langkah selanjutnya

- Tinjau struktur direktori lengkap, aturan metadata `package.json`, dan batas dependensi: [Struktur portal](portal-structure.md)
- Kustomisasi tata letak portal, navigasi, dan pemanggilan `usePortalApi()` di sisi client: [Ekstensi client](../extensions/client.md)
- Pelajari konvensi API portal, domain kesalahan, dan layanan server: [Ekstensi server](../extensions/server.md)
- Kuasai sakelar utama portal, kebijakan rekaman, dan batas API key: [Izin dan batasan](../permissions-and-isolation.md)
