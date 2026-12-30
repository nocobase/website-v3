---
title: Ekstensi client
metaDescription: "Bangun paket client portal NocoBase 3 dengan defineClientPlugin, deklarasikan rute dan navigasi portal menggunakan definePortalRoutes, kustomisasi bingkai dengan PortalLayout, panggil API portal via usePortalApi() dengan cache terisolasi dan pemulihan akses terpadu, serta ikuti konvensi halaman portal."
---

Portal dipasang pada jalur root-nya sendiri `/portals/<key>` dengan `layout: 'none'`, sehingga bilah samping dan header aplikasi induk tidak pernah muncul di dalam portal. Di sisi client, `client/plugin.ts` mengekspor factory plugin client, `client/routes.ts` mendeklarasikan katalog lengkap halaman dan izin portal melalui `definePortalRoutes`, `client/layout.tsx` menyusun `PortalLayout`, dan halaman memanggil API bisnis portal menggunakan `usePortalApi()`. Lihat [Struktur portal](../start/portal-structure.md) untuk tata letak paket, [Ekstensi client](../../plugins/extensions/client.md) untuk slot plugin client umum, serta [Ekstensi server](server.md) dan [Izin dan batasan](../permissions-and-isolation.md) untuk API server dan otorisasi.

## Entri client portal

Definisikan factory plugin client milik portal di `client/plugin.ts` dengan `defineClientPlugin`, lalu ekspor ulang sebagai default export dari `client/index.ts`:

```ts
// client/plugin.ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import locales from './locales/index.js';
import routes from './routes.js';

const plugin: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-portal-inventory',
  locales,
  routes,
});

export default plugin;
```

- `packageName` harus cocok dengan `name` di `package.json` serta menentukan namespace terjemahan dan awalan rute global milik portal.
- Selain `locales` dan `routes`, portal dapat menggunakan kembali slot plugin client umum seperti `serviceProviders`, `reactProviders`, helper konfigurasi client, dan sumber daya terjemahan (lihat [Ekstensi client](../../plugins/extensions/client.md), [Ekstensi konfigurasi](configuration.md), dan [Ekstensi internasionalisasi](i18n.md)). Halaman portal selalu berada di dalam `definePortalRoutes`, bukan pada bilah samping utama aplikasi induk.
- Di `client/plugins.ts` milik aplikasi induk, selalu daftarkan paket portal **setelah** `@nocobase/app-plugin-multi-portal/client` agar konteks Multi-portal dan provider sinkronisasi lintas tab diinisialisasi terlebih dahulu.

## Mendeklarasikan rute dan navigasi portal dengan `definePortalRoutes`

### Tanda tangan rute dan contoh lengkap

Impor `definePortalRoutes` dari `@nocobase/app-plugin-multi-portal/client/routes` (yang juga mengekspor ulang `pageAccess`, `actionAccess`, `portalAccess`, `portalAllPagesAccess`, dan `portalSurface`), lalu panggil `definePortalRoutes({ manifest, layout?, routes })`:

- `manifest`: `package.json` milik paket portal yang menyediakan ID portal, jalur masuk (`/portals/<key>`), namespace terjemahan, dan metadata tampilan.
- `layout` (opsional): Loader lazy `() => import('./layout.js')` yang mengembalikan komponen tata letak portal; abaikan untuk menggunakan `PortalLayout` bilah samping bawaan.
- `routes`: Definisi rute halaman portal.

`definePortalRoutes` secara otomatis memasang rute root terautentikasi di `/portals/<key>` (`name: 'portal'`, `auth: 'required'`, `layout: 'none'`, root `authz: 'skip'`) yang dibungkus oleh `PortalGate`. `PortalGate` memverifikasi autentikasi, status pemasangan dan pengaktifan, sakelar utama portal, serta memastikan anggota dapat membuka minimal satu halaman sebelum merender tata letak portal dan rute anak yang cocok.

```ts
// client/routes.ts
import {
  actionAccess,
  definePortalRoutes,
  pageAccess,
} from '@nocobase/app-plugin-multi-portal/client/routes';
import {
  AlertTriangle,
  Boxes,
  LayoutDashboard,
  LifeBuoy,
  Warehouse,
} from 'lucide-react';
import manifest from '../package.json' with { type: 'json' };

export default definePortalRoutes({
  manifest,
  layout: () => import('./layout.js'),
  routes: [
    {
      // Halaman beranda portal di /portals/inventory
      name: 'overview',
      path: '',
      authz: pageAccess('overview'),
      navigation: { title: 'nav.overview', icon: LayoutDashboard, order: 10 },
      breadcrumb: { title: 'nav.overview' },
      componentLoader: () => import('./pages/overview.js'),
    },
    {
      name: 'materials',
      path: 'materials',
      authz: pageAccess('materials'),
      navigation: { title: 'nav.materials', icon: Boxes, order: 20 },
      breadcrumb: { title: 'nav.materials' },
      componentLoader: () => import('./pages/materials/list.js'),
      children: [
        {
          // Mengabaikan authz akan mewarisi pageAccess('materials') dari rute induk
          name: 'materialDetail',
          path: ':id',
          breadcrumb: { title: 'materials.detailTitle' },
          componentLoader: () => import('./pages/materials/detail.js'),
        },
        {
          // Sub-halaman berbasis aksi memakai ulang aksi bisnis tanpa menambah kotak centang halaman
          name: 'materialEdit',
          path: ':id/edit',
          authz: actionAccess('inventory.materials', 'update'),
          breadcrumb: { title: 'materials.editTitle' },
          componentLoader: () => import('./pages/materials/edit.js'),
        },
      ],
    },
    {
      // Parameter opsional meluas ke /portals/inventory/stock/:warehouse dan /portals/inventory/stock;
      // navigasi menautkan ke URL statisnya
      name: 'stock',
      path: 'stock/:warehouse?',
      authz: pageAccess('stock'),
      navigation: { title: 'nav.stock', icon: Warehouse, order: 30 },
      breadcrumb: { title: 'nav.stock' },
      componentLoader: () => import('./pages/stock/index.js'),
    },
    {
      // Berbagi pageAccess('stock') sehingga kedua halaman terpetakan ke satu kotak centang di editor peran
      name: 'stockAlerts',
      path: 'stock-alerts',
      authz: pageAccess('stock'),
      navigation: { title: 'nav.stockAlerts', icon: AlertTriangle, order: 35 },
      breadcrumb: { title: 'nav.stockAlerts' },
      componentLoader: () => import('./pages/stock/alerts.js'),
    },
    {
      // Terbuka bagi siapa pun yang boleh masuk portal ini (tetap dijaga oleh sakelar utama portal)
      name: 'help',
      path: 'help',
      authz: 'skip',
      navigation: { title: 'nav.help', icon: LifeBuoy, order: 90 },
      breadcrumb: { title: 'nav.help' },
      componentLoader: () => import('./pages/help.js'),
    },
  ],
});
```

Untuk aturan kompilasi izin halaman, perilaku editor peran, dan penegakan operasi backend, lihat [Izin dan batasan](../permissions-and-isolation.md).

### Aturan validasi rute saat startup

`definePortalRoutes` memvalidasi setiap definisi rute pada saat pendaftaran dan langsung menggagalkan startup jika ada batasan yang dilanggar:

| Aturan | Penegakan |
| --- | --- |
| **Nama rute unik** | Setiap `name` harus unik di dalam portal dan cocok dengan `/^[a-z0-9][a-z0-9._-]*$/i`. `'portal'` (`PORTAL_ROOT_ROUTE`) dicadangkan untuk rute root portal. |
| **Satu halaman beranda daun** | Maksimal satu halaman beranda tingkat atas `path: ''` yang diizinkan, dan tidak boleh mendeklarasikan `children` (berikan jalur relatif sendiri untuk sub-halaman). |
| **Hanya jalur relatif** | Jalur bersifat relatif terhadap `/portals/<key>` (atau rute induknya). Awalan `/`, traversal jalur (`.`, `..`, `%2e`), garis miring terbalik `\`, query string `?` (kecuali segmen parameter opsional `:param?`), tanda pagar `#`, dan wildcard `*` ditolak. |
| **Bidang terkelola dan warisan yang dilarang** | `auth`, `layout`, `parent`, dan `components` tidak diperbolehkan karena dikelola oleh `definePortalRoutes`. Bidang lama yang sudah dihapus `access` dan `group` juga ditolak—gunakan `authz: pageAccess('<key>')` sebagai gantinya. |
| **URL statis untuk navigasi** | Setiap rute yang mendeklarasikan `navigation` wajib memiliki minimal satu varian URL statis tanpa parameter. Rute dengan segmen opsional (seperti `stock/:warehouse?`) otomatis diperluas menjadi varian konkret, dan navigasi mengarah ke bentuk statisnya. |

### Pembuatan navigasi dan resolusi halaman tujuan masuk

Halaman portal tidak pernah muncul di menu navigasi utama aplikasi induk; semuanya hanya dirender di dalam bingkai portal sendiri:

- **Navigasi portal otomatis**: Rute yang mendeklarasikan `navigation: { title, icon, order? }` otomatis mengisi bilah samping atau navigasi atas portal, diurutkan menurut `order` antar-sibling dengan judul yang diterjemahkan di namespace portal. Rute dengan segmen opsional menghasilkan satu tautan yang mengarah ke URL statisnya.
- **Tautan tersaring izin**: Sebelum merender tautan, `PortalLayout` mengevaluasi rantai pemeriksaan leluhur secara lengkap untuk setiap item dan menyembunyikan halaman mana pun yang tidak boleh dibuka oleh anggota yang masuk—termasuk item kustom yang diberikan melalui `sidebar` atau `topNav`.
- **Resolusi halaman tujuan masuk**: Ketika anggota membuka portal dari **My portals** (`/portals`) atau `<PortalSwitcher />`, `useMyPortals()` menentukan URL tujuan secara berurutan:
  1. Membuka halaman beranda portal (`/portals/<key>`) jika diizinkan.
  2. Jika tidak, membuka halaman statis pertama yang diizinkan (halaman tanpa parameter jalur wajib).
  3. Jika seluruh halaman yang diizinkan memerlukan parameter jalur (seperti `:id`), membuka `/portals/<key>` dan merender tampilan arahan bawaan (`landing: true`) yang mengarahkan anggota untuk membuka halaman melalui tautan rekaman.

> [!NOTE]
> Rute yang hanya dijaga oleh `authz: 'skip'` tidak dengan sendirinya membuat portal tampil di **My portals**. Selain memegang sakelar utama portal, anggota wajib diizinkan membuka minimal satu halaman non-`skip`.

## Membentuk tata letak dengan `PortalLayout`

### Props `PortalLayout`

Impor `PortalLayout` beserta komponen pendampingnya dari `@nocobase/app-plugin-multi-portal/client/layout` di dalam `client/layout.tsx`:

| Prop | Tipe | Fungsi |
| --- | --- | --- |
| `logo` | `ReactNode` | Merek portal yang ditampilkan di bagian atas bilah samping atau awal header. Bilah samping yang diciutkan menyisakan `32px` di awal, jadi tempatkan ikon/marka merek di posisi pertama. |
| `navigation` | `'sidebar' \| 'top'` | Penempatan tautan yang dihasilkan dari definisi `navigation` rute (`'sidebar'` secara bawaan; `'top'` merender tautan di header). Diabaikan jika `sidebar` atau `topNav` diberikan. |
| `sidebar` | `readonly PortalNavItem[]` | Tautan bilah samping kustom yang menggantikan tautan otomatis; setiap item berbentuk `{ path, title, icon?, end? }` dengan `title` yang sudah diterjemahkan dan opsi pencocokan persis `end`. Tetap disaring berdasarkan akses rute. |
| `topNav` | `readonly PortalNavItem[]` | Tautan kustom yang dirender di header (tanpa bilah samping); berpindah ke drawer seluler pada layar ponsel. |
| `switcher` | `ReactNode` | Biasanya `<PortalSwitcher />`, ditempatkan di bawah logo pada bilah samping atau di header bila tidak ada bilah samping. Abaikan untuk pengalaman portal tunggal. |
| `headerActions` | `boolean \| { include?: readonly string[]; exclude?: readonly string[] }` | Aksi header aplikasi induk: `true` (bawaan) menampilkan semua, `include` atau `exclude` menyaring berdasarkan ID aksi, dan `false` menyembunyikan semuanya. Mematuhi `headerActionOverrides` aplikasi serta aturan akses halaman. |
| `userMenu` | `ReactNode \| false` | Menu akun di ujung header; bawaannya `<PortalUserMenu />`, menerima node kustom, atau `false` untuk menyembunyikan. |
| `children` | `ReactNode` | Menggantikan area konten utama; bawaannya `<PortalOutlet />`. Bungkus `<PortalOutlet />` untuk mengatur gaya container bagi setiap halaman di portal. |

### Perilaku responsif dan runtime bawaan

`PortalLayout` dan `PortalGate` menyediakan perilaku responsif dan runtime berikut secara langsung:

- **Bilah samping desktop yang dapat diciutkan**: Beralih antara lebar penuh (`w-64`) dan khusus ikon (`w-16`), menyimpan status per portal di `localStorage` (`nocobase:portal-sidebar:collapsed:<portalId>`) serta menyinkronkannya lintas tab browser.
- **Drawer seluler (`<= 767px`)**: Pada ponsel, baik tata letak bilah samping maupun navigasi atas menempatkan logo, pengalih portal, dan tautan navigasi di dalam drawer kiri yang otomatis menutup setelah navigasi.
- **Overflow header seluler**: Saat lebih dari dua aksi header terlihat di ponsel, aksi berlebih diciutkan ke dalam popover More sementara menu akun tetap berada di posisi terakhir.
- **Provider tata letak dan panel samping host**: Merender `AppLayoutProviders`, `PageBreadcrumbProvider`, dan `<AppAsideOutlet />` di samping `<main>`, sehingga panel samping host (seperti panel Agen dalam aplikasi) terbuka secara alami di dalam portal; aksi header melewati `useHeaderActions` dan mematuhi `headerActionOverrides` aplikasi.
- **Namespace terjemahan otomatis dan sinkronisasi locale**: Baik `PortalGate` maupun `PortalLayout` membungkus sub-pohonnya di dalam `<NamespaceScope ns={context.portal.namespace}>`, sehingga `useTranslation()` di dalam `client/layout.tsx` dan setiap halaman portal langsung membaca namespace portal (lihat [Ekstensi internasionalisasi](i18n.md)); `useSyncServerLocale()` menjaga pesan kesalahan server tetap selaras dengan locale browser.
- **Pemberitahuan ketersediaan dan penolakan terpadu**: `PortalGate` merender `PortalNotice` layar penuh (dengan aksi masuk, coba lagi, atau kembali ke My portals) saat sesi kedaluwarsa, akses ditolak, portal dinonaktifkan atau dicopot, atau tidak ada halaman yang diizinkan; halaman anak atau indeks yang tidak diizinkan menampilkan pemberitahuan penolakan di dalam tata letak.

### Contoh tata letak umum

Portal dengan navigasi atas untuk pelanggan eksternal tanpa aksi header bersama atau pengalih portal:

```tsx
// client/layout.tsx
import { PortalLayout } from '@nocobase/app-plugin-multi-portal/client/layout';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Logo } from './assets/logo.js';

export default function Layout(): ReactElement {
  const { t } = useTranslation();
  return (
    <PortalLayout
      logo={<Logo title={t('title')} />}
      navigation='top'
      headerActions={false}
    />
  );
}
```

Konten terpusat dengan lebar terbatas di setiap halaman dengan membungkus `<PortalOutlet />`:

```tsx
// client/layout.tsx
import {
  PortalLayout,
  PortalOutlet,
  PortalSwitcher,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Logo } from './assets/logo.js';

export default function Layout(): ReactElement {
  const { t } = useTranslation();
  return (
    <PortalLayout
      logo={<Logo title={t('title')} />}
      switcher={<PortalSwitcher />}
      headerActions={{ exclude: ['agent'] }}
    >
      <div className='mx-auto w-full max-w-5xl'>
        <PortalOutlet />
      </div>
    </PortalLayout>
  );
}
```

Jika hanya satu halaman yang memerlukan container lebih sempit, letakkan pembungkus tersebut di dalam komponen halaman terkait alih-alih mengubah tata letak bersama.

### Ekspor tata letak dan portal tambahan

Selain `PortalLayout` dan `PortalOutlet`, Multi-portal mengekspor komponen dan hook berikut:

| Ekspor | Subjalur impor | Fungsi |
| --- | --- | --- |
| `PortalPage` | `@nocobase/app-plugin-multi-portal/client/page` (juga diekspor ulang dari `/client/layout`) | Kerangka halaman minimal (`PageContainer` dan `PageHeader`) yang membaca judul dan deskripsi portal dari metadata paket atau namespace terjemahannya. |
| `usePortal()` | `@nocobase/app-plugin-multi-portal/client/layout` | Mengembalikan `{ portal, routes, Index?, landing? }` di dalam portal, atau `null` di luar portal. |
| `usePortalText(portal?)` | `@nocobase/app-plugin-multi-portal/client/layout` | Meresolusi `{ title, description }` terlokalisasi dari metadata paket atau namespace terjemahan portal. |
| `useMyPortals()` | `@nocobase/app-plugin-multi-portal/client/layout` | Mengembalikan `{ portals, status, retry }` untuk membangun pengalih kustom atau direktori portal (`status`: `'loading' \| 'ready' \| 'unauthenticated' \| 'denied' \| 'error'`). |
| `usePortalFrame()` | `@nocobase/app-plugin-multi-portal/client/layout` | Mengembalikan `{ collapsed, mobile, closeNavigation }` di dalam bilah samping, drawer, atau slot pengalih header `PortalLayout` (`null` di luar). |
| `MyPortals`, `PortalCard`, `PortalIcon` | `@nocobase/app-plugin-multi-portal/client/layout` | Komponen yang merender direktori `/portals`, kartu portal individual, dan ikon portal berwarna sesuai tone (`size?: 'xs' \| 'sm' \| 'md'`). |
| `PortalHeaderActions`, `PortalUserMenu`, `PortalSwitcher` | `@nocobase/app-plugin-multi-portal/client/layout` | Blok penyusun yang dapat digunakan ulang untuk aksi header, menu akun, dan pengalih portal. |

## Memanggil API portal dengan `usePortalApi()`

### Penggunaan TanStack Query dan isolasi cache

Impor `usePortalApi` dari `@nocobase/app-plugin-multi-portal/client/layout` dan gunakan langsung bersama `useQuery` dan `useMutation` dari TanStack Query (untuk konvensi permintaan client umum, lihat [Permintaan API](../../app/client/api-requests.md)):

```tsx
// client/pages/materials/list.tsx
import { usePortalApi } from '@nocobase/app-plugin-multi-portal/client/layout';
import { useQuery } from '@tanstack/react-query';

interface Material {
  id: string;
  code: string;
  name: string;
  stock: number;
}

export function useMaterials(page: number) {
  const api = usePortalApi();

  return useQuery({
    queryKey: api.portalQueryKey('materials', { page }),
    queryFn: ({ signal }) =>
      api.request<{ data: Material[]; meta: { total: number } }>({
        path: 'materials',
        query: { page, pageSize: 20 },
        signal,
      }),
  });
}
```

Perilaku utama:

- **Konteks otomatis di dalam portal, manifes eksplisit di luar portal**: Di dalam `Layout` dan halaman portal, panggil `usePortalApi()` tanpa argumen. Di luar portal (misalnya di kartu dasbor aplikasi utama), sertakan manifes `package.json` portal sebagai `usePortalApi(manifest)`; memanggil `usePortalApi()` di luar portal tanpa `manifest` akan melempar kesalahan.
- **Resolusi jalur relatif**: Baik `api.request({ path })` maupun `api.stream({ path })` menerima jalur relatif terhadap `/api/portals/<key>`; `'materials'` dan `'/materials'` sama-sama teresolusi ke `/api/portals/<key>/materials`.
- **Isolasi dan pembersihan cache per portal dan per pengguna**: `api.portalQueryKey(...parts)` mengembalikan `['portal', key, userId, ...parts]`, sehingga portal dan pengguna yang berbeda tidak pernah saling bertabrakan di TanStack Query. Karena setiap entri berbagi awalan `['portal', key]`, Multi-portal dapat menginvalidasi atau menghapus seluruh cakupan query sebuah portal sekaligus saat terjadi kegagalan akses, penonaktifan, pencopotan, atau pembersihan teardown.
- **Mengapa `usePortalApi().repository()` sengaja melempar kesalahan**: CRUD koleksi generik (`/api/<collection>/...`) tidak di-dispatch di bawah `/api/portals/<key>`, sehingga memanggil `usePortalApi().repository(...)` akan melempar kesalahan. Gunakan `useApiClient().repository(name)` untuk endpoint koleksi generik yang diatur oleh izin koleksi (lihat [Repository](../../app/database/repositories.md) dan [Ekstensi server](server.md)).

### Penanganan dan pemulihan kegagalan akses

Dua helper yang diekspor dari `@nocobase/app-plugin-multi-portal/client/layout` membedakan penolakan dispatcher dari kesalahan bisnis tingkat halaman:

- `portalAccessFailureKind(error)`: Mengembalikan jenis kegagalan hanya jika `error` adalah `ApiClientError` pada domain `portalCenter` yang cocok dengan salah satu dari tiga respons dispatcher yang dicadangkan, dan `undefined` untuk lainnya:
  - `401` + `PORTAL_AUTHENTICATION_REQUIRED` -> `'unauthenticated'`
  - `403` + `PORTAL_ACCESS_DENIED` -> `'denied'`
  - `404` + `PORTAL_NOT_AVAILABLE` -> `'unavailable'`
- `isPortalAccessFailure(error)`: Type guard yang mengembalikan `true` ketika `portalAccessFailureKind(error) !== undefined`.

Di dalam portal, setiap kali pemanggilan `usePortalApi()` (`request` atau `stream`) gagal dengan kegagalan akses portal untuk portal saat ini, `PortalGate` akan meng-unmount `PortalLayout`, merender `PortalNotice` terpadu, dan menginvalidasi `['portals']` beserta cakupan query portal tersebut sambil tetap menolak promise yang dikembalikan ke pemanggil. Pemberitahuan tersebut otomatis hilang—memasang kembali tata letak dan mengambil ulang halaman tanpa memuat ulang browser secara penuh—ketika salah satu dari hal berikut terjadi:

1. Revisi otorisasi pengguna berubah (misalnya administrator memulihkan akses).
2. Tab browser lain memasang, mengaktifkan, atau mencopot portal (disinkronkan melalui `BroadcastChannel`).
3. Pengguna mengklik **Retry** pada layar pemberitahuan.

Semua kesalahan lainnya—termasuk validasi `400`, `403` tingkat aksi, kesalahan bisnis portal seperti `INVENTORY_MATERIAL_NOT_FOUND`, dan `401` pass-through dari plugin lain—diserahkan kepada halaman untuk ditangani melalui `useToaster()` atau umpan balik inline.

## Konvensi halaman portal

Halaman portal mengikuti konvensi komponen shadcn/ui dan UX yang sama dengan halaman aplikasi (lihat [Komponen dan konvensi UI](../../app/client/components.md) dan [Internasionalisasi plugin](../../plugins/extensions/i18n.md)), dengan beberapa perbedaan penting pada impor, status query, dan URL.

### `#imports` lokal paket dan penataan gaya

- **Komponen milik paket portal**: Impor seperti `#components/*`, `#hooks/*`, dan `#lib/*` teresolusi melalui `package.json#imports` (dan `publishConfig.imports`) milik portal sendiri ke direktori `client/` portal—bukan milik aplikasi induk. Impor tingkat direktori seperti `#components/data-table` memerlukan entri persis di dalam `imports`.
- **Jangan pernah mengimpor berkas shell atau routing privat aplikasi**: Jangan menyalin atau mengimpor komponen shell privat milik aplikasi induk atau helper `client/routing/` (`back-button.tsx`, `breadcrumbs.tsx`). Deklarasikan pustaka client bersama di `peerDependencies`.
- **Token tema dan pemindaian Tailwind**: Utamakan token tema host (`bg-background`, `text-foreground`, `border-border`, `bg-sidebar`) dan kelas utilitas standar. Jika portal memperkenalkan kelas utilitas yang belum digunakan oleh aplikasi induk, pastikan pemindaian konten Tailwind menyertakan `packages/app-portal-*`.

### Mempertahankan parameter query daftar dan tautan kembali

Portal tidak menyimpan memori query rute `useRouteSearches()` atau `useAncestorSearch()` milik aplikasi induk. Sebagai gantinya, status daftar (pencarian, filter, pengurutan, paginasi) dibawa di dalam URL melalui `location.search`:

- **Teruskan `location.search` lintas tautan**: Setiap tautan dari daftar ke drawer rekaman, halaman detail, halaman sunting, atau halaman cetak—serta setiap tautan kembali—harus meneruskan `{ pathname, search: location.search }` alih-alih string jalur polos.
- **Render tautan kembali secara eksplisit**: Header `PortalLayout` menampilkan judul rute terdalam yang cocok (`breadcrumb.title ?? navigation.title`), bukan breadcrumb yang disetel melalui `usePageBreadcrumb`. Render tautan kembali secara eksplisit di atas `PageHeader` pada sub-halaman:

```tsx
import { useTranslation } from '@nocobase/i18n/client';
import { ArrowLeftIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router';

export function MaterialBackLink() {
  const { t } = useTranslation();
  const { search } = useLocation();

  return (
    <Link
      to={{ pathname: '..', search }}
      className='inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground'
    >
      <ArrowLeftIcon className='size-4' />
      {t('nav.materials')}
    </Link>
  );
}
```

Ketika induk logis suatu sub-halaman bukan rute induknya (misalnya rute cetak yang kembali ke rute detail), arahkan ke jalur portal absolut alih-alih `'..'`, sambil mempertahankan `search` yang sama.

### Tautan portal absolut dan URL unduhan berkas

- **Tautan router absolut**: Jangan pernah menuliskan `/main` atau base path deployment secara hard-code. Awali jalur router absolut dengan `usePortal()?.portal.entry`:

```tsx
import { usePortal } from '@nocobase/app-plugin-multi-portal/client/layout';
import { Link, useLocation } from 'react-router';

const entry = usePortal()?.portal.entry ?? ''; // mis. '/portals/inventory'
const { search } = useLocation();

<Link
  to={{
    pathname: `${entry}/materials/${encodeURIComponent(material.id)}`,
    search,
  }}
>
  {material.name}
</Link>;
```

- **URL unduhan berkas dan aset langsung**: Tautan biasa yang tidak melewati `usePortalApi()` (seperti unduhan lampiran atau URL media) harus menyusun alamatnya dengan `resolveAppUrl` dan `api${entry}/...` agar tetap berfungsi di bawah base path deployment apa pun:

```ts
import { resolveAppUrl } from '@nocobase/app-client';

const downloadUrl = resolveAppUrl(
  `api${entry}/materials/${encodeURIComponent(materialId)}/attachments/${encodeURIComponent(fileId)}/file`,
);
```

## Dokumentasi terkait

- Rute API, layanan domain, dan dependensi lintas portal: [Ekstensi server](server.md)
- Cakupan sumber daya 12 bahasa portal dan pemeriksaan terjemahan di host: [Ekstensi internasionalisasi](i18n.md)
- Kontrol akses portal, tab peran, dan aturan isolasi data: [Izin dan batasan](../permissions-and-isolation.md)
- Konvensi komponen shadcn bersama dan NocoBase UI Library: [Komponen frontend](../../app/client/components.md)
